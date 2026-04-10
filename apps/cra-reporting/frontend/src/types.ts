export type ViewKey = "today" | "products" | "reporting" | "bom" | "audit" | "lifecycle";

export type Tone = "navy" | "teal" | "rose" | "amber" | "green";

export type WorkflowState = "done" | "active" | "pending" | "not_needed";

export type NavItem = {
  key: ViewKey;
  label: string;
  summary: string;
};

export type SummaryCard = {
  label: string;
  value: string;
  detail: string;
  tone: Tone;
};

export type DeadlineItem = {
  id: string;
  title: string;
  summary: string;
  dueAt: string;
  owner: string;
  scope: string;
  status: string;
  tone: Tone;
};

export type ReadinessSignal = {
  label: string;
  value: string;
  detail: string;
  tone: Tone;
};

export type ScanException = {
  title: string;
  summary: string;
  owner: string;
  nextAction: string;
  tone: Tone;
};

export type TimelineEvent = {
  at: string;
  title: string;
  detail: string;
  tone: Tone;
};

export type CaseWorkflowStage = {
  id: string;
  label: string;
  state: WorkflowState;
  owner: string;
  detail: string;
  due: string;
  completedAt?: string;
  evidence: string;
};

export type CraDecision = {
  classification: "Actively exploited vulnerability" | "Severe incident" | "Not reportable vulnerability";
  reportable: boolean;
  rationale: string;
  evidence: string;
  approvedBy: string;
  decidedAt: string;
  awarenessLockedAt: string;
};

export type LegalClock = {
  id: string;
  label: string;
  state: WorkflowState;
  owner: string;
  dueAt: string;
  completedAt: string;
  detail: string;
};

export type UserNotificationTrack = {
  state: WorkflowState;
  owner: string;
  target: string;
  channel: string;
  dueAt: string;
  completedAt: string;
  approvedBy: string;
  detail: string;
};

export type PublicAdvisoryTrack = {
  state: WorkflowState;
  owner: string;
  audience: string;
  channel: string;
  targetRelease: string;
  publishedAt: string;
  rolloutStatus: string;
  detail: string;
};

export type ProductMaintenanceLog = {
  at: string;
  title: string;
  detail: string;
  owner: string;
  logType: "Scan" | "Triage" | "Mitigation" | "Submission" | "Customer notice" | "Advisory";
  tone: Tone;
};

export type ProductRecord = {
  id: string;
  family: string;
  category: string;
  model: string;
  variant: string;
  release: string;
  supportStatus: string;
  region: string;
  owner: string;
  customerDeployments: string;
  exposure: string;
  evidenceReadiness: string;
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
  linkedBaselineIds: string[];
  linkedCaseIds: string[];
  notes: string;
  maintenanceLogs: ProductMaintenanceLog[];
  timeline: TimelineEvent[];
};

export type BaselineScanLog = {
  at: string;
  status: string;
  summary: string;
  tone: Tone;
};

export type BaselineRecord = {
  id: string;
  name: string;
  type: "SBOM" | "HBOM";
  family: string;
  linkedModels: string[];
  linkedReleases: string[];
  status: string;
  mappingQuality: string;
  coverage: string;
  lastUpload: string;
  lastScan: string;
  owner: string;
  components: string[];
  exceptions: string[];
  notes: string;
  scanLogs: BaselineScanLog[];
};

export type CaseRecord = {
  id: string;
  vulnerability: string;
  severity: "Critical" | "High" | "Medium";
  status: string;
  reportability: string;
  awarenessDate: string;
  awarenessLockedAt: string;
  triageDate: string;
  nextStatutoryDeadline: string;
  owner: string;
  family: string;
  caseType: "Actively exploited vulnerability" | "Severe incident" | "Other vulnerability";
  discoverySource: string;
  exploitability: string;
  customerImpact: string;
  mitigationPlan: string;
  workaround: string;
  communicationStatus: string;
  authorityStatus: string;
  evidenceStatus: string;
  nextAction: string;
  nextDue: string;
  affectedProductIds: string[];
  affectedBaselineIds: string[];
  references: string[];
  craDecision: CraDecision;
  legalClocks: LegalClock[];
  userNotification: UserNotificationTrack;
  publicAdvisory: PublicAdvisoryTrack;
  workflowStages: CaseWorkflowStage[];
  timeline: TimelineEvent[];
};

export type ReportRecord = {
  id: string;
  caseId: string;
  reportId?: string;
  type: "24h Early Warning" | "72h Notification" | "Final Report" | "User Notification Draft";
  status: string;
  deadline: string;
  authorityScope: string;
  owner: string;
  packageReadiness: string;
  summary: string;
  approvedAt?: string;
  submittedAt: string;
  templateVersion?: string;
  submissionMode?: string;
  requiredFields: string[];
  narrativeBlocks: string[];
  timeline: TimelineEvent[];
};

export type EvidenceRecord = {
  id: string;
  title: string;
  type: string;
  linkedCaseId: string;
  linkedProductId: string;
  status: string;
  owner: string;
  updatedAt: string;
  source: string;
  summary: string;
};

export type SubmissionLog = {
  id: string;
  caseId: string;
  reportId: string;
  artefactType: ReportRecord["type"];
  destination: string;
  submittedAt: string;
  acknowledgedAt: string;
  receiptId: string;
  status: string;
  owner: string;
  notes: string;
};

export type WorkspaceNote = {
  title: string;
  detail: string;
};

export type ReportTemplateField = {
  label: string;
  required: boolean;
  guidance: string;
};

export type ReportTemplateSection = {
  title: string;
  summary: string;
  fields: ReportTemplateField[];
};

export type ReportTemplateBlock = {
  title: string;
  body: string;
};

export type ReportTemplate = {
  type: "24h Early Warning" | "72h Notification" | "Final Report";
  deadlineRule: string;
  summary: string;
  sections: ReportTemplateSection[];
  preview: ReportTemplateBlock[];
};

export type UploadLane = {
  type: "SBOM" | "HBOM";
  title: string;
  summary: string;
  acceptedFormats: string[];
  groupingRule: string;
  checklist: string[];
};

export type UploadGrouping = {
  id: string;
  family: string;
  category: string;
  models: string[];
  releases: string[];
  owner: string;
  note: string;
};

export type UploadProductList = {
  id: string;
  label: string;
  owner: string;
  productIds: string[];
  groupingIds: string[];
  summary: string;
};

export type UploadJob = {
  id: string;
  fileName: string;
  type: "SBOM" | "HBOM";
  productListId: string;
  groupingId: string;
  status: string;
  uploadedAt: string;
  owner: string;
  summary: string;
};
