import {
  BASELINE_RECORDS,
  CASE_RECORDS,
  EVIDENCE_RECORDS,
  PRODUCT_RECORDS,
  READINESS_SIGNALS,
  REPORT_RECORDS,
  SCAN_EXCEPTIONS,
  SUBMISSION_LOGS,
  UPLOAD_GROUPINGS,
  UPLOAD_JOBS,
  UPLOAD_PRODUCT_LISTS,
} from "./data";
import { serviceRequest, type ServiceSessionContext } from "./platform";
import type {
  BaselineRecord,
  CaseRecord,
  CaseWorkflowStage,
  LegalClock,
  ProductMaintenanceLog,
  ProductRecord,
  ReadinessSignal,
  ReportRecord,
  ScanException,
  SubmissionLog,
  TimelineEvent,
  Tone,
  UploadGrouping,
  UploadJob,
  UploadProductList,
  UserNotificationTrack,
  PublicAdvisoryTrack,
} from "./types";

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

type ApiProductRelease = {
  id: string;
  model: string;
  variant: string;
  releaseVersion: string;
  supportStatus: string;
  region: string | null;
  ownerTeam: string | null;
  customerDeploymentsCount: number | null;
  customerDeploymentsText: string | null;
  exposureSummary: string | null;
  evidenceReadinessPercent: number | null;
  notes: string | null;
  supportStartMonth?: string | null;
  supportEndMonth?: string | null;
  intendedUse?: string | null;
  customerSegment?: string | null;
  expectedUseBasis?: string | null;
  securitySupportType?: string | null;
  reportingContactEmail?: string | null;
  cvdPolicyUrl?: string | null;
  userUpdateBehavior?: string | null;
  autoUpdateBehavior?: string | null;
  sbomLinkageId?: string | null;
  hbomLinkageId?: string | null;
  productFamily?: {
    id: string;
    code: string;
    name: string;
    category: string;
    ownerTeam: string | null;
  } | null;
  maintenanceLogs?: Array<{
    loggedAt: string;
    logType: string;
    title: string;
    detail: string;
    owner: string;
    tone: string;
  }>;
  timelineEvents?: Array<{
    eventAt: string;
    title: string;
    detail: string;
    tone: string;
  }>;
};

type ApiBomDocument = {
  id: string;
  productReleaseId: string | null;
  documentKind: "SBOM" | "HBOM";
  fileName: string | null;
  originalFileName: string | null;
  documentFormat: string | null;
  uploadStatus: string;
  uploadedAt: string | null;
  scannerStatus: string | null;
  scannerSummary: string | null;
  lastScannedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  productRelease?: ApiProductRelease | null;
  bomBaseline?: Record<string, unknown> | null;
  scanRuns?: Array<Record<string, unknown>>;
};

type ApiSecurityCase = {
  id: string;
  caseKey: string;
  vulnerabilityId: string | null;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  status: string;
  reportabilityStatus: string;
  awarenessAt: string | null;
  awarenessLockedAt: string | null;
  awarenessBasis?: string | null;
  awarenessConfirmedAt?: string | null;
  awarenessConfirmedBy?: string | null;
  triageAt: string | null;
  nextStatutoryDeadlineText: string | null;
  ownerTeam: string | null;
  caseType:
    | "ACTIVELY_EXPLOITED_VULNERABILITY"
    | "SEVERE_INCIDENT"
    | "OTHER_VULNERABILITY";
  discoverySource: string | null;
  mainEstablishmentCountryCode?: string | null;
  coordinatingCsirtCode?: string | null;
  reportingRoute?: string | null;
  exploitabilitySummary: string | null;
  customerImpactSummary: string | null;
  mitigationPlan: string | null;
  workaround: string | null;
  fixAvailableAt?: string | null;
  incidentNotificationSubmittedAt?: string | null;
  communicationStatus: string | null;
  authorityStatus: string | null;
  evidenceStatus: string | null;
  nextAction: string | null;
  nextDueAt: string | null;
  references?: Array<Record<string, unknown>>;
  productLinks?: Array<Record<string, unknown>>;
  reportingClocks?: Array<Record<string, unknown>>;
  submissionLogs?: Array<Record<string, unknown>>;
};

type ApiReportArtifact = {
  id: string;
  securityCaseId: string;
  reportType:
    | "EARLY_WARNING_24H"
    | "NOTIFICATION_72H"
    | "FINAL_REPORT"
    | "USER_NOTIFICATION_DRAFT";
  reportId: string | null;
  reportSequence: number;
  status: string;
  reportLanguage: string | null;
  reportSchemaVersion: string | null;
  templateVersion: string | null;
  deadlineText: string | null;
  deadlineAt: string | null;
  authorityScope: string | null;
  owner: string;
  packageReadiness: string | null;
  summary: string | null;
  submissionMode: "MANUAL_SRP" | "SRP_API" | null;
  approvedAt: string | null;
  submittedAt: string | null;
  requiredFields?: Array<Record<string, unknown> | string>;
  narrativeBlocks?: Array<Record<string, unknown> | string>;
  submissionLogs?: Array<Record<string, unknown>>;
};

type LiveWorkspaceStatus = "idle" | "loading" | "ready" | "error";

type LiveWorkspaceState = {
  companyCode: string;
  detail: string;
  promise: Promise<void> | null;
  status: LiveWorkspaceStatus;
};

const liveWorkspaceState: LiveWorkspaceState = {
  companyCode: "",
  detail: "",
  promise: null,
  status: "idle",
};

export function getLiveWorkspaceState() {
  return {
    companyCode: liveWorkspaceState.companyCode,
    detail: liveWorkspaceState.detail,
    status: liveWorkspaceState.status,
  };
}

export function invalidateLiveWorkspace(companyCode?: string) {
  const normalized = String(companyCode || '').trim().toUpperCase();
  if (normalized && normalized !== liveWorkspaceState.companyCode) {
    return;
  }

  liveWorkspaceState.companyCode = normalized;
  liveWorkspaceState.detail = '';
  liveWorkspaceState.promise = null;
  liveWorkspaceState.status = 'idle';
}

export function isCentralCraSession(session: ServiceSessionContext) {
  const accountType = String(session.user.accountType || "").trim().toLowerCase();
  const companyCode = String(session.user.companyCode || "").trim().toUpperCase();
  return (
    accountType.startsWith("central_") ||
    companyCode === "ADMIN" ||
    companyCode === "CENTRAL" ||
    companyCode === "HQ" ||
    session.tenantAccess?.routingMode === "central-access-map"
  );
}

export async function ensureLiveWorkspaceLoaded(session: ServiceSessionContext) {
  const companyCode = resolveWorkspaceCompanyCode(session);

  if (!companyCode) {
    throw new Error("CRA workspace tenant scope is missing.");
  }

  if (
    liveWorkspaceState.status === "ready" &&
    liveWorkspaceState.companyCode === companyCode
  ) {
    return;
  }

  if (liveWorkspaceState.promise) {
    return liveWorkspaceState.promise;
  }

  liveWorkspaceState.companyCode = companyCode;
  liveWorkspaceState.detail = `Loading ${companyCode} tenant workspace...`;
  liveWorkspaceState.status = "loading";

  liveWorkspaceState.promise = (async () => {
    const [productsPayload, bomPayload, securityCasesPayload, reportArtifactsPayload] = await Promise.all([
      serviceRequest<ApiResponse<ApiProductRelease[]>>("/api/products"),
      serviceRequest<ApiResponse<ApiBomDocument[]>>("/api/bom/documents"),
      serviceRequest<ApiResponse<ApiSecurityCase[]>>("/api/security-cases"),
      serviceRequest<ApiResponse<ApiReportArtifact[]>>("/api/report-artifacts"),
    ]);

    hydrateWorkspaceData(
      productsPayload?.data || [],
      bomPayload?.data || [],
      securityCasesPayload?.data || [],
      reportArtifactsPayload?.data || [],
      companyCode,
    );

    liveWorkspaceState.status = "ready";
    liveWorkspaceState.detail = "";
  })()
    .catch((error) => {
      liveWorkspaceState.status = "error";
      liveWorkspaceState.detail =
        error instanceof Error && error.message
          ? error.message
          : "Unable to load tenant workspace data.";
      throw error;
    })
    .finally(() => {
      liveWorkspaceState.promise = null;
    });

  return liveWorkspaceState.promise;
}

function hydrateWorkspaceData(
  products: ApiProductRelease[],
  bomDocuments: ApiBomDocument[],
  securityCases: ApiSecurityCase[],
  reportArtifacts: ApiReportArtifact[],
  companyCode: string,
) {
  const baselineRecords = buildBaselineRecords(bomDocuments);
  const productRecords = buildProductRecords(products, baselineRecords, bomDocuments);
  const caseRecords = buildCaseRecords(
    securityCases,
    reportArtifacts,
    productRecords,
    baselineRecords,
    bomDocuments,
  );
  const reportRecords = buildReportRecords(reportArtifacts, caseRecords);
  const submissionLogs = buildSubmissionLogs(securityCases, reportArtifacts, reportRecords);
  linkProductsToCases(productRecords, caseRecords);
  const uploadGroupings = buildUploadGroupings(productRecords);
  const uploadLists = buildUploadProductLists(productRecords, uploadGroupings);
  const uploadJobs = buildUploadJobs(bomDocuments, productRecords, uploadLists, uploadGroupings);

  replaceArray(PRODUCT_RECORDS, productRecords);
  replaceArray(BASELINE_RECORDS, baselineRecords);
  replaceArray(CASE_RECORDS, caseRecords);
  replaceArray(REPORT_RECORDS, reportRecords);
  replaceArray(EVIDENCE_RECORDS, []);
  replaceArray(SUBMISSION_LOGS, submissionLogs);
  replaceArray(READINESS_SIGNALS, buildReadinessSignals(productRecords, baselineRecords));
  replaceArray(SCAN_EXCEPTIONS, buildScanExceptions(bomDocuments, productRecords, companyCode));
  replaceArray(UPLOAD_GROUPINGS, uploadGroupings);
  replaceArray(UPLOAD_PRODUCT_LISTS, uploadLists);
  replaceArray(UPLOAD_JOBS, uploadJobs);
}

function buildCaseRecords(
  securityCases: ApiSecurityCase[],
  reportArtifacts: ApiReportArtifact[],
  products: ProductRecord[],
  baselines: BaselineRecord[],
  bomDocuments: ApiBomDocument[],
) {
  return securityCases.map((securityCase) => {
    const affectedProductIds = collectAffectedProductIds(securityCase);
    const affectedBaselineIds = collectAffectedBaselineIds(
      affectedProductIds,
      baselines,
      bomDocuments,
    );
    const relatedReports = reportArtifacts.filter(
      (item) => item.securityCaseId === securityCase.id,
    );
    const affectedProducts = products.filter((item) =>
      affectedProductIds.includes(item.id),
    );
    const primaryProduct = affectedProducts[0] || null;
    const nextDue =
      formatDeadlineText(
        securityCase.nextDueAt,
        securityCase.nextStatutoryDeadlineText,
      ) || "No statutory deadline recorded";
    const reportable = isReportableCase(securityCase);
    const userNotification = buildUserNotificationTrack(securityCase, relatedReports);
    const publicAdvisory = buildPublicAdvisoryTrack(securityCase, primaryProduct);
    const legalClocks = buildLegalClocks(securityCase, relatedReports);
    const caseReferences = Array.isArray(securityCase.references)
      ? securityCase.references.flatMap((item) => {
          const referenceText = readString(item, "referenceText");
          const referenceUrl = readString(item, "referenceUrl");
          if (!referenceText) {
            return [];
          }

          return [referenceUrl ? `${referenceText} (${referenceUrl})` : referenceText];
        })
      : [];

    return {
      id: securityCase.id,
      vulnerability: securityCase.vulnerabilityId || securityCase.caseKey,
      severity: mapSeverity(securityCase.severity),
      status: humanizeCaseStatus(securityCase.status),
      reportability: securityCase.reportabilityStatus || (reportable ? "CRA reporting required" : "Assessment in progress"),
      awarenessDate: formatDateTime(securityCase.awarenessAt),
      awarenessLockedAt: formatDeadlineText(
        securityCase.awarenessLockedAt,
        reportable ? null : "Pending CRA awareness lock",
      ),
      triageDate: formatDateTime(securityCase.triageAt),
      nextStatutoryDeadline:
        securityCase.nextStatutoryDeadlineText ||
        legalClocks.find((clock) => clock.state === "active" || clock.state === "pending")?.dueAt ||
        "No statutory clock started yet",
      owner: securityCase.ownerTeam || "PSIRT Manager",
      family: primaryProduct?.family || "Tenant product family",
      caseType: mapCaseType(securityCase.caseType),
      discoverySource: securityCase.discoverySource || "Not recorded yet",
      exploitability: securityCase.exploitabilitySummary || "Not recorded yet",
      customerImpact: securityCase.customerImpactSummary || "Not recorded yet",
      mitigationPlan: securityCase.mitigationPlan || "Not recorded yet",
      workaround: securityCase.workaround || "Not recorded yet",
      communicationStatus: securityCase.communicationStatus || "Communication review pending",
      authorityStatus: securityCase.authorityStatus || "No submission recorded",
      evidenceStatus: securityCase.evidenceStatus || "Evidence review pending",
      nextAction: securityCase.nextAction || "Not recorded yet",
      nextDue,
      affectedProductIds,
      affectedBaselineIds,
      references: compactStrings([
        securityCase.vulnerabilityId
          ? `Internal tracking ID: ${securityCase.vulnerabilityId}`
          : "",
        ...caseReferences,
        securityCase.reportingRoute === "CRA_SRP" ? "CRA Single Reporting Platform" : "",
        securityCase.coordinatingCsirtCode
          ? `Coordinating CSIRT: ${securityCase.coordinatingCsirtCode}`
          : "",
      ]),
      craDecision: {
        classification: mapCraDecisionClassification(securityCase.caseType),
        reportable,
        rationale:
          securityCase.reportabilityStatus ||
          (reportable
            ? "The case is already in the CRA reporting path."
            : "The case is still under PSIRT reportability review."),
        evidence:
          securityCase.awarenessBasis || "Not recorded yet",
        approvedBy:
          securityCase.awarenessConfirmedBy ||
          securityCase.ownerTeam ||
          "PSIRT Manager",
        decidedAt: formatDateTime(securityCase.awarenessConfirmedAt || securityCase.triageAt),
        awarenessLockedAt: formatDeadlineText(
          securityCase.awarenessLockedAt,
          reportable ? null : "Pending CRA awareness lock",
        ),
      },
      legalClocks,
      userNotification,
      publicAdvisory,
      workflowStages: buildWorkflowStages(securityCase, legalClocks, userNotification, publicAdvisory),
      timeline: buildCaseTimeline(securityCase, relatedReports),
    } satisfies CaseRecord;
  }).sort((left, right) => right.awarenessDate.localeCompare(left.awarenessDate));
}

function buildReportRecords(
  reportArtifacts: ApiReportArtifact[],
  caseRecords: CaseRecord[],
) {
  return reportArtifacts.map((artifact) => {
    const linkedCase = caseRecords.find((item) => item.id === artifact.securityCaseId);
    return {
      id: artifact.id,
      caseId: artifact.securityCaseId,
      reportId: artifact.reportId || undefined,
      type: mapReportType(artifact.reportType),
      status: humanizeReportStatus(artifact.status, artifact.submittedAt),
      deadline: formatDeadlineText(artifact.deadlineAt, artifact.deadlineText),
      authorityScope: artifact.authorityScope || defaultAuthorityScopeForReport(artifact.reportType),
      owner: artifact.owner || linkedCase?.owner || "CRA workspace",
      packageReadiness: artifact.packageReadiness || "Draft in progress",
      templateVersion: artifact.templateVersion || undefined,
      submissionMode: artifact.submissionMode || undefined,
      approvedAt: formatDeadlineText(artifact.approvedAt, "Not approved"),
      summary:
        artifact.summary ||
        `${mapReportType(artifact.reportType)} is being prepared for ${linkedCase?.vulnerability || artifact.securityCaseId}.`,
      submittedAt: formatDeadlineText(artifact.submittedAt, "Not submitted"),
      requiredFields: mapRequiredFields(artifact.requiredFields),
      narrativeBlocks: mapNarrativeBlocks(artifact.narrativeBlocks),
      timeline: buildReportTimeline(artifact),
    } satisfies ReportRecord;
  }).sort((left, right) => left.deadline.localeCompare(right.deadline));
}

function buildSubmissionLogs(
  securityCases: ApiSecurityCase[],
  reportArtifacts: ApiReportArtifact[],
  reportRecords: ReportRecord[],
) {
  const entries = new Map<string, SubmissionLog>();

  for (const securityCase of securityCases) {
    for (const item of securityCase.submissionLogs || []) {
      const mapped = mapSubmissionLog(item, reportRecords);
      if (mapped) {
        entries.set(mapped.id, mapped);
      }
    }
  }

  for (const artifact of reportArtifacts) {
    for (const item of artifact.submissionLogs || []) {
      const mapped = mapSubmissionLog(item, reportRecords, artifact.id, artifact.securityCaseId, artifact.reportType);
      if (mapped) {
        entries.set(mapped.id, mapped);
      }
    }

    if (!entriesHasReport(entries, artifact.id)) {
      entries.set(`draft-${artifact.id}`, {
        id: `draft-${artifact.id}`,
        caseId: artifact.securityCaseId,
        reportId: artifact.id,
        artefactType: mapReportType(artifact.reportType),
        destination: artifact.authorityScope || defaultAuthorityScopeForReport(artifact.reportType),
        submittedAt: artifact.submittedAt ? formatDateTime(artifact.submittedAt) : defaultSubmissionPlaceholder(artifact.reportType),
        acknowledgedAt: artifact.submittedAt ? "Pending" : artifact.reportType === "USER_NOTIFICATION_DRAFT" ? "Not applicable" : "Pending",
        receiptId: artifact.submittedAt ? "Pending" : artifact.reportType === "USER_NOTIFICATION_DRAFT" ? "Draft" : "Pending",
        status: humanizeSubmissionStatus(artifact.status, artifact.submittedAt),
        owner: artifact.owner || "CRA workspace",
        notes: artifact.summary || "Submission log will appear here once the filing moves forward.",
      });
    }
  }

  return Array.from(entries.values()).sort((left, right) =>
    right.submittedAt.localeCompare(left.submittedAt),
  );
}

function linkProductsToCases(products: ProductRecord[], cases: CaseRecord[]) {
  const caseIdsByProductId = new Map<string, string[]>();

  for (const item of cases) {
    for (const productId of item.affectedProductIds) {
      const next = caseIdsByProductId.get(productId) || [];
      next.push(item.id);
      caseIdsByProductId.set(productId, next);
    }
  }

  for (const product of products) {
    product.linkedCaseIds = caseIdsByProductId.get(product.id) || [];
  }
}

function buildProductRecords(
  products: ApiProductRelease[],
  baselines: BaselineRecord[],
  bomDocuments: ApiBomDocument[],
) {
  const baselineIdsByProductId = new Map<string, string[]>();

  for (const baseline of baselines) {
    for (const product of products) {
      const linked = baseline.linkedModels.includes(product.model) &&
        baseline.linkedReleases.includes(product.releaseVersion);
      if (!linked) {
        continue;
      }

      const next = baselineIdsByProductId.get(product.id) || [];
      next.push(baseline.id);
      baselineIdsByProductId.set(product.id, next);
    }
  }

  return products.map((product) => {
    const family = product.productFamily?.name || "Tenant product family";
    const owner = product.ownerTeam || product.productFamily?.ownerTeam || "CRA workspace";
    const linkedDocs = bomDocuments.filter(
      (item) => item.productReleaseId === product.id,
    );

    return {
      id: product.id,
      family,
      category: product.productFamily?.category || "Tenant product",
      model: product.model,
      variant: product.variant,
      release: product.releaseVersion,
      supportStatus: normalizeSupportStatus(product.supportStatus),
      region: product.region || "Unspecified region",
      owner,
      customerDeployments: formatDeployments(product),
      exposure: product.exposureSummary || summarizeExposure(linkedDocs),
      evidenceReadiness: formatEvidenceReadiness(product.evidenceReadinessPercent),
      supportStartMonth: product.supportStartMonth || undefined,
      supportEndMonth: product.supportEndMonth || undefined,
      intendedUse: product.intendedUse || undefined,
      customerSegment: product.customerSegment || undefined,
      expectedUseBasis: product.expectedUseBasis || undefined,
      securitySupportType: product.securitySupportType || undefined,
      reportingContactEmail: product.reportingContactEmail || undefined,
      cvdPolicyUrl: product.cvdPolicyUrl || undefined,
      userUpdateBehavior: product.userUpdateBehavior || undefined,
      autoUpdateBehavior: product.autoUpdateBehavior || undefined,
      sbomLinkageId: product.sbomLinkageId || undefined,
      hbomLinkageId: product.hbomLinkageId || undefined,
      linkedBaselineIds: baselineIdsByProductId.get(product.id) || [],
      linkedCaseIds: [],
      notes:
        product.notes ||
        "Tenant-backed product record. Reporting and evidence workflows will connect in the next phase.",
      maintenanceLogs: (product.maintenanceLogs || []).map((item) =>
        mapMaintenanceLog(item, owner),
      ),
      timeline: (product.timelineEvents || []).map((item) => mapTimelineEvent(item)),
    } satisfies ProductRecord;
  });
}

function buildBaselineRecords(bomDocuments: ApiBomDocument[]) {
  return bomDocuments
    .map((document) => {
      const release = document.productRelease;
      const productFamily = release?.productFamily;
      const baseline = asRecord(document.bomBaseline);
      const baselineId = readString(baseline, "id") || document.id;
      const baselineType = document.documentKind;
      const baselineName =
        readString(baseline, "name") ||
        document.fileName ||
        document.originalFileName ||
        buildDefaultBaselineName(document);
      const linkedModel = release?.model ? [release.model] : [];
      const linkedRelease = release?.releaseVersion ? [release.releaseVersion] : [];
      const linkedOwner =
        release?.ownerTeam ||
        productFamily?.ownerTeam ||
        readString(baseline, "ownerTeam") ||
        "CRA workspace";
      const baselineStatus =
        readString(baseline, "status") || humanizeBomStatus(document);
      const mappingQuality =
        readString(baseline, "mappingQuality") ||
        document.scannerSummary ||
        defaultMappingQuality(document);
      const coverage =
        readString(baseline, "coverageSummary") ||
        (release
          ? `${release.model} ${release.releaseVersion}`
          : "Not linked to a product release");

      return {
        id: baselineId,
        name: baselineName,
        type: baselineType,
        family: productFamily?.name || "Tenant product family",
        linkedModels: linkedModel,
        linkedReleases: linkedRelease,
        status: baselineStatus,
        mappingQuality,
        coverage,
        lastUpload: formatDateTime(
          readString(baseline, "lastUploadAt") || document.uploadedAt || document.createdAt,
        ),
        lastScan: formatDateTime(
          readString(baseline, "lastScanAt") || document.lastScannedAt,
        ),
        owner: linkedOwner,
        components: buildBaselineComponents(document, baseline),
        exceptions: buildBaselineExceptions(document, baseline),
        notes:
          document.notes ||
          readString(baseline, "notes") ||
          "Tenant-backed BOM record.",
        scanLogs: buildScanLogs(document, baseline),
      } satisfies BaselineRecord;
    })
    .sort((left, right) => right.lastUpload.localeCompare(left.lastUpload));
}

function buildReadinessSignals(
  products: ProductRecord[],
  baselines: BaselineRecord[],
) {
  const releasesWithCoverage = products.filter((item) => item.linkedBaselineIds.length).length;
  const evidenceGapCount = products.filter((item) => {
    const score = parsePercent(item.evidenceReadiness);
    return score < 85;
  }).length;
  const missingCoverageCount = products.filter(
    (item) => item.linkedBaselineIds.length === 0,
  ).length;

  return [
    {
      label: "Tenant workspace linked",
      value: products.length ? `${products.length} releases` : "0 releases",
      detail: "Products shown here are loaded from the tenant database through the CRA backend.",
      tone: products.length ? "green" : "amber",
    },
    {
      label: "BOM linkage",
      value: `${releasesWithCoverage} / ${products.length} releases`,
      detail: "Count of product releases already linked to at least one SBOM or HBOM record.",
      tone: missingCoverageCount ? "amber" : "green",
    },
    {
      label: "Evidence readiness",
      value: evidenceGapCount ? `${evidenceGapCount} products need follow-up` : "Portfolio ready",
      detail: "Calculated from the tenant product evidence readiness score.",
      tone: evidenceGapCount ? "amber" : "green",
    },
    {
      label: "Live BOM library",
      value: baselines.length ? `${baselines.length} active records` : "No BOM records yet",
      detail: "Baseline-style records are derived from the tenant's uploaded SBOM and HBOM documents.",
      tone: baselines.length ? "teal" : "navy",
    },
  ] satisfies ReadinessSignal[];
}

function collectAffectedProductIds(securityCase: ApiSecurityCase) {
  const ids = new Set<string>();

  for (const entry of securityCase.productLinks || []) {
    const record = asRecord(entry);
    const directId = readString(record, "productReleaseId");
    const nestedRelease = asRecord(record?.productRelease);
    const nestedId = readString(nestedRelease, "id");

    if (directId) {
      ids.add(directId);
    }
    if (nestedId) {
      ids.add(nestedId);
    }
  }

  return Array.from(ids);
}

function collectAffectedBaselineIds(
  productIds: string[],
  baselines: BaselineRecord[],
  bomDocuments: ApiBomDocument[],
) {
  const ids = new Set<string>();

  for (const document of bomDocuments) {
    if (!document.productReleaseId || !productIds.includes(document.productReleaseId)) {
      continue;
    }

    const baseline = asRecord(document.bomBaseline);
    const baselineId = readString(baseline, "id") || document.id;
    if (baselineId && baselines.some((item) => item.id === baselineId)) {
      ids.add(baselineId);
    }
  }

  return Array.from(ids);
}

function buildLegalClocks(
  securityCase: ApiSecurityCase,
  reportArtifacts: ApiReportArtifact[],
) {
  const explicitClocks = (securityCase.reportingClocks || [])
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => {
      const clockType = readString(item, "clockType");
      const fallbackReport = reportArtifacts.find(
        (artifact) => artifact.reportType === clockType,
      );
      return {
        id: readString(item, "id") || `clock-${clockType.toLowerCase()}`,
        label: mapClockType(clockType),
        state: mapWorkflowState(readString(item, "state"), isReportableCase(securityCase)),
        owner: readString(item, "owner") || securityCase.ownerTeam || "PSIRT Manager",
        dueAt: formatDeadlineText(readString(item, "dueAt"), readString(item, "dueText")),
        completedAt: formatDeadlineText(readString(item, "completedAt"), "Not started"),
        detail: readString(item, "detail") || fallbackReport?.summary || "Clock detail not recorded.",
      } satisfies LegalClock;
    });

  if (explicitClocks.length) {
    return explicitClocks;
  }

  return [
    {
      id: `${securityCase.id}-clk-24h`,
      label: "24h Early Warning",
      state: isReportableCase(securityCase) ? "active" : "not_needed",
      owner: securityCase.ownerTeam || "PSIRT Manager",
      dueAt: formatDeadlineText(securityCase.awarenessAt, "No 24h clock started"),
      completedAt: "Not submitted",
      detail: "Live security case is missing an explicit 24-hour clock record.",
    },
    {
      id: `${securityCase.id}-clk-72h`,
      label: "72h Notification",
      state: isReportableCase(securityCase) ? "active" : "not_needed",
      owner: securityCase.ownerTeam || "PSIRT Manager",
      dueAt: securityCase.nextStatutoryDeadlineText || "No 72h clock started",
      completedAt: "Not submitted",
      detail: "Live security case is missing an explicit 72-hour clock record.",
    },
    {
      id: `${securityCase.id}-clk-final`,
      label: "Final Report",
      state: securityCase.fixAvailableAt || securityCase.incidentNotificationSubmittedAt ? "pending" : "not_needed",
      owner: securityCase.ownerTeam || "PSIRT Manager",
      dueAt: "Awaiting final-report trigger",
      completedAt: "Not started",
      detail: "Final-report clock will start once the legal trigger is armed.",
    },
  ] satisfies LegalClock[];
}

function buildUserNotificationTrack(
  securityCase: ApiSecurityCase,
  reportArtifacts: ApiReportArtifact[],
) {
  const userNotice = reportArtifacts.find(
    (item) => item.reportType === "USER_NOTIFICATION_DRAFT",
  );
  const status = String(securityCase.communicationStatus || "").trim();
  return {
    state: userNotice?.submittedAt
      ? "done"
      : status.toLowerCase().includes("no") && status.toLowerCase().includes("not")
        ? "not_needed"
        : status
          ? "active"
          : "pending",
    owner: userNotice?.owner || securityCase.ownerTeam || "Customer Success Operations",
    target: "Affected users and operators",
    channel: "Customer advisory / direct outreach",
    dueAt: userNotice?.deadlineText || userNotice?.deadlineAt
      ? formatDeadlineText(userNotice?.deadlineAt || null, userNotice?.deadlineText)
      : "After reportability and customer wording review",
    completedAt: userNotice?.submittedAt ? formatDateTime(userNotice.submittedAt) : "Not started",
    approvedBy: "Product Security + Compliance",
    detail:
      status ||
      userNotice?.summary ||
      "Customer-facing notice is not yet staged for this case.",
  } satisfies UserNotificationTrack;
}

function buildPublicAdvisoryTrack(
  securityCase: ApiSecurityCase,
  product: ProductRecord | null,
) {
  return {
    state: securityCase.fixAvailableAt ? "active" : "pending",
    owner: securityCase.ownerTeam || "Product Security Team",
    audience: product ? `${product.family} customers and partners` : "Affected customers and partners",
    channel: "Security advisory portal",
    targetRelease: securityCase.fixAvailableAt ? "Pending product-release publication" : "Awaiting validated fix",
    publishedAt: "Not published",
    rolloutStatus: securityCase.fixAvailableAt
      ? "Fix available, advisory wording still pending"
      : "Waiting for validated mitigation or fix",
    detail:
      securityCase.authorityStatus ||
      "Public advisory will follow the validated remediation and customer-communication plan.",
  } satisfies PublicAdvisoryTrack;
}

function buildWorkflowStages(
  securityCase: ApiSecurityCase,
  legalClocks: LegalClock[],
  userNotification: UserNotificationTrack,
  publicAdvisory: PublicAdvisoryTrack,
) {
  return [
    {
      id: `${securityCase.id}-aware-lock`,
      label: "Awareness locked",
      state: securityCase.awarenessLockedAt ? "done" : isReportableCase(securityCase) ? "active" : "pending",
      owner: securityCase.awarenessConfirmedBy || securityCase.ownerTeam || "PSIRT Manager",
      detail: securityCase.awarenessBasis || "Awareness decision note is still being refined.",
      due: formatDeadlineText(securityCase.awarenessLockedAt, securityCase.nextStatutoryDeadlineText || "Pending awareness lock"),
      completedAt: securityCase.awarenessLockedAt ? formatDateTime(securityCase.awarenessLockedAt) : undefined,
      evidence: "Awareness decision note",
    },
    ...legalClocks.map((clock) => ({
      id: clock.id,
      label: clock.label,
      state: clock.state,
      owner: clock.owner,
      detail: clock.detail,
      due: clock.dueAt,
      completedAt: clock.completedAt === "Not started" || clock.completedAt === "Not submitted" ? undefined : clock.completedAt,
      evidence: `${clock.label} package`,
    })),
    {
      id: `${securityCase.id}-user-notice`,
      label: "Affected users informed",
      state: userNotification.state,
      owner: userNotification.owner,
      detail: userNotification.detail,
      due: userNotification.dueAt,
      completedAt: userNotification.completedAt === "Not started" ? undefined : userNotification.completedAt,
      evidence: "Customer notice record",
    },
    {
      id: `${securityCase.id}-public-advisory`,
      label: "Public advisory published",
      state: publicAdvisory.state,
      owner: publicAdvisory.owner,
      detail: publicAdvisory.detail,
      due: publicAdvisory.rolloutStatus,
      completedAt: publicAdvisory.publishedAt === "Not published" ? undefined : publicAdvisory.publishedAt,
      evidence: "Security advisory note",
    },
  ] satisfies CaseWorkflowStage[];
}

function buildCaseTimeline(
  securityCase: ApiSecurityCase,
  relatedReports: ApiReportArtifact[],
) {
  const items = [
    securityCase.awarenessAt
      ? {
          at: formatDateTime(securityCase.awarenessAt),
          title: "Case awareness recorded",
          detail:
            securityCase.awarenessBasis ||
            "The tenant case entered PSIRT awareness tracking.",
          tone: "amber" as Tone,
        }
      : null,
    securityCase.triageAt
      ? {
          at: formatDateTime(securityCase.triageAt),
          title: "PSIRT triage started",
          detail: securityCase.nextAction || "Case triage is in progress.",
          tone: "navy" as Tone,
        }
      : null,
    ...relatedReports
      .filter((item) => item.submittedAt)
      .map((item) => ({
        at: formatDateTime(item.submittedAt),
        title: `${mapReportType(item.reportType)} submitted`,
        detail:
          item.summary ||
          `${mapReportType(item.reportType)} was submitted through the CRA reporting path.`,
        tone: "green" as Tone,
      })),
  ].filter((item): item is TimelineEvent => Boolean(item));

  return items.length
    ? items
    : [
        {
          at: "Not recorded",
          title: "Case opened",
          detail: "Live tenant case is available but timeline events have not been captured yet.",
          tone: "navy",
        },
      ];
}

function buildReportTimeline(artifact: ApiReportArtifact) {
  const items = [
    {
      at: artifact.approvedAt ? formatDateTime(artifact.approvedAt) : "Not approved yet",
      title: artifact.approvedAt ? "PSIRT review approved" : "PSIRT review pending",
      detail:
        artifact.approvedAt
          ? artifact.summary ||
            `${mapReportType(artifact.reportType)} is ready for compliance filing.`
          : artifact.summary ||
            `${mapReportType(artifact.reportType)} has been generated and is waiting for PSIRT review.`,
      tone: artifact.approvedAt ? "teal" : "navy",
    },
  ];

  if (artifact.submittedAt) {
    items.push({
      at: formatDateTime(artifact.submittedAt),
      title: `${mapReportType(artifact.reportType)} submitted`,
      detail: "Submission record has been retained for this report artifact.",
      tone: "green",
    });
  }

  return items satisfies TimelineEvent[];
}

function mapSubmissionLog(
  value: Record<string, unknown>,
  reportRecords: ReportRecord[],
  fallbackReportArtifactId?: string,
  fallbackCaseId?: string,
  fallbackArtefactType?: ApiReportArtifact["reportType"],
) {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const reportArtifactId =
    readString(record, "reportArtifactId") || fallbackReportArtifactId || "";
  const linkedReport = reportRecords.find((item) => item.id === reportArtifactId);
  const artefactType = linkedReport?.type ||
    mapReportType(
      (readString(record, "artefactType") as ApiReportArtifact["reportType"]) ||
        fallbackArtefactType ||
        "NOTIFICATION_72H",
    );

  return {
    id: readString(record, "id") || `sub-${reportArtifactId || readString(record, "securityCaseId")}`,
    caseId: readString(record, "securityCaseId") || fallbackCaseId || "",
    reportId: reportArtifactId || linkedReport?.id || "",
    artefactType,
    destination:
      readString(record, "destination") ||
      linkedReport?.authorityScope ||
      defaultAuthorityScopeForReport(fallbackArtefactType || "NOTIFICATION_72H"),
    submittedAt: formatDeadlineText(readString(record, "submittedAt"), "Not submitted"),
    acknowledgedAt: formatDeadlineText(
      readString(record, "acknowledgedAt"),
      readString(record, "status").toUpperCase() === "SUBMITTED" ? "Pending" : "Not applicable",
    ),
    receiptId: readString(record, "receiptId") || "Pending",
    status: humanizeSubmissionStatus(
      readString(record, "status"),
      readString(record, "submittedAt"),
      readString(record, "acknowledgedAt"),
    ),
    owner: readString(record, "owner") || linkedReport?.owner || "CRA workspace",
    notes:
      readString(record, "notes") ||
      readString(record, "responseSummary") ||
      "Submission receipt details are not recorded yet.",
  } satisfies SubmissionLog;
}

function entriesHasReport(entries: Map<string, SubmissionLog>, reportId: string) {
  return Array.from(entries.values()).some((item) => item.reportId === reportId);
}

function mapRequiredFields(
  requiredFields: ApiReportArtifact["requiredFields"],
) {
  const items = (requiredFields || [])
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }

      const record = asRecord(item);
      if (!record) {
        return "";
      }

      const label = readString(record, "label");
      const required = record.required === false ? "Optional" : "Required";
      return label ? `${label}${required === "Required" ? "" : " (Optional)"}` : "";
    })
    .filter(Boolean);

  return items.length ? items : ["Required fields will appear once the report template is materialized."];
}

function mapNarrativeBlocks(
  narrativeBlocks: ApiReportArtifact["narrativeBlocks"],
) {
  const items = (narrativeBlocks || [])
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }

      const record = asRecord(item);
      if (!record) {
        return "";
      }

      const title = readString(record, "title");
      const body = readString(record, "body");
      return [title, body].filter(Boolean).join(": ");
    })
    .filter(Boolean);

  return items.length ? items : ["Narrative guidance will appear once the report template is prepared."];
}

function buildScanExceptions(
  bomDocuments: ApiBomDocument[],
  products: ProductRecord[],
  companyCode: string,
) {
  const items = bomDocuments
    .filter((document) => {
      const status = `${document.uploadStatus} ${document.scannerStatus || ""} ${document.scannerSummary || ""}`.toLowerCase();
      return (
        status.includes("pending") ||
        status.includes("failed") ||
        status.includes("error") ||
        status.includes("review") ||
        !document.productReleaseId
      );
    })
    .slice(0, 3)
    .map((document) => {
      const linkedProduct = products.find((item) => item.id === document.productReleaseId);
      const title = linkedProduct
        ? `${linkedProduct.model} ${document.documentKind} attention`
        : `${document.documentKind} tenant intake attention`;

      return {
        title,
        summary:
          document.scannerSummary ||
          (document.uploadStatus === "PENDING_UPLOAD"
            ? "Upload has not been completed yet."
            : "This BOM still needs validation or linkage review."),
        owner: linkedProduct?.owner || "CRA workspace",
        nextAction: nextBomAction(document),
        tone: toneFromBomDocument(document),
      } satisfies ScanException;
    });

  if (items.length) {
    return items;
  }

  return [
    {
      title: `${companyCode} tenant scan watch`,
      summary: "No blocking BOM exception is currently visible in the tenant workspace.",
      owner: "CRA workspace",
      nextAction: "Continue maintaining product releases and upload BOM coverage as new versions are released.",
      tone: "green",
    },
  ] satisfies ScanException[];
}

function buildUploadGroupings(products: ProductRecord[]) {
  const groups = new Map<string, UploadGrouping>();

  for (const product of products) {
    const key = slugify(product.family || "tenant-products");
    const existing = groups.get(key);
    if (existing) {
      if (!existing.models.includes(product.model)) {
        existing.models.push(product.model);
      }
      if (!existing.releases.includes(product.release)) {
        existing.releases.push(product.release);
      }
      continue;
    }

    groups.set(key, {
      id: `grp-${key}`,
      family: product.family,
      category: product.category,
      models: [product.model],
      releases: [product.release],
      owner: product.owner,
      note: "Derived from the tenant product portfolio for BOM intake scope.",
    });
  }

  return Array.from(groups.values()).sort((left, right) =>
    left.family.localeCompare(right.family),
  );
}

function buildUploadProductLists(
  products: ProductRecord[],
  groupings: UploadGrouping[],
) {
  const lists = new Map<string, UploadProductList>();

  for (const product of products) {
    const key = slugify(product.family || "tenant-products");
    const grouping = groupings.find((item) => item.id === `grp-${key}`);
    const existing = lists.get(key);
    if (existing) {
      existing.productIds.push(product.id);
      if (grouping && !existing.groupingIds.includes(grouping.id)) {
        existing.groupingIds.push(grouping.id);
      }
      continue;
    }

    lists.set(key, {
      id: `upl-${key}`,
      label: `${product.family} active portfolio`,
      owner: product.owner,
      productIds: [product.id],
      groupingIds: grouping ? [grouping.id] : [],
      summary: "Tenant-backed upload scope derived from the current product portfolio.",
    });
  }

  return Array.from(lists.values()).sort((left, right) =>
    left.label.localeCompare(right.label),
  );
}

function buildUploadJobs(
  bomDocuments: ApiBomDocument[],
  products: ProductRecord[],
  uploadLists: UploadProductList[],
  groupings: UploadGrouping[],
) {
  return bomDocuments.map((document) => {
    const product = products.find((item) => item.id === document.productReleaseId) || null;
    const familyKey = slugify(product?.family || "tenant-products");
    const uploadList =
      uploadLists.find((item) => item.id === `upl-${familyKey}`) || uploadLists[0] || null;
    const grouping =
      groupings.find((item) => item.id === `grp-${familyKey}`) || groupings[0] || null;

    return {
      id: `job-${document.id}`,
      fileName:
        document.fileName ||
        document.originalFileName ||
        buildDefaultBaselineName(document),
      type: document.documentKind,
      productListId: uploadList?.id || "",
      groupingId: grouping?.id || "",
      status: humanizeBomStatus(document),
      uploadedAt: formatDateTime(document.uploadedAt || document.createdAt),
      owner: product?.owner || "CRA workspace",
      summary:
        document.notes ||
        document.scannerSummary ||
        "Tenant-backed BOM ingestion record.",
    } satisfies UploadJob;
  });
}

function buildScanLogs(
  document: ApiBomDocument,
  baseline: Record<string, unknown> | null,
) {
  const explicitScanLogs = readArray(baseline, "scanLogs")
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => ({
      at: formatDateTime(
        readString(item, "requestedAt") ||
          readString(item, "completedAt") ||
          readString(item, "eventAt"),
      ),
      status:
        readString(item, "status") ||
        readString(item, "resultSummary") ||
        "Scan event",
      summary:
        readString(item, "summary") ||
        readString(item, "resultSummary") ||
        "Tenant scan event recorded.",
      tone: toneFromStatus(readString(item, "status")),
    }));

  if (explicitScanLogs.length) {
    return explicitScanLogs;
  }

  const inlineScanRuns = (document.scanRuns || []).map((item) => asRecord(item)).filter(Boolean);
  if (inlineScanRuns.length) {
    return inlineScanRuns.map((item) => ({
      at: formatDateTime(
        readString(item, "requestedAt") ||
          readString(item, "completedAt") ||
          readString(item, "createdAt"),
      ),
      status: readString(item, "status") || "Scan run",
      summary:
        readString(item, "resultSummary") ||
        readString(item, "summary") ||
        "Tenant scan run recorded.",
      tone: toneFromStatus(readString(item, "status")),
    }));
  }

  if (document.lastScannedAt || document.uploadedAt) {
    return [
      {
        at: formatDateTime(document.lastScannedAt || document.uploadedAt),
        status: document.scannerStatus || document.uploadStatus,
        summary:
          document.scannerSummary ||
          "Latest upload or scan event recorded on this tenant BOM document.",
        tone: toneFromBomDocument(document),
      },
    ];
  }

  return [];
}

function buildBaselineComponents(
  document: ApiBomDocument,
  baseline: Record<string, unknown> | null,
) {
  const components = readArray(baseline, "components")
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => {
      const name = readString(item, "componentName");
      const version = readString(item, "componentVersion");
      return [name, version].filter(Boolean).join(" ");
    })
    .filter(Boolean);

  if (components.length) {
    return components;
  }

  const format = document.documentFormat || "structured BOM";
  const fileName = document.fileName || document.originalFileName;
  return [fileName ? `${format} source: ${fileName}` : `${format} source`];
}

function buildBaselineExceptions(
  document: ApiBomDocument,
  baseline: Record<string, unknown> | null,
) {
  const explicitExceptions = readArray(baseline, "exceptions")
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => readString(item, "summary") || readString(item, "status"))
    .filter(Boolean);

  if (explicitExceptions.length) {
    return explicitExceptions;
  }

  const exceptionSummary = [
    document.uploadStatus === "PENDING_UPLOAD"
      ? "Upload is still pending completion."
      : "",
    document.scannerStatus && !document.scannerStatus.toLowerCase().includes("clean")
      ? document.scannerSummary || humanizeValue(document.scannerStatus)
      : "",
    !document.productReleaseId
      ? "Document is not linked to a product release yet."
      : "",
  ].filter(Boolean);

  return exceptionSummary.length ? exceptionSummary : ["No open exception recorded."];
}

function mapMaintenanceLog(
  item: NonNullable<ApiProductRelease["maintenanceLogs"]>[number],
  fallbackOwner: string,
) {
  return {
    at: formatDateTime(item.loggedAt),
    title: item.title,
    detail: item.detail,
    owner: item.owner || fallbackOwner,
    logType: mapMaintenanceLogType(item.logType),
    tone: toneFromStatus(item.tone),
  } satisfies ProductMaintenanceLog;
}

function mapTimelineEvent(
  item: NonNullable<ApiProductRelease["timelineEvents"]>[number],
) {
  return {
    at: formatDateTime(item.eventAt),
    title: item.title,
    detail: item.detail,
    tone: toneFromStatus(item.tone),
  } satisfies TimelineEvent;
}

function resolveWorkspaceCompanyCode(session: ServiceSessionContext) {
  const effectiveCompanyCode = String(
    session.tenantAccess?.effectiveCompanyCode || "",
  )
    .trim()
    .toUpperCase();

  if (effectiveCompanyCode) {
    return effectiveCompanyCode;
  }

  return String(session.user.companyCode || "").trim().toUpperCase();
}

function summarizeExposure(documents: ApiBomDocument[]) {
  if (!documents.length) {
    return "No BOM coverage is linked to this release yet.";
  }

  const pendingCount = documents.filter(
    (item) => item.uploadStatus === "PENDING_UPLOAD",
  ).length;
  if (pendingCount) {
    return `${pendingCount} BOM uploads are still pending completion or validation.`;
  }

  const scanAttentionCount = documents.filter((item) => {
    const status = `${item.scannerStatus || ""} ${item.scannerSummary || ""}`.toLowerCase();
    return status.includes("review") || status.includes("error") || status.includes("fail");
  }).length;

  if (scanAttentionCount) {
    return `${scanAttentionCount} BOM records still need scan follow-up.`;
  }

  return "Tenant release has active BOM coverage.";
}

function formatDeployments(product: ApiProductRelease) {
  if (product.customerDeploymentsText) {
    return product.customerDeploymentsText;
  }

  if (typeof product.customerDeploymentsCount === "number") {
    if (product.customerDeploymentsCount === 0) {
      return "No deployment count recorded";
    }

    return `${product.customerDeploymentsCount} tracked deployments`;
  }

  return "Deployment scope not recorded";
}

function formatEvidenceReadiness(value: number | null) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `${value}% ready`;
  }

  return "Readiness not scored";
}

function buildDefaultBaselineName(document: ApiBomDocument) {
  const release = document.productRelease;
  if (!release) {
    return `${document.documentKind} tenant record`;
  }

  return `${release.model} ${release.releaseVersion} ${document.documentKind}`;
}

function humanizeBomStatus(document: ApiBomDocument) {
  if (document.uploadStatus === "PENDING_UPLOAD") {
    return "Upload pending";
  }

  if (document.scannerStatus) {
    return humanizeValue(document.scannerStatus);
  }

  if (document.uploadStatus === "FAILED") {
    return "Upload failed";
  }

  return "Active baseline";
}

function defaultMappingQuality(document: ApiBomDocument) {
  if (document.scannerSummary) {
    return document.scannerSummary;
  }

  if (document.uploadStatus === "PENDING_UPLOAD") {
    return "Awaiting upload completion";
  }

  return "Published from tenant BOM record";
}

function nextBomAction(document: ApiBomDocument) {
  if (document.uploadStatus === "PENDING_UPLOAD") {
    return "Complete the upload and confirm checksum validation.";
  }

  if (!document.productReleaseId) {
    return "Link the BOM document to the correct product release.";
  }

  if (document.scannerStatus && document.scannerStatus.toLowerCase().includes("fail")) {
    return "Review the scan failure and reopen normalization for this BOM.";
  }

  if (document.scannerStatus && document.scannerStatus.toLowerCase().includes("review")) {
    return "Resolve the scan review notes and rescan this BOM.";
  }

  return "Keep BOM coverage current for the next product release.";
}

function normalizeSupportStatus(value: string) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return "Active support";
  }

  if (normalized.toLowerCase() === "active") {
    return "Active support";
  }

  return normalized;
}

function toneFromBomDocument(document: ApiBomDocument): Tone {
  const status = `${document.uploadStatus} ${document.scannerStatus || ""} ${document.scannerSummary || ""}`;
  return toneFromStatus(status);
}

function toneFromStatus(value: string | null | undefined): Tone {
  const normalized = String(value || "").trim().toLowerCase();

  if (
    normalized.includes("critical") ||
    normalized.includes("error") ||
    normalized.includes("fail")
  ) {
    return "rose";
  }

  if (
    normalized.includes("pending") ||
    normalized.includes("review") ||
    normalized.includes("await")
  ) {
    return "amber";
  }

  if (
    normalized.includes("active") ||
    normalized.includes("uploaded") ||
    normalized.includes("clean") ||
    normalized.includes("ready") ||
    normalized.includes("published")
  ) {
    return "green";
  }

  if (normalized.includes("baseline") || normalized.includes("linked")) {
    return "teal";
  }

  return "navy";
}

function mapWorkflowState(value: string, reportable: boolean) {
  const normalized = String(value || "").trim().toUpperCase();

  switch (normalized) {
    case "DONE":
      return "done";
    case "PENDING":
      return "pending";
    case "NOT_NEEDED":
      return "not_needed";
    case "ACTIVE":
      return "active";
    default:
      return reportable ? "active" : "not_needed";
  }
}

function mapSeverity(value: ApiSecurityCase["severity"]): CaseRecord["severity"] {
  switch (value) {
    case "CRITICAL":
      return "Critical";
    case "HIGH":
      return "High";
    case "MEDIUM":
    default:
      return "Medium";
  }
}

function mapCaseType(value: ApiSecurityCase["caseType"]): CaseRecord["caseType"] {
  switch (value) {
    case "ACTIVELY_EXPLOITED_VULNERABILITY":
      return "Actively exploited vulnerability";
    case "SEVERE_INCIDENT":
      return "Severe incident";
    case "OTHER_VULNERABILITY":
    default:
      return "Other vulnerability";
  }
}

function mapCraDecisionClassification(value: ApiSecurityCase["caseType"]) {
  switch (value) {
    case "ACTIVELY_EXPLOITED_VULNERABILITY":
      return "Actively exploited vulnerability";
    case "SEVERE_INCIDENT":
      return "Severe incident";
    case "OTHER_VULNERABILITY":
    default:
      return "Not reportable vulnerability";
  }
}

function isReportableCase(securityCase: ApiSecurityCase) {
  if (securityCase.caseType !== "OTHER_VULNERABILITY") {
    return true;
  }

  return String(securityCase.reportabilityStatus || "")
    .trim()
    .toLowerCase()
    .includes("required");
}

function mapClockType(value: string): LegalClock["label"] {
  switch (String(value || "").trim().toUpperCase()) {
    case "EARLY_WARNING_24H":
      return "24h Early Warning";
    case "NOTIFICATION_72H":
      return "72h Notification";
    case "FINAL_REPORT":
      return "Final Report";
    default:
      return "72h Notification";
  }
}

function mapReportType(value: ApiReportArtifact["reportType"]): ReportRecord["type"] {
  switch (value) {
    case "EARLY_WARNING_24H":
      return "24h Early Warning";
    case "NOTIFICATION_72H":
      return "72h Notification";
    case "FINAL_REPORT":
      return "Final Report";
    case "USER_NOTIFICATION_DRAFT":
    default:
      return "User Notification Draft";
  }
}

function humanizeCaseStatus(value: string) {
  const normalized = String(value || "").trim().toUpperCase();

  switch (normalized) {
    case "REPORTABLE":
      return "Action required";
    case "EARLY_WARNING_SUBMITTED":
      return "24h submitted";
    case "NOTIFICATION_SUBMITTED":
      return "72h submitted";
    case "FINAL_REPORT_SUBMITTED":
      return "Final report submitted";
    case "TRIAGE_IN_PROGRESS":
      return "Review mitigation";
    default:
      return humanizeValue(value);
  }
}

function humanizeReportStatus(value: string, submittedAt: string | null) {
  if (submittedAt) {
    return "Submitted";
  }

  const normalized = String(value || "").trim().toUpperCase();
  switch (normalized) {
    case "DRAFT":
      return "Needs PSIRT review";
    case "APPROVED":
      return "Ready for compliance";
    case "SUBMITTED":
      return "Submitted";
    default:
      return humanizeValue(value) || "Needs PSIRT review";
  }
}

function humanizeSubmissionStatus(
  value: string,
  submittedAt?: string | null,
  acknowledgedAt?: string | null,
) {
  if (acknowledgedAt) {
    return "Acknowledged";
  }

  if (submittedAt) {
    return "Submitted";
  }

  const normalized = String(value || "").trim().toUpperCase();
  switch (normalized) {
    case "SUBMITTED":
      return "Submitted";
    case "DRAFT":
    case "DRAFT_ONLY":
      return "Draft only";
    default:
      return humanizeValue(value) || "Draft only";
  }
}

function defaultAuthorityScopeForReport(reportType: ApiReportArtifact["reportType"]) {
  return reportType === "USER_NOTIFICATION_DRAFT"
    ? "Affected users only"
    : "CRA SRP -> designated CSIRT";
}

function defaultSubmissionPlaceholder(reportType: ApiReportArtifact["reportType"]) {
  return reportType === "USER_NOTIFICATION_DRAFT" ? "Not sent" : "Not submitted";
}

function formatDeadlineText(value: string | null | undefined, fallback: string | null | undefined) {
  if (value) {
    return formatDateTime(value);
  }

  const normalizedFallback = String(fallback || "").trim();
  return normalizedFallback || "Not recorded";
}

function compactStrings(values: Array<string | null | undefined>) {
  return values.map((item) => String(item || "").trim()).filter(Boolean);
}

function mapMaintenanceLogType(value: string) {
  const normalized = String(value || "").trim().toUpperCase();

  switch (normalized) {
    case "SCAN":
      return "Scan";
    case "TRIAGE":
      return "Triage";
    case "MITIGATION":
      return "Mitigation";
    case "SUBMISSION":
      return "Submission";
    case "CUSTOMER_NOTICE":
      return "Customer notice";
    case "ADVISORY":
      return "Advisory";
    default:
      return "Triage";
  }
}

function parsePercent(value: string) {
  const match = String(value || "").match(/(\d{1,3})%/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Not recorded";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value).replace("T", " ").slice(0, 16);
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function humanizeValue(value: string | null | undefined) {
  return String(value || "")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

function slugify(value: string) {
  return String(value || "tenant-products")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "tenant-products";
}

function replaceArray<T>(target: T[], next: T[]) {
  target.splice(0, target.length, ...next);
}

function asRecord(value: unknown) {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function readString(record: Record<string, unknown> | null, key: string) {
  if (!record) {
    return "";
  }

  const value = record[key];
  return typeof value === "string" ? value : "";
}

function readArray(record: Record<string, unknown> | null, key: string) {
  if (!record) {
    return [] as unknown[];
  }

  const value = record[key];
  return Array.isArray(value) ? value : [];
}
