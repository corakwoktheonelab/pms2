import {
  CaseType,
  ReportArtifactType,
  WorkflowState,
} from '@os/prisma-tools/tenant';

type ProductScopeInput = {
  id: string;
  model: string;
  variant: string;
  releaseVersion: string;
  region: string | null;
  ownerTeam: string | null;
  productFamily?: {
    code: string;
    name: string;
    category: string;
    ownerTeam: string | null;
  } | null;
};

export type SecurityCaseInput = {
  id: string;
  caseKey: string;
  severity: string;
  status: string;
  reportabilityStatus: string;
  awarenessAt: Date | null;
  awarenessLockedAt: Date | null;
  awarenessBasis: string | null;
  awarenessConfirmedAt: Date | null;
  awarenessConfirmedBy: string | null;
  vulnerabilityId: string | null;
  ownerTeam: string | null;
  caseType: CaseType;
  discoverySource: string | null;
  mainEstablishmentCountryCode: string | null;
  coordinatingCsirtCode: string | null;
  reportingRoute: string | null;
  exploitabilitySummary: string | null;
  customerImpactSummary: string | null;
  mitigationPlan: string | null;
  workaround: string | null;
  communicationStatus: string | null;
  authorityStatus: string | null;
  evidenceStatus: string | null;
  nextAction: string | null;
  nextDueAt: Date | null;
  fixAvailableAt: Date | null;
  incidentNotificationSubmittedAt: Date | null;
  references?: Array<{
    referenceText: string;
    referenceUrl: string | null;
  }>;
};

export type ReportClockDefinition = {
  clockType: 'EARLY_WARNING_24H' | 'NOTIFICATION_72H' | 'FINAL_REPORT';
  detail: string;
  dueAt: Date | null;
  dueText: string;
  internalTargetAt: Date | null;
  legalBasis: string;
  reportType: ReportArtifactType;
  startsAt: Date | null;
  state: WorkflowState;
};

export type ReportMaterialization = {
  authorityScope: string;
  canonicalPayloadJson: Record<string, unknown>;
  deadlineAt: Date | null;
  deadlineText: string;
  narrativeBlocks: Array<{ body: string; title: string }>;
  packageReadiness: string;
  requiredFields: Array<{ label: string; required: boolean }>;
  summary: string;
};

const REPORT_SCHEMA_VERSION = 'v0.85.4';
const TEMPLATE_VERSION = 'v0.85.4';

export function getReportSchemaVersion() {
  return REPORT_SCHEMA_VERSION;
}

export function getReportTemplateVersion() {
  return TEMPLATE_VERSION;
}

export function isCaseReportable(caseType: CaseType) {
  return (
    caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY ||
    caseType === CaseType.SEVERE_INCIDENT
  );
}

export function buildClockDefinitions(
  securityCase: SecurityCaseInput,
): ReportClockDefinition[] {
  if (!isCaseReportable(securityCase.caseType)) {
    return [];
  }

  const awarenessAt = securityCase.awarenessConfirmedAt || securityCase.awarenessAt;
  const startsAt = awarenessAt;

  return [
    {
      clockType: 'EARLY_WARNING_24H',
      detail:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'Submit the 24-hour early warning for the actively exploited vulnerability through the CRA reporting route.'
          : 'Submit the 24-hour early warning for the severe incident through the CRA reporting route.',
      dueAt: startsAt ? addHours(startsAt, 24) : null,
      dueText: startsAt
        ? `24 hours after awareness lock (${formatDateTime(addHours(startsAt, 24))})`
        : 'Starts once awareness is locked.',
      internalTargetAt: startsAt ? addHours(startsAt, 20) : null,
      legalBasis:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'CRA Article 14(2)(a)'
          : 'CRA Article 14(4)(a)',
      reportType: ReportArtifactType.EARLY_WARNING_24H,
      startsAt,
      state: startsAt ? WorkflowState.ACTIVE : WorkflowState.PENDING,
    },
    {
      clockType: 'NOTIFICATION_72H',
      detail:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'Submit the 72-hour vulnerability notification with affected scope, exploit summary, and mitigations.'
          : 'Submit the 72-hour incident notification with initial assessment and mitigations.',
      dueAt: startsAt ? addHours(startsAt, 72) : null,
      dueText: startsAt
        ? `72 hours after awareness lock (${formatDateTime(addHours(startsAt, 72))})`
        : 'Starts once awareness is locked.',
      internalTargetAt: startsAt ? addHours(startsAt, 64) : null,
      legalBasis:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'CRA Article 14(2)(b)'
          : 'CRA Article 14(4)(b)',
      reportType: ReportArtifactType.NOTIFICATION_72H,
      startsAt,
      state: startsAt ? WorkflowState.ACTIVE : WorkflowState.PENDING,
    },
    {
      clockType: 'FINAL_REPORT',
      detail:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'Final report starts when a corrective or mitigating measure is available.'
          : 'Final report starts when the 72-hour incident notification has been submitted.',
      dueAt: resolveFinalDueAt(securityCase),
      dueText: resolveFinalDueText(securityCase),
      internalTargetAt: resolveInternalTargetAt(securityCase),
      legalBasis:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'CRA Article 14(2)(c)'
          : 'CRA Article 14(4)(c)',
      reportType: ReportArtifactType.FINAL_REPORT,
      startsAt: resolveFinalStartsAt(securityCase),
      state: resolveFinalDueAt(securityCase)
        ? WorkflowState.ACTIVE
        : WorkflowState.PENDING,
    },
  ];
}

export function buildReportId(
  companyCode: string,
  caseKey: string,
  reportType: ReportArtifactType,
  sequence: number,
  now = new Date(),
) {
  const year = now.getUTCFullYear();
  return `CRA-RPT-${normalizeToken(companyCode)}-${year}-${normalizeToken(
    caseKey,
  )}-${mapReportTypeSuffix(reportType)}-${String(sequence)
    .padStart(3, '0')}`;
}

export function buildReportMaterialization(params: {
  artifact: {
    reportId: string;
    reportType: ReportArtifactType;
    reportLanguage?: string | null;
    reportSchemaVersion?: string | null;
    templateVersion?: string | null;
    status: string;
  };
  companyCode: string;
  products: ProductScopeInput[];
  securityCase: SecurityCaseInput;
}) {
  const { artifact, companyCode, products, securityCase } = params;
  const clock = buildClockDefinitions(securityCase).find(
    (item) => item.reportType === artifact.reportType,
  );
  const requiredFields = buildRequiredFields(
    securityCase.caseType,
    artifact.reportType,
  );
  const narrativeBlocks = buildNarrativeBlocks(
    securityCase.caseType,
    artifact.reportType,
    securityCase,
  );
  const canonicalPayloadJson = buildCanonicalPayloadJson({
    artifact,
    companyCode,
    products,
    requiredFields,
    securityCase,
  });

  return {
    authorityScope: buildAuthorityScope(securityCase),
    canonicalPayloadJson,
    deadlineAt: clock?.dueAt || null,
    deadlineText: clock?.dueText || 'No statutory deadline armed yet.',
    narrativeBlocks,
    packageReadiness: buildPackageReadiness(
      requiredFields,
      artifact.status,
      artifact.reportType,
      securityCase,
    ),
    requiredFields,
    summary: buildReportSummary(artifact.reportType, securityCase, products),
  } satisfies ReportMaterialization;
}

export function buildExportFileName(reportId: string, format: 'json' | 'docx') {
  return `${reportId}.${format}`;
}

function buildRequiredFields(
  caseType: CaseType,
  reportType: ReportArtifactType,
) {
  if (reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
    return [
      { label: 'Audience and affected users', required: true },
      { label: 'User impact summary', required: true },
      { label: 'What users should do now', required: true },
      { label: 'Available workaround or patch information', required: false },
      { label: 'Support contact and communication channel', required: true },
    ];
  }

  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? [
          { label: 'Manufacturer awareness timestamp and awareness-lock basis', required: true },
          { label: 'Product with digital elements concerned and affected release scope', required: true },
          { label: 'Initial statement that the vulnerability is actively exploited', required: true },
          { label: 'Affected Member States where the product is made available, if known', required: false },
          { label: 'Internal vulnerability tracking ID and source references, if known', required: false },
        ]
      : [
          { label: 'Manufacturer awareness timestamp and awareness-lock basis', required: true },
          { label: 'Product with digital elements concerned and affected scope', required: true },
          { label: 'Whether unlawful or malicious acts are suspected', required: true },
          { label: 'Affected Member States where the product is made available, if known', required: false },
          { label: 'Initial containment or mitigation posture', required: false },
        ];
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? [
          { label: 'General product information for the affected product with digital elements', required: true },
          { label: 'General nature of the exploit', required: true },
          { label: 'General nature of the vulnerability', required: true },
          { label: 'Corrective or mitigating measures already taken', required: true },
          { label: 'Corrective or mitigating measures that users can take', required: true },
          { label: 'Sensitivity marking', required: false },
        ]
      : [
          { label: 'General information about the nature of the incident', required: true },
          { label: 'Initial assessment of the incident', required: true },
          { label: 'Corrective or mitigating measures already taken', required: true },
          { label: 'Corrective or mitigating measures that users can take', required: true },
          { label: 'Sensitivity marking', required: false },
        ];
  }

  return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
    ? [
        { label: 'Description of the vulnerability', required: true },
        { label: 'Severity and impact', required: true },
        { label: 'Malicious actor information, if available', required: false },
        { label: 'Timestamp when corrective or mitigating measures became available', required: true },
        { label: 'Security update or other corrective measures made available', required: true },
      ]
    : [
        { label: 'Detailed description of the incident', required: true },
        { label: 'Severity and impact', required: true },
        { label: 'Likely threat type or root cause', required: true },
        { label: 'Applied and ongoing mitigation measures', required: true },
      ];
}

function buildNarrativeBlocks(
  caseType: CaseType,
  reportType: ReportArtifactType,
  securityCase: SecurityCaseInput,
) {
  const mitigations =
    securityCase.mitigationPlan ||
    'Record the corrective and mitigating measures currently available.';
  const customerImpact =
    securityCase.customerImpactSummary ||
    'Record the customer and operator impact for the affected releases.';
  const exploitability =
    securityCase.exploitabilitySummary ||
    'Record the exploitability or threat summary for the case.';

  if (reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
    return [
      {
        title: 'Who should receive this notice',
        body:
          securityCase.customerImpactSummary ||
          'Describe which users, operators, or customers need this communication.',
      },
      {
        title: 'What users should do now',
        body:
          securityCase.workaround ||
          'Describe the immediate actions, mitigations, or workarounds users should take.',
      },
      {
        title: 'Support and follow-up path',
        body:
          securityCase.communicationStatus ||
          'Describe the support channel, reporting contact, and how follow-up updates will be shared.',
      },
    ];
  }

  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return [
      {
        title: 'Filing purpose',
        body:
          caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
            ? 'This 24-hour early warning is the first CRA authority signal for an actively exploited vulnerability under Article 14(2)(a). It should stay short, factual, and focused on awareness and the initial signal.'
            : 'This 24-hour early warning is the first CRA authority signal for a severe incident under Article 14(4)(a). It should state that the manufacturer is aware of the incident and whether unlawful or malicious acts are suspected.',
      },
      {
        title: 'Initial signal and awareness basis',
        body: exploitability,
      },
      {
        title: 'Immediate operational posture',
        body:
          caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
            ? `${customerImpact} ${mitigations}`.trim()
            : `${customerImpact} ${mitigations}`.trim(),
      },
    ];
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return [
      {
        title: 'Nature of the exploit or incident',
        body: exploitability,
      },
      {
        title: 'Affected scope and initial assessment',
        body: customerImpact,
      },
      {
        title: 'Corrective and mitigating measures',
        body: `${mitigations} ${securityCase.workaround || ''}`.trim(),
      },
    ];
  }

  return [
    {
      title: 'Detailed final-report recap',
      body:
        caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'Describe the vulnerability in full, including severity, impact, affected releases, and what changed once corrective or mitigating measures became available.'
          : 'Describe the severe incident in detail, including severity, impact, likely threat or root cause, and what remains operationally relevant after the 72-hour incident notification.',
    },
    {
      title: 'Remediation and security updates',
      body: mitigations,
    },
    {
      title: 'Residual user and operator actions',
      body:
        securityCase.workaround ||
        'Describe any remaining actions that customers or operators need to take.',
    },
  ];
}

function buildCanonicalPayloadJson(params: {
  artifact: {
    reportId: string;
    reportType: ReportArtifactType;
    reportLanguage?: string | null;
    reportSchemaVersion?: string | null;
    templateVersion?: string | null;
  };
  companyCode: string;
  products: ProductScopeInput[];
  requiredFields: Array<{ label: string; required: boolean }>;
  securityCase: SecurityCaseInput;
}) {
  const { artifact, companyCode, products, requiredFields, securityCase } = params;
  const clock = buildClockDefinitions(securityCase).find(
    (item) => item.reportType === artifact.reportType,
  );

  return {
    reportMeta: {
      reportId: artifact.reportId,
      reportType: artifact.reportType,
      reportLabel: describeReportType(artifact.reportType, securityCase.caseType),
      reportSchemaVersion:
        artifact.reportSchemaVersion || getReportSchemaVersion(),
      templateVersion: artifact.templateVersion || getReportTemplateVersion(),
      language: artifact.reportLanguage || 'en',
    },
    caseMeta: {
      caseKey: securityCase.caseKey,
      caseType: securityCase.caseType,
      severity: securityCase.severity,
      awarenessAt: toIso(securityCase.awarenessAt),
      awarenessLockedAt: toIso(securityCase.awarenessLockedAt),
      awarenessBasis: securityCase.awarenessBasis,
      vulnerabilityId: securityCase.vulnerabilityId,
      references: (securityCase.references || []).map((reference) => ({
        referenceText: reference.referenceText,
        referenceUrl: reference.referenceUrl,
      })),
      discoverySource: securityCase.discoverySource,
      status: securityCase.status,
      reportabilityStatus: securityCase.reportabilityStatus,
    },
    legalMeta: {
      reportingRoute: securityCase.reportingRoute || 'CRA_SRP',
      mainEstablishmentCountryCode:
        securityCase.mainEstablishmentCountryCode || null,
      coordinatingCsirtCode: securityCase.coordinatingCsirtCode || null,
      legalBasis: clock?.legalBasis || null,
      legalDueAt: toIso(clock?.dueAt || null),
      internalTargetAt: toIso(clock?.internalTargetAt || null),
    },
    productScope: {
      tenantCompanyCode: companyCode,
        products: products.map((product) => ({
        familyCategory: product.productFamily?.category || null,
        familyCode: product.productFamily?.code || null,
        familyName: product.productFamily?.name || null,
        model: product.model,
        ownerTeam: product.ownerTeam || product.productFamily?.ownerTeam || null,
        region: product.region,
        releaseVersion: product.releaseVersion,
        variant: product.variant,
      })),
    },
    filingTrigger: buildFilingTriggerSection(securityCase, artifact.reportType),
    reportBody: buildReportBodySection(securityCase, artifact.reportType),
    submission: {
      destination: 'CRA Single Reporting Platform',
      enisaVisibility: true,
      formatReadiness: requiredFields,
    },
  };
}

function buildPackageReadiness(
  requiredFields: Array<{ label: string; required: boolean }>,
  status: string,
  reportType: ReportArtifactType,
  securityCase: SecurityCaseInput,
) {
  const normalized = String(status || '').trim().toUpperCase();
  const reportLabel = describeReportType(reportType, securityCase.caseType);

  if (normalized === 'SUBMITTED') {
    return `${reportLabel} submitted`;
  }

  if (normalized === 'APPROVED') {
    return reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT
      ? `${reportLabel} ready for publication`
      : `${reportLabel} ready for compliance filing`;
  }

  if (
    reportType === ReportArtifactType.FINAL_REPORT &&
    !resolveFinalStartsAt(securityCase)
  ) {
    return securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? 'Final report waiting for corrective or mitigating measure availability'
      : 'Final report waiting for 72h incident submission trigger';
  }

  return `${reportLabel} needs PSIRT review`;
}

function buildReportSummary(
  reportType: ReportArtifactType,
  securityCase: SecurityCaseInput,
  products: ProductScopeInput[],
) {
  const scopeText = products.length
    ? `${products.length} affected product release${products.length === 1 ? '' : 's'}`
    : 'scope pending product confirmation';
  const typeText = describeReportType(reportType, securityCase.caseType);

  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return `${typeText} for ${securityCase.caseKey}. Focus on awareness timing, the initial trigger statement, and ${scopeText}.`;
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return `${typeText} for ${securityCase.caseKey}. Focus on the general nature of the exploit or incident, the initial assessment, and current mitigations across ${scopeText}.`;
  }

  if (reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
    return `${typeText} for ${securityCase.caseKey}. Focus on customer-facing impact, immediate actions, and support instructions across ${scopeText}.`;
  }

  return `${typeText} for ${securityCase.caseKey}. Focus on detailed impact, root cause or threat context, and the corrective or mitigating measures now available across ${scopeText}.`;
}

function describeReportType(reportType: ReportArtifactType, caseType: CaseType) {
  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? '24h early warning for actively exploited vulnerability'
      : '24h early warning for severe incident';
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? '72h vulnerability notification'
      : '72h incident notification';
  }

  if (reportType === ReportArtifactType.FINAL_REPORT) {
    return caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? 'Final vulnerability report'
      : 'Final incident report';
  }

  return 'Affected-user notice';
}

function buildFilingTriggerSection(
  securityCase: SecurityCaseInput,
  reportType: ReportArtifactType,
) {
  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return {
      awarenessAt: toIso(securityCase.awarenessAt),
      awarenessLockedAt: toIso(securityCase.awarenessLockedAt),
      awarenessBasis: securityCase.awarenessBasis,
      discoverySource: securityCase.discoverySource,
      initialTriggerStatement:
        securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
          ? 'Manufacturer is aware of an actively exploited vulnerability affecting the product with digital elements.'
          : 'Manufacturer is aware of a severe incident affecting the security of the product with digital elements.',
    };
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return {
      awarenessLockedAt: toIso(securityCase.awarenessLockedAt),
      reportabilityStatus: securityCase.reportabilityStatus,
      authorityRoute: securityCase.reportingRoute || 'CRA_SRP',
      coordinatingCsirtCode: securityCase.coordinatingCsirtCode,
      mainEstablishmentCountryCode: securityCase.mainEstablishmentCountryCode,
    };
  }

  if (reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
    return {
      communicationStatus: securityCase.communicationStatus,
      customerImpactSummary: securityCase.customerImpactSummary,
      supportContactRoute:
        securityCase.reportingRoute || 'Customer advisory / direct outreach',
      finalReportTriggerAt: toIso(resolveFinalStartsAt(securityCase)),
    };
  }

  return {
    awarenessLockedAt: toIso(securityCase.awarenessLockedAt),
    finalReportTriggerAt: toIso(resolveFinalStartsAt(securityCase)),
    finalReportLegalDueAt: toIso(resolveFinalDueAt(securityCase)),
    finalReportTriggerRule:
      securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
        ? '14 days after a corrective or mitigating measure is available'
        : '1 month after the 72-hour incident notification',
  };
}

function buildReportBodySection(
  securityCase: SecurityCaseInput,
  reportType: ReportArtifactType,
) {
  if (reportType === ReportArtifactType.EARLY_WARNING_24H) {
    return securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? {
          productIdentity: securityCase.vulnerabilityId,
          exploitSignal: securityCase.exploitabilitySummary,
          customerImpactSummary: securityCase.customerImpactSummary,
          initialMitigationStatus: securityCase.mitigationPlan,
          memberStatesMadeAvailableIfKnown: null,
        }
      : {
          incidentSignal: securityCase.exploitabilitySummary,
          customerImpactSummary: securityCase.customerImpactSummary,
          suspectedUnlawfulOrMaliciousActs:
            securityCase.authorityStatus || 'To be confirmed during incident review.',
          initialMitigationStatus: securityCase.mitigationPlan,
          memberStatesMadeAvailableIfKnown: null,
        };
  }

  if (reportType === ReportArtifactType.NOTIFICATION_72H) {
    return securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? {
          generalProductInformation: securityCase.vulnerabilityId,
          generalNatureOfExploit: securityCase.exploitabilitySummary,
          generalNatureOfVulnerability: securityCase.awarenessBasis,
          correctiveOrMitigatingMeasuresTaken: securityCase.mitigationPlan,
          measuresUsersCanTake: securityCase.workaround,
          sensitivityAssessment: securityCase.authorityStatus,
        }
      : {
          natureOfIncident: securityCase.exploitabilitySummary,
          initialAssessment: securityCase.customerImpactSummary,
          correctiveOrMitigatingMeasuresTaken: securityCase.mitigationPlan,
          measuresUsersCanTake: securityCase.workaround,
          sensitivityAssessment: securityCase.authorityStatus,
        };
  }

  if (reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
    return {
      audience: 'Affected users and operators',
      userImpactSummary: securityCase.customerImpactSummary,
      whatUsersShouldDoNow: securityCase.workaround,
      workaroundOrPatchInformation: securityCase.mitigationPlan,
      supportContactAndChannel: securityCase.communicationStatus,
    };
  }

  return securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
    ? {
        vulnerabilityDescription: securityCase.awarenessBasis,
        severityAndImpact: securityCase.customerImpactSummary,
        maliciousActorInformationIfAvailable: securityCase.authorityStatus,
        securityUpdateOrCorrectiveMeasuresAvailable: securityCase.mitigationPlan,
      }
    : {
        detailedIncidentDescription: securityCase.awarenessBasis,
        severityAndImpact: securityCase.customerImpactSummary,
        likelyThreatOrRootCause: securityCase.exploitabilitySummary,
        appliedAndOngoingMitigationMeasures: securityCase.mitigationPlan,
      };
}

function buildAuthorityScope(securityCase: SecurityCaseInput) {
  const route = securityCase.reportingRoute || 'CRA SRP';
  const csirt = securityCase.coordinatingCsirtCode || 'coordinating CSIRT';
  return `${route} -> ${csirt} + ENISA`;
}

function resolveFinalStartsAt(securityCase: SecurityCaseInput) {
  if (securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY) {
    return securityCase.fixAvailableAt;
  }
  if (securityCase.caseType === CaseType.SEVERE_INCIDENT) {
    return securityCase.incidentNotificationSubmittedAt;
  }
  return null;
}

function resolveFinalDueAt(securityCase: SecurityCaseInput) {
  if (securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY) {
    return securityCase.fixAvailableAt
      ? addDays(securityCase.fixAvailableAt, 14)
      : null;
  }
  if (securityCase.caseType === CaseType.SEVERE_INCIDENT) {
    return securityCase.incidentNotificationSubmittedAt
      ? addMonths(securityCase.incidentNotificationSubmittedAt, 1)
      : null;
  }
  return null;
}

function resolveInternalTargetAt(securityCase: SecurityCaseInput) {
  const dueAt = resolveFinalDueAt(securityCase);
  if (!dueAt) {
    return null;
  }

  if (securityCase.caseType === CaseType.SEVERE_INCIDENT) {
    return addDays(dueAt, -3);
  }

  return addDays(dueAt, -1);
}

function resolveFinalDueText(securityCase: SecurityCaseInput) {
  if (securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY) {
    return securityCase.fixAvailableAt
      ? `14 days after corrective or mitigating measure availability (${formatDateTime(
          addDays(securityCase.fixAvailableAt, 14),
        )})`
      : 'Starts once a corrective or mitigating measure is available.';
  }

  if (securityCase.caseType === CaseType.SEVERE_INCIDENT) {
    return securityCase.incidentNotificationSubmittedAt
      ? `1 month after the 72-hour incident notification (${formatDateTime(
          addMonths(securityCase.incidentNotificationSubmittedAt, 1),
        )})`
      : 'Starts once the 72-hour incident notification has been submitted.';
  }

  return 'No final-report deadline for non-reportable cases.';
}

function mapReportTypeSuffix(reportType: ReportArtifactType) {
  switch (reportType) {
    case ReportArtifactType.EARLY_WARNING_24H:
      return 'EW24';
    case ReportArtifactType.NOTIFICATION_72H:
      return 'N72';
    case ReportArtifactType.FINAL_REPORT:
      return 'FINAL';
    case ReportArtifactType.USER_NOTIFICATION_DRAFT:
    default:
      return 'NOTICE';
  }
}

function normalizeToken(value: string) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'NA';
}

function addHours(date: Date, hours: number) {
  const next = new Date(date);
  next.setTime(next.getTime() + hours * 60 * 60 * 1000);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

function toIso(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function formatDateTime(value: Date | null) {
  return value ? value.toISOString().replace('.000Z', 'Z') : 'TBD';
}
