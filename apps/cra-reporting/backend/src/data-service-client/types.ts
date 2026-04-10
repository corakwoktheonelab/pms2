export type DataServiceResponse<T> = {
  success: boolean;
  data: T;
};

export type DataServiceTenant = {
  id: string;
  companyCode: string;
  name: string;
  status: string;
};

export type DataServiceProductRelease = {
  id: string;
  tenantId: string;
  productFamilyId: string;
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
  };
  maintenanceLogs?: Array<Record<string, unknown>>;
  timelineEvents?: Array<Record<string, unknown>>;
};

export type CreateProductReleasePayload = {
  familyName: string;
  familyCode?: string;
  category: string;
  model: string;
  variant: string;
  releaseVersion: string;
  supportStatus?: string;
  region?: string;
  ownerTeam?: string;
  customerDeploymentsCount?: number;
  customerDeploymentsText?: string;
  exposureSummary?: string;
  evidenceReadinessPercent?: number;
  notes?: string;
  supportStartMonth?: string;
  supportEndMonth?: string;
  intendedUse?: string;
  customerSegment?: string;
  expectedUseBasis?: string;
  securitySupportType?: string;
  reportingContactEmail?: string;
  cvdPolicyUrl?: string;
  userUpdateBehavior?: string;
  autoUpdateBehavior?: string;
  sbomLinkageId?: string;
  hbomLinkageId?: string;
};

export type DataServiceCraTeamMember = {
  id: string;
  tenantId: string;
  loginId: string | null;
  userEmail: string;
  displayName: string | null;
  craRole: 'PRODUCT_LINE_MANAGER' | 'PSIRT_MANAGER' | 'COMPLIANCE_MANAGER';
  status: string;
  notes: string | null;
};

export type DataServiceBomDocument = {
  id: string;
  tenantId: string;
  productReleaseId: string | null;
  bomBaselineId: string | null;
  documentKind: 'SBOM' | 'HBOM';
  storageKind: 'INLINE_JSON' | 'INLINE_TEXT' | 'EXTERNAL_URL' | 'OBJECT_STORAGE';
  fileName: string | null;
  originalFileName: string | null;
  contentType: string | null;
  mimeType: string | null;
  documentFormat: string | null;
  rawJson: Record<string, unknown> | null;
  rawText: string | null;
  sourceUrl: string | null;
  storageProvider: string | null;
  fileAssetId: string | null;
  uploadSessionId: string | null;
  bucketName: string | null;
  objectKey: string | null;
  etag: string | null;
  uploadStatus: 'PENDING_UPLOAD' | 'UPLOADED' | 'FAILED';
  uploadedAt: string | null;
  checksumSha256: string | null;
  sizeBytes: number | null;
  externalReference: string | null;
  scannerStatus: string | null;
  scannerSummary: string | null;
  lastScannedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  productRelease?: DataServiceProductRelease | null;
  bomBaseline?: Record<string, unknown> | null;
  scanRuns?: Array<Record<string, unknown>>;
  productLinks?: DataServiceBomDocumentProductLink[];
  versions?: DataServiceBomDocumentVersion[];
};

export type DataServiceBomDocumentVersion = {
  id: string;
  bomDocumentId: string;
  versionOrder: number;
  versionLabel: string | null;
  fileAssetId: string | null;
  objectKey: string | null;
  checksumSha256: string | null;
  uploadedAt: string | null;
};

export type DataServiceBomDocumentProductLink = {
  id: string;
  bomDocumentId: string;
  productReleaseId: string;
  linkageRole: string | null;
  linkageSource: string | null;
  linkageStatus: string;
  linkedByUserId: string | null;
  linkedAt: string;
  unlinkedAt: string | null;
  notes: string | null;
  productRelease?: DataServiceProductRelease;
};

export type CreateBomDocumentPayload = {
  documentKind: 'SBOM' | 'HBOM';
  storageKind: 'INLINE_JSON' | 'INLINE_TEXT' | 'EXTERNAL_URL' | 'OBJECT_STORAGE';
  fileName?: string;
  bomNumber?: string;
  logicalBomKey?: string;
  versionLabel?: string;
  contentType?: string;
  documentFormat?: string;
  rawJson?: Record<string, unknown>;
  rawText?: string;
  sourceUrl?: string;
  checksumSha256?: string;
  sizeBytes?: number;
  productReleaseId?: string;
  linkedProductReleaseIds?: string[];
  bomBaselineId?: string;
  externalReference?: string;
  notes?: string;
};

export type InitBomUploadPayload = {
  documentKind: 'SBOM' | 'HBOM';
  originalFileName: string;
  mimeType?: string;
  documentFormat?: string;
  bomNumber?: string;
  logicalBomKey?: string;
  versionLabel?: string;
  productReleaseId?: string;
  linkedProductReleaseIds?: string[];
  bomBaselineId?: string;
  checksumSha256?: string;
  sizeBytes?: number;
  externalReference?: string;
  notes?: string;
};

export type RegisterExternalBomUploadPayload = InitBomUploadPayload & {
  storageProvider: 'SSO_FILE_GATEWAY';
  fileAssetId: string;
  uploadSessionId: string;
  serviceKey?: string;
  bucketName?: string;
  objectKey?: string;
};

export type DataServiceBomUploadTarget = {
  url: string;
  method: 'PUT';
  bucketName: string;
  objectKey: string;
  assetId?: string;
  uploadSessionId?: string;
  serviceKey?: string;
  expiresAt: string;
  expiresInSeconds: number;
  headers: Record<string, string>;
};

export type DataServiceBomUploadSession = {
  document: DataServiceBomDocument;
  upload: DataServiceBomUploadTarget;
};

export type DataServiceBomDocumentContent = {
  documentId: string;
  storageKind: DataServiceBomDocument['storageKind'];
  documentKind: DataServiceBomDocument['documentKind'];
  contentType: string | null;
  rawJson: Record<string, unknown> | null;
  rawText: string | null;
};

export type CompleteExternalBomUploadPayload = {
  fileAssetId?: string;
  bucketName?: string;
  objectKey?: string;
  contentType?: string;
  checksumSha256?: string;
  sizeBytes?: number;
  uploadedAt?: string;
  etag?: string | null;
};

export type DataServiceBomLibraryRow = DataServiceBomDocument & {
  linkedProducts?: Array<{
    id: string;
    model: string | null;
    releaseVersion: string | null;
    variant: string | null;
    linkageStatus: string;
    linkedAt: string;
    linkedByUserId: string | null;
  }>;
  linkedProductCount?: number;
  latestVersionOrder?: number | null;
  latestVersionLabel?: string | null;
};

export type LinkBomDocumentProductPayload = {
  productReleaseId: string;
  linkedByUserId?: string;
  linkageRole?: string;
  linkageSource?: string;
  notes?: string;
};

export type DataServiceBomImpactedProductsResponse = {
  linkedProducts: Array<{
    productReleaseId: string;
    model: string;
    releaseVersion: string;
    variant: string;
    linkageStatus: string;
    linkedAt: string;
  }>;
  impactSnapshots: Array<{
    id: string;
    capturedAt: string;
    snapshotType: string;
    sourceReference: string | null;
    productReleaseId: string;
    model: string;
    releaseVersion: string;
    variant: string;
    securityCaseId: string | null;
    securityCaseKey: string | null;
  }>;
};

export type DataServiceSecurityCase = {
  id: string;
  tenantId: string;
  productFamilyId: string | null;
  caseKey: string;
  vulnerabilityId: string | null;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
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
    | 'ACTIVELY_EXPLOITED_VULNERABILITY'
    | 'SEVERE_INCIDENT'
    | 'OTHER_VULNERABILITY';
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
  reportArtifacts?: Array<Record<string, unknown>>;
  submissionLogs?: Array<Record<string, unknown>>;
};

export type DataServiceCaseQueueRow = {
  caseId: string;
  caseKey: string;
  vulnerabilityId: string | null;
  caseTitle: string;
  pathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  productSummary: string;
  currentStep: string;
  nextDeadlineAt: string | null;
  currentOwner: string | null;
  statusLabel: string;
  badges: string[];
  openBlockerCount: number;
};

export type DataServiceCaseQueueResponse = {
  rows: DataServiceCaseQueueRow[];
  totals: {
    all: number;
    aev: number;
    severeIncident: number;
    assessment: number;
    due24h: number;
    blocked: number;
    userNoticeOpen: number;
  };
};

export type DataServiceCaseCardResponse = Record<string, unknown>;

export type CreateCaseIntakePayload = {
  intakeSourceType: string;
  intakeReceivedAt: string;
  intakeReferenceId?: string;
  sourceContact?: string;
  sourceSummary: string;
  awarenessAt?: string;
  awarenessBasis?: string;
  evidenceConfidence?: 'LOW' | 'MEDIUM' | 'HIGH';
  productReleaseIds?: string[];
  linkedSbomId?: string;
  linkedHbomId?: string;
  psirtOwnerUserId?: string;
  productOwnerUserId?: string;
  complianceOwnerUserId?: string;
};

export type QualifyCasePathPayload = {
  qualificationState: 'ASSESSMENT' | 'REPORTABLE';
  reportingPathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  rationale: string;
  evidenceBasis: string;
  awarenessLockedAt?: string;
  nextReviewDueAt?: string;
  psirtOwnerUserId?: string;
  productOwnerUserId?: string;
  complianceOwnerUserId?: string;
};

export type DataServiceLaneDetailResponse = Record<string, unknown>;

export type SaveLaneDraftPayload = {
  fields: Record<string, unknown>;
};

export type GenerateLanePackagePayload = {
  forceNewRevision?: boolean;
};

export type CreateSecurityCasePayload = {
  caseKey?: string;
  severity: DataServiceSecurityCase['severity'];
  caseType: DataServiceSecurityCase['caseType'];
  vulnerabilityId?: string;
  references?: string[];
  awarenessAt?: string;
  awarenessBasis?: string;
  ownerTeam?: string;
  discoverySource?: string;
  exploitabilitySummary?: string;
  customerImpactSummary?: string;
  mitigationPlan?: string;
  workaround?: string;
  communicationStatus?: string;
  authorityStatus?: string;
  evidenceStatus?: string;
  nextAction?: string;
  nextDueAt?: string;
  mainEstablishmentCountryCode?: string;
  coordinatingCsirtCode?: string;
  fixAvailableAt?: string;
  productReleaseIds?: string[];
};

export type DataServiceReportArtifact = {
  id: string;
  tenantId: string;
  securityCaseId: string;
  reportType:
    | 'EARLY_WARNING_24H'
    | 'NOTIFICATION_72H'
    | 'FINAL_REPORT'
    | 'USER_NOTIFICATION_DRAFT';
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
  submissionMode: 'MANUAL_SRP' | 'SRP_API' | null;
  draftPayloadJson: Record<string, unknown> | null;
  canonicalPayloadJson: Record<string, unknown> | null;
  approvedAt: string | null;
  submittedAt: string | null;
  externalSubmissionReference: string | null;
  receiptUrl: string | null;
  securityCase?: DataServiceSecurityCase;
  requiredFields?: Array<Record<string, unknown>>;
  narrativeBlocks?: Array<Record<string, unknown>>;
  submissionLogs?: Array<Record<string, unknown>>;
};

export type SubmitReportArtifactPayload = {
  destination?: string;
  submissionMode?: 'MANUAL_SRP' | 'SRP_API';
  submittedText?: string;
  receiptId?: string;
  platformReference?: string;
  receiptUrl?: string;
  owner?: string;
  responseSummary?: string;
  notes?: string;
};

export type ApproveReportArtifactPayload = {
  owner?: string;
  approvalNote?: string;
  handoffNote?: string;
};

export type SetFixAvailabilityPayload = {
  fixAvailableAt: string;
};

export type ReclassifySecurityCasePayload = {
  caseType: string;
  reason?: string;
  evidenceBasis?: string;
};
