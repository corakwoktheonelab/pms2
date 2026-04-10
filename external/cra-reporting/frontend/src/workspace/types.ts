import type {
  BaselineRecord,
  CaseRecord,
  ProductRecord,
  Tone,
  ViewKey,
} from "../types";

export type MaintenanceWindowEntry = {
  at: string;
  title: string;
  detail: string;
  owner: string;
  logType: string;
  tone: Tone;
};

export type ProductFilterKey =
  | "all"
  | "critical"
  | "reportable"
  | "missing_sbom"
  | "missing_hbom"
  | "evidence"
  | "lifecycle";

export type ReportingFilterKey =
  | "all"
  | "blocked"
  | "due_24h"
  | "due_72h"
  | "user_notice";

export type CollapsiblePanelKey =
  | "bom_overview"
  | "bom_intake"
  | "bom_baselines";

export type RoleKey = "product_manager" | "psirt" | "legal";

export type ProductLineKey =
  | "secure_edge_gateway"
  | "medical_sensor_hub"
  | "factory_vision_controller";

export type ManagerRoleKey =
  | "gateway_manager"
  | "sensor_manager"
  | "vision_manager";

export type WorkflowKey =
  | "pm_bom_upload"
  | "pm_onboard"
  | "pm_change"
  | "pm_followup"
  | "pm_scan_review"
  | "pm_support_update"
  | "psirt_triage"
  | "psirt_reportability"
  | "legal_filing";

export type LauncherAction = {
  icon: string;
  title: string;
  detail: string;
  view?: ViewKey;
  workflow?: WorkflowKey;
};

export type ProductPortfolioRecord = {
  product: ProductRecord;
  sbomStatus: string;
  hbomStatus: string;
  bomFreshness: string;
  risk: string;
  riskTone: Tone;
  reportingState: string;
  evidenceState: string;
  openCriticalCount: number;
  openHighCount: number;
  nextAction: string;
  lifecycleReviewDue: string;
};

export type ReportingObligation = {
  id: string;
  caseId: string;
  caseLabel: string;
  linkedReportId: string | null;
  type:
    | "24h Early Warning"
    | "72h Notification"
    | "Final Report"
    | "Affected User Notice";
  owner: string;
  dueAt: string;
  destination: string;
  status: string;
  readiness: string;
  blocker: string;
  affectedProductIds: string[];
  affectedProductLabels: string[];
  isOpen: boolean;
  dueTime: number | null;
};

export type PsirtScanCoverageRecord = {
  baseline: BaselineRecord;
  latestScan: BaselineRecord["scanLogs"][number] | null;
  linkedProducts: ProductRecord[];
  needsAttention: boolean;
  attentionReason: string;
};

export type PsirtAlertRecord = {
  caseRecord: CaseRecord;
  baselines: BaselineRecord[];
  products: ProductRecord[];
  latestScanAt: string;
  latestScanStatus: string;
};

export type WorkspaceState = {
  role: RoleKey;
  managerRole: ManagerRoleKey;
  productLine: ProductLineKey;
  view: ViewKey;
  activeBaselineId: string;
  activeCaseId: string;
  activeProductId: string;
  activeReportId: string;
  activeObligationId: string;
  activeUploadListId: string;
  activeWorkflowId: WorkflowKey | "";
  workflowStepIndex: number;
  workflowFormValues: Record<string, string>;
  productQuery: string;
  productFilter: ProductFilterKey;
  reportingFilter: ReportingFilterKey;
  sidebarCollapsed: boolean;
  collapsedPanels: Record<CollapsiblePanelKey, boolean>;
  workflowFieldErrors: Record<string, string>;
  workflowStepErrorSummary: string[];
  workflowSidebarCollapsed?: boolean;
  workflowContextCollapsed?: boolean;
  workflowNotice?: string;
  workflowNoticeTone?: Tone;
  workflowSubmissionState?: "idle" | "submitting";
};
