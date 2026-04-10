import "../styles/themeService.css";

import {
  BASELINE_RECORDS,
  CASE_RECORDS,
  EVIDENCE_RECORDS,
  NAV_ITEMS,
  PRODUCT_RECORDS,
  READINESS_SIGNALS,
  REPORT_RECORDS,
  SUBMISSION_LOGS,
  REPORT_TEMPLATES,
  SCAN_EXCEPTIONS,
  UPLOAD_GROUPINGS,
  UPLOAD_JOBS,
  UPLOAD_LANES,
  UPLOAD_PRODUCT_LISTS
} from "./data";
import type {
  BaselineRecord,
  CaseRecord,
  CaseWorkflowStage,
  EvidenceRecord,
  LegalClock,
  ProductRecord,
  ReportRecord,
  ReportTemplate,
  SubmissionLog,
  TimelineEvent,
  Tone,
  UploadGrouping,
  UploadJob,
  UploadLane,
  UploadProductList,
  ViewKey
} from "./types";
import {
  bootstrapServiceSession,
  getAuthTraceEntries,
  getPlatformSnapshot,
  getServiceVersion,
  serviceRequest,
  serviceRequestFile,
  getWorkspaceDataMode,
  type PlatformSnapshot,
  type ServiceSessionCraTeamMember,
  type ServiceSessionContext,
  type WorkspaceDataMode
} from "./platform";
import {
  ensureLiveWorkspaceLoaded,
  getLiveWorkspaceState,
  invalidateLiveWorkspace,
  isCentralCraSession,
} from "./liveWorkspace";
import {
  ensureReportingWorkspaceLoaded,
  getReportingWorkspaceState,
  invalidateReportingWorkspace,
  type LiveReportingCaseCard,
  type LiveReportingFilterKey,
  type LiveReportingLaneDetail,
  type LiveReportingQueueRow,
} from "./reportingWorkspace";
import { getSummaryCards, renderToday } from "./workspace/dashboard";
import {
  buildProductPortfolio,
  buildReportingObligations,
  compareObligations
} from "./workspace/derived";
import { createWorkflowRenderer } from "./workspace/workflow";
import { computeAutoNextReviewDueInput, formatOwnerDisplay } from "./workspace/utils";
import { findReleaseNoteByVersion, RELEASE_NOTES } from "./releaseNotes";

const root = document.querySelector<HTMLDivElement>("#app");
const logoUrl = new URL("../assets/logo.png", import.meta.url).href;
const LIVE_SUPPORTED_VIEWS: ViewKey[] = [
  "today",
  "products",
  "reporting",
  "bom",
  "audit",
  "lifecycle",
];
const ONBOARDING_DRAFT_FIELD_KEYS = [
  "pm_family",
  "pm_category",
  "pm_model",
  "pm_owner",
  "pm_region",
  "pm_intended_use",
  "pm_segment",
  "pm_release_version",
  "pm_variant",
  "pm_release_binding",
  "pm_hardware_binding",
  "pm_software_platform",
  "pm_critical_module",
  "pm_support_start",
  "pm_support_end",
  "pm_expected_use",
  "pm_security_support",
  "pm_sbom_linkage_id",
  "pm_hbom_linkage_id",
  "pm_reporting_contact",
  "pm_cvd_policy",
  "pm_user_update_behavior",
  "pm_auto_update",
  "pm_onboard_bom_kind",
] as const;
const ONBOARDING_PREVIEW_DEFAULTS: Record<string, string> = {
  pm_family: "Not set",
  pm_owner: "",
  pm_release_version: "Not set",
  pm_region: "Not set",
};
const BOM_UPLOAD_FILE_FIELD_KEYS = [
  "pm_bom_file_name",
  "pm_bom_file_size",
  "pm_bom_file_mime",
  "pm_bom_file_checksum",
] as const;
const WORKFLOW_DRAFT_STORAGE_VERSION = 1;
const SIDEBAR_PEEK_BREAKPOINT = 1480;

if (!root) {
  throw new Error("Missing #app root");
}

const state: {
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
  workflowFieldErrors: Record<string, string>;
  workflowStepErrorSummary: string[];
  workflowSidebarCollapsed: boolean;
  workflowContextCollapsed: boolean;
  productQuery: string;
  productFilter: ProductFilterKey;
  reportingFilter: ReportingFilterKey;
  reportingOpenedCaseId: string;
  reportingOpenedLaneType: string;
  sidebarCollapsed: boolean;
  collapsedPanels: Record<CollapsiblePanelKey, boolean>;
  workflowNotice: string;
  workflowNoticeTone: Tone;
  workflowSubmissionState: "idle" | "submitting";
  workspaceNotice: string;
  workspaceNoticeTone: Tone;
  releaseNotesOpen: boolean;
  liveLaneDraftValues: Record<string, string>;
  liveLaneDraftCaseId: string;
  liveLaneDraftLaneType: string;
  liveLaneDraftDirty: boolean;
  liveLaneDraftSaving: boolean;
  liveLanePackageGenerating: boolean;
  liveLaneNotice: string;
  liveLaneNoticeTone: Tone;
} = {
  role: "product_manager",
  managerRole: "gateway_manager",
  productLine: "secure_edge_gateway",
  view: "today",
  activeBaselineId: BASELINE_RECORDS[0].id,
  activeCaseId: CASE_RECORDS[0].id,
  activeProductId: PRODUCT_RECORDS[0].id,
  activeReportId: REPORT_RECORDS[0].id,
  activeObligationId: "",
  activeUploadListId: UPLOAD_PRODUCT_LISTS[0].id,
  activeWorkflowId: "",
  workflowStepIndex: 0,
  workflowFormValues: {},
  workflowFieldErrors: {},
  workflowStepErrorSummary: [],
  workflowSidebarCollapsed: true,
  workflowContextCollapsed: true,
  productQuery: "",
  productFilter: "all",
  reportingFilter: "all",
  reportingOpenedCaseId: "",
  reportingOpenedLaneType: "",
  sidebarCollapsed: false,
  collapsedPanels: {
    bom_overview: false,
    bom_intake: true,
    bom_baselines: true,
    reporting_case_context: true
  },
  workflowNotice: "",
  workflowNoticeTone: "navy",
  workflowSubmissionState: "idle",
  workspaceNotice: "",
  workspaceNoticeTone: "green",
  releaseNotesOpen: false,
  liveLaneDraftValues: {},
  liveLaneDraftCaseId: "",
  liveLaneDraftLaneType: "",
  liveLaneDraftDirty: false,
  liveLaneDraftSaving: false,
  liveLanePackageGenerating: false,
  liveLaneNotice: "",
  liveLaneNoticeTone: "navy",
};

type CraTeamRoleValue =
  | "PRODUCT_LINE_MANAGER"
  | "PSIRT_MANAGER"
  | "COMPLIANCE_MANAGER";

type CraOwnerOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

type LiveLaneFieldKind = "owner_select" | "textarea" | "datetime";

type LiveLaneFormField = {
  fullWidth?: boolean;
  hint: string;
  key: string;
  kind: LiveLaneFieldKind;
  label: string;
  ownerFieldKey?: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
};

type BomLibraryLinkedProduct = {
  id: string;
  linkedAt?: string;
  linkageStatus?: string;
  model?: string | null;
  releaseVersion?: string | null;
  variant?: string | null;
};

type BomLibraryRow = {
  id: string;
  bomNumber?: string | null;
  logicalBomKey?: string | null;
  versionLabel?: string | null;
  latestVersionLabel?: string | null;
  uploadedAt?: string | null;
  fileName?: string | null;
  originalFileName?: string | null;
  linkedProductCount?: number;
  linkedProducts?: BomLibraryLinkedProduct[];
};

type BomLibraryResponse = {
  success: boolean;
  data: BomLibraryRow[];
};

type OnboardingBomLibraryPanelState = {
  companyCode: string;
  detail: string;
  lastQueryKey: string;
  linkProductReleaseId: string;
  promise: Promise<void> | null;
  rows: BomLibraryRow[];
  search: string;
  selectedDocumentId: string;
  status: "idle" | "loading" | "ready" | "error";
};

const onboardingBomLibraryPanels: Record<
  "SBOM" | "HBOM",
  OnboardingBomLibraryPanelState
> = {
  SBOM: {
    companyCode: "",
    detail: "",
    lastQueryKey: "",
    linkProductReleaseId: "",
    promise: null,
    rows: [],
    search: "",
    selectedDocumentId: "",
    status: "idle",
  },
  HBOM: {
    companyCode: "",
    detail: "",
    lastQueryKey: "",
    linkProductReleaseId: "",
    promise: null,
    rows: [],
    search: "",
    selectedDocumentId: "",
    status: "idle",
  },
};

const WORKFLOW_OWNER_ROLE_FILTERS: Record<string, CraTeamRoleValue[]> = {
  pm_followup_owner: ["PRODUCT_LINE_MANAGER"],
  pm_scan_owner: ["PRODUCT_LINE_MANAGER", "PSIRT_MANAGER"],
  pm_support_owner: ["PRODUCT_LINE_MANAGER"],
  legal_deadline_owner: ["COMPLIANCE_MANAGER"],
  pm_change_owner: ["PRODUCT_LINE_MANAGER"],
  pm_owner: ["PRODUCT_LINE_MANAGER"],
  psirt_24h_owner: ["PSIRT_MANAGER", "COMPLIANCE_MANAGER"],
  psirt_72h_owner: ["PSIRT_MANAGER", "COMPLIANCE_MANAGER"],
  psirt_decision_owner: ["PSIRT_MANAGER"],
  psirt_final_owner: ["COMPLIANCE_MANAGER", "PSIRT_MANAGER"],
  psirt_notice_owner: ["PRODUCT_LINE_MANAGER", "COMPLIANCE_MANAGER", "PSIRT_MANAGER"],
  psirt_owner: ["PSIRT_MANAGER"],
};

const WORKFLOW_OWNER_FIELD_KEYS = Object.keys(WORKFLOW_OWNER_ROLE_FILTERS);

const { renderInlineWorkflowPanel, renderWorkflowOverlay } = createWorkflowRenderer({
  state,
  getRoleScopedProducts,
  getCurrentScopedObligations,
  getOnboardingBomLibraryView,
  getOnboardingBomManagerKind,
  getSelectedScopedObligation,
  getCraOwnerOptions,
  resolveCraOwnerFieldValue,
  formatWorkflowFieldValue,
});

let pendingBomUploadFile: File | null = null;
let viewportResizeTimer: number | null = null;
const onboardingBomSearchTimers: Record<"SBOM" | "HBOM", number | null> = {
  SBOM: null,
  HBOM: null,
};

function shouldUseSidebarPeekMode() {
  return window.innerWidth <= SIDEBAR_PEEK_BREAKPOINT;
}

function getEffectiveSidebarCollapsed() {
  return state.sidebarCollapsed || shouldUseSidebarPeekMode();
}

window.addEventListener("resize", () => {
  if (viewportResizeTimer !== null) {
    window.clearTimeout(viewportResizeTimer);
  }

  viewportResizeTimer = window.setTimeout(() => {
    viewportResizeTimer = null;
    render();
  }, 120);
});

function getCraTeamRoleLabel(role: CraTeamRoleValue) {
  switch (role) {
    case "PSIRT_MANAGER":
      return "PSIRT Manager";
    case "COMPLIANCE_MANAGER":
      return "Compliance Manager";
    case "PRODUCT_LINE_MANAGER":
    default:
      return "Product Line Manager";
  }
}

function normalizeCraValue(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

function extractEmailToken(value: string | null | undefined) {
  const match = String(value || "")
    .trim()
    .toLowerCase()
    .match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  return match?.[0] || "";
}

function getSessionCraTeamMembers() {
  return (getPlatformSnapshot().session?.craTeamMembers || []).filter(
    (item) => normalizeCraValue(item.status) === "active",
  );
}

function getAllowedCraTeamMembers(fieldKey: string) {
  const members = getSessionCraTeamMembers();
  const allowedRoles = WORKFLOW_OWNER_ROLE_FILTERS[fieldKey] || [];

  if (!allowedRoles.length) {
    return members;
  }

  const filtered = members.filter((item) => allowedRoles.includes(item.craRole));
  return filtered.length ? filtered : members;
}

function matchesCraRoleAlias(
  input: string,
  role: CraTeamRoleValue,
) {
  const normalized = normalizeCraValue(input);
  return [
    normalizeCraValue(role),
    normalizeCraValue(role).replace(/_/g, " "),
    normalizeCraValue(getCraTeamRoleLabel(role)),
  ].includes(normalized);
}

function findCraTeamMemberByValue(
  value: string | null | undefined,
  fieldKey: string,
) {
  const normalized = normalizeCraValue(value);
  if (!normalized) {
    return null;
  }

  const members = getAllowedCraTeamMembers(fieldKey);
  const emailToken = extractEmailToken(normalized) || normalized;
  const byEmail = members.find((item) => normalizeCraValue(item.userEmail) === emailToken);
  if (byEmail) {
    return byEmail;
  }

  const byDisplay = members.find(
    (item) => normalizeCraValue(item.displayName) === normalized,
  );
  if (byDisplay) {
    return byDisplay;
  }

  const byRole = members.filter((item) =>
    matchesCraRoleAlias(normalized, item.craRole),
  );
  if (byRole.length === 1) {
    return byRole[0];
  }

  return null;
}

function formatCraMemberLabel(member: ServiceSessionCraTeamMember) {
  const display = String(member.displayName || "").trim() || member.userEmail;
  return `${display} · ${getCraTeamRoleLabel(member.craRole)} · ${member.userEmail}`;
}

function formatCraMemberSummary(member: ServiceSessionCraTeamMember) {
  const display = String(member.displayName || "").trim() || member.userEmail;
  return `${display} / ${getCraTeamRoleLabel(member.craRole)}`;
}

function getCurrentSessionCraMember(
  session: ServiceSessionContext | null | undefined,
) {
  const email = normalizeCraValue(session?.user.email);
  if (!email) {
    return null;
  }

  return (session?.craTeamMembers || []).find(
    (item) =>
      normalizeCraValue(item.status) === "active" &&
      normalizeCraValue(item.userEmail) === email,
  ) || null;
}

function getExplicitCraRoleFromSession(
  session: ServiceSessionContext | null | undefined,
): CraTeamRoleValue | null {
  const currentMember = getCurrentSessionCraMember(session);
  if (currentMember) {
    return currentMember.craRole;
  }

  const explicitPermission = (session?.role.permissions || []).find((item) =>
    String(item || "").trim().toLowerCase().startsWith("cra_role:"),
  );
  const normalizedPermission = String(explicitPermission || "")
    .trim()
    .toLowerCase();

  if (normalizedPermission === "cra_role:psirt_manager") {
    return "PSIRT_MANAGER";
  }

  if (normalizedPermission === "cra_role:compliance_manager") {
    return "COMPLIANCE_MANAGER";
  }

  if (normalizedPermission === "cra_role:product_line_manager") {
    return "PRODUCT_LINE_MANAGER";
  }

  return null;
}

function mapCraRoleToUiRole(craRole: CraTeamRoleValue): RoleKey {
  switch (craRole) {
    case "PSIRT_MANAGER":
      return "psirt";
    case "COMPLIANCE_MANAGER":
      return "legal";
    case "PRODUCT_LINE_MANAGER":
    default:
      return "product_manager";
  }
}

function hasTenantCraWorkspaceAccess(session: ServiceSessionContext) {
  return !isCentralCraSession(session) && Boolean(getExplicitCraRoleFromSession(session));
}

function resolveCraOwnerFieldValue(fieldKey: string, fallback = "") {
  const current = String(state.workflowFormValues[fieldKey] || "").trim();
  const currentMember = findCraTeamMemberByValue(current, fieldKey);
  if (currentMember) {
    if (current !== currentMember.userEmail) {
      state.workflowFormValues[fieldKey] = currentMember.userEmail;
    }
    return currentMember.userEmail;
  }

  const fallbackMember = findCraTeamMemberByValue(fallback, fieldKey);
  if (fallbackMember) {
    state.workflowFormValues[fieldKey] = fallbackMember.userEmail;
    return fallbackMember.userEmail;
  }

  delete state.workflowFormValues[fieldKey];
  return "";
}

function getCraOwnerOptions(fieldKey: string, fallback = ""): CraOwnerOption[] {
  const members = getAllowedCraTeamMembers(fieldKey);
  if (!members.length) {
    return [
      {
        value: "",
        label: "No active tenant CRA member available",
        disabled: true,
      },
    ];
  }

  const resolvedValue = resolveCraOwnerFieldValue(fieldKey, fallback);
  const options = members.map((item) => ({
    value: item.userEmail,
    label: formatCraMemberLabel(item),
  }));

  if (resolvedValue && !options.some((item) => item.value === resolvedValue)) {
    const member = findCraTeamMemberByValue(resolvedValue, fieldKey);
    if (member) {
      options.unshift({
        value: member.userEmail,
        label: formatCraMemberLabel(member),
      });
    }
  }

  return options;
}

function readCanonicalCraOwnerFieldValue(fieldKey: string, fallback = "") {
  const rendered = readRenderedWorkflowFieldValue(fieldKey);
  const candidate = rendered !== null ? rendered : readWorkflowFieldValue(fieldKey, fallback);
  const member = findCraTeamMemberByValue(candidate, fieldKey);

  if (member) {
    state.workflowFormValues[fieldKey] = member.userEmail;
    return member.userEmail;
  }

  return resolveCraOwnerFieldValue(fieldKey, fallback);
}

function formatWorkflowFieldValue(fieldKey: string, value: string) {
  if (!WORKFLOW_OWNER_FIELD_KEYS.includes(fieldKey)) {
    return value;
  }

  const member = findCraTeamMemberByValue(value, fieldKey);
  return member
    ? formatCraMemberSummary(member)
    : value;
}

type MaintenanceWindowEntry = {
  at: string;
  title: string;
  detail: string;
  owner: string;
  logType: string;
  tone: Tone;
};

type ProductFilterKey = "all" | "critical" | "reportable" | "missing_sbom" | "missing_hbom" | "evidence" | "lifecycle";

type ReportingFilterKey = "all" | "blocked" | "due_24h" | "due_72h" | "user_notice";

type CollapsiblePanelKey = "bom_overview" | "bom_intake" | "bom_baselines" | "reporting_case_context";

type RoleKey = "product_manager" | "psirt" | "legal";

type ProductLineKey = "secure_edge_gateway" | "medical_sensor_hub" | "factory_vision_controller";

type ManagerRoleKey = "gateway_manager" | "sensor_manager" | "vision_manager";

type WorkflowKey =
  | "pm_bom_upload"
  | "pm_onboard"
  | "pm_change"
  | "pm_followup"
  | "pm_scan_review"
  | "pm_support_update"
  | "psirt_triage"
  | "psirt_reportability"
  | "legal_filing";

type LauncherAction = {
  icon: string;
  title: string;
  detail: string;
  view?: ViewKey;
  workflow?: WorkflowKey;
};

type ProductPortfolioRecord = {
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

type ReportingObligation = {
  id: string;
  caseId: string;
  caseLabel: string;
  linkedReportId: string | null;
  type: "24h Early Warning" | "72h Notification" | "Final Report" | "Affected User Notice";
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

type PsirtScanCoverageRecord = {
  baseline: BaselineRecord;
  latestScan: BaselineRecord["scanLogs"][number] | null;
  linkedProducts: ProductRecord[];
  needsAttention: boolean;
  attentionReason: string;
};

type PsirtAlertRecord = {
  caseRecord: CaseRecord;
  baselines: BaselineRecord[];
  products: ProductRecord[];
  latestScanAt: string;
  latestScanStatus: string;
};

type CreateProductResponse = {
  success: boolean;
  data: {
    id: string;
    model: string;
    variant: string;
    releaseVersion: string;
  };
};

type CreateCaseWorkspaceResponse = {
  success: boolean;
  data: {
    case: {
      caseId: string;
      caseKey: string;
      vulnerabilityId?: string | null;
    };
  };
};

type BomUploadInitResponse = {
  success: boolean;
  data: {
    document: {
      id: string;
      documentKind: "SBOM" | "HBOM";
      fileName: string | null;
      storageProvider: string | null;
      fileAssetId: string | null;
      uploadSessionId: string | null;
    };
    upload: {
      url: string;
      method: "PUT";
      headers: Record<string, string>;
      expiresAt: string;
      expiresInSeconds: number;
      assetId?: string;
      uploadSessionId?: string;
      serviceKey?: string;
      bucketName?: string;
      objectKey?: string;
    };
  };
};

type BomUploadInitPayload = {
  documentKind: "SBOM" | "HBOM";
  originalFileName: string;
  mimeType?: string;
  documentFormat?: string;
  productReleaseId?: string;
  bomBaselineId?: string;
  checksumSha256?: string;
  sizeBytes?: number;
  externalReference?: string;
  notes?: string;
};

type BomUploadCompleteResponse = {
  success: boolean;
  data: {
    id: string;
    documentKind: "SBOM" | "HBOM";
    uploadStatus: string;
    storageProvider: string | null;
    fileAssetId: string | null;
    uploadSessionId: string | null;
    sizeBytes: number | null;
  };
};

const VIEW_META: Record<ViewKey, { title: string; summary: string }> = {
  today: {
    title: "Today",
    summary: "Urgent reporting, product risk, BOM gaps, and lifecycle reviews."
  },
  products: {
    title: "Products",
    summary: "Portfolio view for BOM health, reporting exposure, evidence, and lifecycle."
  },
  reporting: {
    title: "Reporting Obligations",
    summary: "Role-guided 24h, 72h, final, export, and submission controls."
  },
  bom: {
    title: "BOM Operations",
    summary: "Upload, normalize, publish, and monitor SBOM/HBOM coverage."
  },
  audit: {
    title: "Audit Readiness",
    summary: "Evidence, receipts, maintenance proof, and export posture."
  },
  lifecycle: {
    title: "Lifecycle",
    summary: "Support state, long-tail upkeep, retirement review, and retained proof."
  }
};

const ROLE_META: Record<RoleKey, { label: string; dashboardTitle: string; dashboardSummary: string }> = {
  product_manager: {
    label: "Product Line Manager",
    dashboardTitle: "Product Line Manager Dashboard",
    dashboardSummary: "Keep product master, BOM coverage, and support-period data current for the assigned product line."
  },
  psirt: {
    label: "PSIRT",
    dashboardTitle: "PSIRT Dashboard",
    dashboardSummary: "Keep daily BOM scans healthy, review system-pushed risk alerts, and drive validated cases into CRA reporting."
  },
  legal: {
    label: "Legal and Compliance",
    dashboardTitle: "Legal and Compliance Dashboard",
    dashboardSummary: "Download official packages, submit through SRP, and keep receipts defensible."
  }
};

const PRODUCT_LINE_META: Record<ProductLineKey, { label: string; family: ProductRecord["family"]; managerLabel: string }> = {
  secure_edge_gateway: {
    label: "Secure Edge Gateway",
    family: "Secure Edge Gateway",
    managerLabel: "Gateway Product Line Manager"
  },
  medical_sensor_hub: {
    label: "Medical Sensor Hub",
    family: "Medical Sensor Hub",
    managerLabel: "Sensor Hub Product Line Manager"
  },
  factory_vision_controller: {
    label: "Factory Vision Controller",
    family: "Factory Vision Controller",
    managerLabel: "Vision Controller Product Line Manager"
  }
};

const MANAGER_ROLE_META: Record<ManagerRoleKey, { label: string; productLine: ProductLineKey }> = {
  gateway_manager: {
    label: "Gateway Manager",
    productLine: "secure_edge_gateway"
  },
  sensor_manager: {
    label: "Sensor Hub Manager",
    productLine: "medical_sensor_hub"
  },
  vision_manager: {
    label: "Vision Controller Manager",
    productLine: "factory_vision_controller"
  }
};

const WORKFLOW_META: Record<
  WorkflowKey,
  {
    role: RoleKey;
    title: string;
    summary: string;
    accent: Tone;
    finalView: ViewKey;
    completionLabel: string;
    steps: Array<{ id: string; label: string; summary: string }>;
  }
> = {
  pm_bom_upload: {
    role: "product_manager",
    title: "Upload SBOM / HBOM",
    summary: "Choose the tenant upload scope, attach one SBOM or HBOM file, then push it through the shared SSO file gateway into the CRA BOM library.",
    accent: "teal",
    finalView: "bom",
    completionLabel: "Upload BOM",
    steps: [
      { id: "scope", label: "Choose scope", summary: "Select the product list, exact product release, and whether this file is SBOM or HBOM coverage." },
      { id: "file", label: "Attach file", summary: "Choose the file, confirm format, and let the browser compute size and SHA-256 before upload." },
      { id: "review", label: "Review and upload", summary: "Confirm tenant scope, file facts, and upload path before the file is sent through SSO and linked to the tenant DB." }
    ]
  },
  pm_onboard: {
    role: "product_manager",
    title: "Onboard New Product",
    summary: "Create the product master, bind the first release, define the support period, and attach SBOM/HBOM coverage before publishing.",
    accent: "navy",
    finalView: "products",
    completionLabel: "Publish product",
    steps: [
      { id: "identity", label: "Product identity", summary: "Capture family, model, owner, intended use, and region." },
      { id: "structure", label: "Release structure", summary: "Bind the first release, hardware revision, and critical components." },
      { id: "support", label: "Support period", summary: "Define support start, end, expected use basis, and security support type." },
      { id: "bom", label: "SBOM and HBOM intake", summary: "Upload both BOMs, validate formats, and bind them to the release." },
      { id: "disclosure", label: "Security support", summary: "Set the reporting contact, disclosure path, and update behavior." },
      { id: "publish", label: "Publish and handoff", summary: "Check CRA guardrails, enable monitoring, and retain onboarding evidence." }
    ]
  },
  pm_change: {
    role: "product_manager",
    title: "Register Product Change",
    summary: "Pick one product, choose what changed, and follow a slim guided flow for product data, BOM, and support updates.",
    accent: "teal",
    finalView: "products",
    completionLabel: "Save product change",
    steps: [
      { id: "scope", label: "What changed", summary: "Select the product and change types for this update." },
      { id: "product", label: "Product information", summary: "Update owner, region, release notes, or lifecycle metadata." },
      { id: "bom", label: "SBOM and HBOM", summary: "Attach or replace BOM files and binding details." },
      { id: "support", label: "Support period", summary: "Review support dates, expected use, and update behavior." },
      { id: "review", label: "Review and submit", summary: "Confirm the selected updates and save the change package." }
    ]
  },
  pm_followup: {
    role: "product_manager",
    title: "Follow Up Current Products",
    summary: "Select one product that needs action, update owner and BOM follow-up notes, and record the next product-owner step.",
    accent: "teal",
    finalView: "products",
    completionLabel: "Save follow-up",
    steps: [
      { id: "pick", label: "Pick product", summary: "Choose the product release and capture the current follow-up context." },
      { id: "owner", label: "Owner and product note", summary: "Confirm owner assignment and record what changed in product context." },
      { id: "bom", label: "BOM follow-up", summary: "Record SBOM/HBOM state and the exact action needed for BOM upkeep." },
      { id: "next", label: "Next step", summary: "Confirm the next step and handoff note for the product queue." }
    ]
  },
  pm_scan_review: {
    role: "product_manager",
    title: "Review SBOM / HBOM Scan History",
    summary: "Review one monitored baseline, record scan findings, and assign the next owner plus due time for remediation follow-up.",
    accent: "amber",
    finalView: "bom",
    completionLabel: "Save scan review",
    steps: [
      { id: "scope", label: "Select scope", summary: "Choose product release, linked baseline, and current scan cycle context." },
      { id: "finding", label: "Record finding", summary: "Capture scan result, reference, and concise finding summary." },
      { id: "owner", label: "Assign action", summary: "Set action owner, due time, and remediation direction." },
      { id: "review", label: "Review and save", summary: "Confirm the scan-review package and keep the next action explicit." }
    ]
  },
  pm_support_update: {
    role: "product_manager",
    title: "Change Lifecycle Settings",
    summary: "Update support window, disclosure contact, and update behavior for one product release, then record lifecycle handoff.",
    accent: "navy",
    finalView: "lifecycle",
    completionLabel: "Save lifecycle update",
    steps: [
      { id: "product", label: "Select product", summary: "Pick the product release and confirm the current support posture." },
      { id: "window", label: "Support window", summary: "Update support start/end and security-support profile." },
      { id: "disclosure", label: "Disclosure and updates", summary: "Update reporting contact, CVD policy, and user update behavior." },
      { id: "handoff", label: "Handoff note", summary: "Set lifecycle owner and handoff note for retained proof." }
    ]
  },
  psirt_triage: {
    role: "psirt",
    title: "Open Security Intake",
    summary: "Start from scan alerts, customer email reports, public incident news, or competent-authority notices, then open a managed security case in the tenant workspace.",
    accent: "rose",
    finalView: "reporting",
    completionLabel: "Create intake case",
    steps: [
      { id: "alert", label: "Security intake", summary: "Record the intake source, received time, reference, and assigned analyst." },
      { id: "coverage", label: "Affected scope", summary: "Link the affected product or release and keep the current evidence path visible." },
      { id: "technical", label: "Technical validation", summary: "Capture exploitability, customer impact, and whether the intake is technically real or still needs validation." },
      { id: "routing", label: "Severity and routing", summary: "Score the case and decide whether it is a non-reportable vulnerability, an actively exploited vulnerability, or a severe incident." },
      { id: "handoff", label: "Queue next action", summary: "Create the tenant security case and queue the next PSIRT or CRA action." }
    ]
  },
  psirt_reportability: {
    role: "psirt",
    title: "PSIRT Review and Approve",
    summary: "Review the generated CRA report package, confirm the legal trigger, then approve and hand it to compliance for filing.",
    accent: "amber",
    finalView: "reporting",
    completionLabel: "Approve and hand off",
    steps: [
      { id: "awareness", label: "Awareness and scan evidence", summary: "Lock the CRA awareness point and keep the scan-origin evidence defensible." },
      { id: "trigger", label: "Impact and trigger test", summary: "Check customer impact and whether actively exploited or severe-incident conditions are met." },
      { id: "rationale", label: "Record CRA rationale", summary: "Capture the decision text, supporting evidence, and open uncertainty." },
      { id: "tracks", label: "Assign filing ownership", summary: "Assign the next owner for 24h, 72h, final, and affected-user work." },
      { id: "legal", label: "Approve and hand off", summary: "Approve the selected package and hand the filing task to compliance." }
    ]
  },
  legal_filing: {
    role: "legal",
    title: "Submit Approved Filing",
    summary: "Download the PSIRT-approved package, submit it through SRP, then retain the receipt and reference.",
    accent: "teal",
    finalView: "reporting",
    completionLabel: "Record submission",
    steps: [
      { id: "route", label: "Submission route and deadline", summary: "Keep the SRP route, coordinating CSIRT path, ENISA visibility, and deadline visible." },
      { id: "draft", label: "Approved package review", summary: "Check the approved filing summary, required fields, and current narrative blocks." },
      { id: "scope", label: "Scope and evidence check", summary: "Confirm product scope, evidence completeness, and customer-facing dependencies." },
      { id: "approval", label: "Submission check", summary: "Confirm the package is ready to submit and that user-facing wording is aligned." },
      { id: "receipt", label: "Receipt and retention", summary: "Keep submission receipts and retained evidence defensible for audit." }
    ]
  }
};

if (getWorkspaceDataMode() === "demo") {
  alignSelectionToRoleScope();
}
render();
void bootstrapServiceSession(() => render());

function isLiveWorkspaceMode() {
  return getWorkspaceDataMode() !== "demo";
}

function isLiveSupportedView(view: ViewKey) {
  return LIVE_SUPPORTED_VIEWS.includes(view);
}

function getVisibleNavItems(mode: WorkspaceDataMode) {
  return mode === "demo"
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => isLiveSupportedView(item.key));
}

function resolveProductLineForProduct(product: Pick<ProductRecord, "family" | "category" | "model" | "owner">): ProductLineKey {
  const normalized = [product.family, product.category, product.model, product.owner]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (normalized.includes("vision") || normalized.includes("camera")) {
    return "factory_vision_controller";
  }

  // Check gateway signals before generic sensor terms so names like
  // "NX-500 Secure Sensor Gateway" stay in the gateway portfolio.
  if (
    normalized.includes("gateway") ||
    normalized.includes("edge") ||
    normalized.includes("connectivity")
  ) {
    return "secure_edge_gateway";
  }

  if (normalized.includes("medical") || normalized.includes("sensor hub")) {
    return "medical_sensor_hub";
  }

  if (normalized.includes("sensor")) {
    return "medical_sensor_hub";
  }

  return "secure_edge_gateway";
}

function resolveManagerRoleForProductLine(productLine: ProductLineKey): ManagerRoleKey {
  switch (productLine) {
    case "medical_sensor_hub":
      return "sensor_manager";
    case "factory_vision_controller":
      return "vision_manager";
    default:
      return "gateway_manager";
  }
}

function syncManagerScopeFromWorkspace() {
  const productLineCounts: Record<ProductLineKey, number> = {
    secure_edge_gateway: 0,
    medical_sensor_hub: 0,
    factory_vision_controller: 0,
  };

  for (const product of PRODUCT_RECORDS) {
    productLineCounts[resolveProductLineForProduct(product)] += 1;
  }

  const nextProductLine = (Object.entries(productLineCounts) as Array<[ProductLineKey, number]>).reduce(
    (best, current) => {
      if (current[1] > best[1]) {
        return current;
      }

      return best;
    },
    ["secure_edge_gateway", 0],
  )[0];

  state.productLine = nextProductLine;
  state.managerRole = resolveManagerRoleForProductLine(nextProductLine);
}

function syncLiveWorkspaceState() {
  if (state.role === "product_manager") {
    syncManagerScopeFromWorkspace();
  }

  if (!isLiveSupportedView(state.view)) {
    state.view = "today";
  }
  alignSelectionToRoleScope();

  if (!UPLOAD_PRODUCT_LISTS.length) {
    state.activeUploadListId = "";
  } else if (
    !UPLOAD_PRODUCT_LISTS.some((item) => item.id === state.activeUploadListId)
  ) {
    state.activeUploadListId = UPLOAD_PRODUCT_LISTS[0].id;
  }

  if (!BASELINE_RECORDS.length) {
    state.activeBaselineId = "";
  }
}

function syncLiveReportingSelection(
  card: LiveReportingCaseCard | null,
  lane: LiveReportingLaneDetail | null,
) {
  const caseId = card?.case.caseId || "";
  if (!caseId) {
    return;
  }

  state.activeCaseId = caseId;
  state.reportingOpenedCaseId = caseId;
  if (lane?.lane?.laneType) {
    state.reportingOpenedLaneType = lane.lane.laneType;
  }

  const packageId =
    lane?.package?.packageId ||
    lane?.lane?.currentPackageId ||
    card?.packagePanel?.packageId ||
    "";
  if (packageId) {
    state.activeReportId = packageId;
  }
}

function getLiveReportingSummaryCards(rows: LiveReportingQueueRow[]) {
  const openCases = rows.length;
  const dueWithin24h = rows.filter((item) =>
    isDueWithinHours(parseDueTime(item.nextDeadlineAt || "") || null, 24),
  ).length;
  const blockedCases = rows.filter((item) => item.openBlockerCount > 0).length;
  const receiptsRetained = rows.filter((item) =>
    String(item.statusLabel || "").toLowerCase().includes("submitted"),
  ).length;

  return [
    {
      label: "Open obligations",
      value: `${openCases}`,
      detail: "Active CRA reporting cases visible in the case-centric board.",
      tone: openCases ? "rose" : "green",
    },
    {
      label: "Due within 24h",
      value: `${dueWithin24h}`,
      detail: "Cases whose next deadline lands inside the next 24 hours.",
      tone: dueWithin24h ? "rose" : "green",
    },
    {
      label: "Blocked items",
      value: `${blockedCases}`,
      detail: "Cases still missing qualification, product scope, or a legal trigger.",
      tone: blockedCases ? "amber" : "green",
    },
    {
      label: "Receipts retained",
      value: `${receiptsRetained}`,
      detail: "Cases whose current package status already shows submitted handling.",
      tone: receiptsRetained ? "teal" : "green",
    },
  ];
}

function render() {
  try {
    const platform = getPlatformSnapshot();
    const sidebarCollapsed = getEffectiveSidebarCollapsed();
    if (platform.status !== "ready" || !platform.session) {
      root.innerHTML = renderAuthShell(platform);
      bindAuthShellEvents();
      return;
    }

    const workspaceDataMode = getWorkspaceDataMode();
    if (workspaceDataMode !== "demo") {
      if (!hasTenantCraWorkspaceAccess(platform.session)) {
        root.innerHTML = renderUnsupportedWorkspaceShell(platform.session);
        bindLiveWorkspaceShellEvents();
        return;
      }

      const liveWorkspace = getLiveWorkspaceState();
      const effectiveCompanyCode =
        platform.session.tenantAccess?.effectiveCompanyCode ||
        platform.session.user.companyCode ||
        "";

      if (
        liveWorkspace.status === "idle" ||
        liveWorkspace.companyCode !== effectiveCompanyCode
      ) {
        void ensureLiveWorkspaceLoaded(platform.session)
          .then(() => render())
          .catch(() => render());
        root.innerHTML = renderLiveWorkspaceLoadingShell(
          platform.session,
          liveWorkspace.detail || "Loading tenant-backed CRA workspace...",
        );
        bindLiveWorkspaceShellEvents();
        return;
      }

      if (liveWorkspace.status === "loading") {
        root.innerHTML = renderLiveWorkspaceLoadingShell(
          platform.session,
          liveWorkspace.detail || "Loading tenant-backed CRA workspace...",
        );
        bindLiveWorkspaceShellEvents();
        return;
      }

      if (liveWorkspace.status === "error") {
        root.innerHTML = renderLiveWorkspaceErrorShell(
          platform.session,
          liveWorkspace.detail || "Unable to load tenant-backed CRA workspace.",
        );
        bindLiveWorkspaceShellEvents();
        return;
      }
    }

    syncRoleFromSession(platform.session);
    if (workspaceDataMode !== "demo") {
      syncLiveWorkspaceState();
    }

    if (workspaceDataMode !== "demo" && state.view === "reporting") {
      const effectiveCompanyCode =
        platform.session.tenantAccess?.effectiveCompanyCode ||
        platform.session.user.companyCode ||
        "";
      const liveReporting = getReportingWorkspaceState();

      if (
        liveReporting.status === "idle" ||
        liveReporting.companyCode !== effectiveCompanyCode ||
        liveReporting.filter !== state.reportingFilter ||
        liveReporting.selectedCaseId !== state.reportingOpenedCaseId ||
        liveReporting.selectedLaneType !== state.reportingOpenedLaneType
      ) {
        void ensureReportingWorkspaceLoaded(platform.session, {
          caseId: state.reportingOpenedCaseId || undefined,
          filter: state.reportingFilter as LiveReportingFilterKey,
          laneType: state.reportingOpenedLaneType || undefined,
        })
          .then(() => render())
          .catch(() => render());
      }
    }

    if (
      workspaceDataMode !== "demo" &&
      state.activeWorkflowId === "pm_onboard" &&
      state.workflowStepIndex === 3
    ) {
      const activeKind = getOnboardingBomManagerKind();
      const inactiveKind = activeKind === "SBOM" ? "HBOM" : "SBOM";
      const activePanel = getOnboardingBomLibraryPanel(activeKind);
      const activeQueryKey = buildOnboardingBomLibraryQueryKey(
        activeKind,
        activePanel.search,
      );
      if (
        activePanel.status === "idle" ||
        activePanel.lastQueryKey !== activeQueryKey
      ) {
        void ensureOnboardingBomLibraryLoaded(activeKind)
          .then(() => render())
          .catch(() => render());
      }
      if (onboardingBomLibraryPanels[inactiveKind].status === "idle") {
        void ensureOnboardingBomLibraryLoaded(inactiveKind)
          .then(() => render())
          .catch(() => render());
      }
    }

    captureWorkflowDraftValues();
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const scopedCases = getRoleScopedCases(state.role, scopedProducts);
    const scopedReports = getRoleScopedReports(state.role, scopedCases);
    const scopedBaselines = getRoleScopedBaselines(state.role, scopedProducts);
    const portfolio = buildProductPortfolio(scopedProducts);
    const filteredProducts = filterProducts(state.productQuery, portfolio);
    const activeProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? filteredProducts[0] ?? scopedProducts[0] ?? null;
    const activeBaseline =
      scopedBaselines.find((item) => item.id === state.activeBaselineId) ??
      scopedBaselines[0] ??
      (workspaceDataMode === "demo" ? BASELINE_RECORDS[0] : null);
    const activeCase =
      scopedCases.find((item) => item.id === state.activeCaseId) ??
      scopedCases[0] ??
      null;
    const activeReport =
      scopedReports.find((item) => item.id === state.activeReportId) ??
      scopedReports[0] ??
      null;
    const obligations = buildReportingObligations(scopedCases);
    const activeObligation = obligations.find((item) => item.id === state.activeObligationId) ?? obligations[0] ?? null;
    const liveReportingState =
      workspaceDataMode !== "demo" && state.view === "reporting"
        ? getReportingWorkspaceState()
        : null;

    if (liveReportingState?.status === "ready") {
      syncLiveReportingSelection(
        liveReportingState.card,
        liveReportingState.lane,
      );
    }

    const viewMeta = getViewMeta(state.view, state.role);
    const summaryCards =
      liveReportingState?.status === "ready" && liveReportingState.queue
        ? getLiveReportingSummaryCards(liveReportingState.queue.rows)
        : getSummaryCards(state.view, state.role, portfolio, obligations);

    root.innerHTML = `
      <div class="shell${sidebarCollapsed ? " shell--sidebar-collapsed" : ""}">
        <aside class="sidebar${sidebarCollapsed ? " sidebar--collapsed" : ""}">
          <section class="brand-panel">
            <div class="sidebar-top">
              <div class="brand-row">
                <img src="${logoUrl}" alt="The One" />
                <div class="brand-copy-wrap">
                  <p class="eyebrow">Manufacturer cyber workspace</p>
                  <h1>Portfolio Security</h1>
                  ${renderBrandReleaseRow()}
                </div>
              </div>
              <button
                class="sidebar-toggle"
                data-sidebar-toggle="true"
                ${renderTitleAttr(sidebarCollapsed ? "Show the navigation flyout." : "Collapse the main navigation.")}
              >
                ${sidebarCollapsed ? "☰" : "<"}
              </button>
            </div>
            ${
              sidebarCollapsed
                ? ""
                : `
                  <p class="brand-copy">
                    One workspace for portfolio risk, CRA obligations, BOM upkeep, lifecycle, and audit proof.
                  </p>
                  <div class="chip-row">
                    ${renderChip("Portfolio-scale", "amber")}
                    ${renderChip("CRA-aligned", "teal")}
                  </div>
                `
            }
          </section>

          <section class="sidebar-panel sidebar-panel--nav">
              ${sidebarCollapsed ? "" : `<p class="eyebrow">Main navigation</p>`}
            <div class="nav-list">
              ${getVisibleNavItems(workspaceDataMode).map(
                (item) => `
                  <button
                    class="nav-item${item.key === state.view ? " is-active" : ""}"
                    data-view="${item.key}"
                    ${renderTitleAttr(navHelpText(item.key))}
                  >
                    <span class="nav-item-full">${escapeHtml(item.label)}</span>
                    <span class="nav-item-compact">${escapeHtml(getCompactNavLabel(item.key))}</span>
                    ${item.key === state.view && !sidebarCollapsed ? `<small>${escapeHtml(item.summary)}</small>` : ""}
                  </button>
                `
              ).join("")}
            </div>
          </section>
        </aside>

        <main class="workspace">
          <header class="topbar">
            <div>
              <p class="eyebrow">Workspace</p>
              <div class="heading-row heading-row--hero">
                <h2>${escapeHtml(viewMeta.title)}</h2>
              </div>
              <p class="topbar-copy">${escapeHtml(viewMeta.summary)}</p>
            </div>
            <div class="topbar-actions">
              ${renderWorkspaceIdentity(platform.session)}
              <div class="topbar-action-row">
                ${renderRoleSwitcher()}
                ${renderToolbar(state.view, state.role, obligations)}
              </div>
            </div>
          </header>

          ${
            summaryCards.length
              ? `
                <section class="summary-strip">
                  ${summaryCards.map(
                    (card) => `
                      <article class="summary-card summary-card--${card.tone}" ${renderTitleAttr(card.detail)}>
                        <p>${escapeHtml(card.label)}</p>
                        <strong>${escapeHtml(card.value)}</strong>
                      </article>
                    `
                  ).join("")}
                </section>
              `
              : ""
          }

          ${renderWorkspaceNotice()}

          ${renderView(filteredProducts, activeProduct, activeBaseline, activeCase, activeReport, activeObligation, portfolio, obligations)}
        </main>
      </div>
      ${shouldRenderWorkflowOverlay() ? renderWorkflowOverlay(portfolio, obligations) : ""}
      ${state.releaseNotesOpen ? renderReleaseNotesOverlay() : ""}
    `;

    bindEvents();
  } catch (error) {
    console.error("Workspace render failed", error);
    root.innerHTML = renderRenderFailure(error);
    bindEvents();
  }
}

function renderLiveWorkspaceLoadingShell(
  session: ServiceSessionContext,
  detail: string,
) {
  const effectiveCompanyCode =
    session.tenantAccess?.effectiveCompanyCode || session.user.companyCode || "Unknown";

  return `
    <div class="shell">
      <main class="workspace">
        <header class="topbar">
          <div>
            <p class="eyebrow">Workspace</p>
            <div class="heading-row heading-row--hero">
              <h2>Loading tenant workspace</h2>
            </div>
            <p class="topbar-copy">${escapeHtml(detail)}</p>
            <div class="chip-row">
              ${renderChip("LIVE", "teal")}
              ${renderChip(effectiveCompanyCode, "navy")}
              ${renderServiceVersionChip()}
            </div>
          </div>
          <div class="topbar-actions">
            ${renderWorkspaceIdentity(session)}
          </div>
        </header>

        <section class="content-grid">
          <article class="panel span-8">
            <div class="panel-head">
              ${renderSectionHeading(
                "Bootstrap",
                "Tenant-backed CRA workspace",
                "The demo fixtures are disabled in live mode. The frontend is now waiting for tenant-backed product and BOM data from the CRA backend."
              )}
            </div>
            <p class="lead">The secure service session is ready. CRA is now loading the tenant portfolio, BOM coverage, and lifecycle context from the backend.</p>
          </article>

          <article class="panel span-4">
            <div class="panel-head">
              ${renderSectionHeading(
                "Runtime",
                "Current session scope",
                "This card shows which tenant workspace CRA is about to open."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Tenant", effectiveCompanyCode)}
              ${renderFact("Account", session.user.accountType || "tenant_user")}
              ${renderFact("Mode", "LIVE")}
              ${renderFact("Source", "Backend API")}
            </div>
            <div class="toolbar">
              <button class="ghost-btn" data-live-retry="true" type="button">Retry workspace load</button>
            </div>
          </article>
        </section>
      </main>
    </div>
  `;
}

function renderLiveWorkspaceErrorShell(
  session: ServiceSessionContext,
  detail: string,
) {
  return `
    <div class="shell">
      <main class="workspace">
        <header class="topbar">
          <div>
            <p class="eyebrow">Workspace</p>
            <div class="heading-row heading-row--hero">
              <h2>Workspace load failed</h2>
            </div>
            <p class="topbar-copy">${escapeHtml(detail)}</p>
            <div class="chip-row">
              ${renderChip("LIVE", "teal")}
              ${renderChip("Backend data required", "amber")}
              ${renderServiceVersionChip()}
            </div>
          </div>
          <div class="topbar-actions">
            ${renderWorkspaceIdentity(session)}
          </div>
        </header>

        <section class="content-grid">
          <article class="panel span-8">
            <div class="panel-head">
              ${renderSectionHeading(
                "Failure detail",
                "Tenant workspace could not be loaded",
                "CRA could establish the SSO service session, but the tenant-backed workspace payload could not be loaded."
              )}
            </div>
            <p class="lead">Retry the workspace load first. If the problem stays, inspect the CRA backend and tenant data-service logs.</p>
          </article>

          <article class="panel span-4">
            <div class="panel-head">
              ${renderSectionHeading(
                "Recovery",
                "Try the backend load again",
                "This does not re-login. It only retries the tenant data load."
              )}
            </div>
            <div class="toolbar">
              <button class="primary-btn" data-live-retry="true" type="button">Retry workspace load</button>
            </div>
          </article>
        </section>
      </main>
    </div>
  `;
}

function renderUnsupportedWorkspaceShell(session: ServiceSessionContext) {
  const isCentralSession = isCentralCraSession(session);
  const currentCraMember = getCurrentSessionCraMember(session);
  const title = isCentralSession
    ? "Tenant CRA access required"
    : "CRA team role required";
  const summary = isCentralSession
    ? "CRA Reporting is now tenant-scoped. Central admin sessions are not opened into the CRA workspace by default."
    : "This tenant login is not currently assigned to an active CRA team role for the selected company.";
  const body = isCentralSession
    ? "Login and tenant assignment stay in the central system, but CRA product, BOM, reporting, and evidence work now belongs inside each tenant workspace."
    : "Ask an administrator to assign this user as Product Line Manager, PSIRT Manager, or Compliance Manager inside the tenant CRA team before opening CRA Reporting.";

  return `
    <div class="shell">
      <main class="workspace">
        <header class="topbar">
          <div>
            <p class="eyebrow">Workspace</p>
            <div class="heading-row heading-row--hero">
              <h2>${escapeHtml(title)}</h2>
            </div>
            <p class="topbar-copy">${escapeHtml(summary)}</p>
            <div class="chip-row">
              ${renderChip(isCentralSession ? "Central session" : "No CRA role", "amber")}
              ${
                currentCraMember
                  ? renderChip(formatCraMemberSummary(currentCraMember), "navy")
                  : ""
              }
              ${renderServiceVersionChip()}
            </div>
          </div>
          <div class="topbar-actions">
            ${renderWorkspaceIdentity(session)}
          </div>
        </header>

        <section class="content-grid">
          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Access model",
                isCentralSession
                  ? "CRA is reserved for tenant workspaces"
                  : "CRA opens only for assigned tenant roles",
                body
              )}
            </div>
            <p class="lead">${
              isCentralSession
                ? "Use a tenant account to open CRA Reporting, or assign a tenant-specific CRA user if access is still needed."
                : "Re-login with an assigned CRA user, or add this login to the tenant CRA team first."
            }</p>
          </article>
        </section>
      </main>
    </div>
  `;
}

function renderAuthShell(platform: PlatformSnapshot) {
  const tone = platform.status === "error" ? "rose" : platform.status === "awaiting_ticket" ? "teal" : "navy";
  const label = platform.status === "error"
    ? "Connection issue"
    : platform.status === "awaiting_ticket"
      ? "Waiting for SSO bootstrap"
      : "Checking secure session";

  return `
    <div class="auth-shell">
      <section class="auth-card">
        <div class="auth-brand">
          <img src="${logoUrl}" alt="The One" />
          <div>
            <p class="eyebrow">THE ONE microservice</p>
            <h1>CRA Reporting</h1>
          </div>
        </div>

        <div class="chip-row">
          ${renderChip(label, tone)}
          ${renderChip("SSO protected", "amber")}
          ${renderServiceVersionChip()}
        </div>

        <p class="auth-copy">
          ${escapeHtml(platform.detail)}
        </p>

        <div class="auth-meta">
          <article>
            <span>Launch path</span>
            <strong>THE ONE OS iframe</strong>
          </article>
          <article>
            <span>Access model</span>
            <strong>Session ticket exchange</strong>
          </article>
        </div>

        <div class="auth-actions">
          <a class="auth-action auth-action--primary" href="${escapeHtml(platform.loginUrl)}" target="_top" rel="noreferrer">
            Go to SSO login
          </a>
          <button class="auth-action auth-action--ghost" data-auth-retry="true" type="button">
            Retry session check
          </button>
        </div>
      </section>
    </div>
  `;
}

function renderWorkspaceIdentity(session: ServiceSessionContext) {
  const companyCode =
    session.tenantAccess?.effectiveCompanyCode ||
    session.user.companyCode ||
    "THE ONE";
  const roleLabel =
    session.role.tenantRoleName ||
    session.role.displayRoleKey ||
    session.user.accountType ||
    "workspace";

  const traceText = getAuthTraceEntries()
    .slice(-14)
    .map((entry) => `[${entry.at}] ${entry.step} :: ${entry.detail}`)
    .join("\n");

  return `
    <article class="identity-card" ${renderTitleAttr("Signed-in SSO context for this service session.")}>
      <span>Signed in</span>
      <strong>${escapeHtml(session.user.email || "SSO user")}</strong>
      <small>${escapeHtml(`${companyCode} / ${roleLabel}`)}</small>
      <details style="margin-top:10px; border-top:1px solid rgba(20,24,38,0.1); padding-top:8px;">
        <summary style="cursor:pointer; font-size:11px; letter-spacing:0.04em; text-transform:uppercase; color:#6b7280;">Auth trace (debug)</summary>
        <pre style="margin:8px 0 0; padding:8px; max-height:180px; overflow:auto; font-size:11px; line-height:1.35; background:#f7f8fb; border-radius:8px; color:#1f2937; white-space:pre-wrap;">${escapeHtml(traceText || "No trace yet")}</pre>
      </details>
    </article>
  `;
}

function renderWorkspaceNotice() {
  if (!state.workspaceNotice) {
    return "";
  }

  return `
    <section class="panel panel--soft">
      <div class="panel-head">
        ${renderSectionHeading(
          "Workspace update",
          state.workspaceNoticeTone === "rose" ? "Last action failed" : "Last action completed",
          "This message reflects the latest tenant-backed action taken in the CRA workspace."
        )}
        <div class="chip-row">
          ${renderChip(state.workspaceNoticeTone === "rose" ? "Attention" : "Saved", state.workspaceNoticeTone)}
          <button class="ghost-btn" type="button" data-workspace-notice-dismiss="true">Dismiss</button>
        </div>
      </div>
      <p class="lead">${escapeHtml(state.workspaceNotice)}</p>
    </section>
  `;
}

function bindAuthShellEvents() {
  document.querySelectorAll<HTMLElement>("[data-auth-retry]").forEach((element) => {
    element.addEventListener("click", () => {
      void bootstrapServiceSession(() => render());
    });
  });
}

function bindLiveWorkspaceShellEvents() {
  document.querySelectorAll<HTMLElement>("[data-live-retry]").forEach((element) => {
    element.addEventListener("click", () => {
      const platform = getPlatformSnapshot();
      if (!platform.session) {
        return;
      }

      void ensureLiveWorkspaceLoaded(platform.session)
        .then(() => render())
        .catch(() => render());
    });
  });
}

function captureWorkflowDraftValues() {
  document.querySelectorAll<HTMLElement>("[data-field-key]").forEach((element) => {
    const fieldKey = element.dataset.fieldKey;
    if (!fieldKey) {
      return;
    }

    if (
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement
    ) {
      if (element instanceof HTMLInputElement && element.type === "checkbox") {
        state.workflowFormValues[fieldKey] = element.checked ? "1" : "0";
        return;
      }

      state.workflowFormValues[fieldKey] = element.value;
    }
  });

  if (state.activeWorkflowId) {
    persistWorkflowDraft(state.activeWorkflowId);
  }
}

function getWorkflowDraftStorageKey(workflow: WorkflowKey) {
  if (workflow !== "pm_onboard") {
    return "";
  }

  const platform = getPlatformSnapshot();
  const companyCode =
    platform.session?.tenantAccess?.effectiveCompanyCode ||
    platform.session?.user.companyCode ||
    "UNKNOWN";
  const email = platform.session?.user.email || "anonymous";

  return `cra-reporting:workflow-draft:v${WORKFLOW_DRAFT_STORAGE_VERSION}:${companyCode}:${email}:${workflow}`;
}

function pickWorkflowDraftValues(workflow: WorkflowKey) {
  const values: Record<string, string> = {};
  const keys = workflow === "pm_onboard" ? ONBOARDING_DRAFT_FIELD_KEYS : [];

  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(state.workflowFormValues, key)) {
      values[key] = state.workflowFormValues[key] ?? "";
    }
  }

  return values;
}

function persistWorkflowDraft(workflow: WorkflowKey) {
  const storageKey = getWorkflowDraftStorageKey(workflow);
  if (!storageKey) {
    return;
  }

  try {
    const values = pickWorkflowDraftValues(workflow);
    if (!Object.keys(values).length) {
      window.localStorage.removeItem(storageKey);
      return;
    }

    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        values,
        version: WORKFLOW_DRAFT_STORAGE_VERSION,
      }),
    );
  } catch (error) {
    console.warn("Unable to persist CRA workflow draft", error);
  }
}

function restoreWorkflowDraft(workflow: WorkflowKey) {
  const storageKey = getWorkflowDraftStorageKey(workflow);
  if (!storageKey) {
    return;
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return;
    }

    const payload = JSON.parse(raw) as {
      values?: Record<string, unknown>;
      version?: number;
    };
    if (!payload.values || typeof payload.values !== "object") {
      return;
    }

    let restoredCount = 0;
    for (const key of ONBOARDING_DRAFT_FIELD_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(payload.values, key)) {
        continue;
      }

      state.workflowFormValues[key] = String(payload.values[key] ?? "");
      restoredCount += 1;
    }

    if (restoredCount > 0) {
      state.workflowNotice = "Recovered saved onboarding draft from this browser.";
      state.workflowNoticeTone = "teal";
    }
  } catch (error) {
    console.warn("Unable to restore CRA workflow draft", error);
  }
}

function clearWorkflowDraft(workflow: WorkflowKey) {
  const storageKey = getWorkflowDraftStorageKey(workflow);
  if (storageKey) {
    try {
      window.localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn("Unable to clear CRA workflow draft", error);
    }
  }

  const keys = workflow === "pm_onboard" ? ONBOARDING_DRAFT_FIELD_KEYS : [];
  for (const key of keys) {
    delete state.workflowFormValues[key];
  }
}

function syncWorkflowDraftPreview() {
  if (state.activeWorkflowId !== "pm_onboard") {
    return;
  }

  document.querySelectorAll<HTMLElement>("[data-workflow-preview]").forEach((element) => {
    const fieldKey = element.dataset.workflowPreview;
    if (!fieldKey) {
      return;
    }

    const fallback = ONBOARDING_PREVIEW_DEFAULTS[fieldKey] || "";
    const rawValue =
      fieldKey === "pm_owner"
        ? resolveCraOwnerFieldValue("pm_owner")
        : readWorkflowFieldValue(fieldKey, fallback);
    const formatted = formatWorkflowFieldValue(fieldKey, rawValue || "");
    element.textContent = formatted || "Not set";
  });
}

function renderView(
  filteredProducts: ProductRecord[],
  activeProduct: ProductRecord | null,
  activeBaseline: BaselineRecord | null,
  activeCase: CaseRecord | null,
  activeReport: ReportRecord | null,
  activeObligation: ReportingObligation | null,
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[]
) {
  switch (state.view) {
    case "today":
      return renderToday(state.role, portfolio, obligations, {
        liveMode: isLiveWorkspaceMode(),
      });
    case "products":
      return renderProducts(filteredProducts, activeProduct, portfolio);
    case "reporting":
      if (isLiveWorkspaceMode()) {
        return renderLiveReportingWorkspace();
      }
      return renderReportingWorkspace(activeObligation, obligations);
    case "bom":
      return renderBomOperations(activeBaseline);
    case "audit":
      return renderAuditReadiness(activeCase);
    case "lifecycle":
      return renderLifecycleWorkspace(filteredProducts, activeProduct, portfolio);
    default:
      return "";
  }
}
function renderToolbar(view: ViewKey, role: RoleKey, obligations: ReportingObligation[]) {
  const liveMode = isLiveWorkspaceMode();
  const nextOpenObligation = obligations.filter((item) => item.isOpen).sort(compareObligations)[0] ?? null;

  switch (view) {
    case "today":
      switch (role) {
        case "product_manager":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="products" ${renderTitleAttr("Open the product portfolio to review releases, BOM coverage, and lifecycle state.")}>Open portfolio</button>
              ${
                liveMode
                  ? `<button class="primary-btn" data-workflow-open="pm_onboard" ${renderTitleAttr("Open the live onboarding flow and create a tenant-backed CRA product record.")}>Onboard product</button>`
                  : `<button class="primary-btn" data-workflow-open="pm_onboard" ${renderTitleAttr("Open the guided onboarding flow for a new product and its first BOM set.")}>Onboard product</button>`
              }
            </div>
          `;
        case "psirt":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="bom" ${renderTitleAttr("Open BOM operations to review daily scan coverage, exceptions, and scan blockers.")}>Open scan coverage</button>
              <button class="primary-btn" data-workflow-open="psirt_triage" ${renderTitleAttr("Open the guided security intake flow for scan alerts, customer email, public reports, or regulator notices.")}>Open security intake</button>
            </div>
          `;
        case "legal":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="audit" ${renderTitleAttr("Open audit readiness to review receipts and retained evidence.")}>Open audit view</button>
              <button class="primary-btn" data-workflow-open="legal_filing" ${renderTitleAttr("Open the approved filing workflow to download the package, submit it, and retain the receipt.")}>Submit approved filing</button>
            </div>
          `;
        default:
          return "";
      }
    case "products":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="${liveMode ? "lifecycle" : "audit"}" ${renderTitleAttr(liveMode ? "Open lifecycle to review support state and BOM duty across the tenant portfolio." : "Open audit readiness to review missing proof and retained receipts for the current portfolio.")}>${liveMode ? "Open lifecycle" : "Open audit readiness"}</button>
          <button class="primary-btn" data-workflow-open="pm_bom_upload" ${renderTitleAttr("Open the live SBOM/HBOM upload wizard and link the file to one tenant product release.")}>Add product BOM</button>
        </div>
      `;
    case "reporting":
      if (liveMode) {
        const liveReporting = getReportingWorkspaceState();
        const nextCase = liveReporting.queue?.rows[0] || null;
        return `
          <div class="toolbar">
            <button class="ghost-btn" data-view="products" ${renderTitleAttr("Jump back to the product portfolio to inspect affected releases and lifecycle context.")}>Open portfolio</button>
            ${
              nextCase
                ? `<button class="primary-btn" data-live-case="${escapeHtml(nextCase.caseId)}" ${renderTitleAttr("Open the next visible reporting case inside the case-centric board.")}>Open next due case lane</button>`
                : `<button class="primary-btn" data-view="reporting" disabled ${renderTitleAttr("No visible reporting case exists right now.")}>All reporting lanes reviewed</button>`
            }
          </div>
        `;
      }
      if (role === "psirt") {
        return `
          <div class="toolbar">
            <button class="ghost-btn" data-view="today" ${renderTitleAttr("Return to the PSIRT Today page and choose another major action.")}>Back to Today</button>
            <button class="primary-btn" data-workflow-open="psirt_triage" ${renderTitleAttr("Open the case-intake wizard and create a new managed case.")}>Case intake</button>
          </div>
        `;
      }
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Jump back to the product portfolio to inspect affected releases and lifecycle context.")}>Open portfolio</button>
          ${
            nextOpenObligation
              ? `<button class="primary-btn" data-obligation="${nextOpenObligation.id}" ${renderTitleAttr("Open the next due case lane on the CRA reporting rail and review its blockers.")}>Open next due case lane</button>`
              : `<button class="primary-btn" data-view="reporting" disabled ${renderTitleAttr("No open reporting case lane exists right now.")}>All reporting lanes reviewed</button>`
          }
        </div>
      `;
    case "bom":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Return to the product portfolio to see which releases still lack BOM coverage.")}>Open portfolio</button>
          <button class="primary-btn" data-workflow-open="pm_bom_upload" ${renderTitleAttr("Open the live SBOM/HBOM upload wizard and attach one BOM file to the selected tenant scope.")}>Upload BOM</button>
        </div>
      `;
    case "audit":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="reporting" ${renderTitleAttr("Open the case-centric reporting board to review which case lane is blocked by missing evidence.")}>Open reporting board</button>
          <button class="primary-btn" data-view="audit" ${renderTitleAttr("This prototype does not export a file yet, but this is the future audit-pack action point.")}>Export evidence pack</button>
        </div>
      `;
    case "lifecycle":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Open the product portfolio to compare lifecycle state with BOM coverage and reporting status.")}>Open portfolio</button>
          <button class="primary-btn" data-view="today" ${renderTitleAttr("Return to Today to review products that need lifecycle action soon.")}>Run lifecycle review</button>
        </div>
      `;
    default:
      return "";
  }
}

function renderRoleSwitcher() {
  const activeProductLine = PRODUCT_LINE_META[state.productLine];
  const activeManagerRole = MANAGER_ROLE_META[state.managerRole];

  return `
    <section class="role-switcher" ${renderTitleAttr("Role view is driven by THE ONE SSO session context.")}>
      <span>Role view</span>
      <div class="chip-row">
        ${renderChip(ROLE_META[state.role].label, "navy")}
      </div>
      ${
        state.role === "product_manager"
          ? `
            <small class="role-switcher-note">Access scope: ${escapeHtml(activeManagerRole.label)} / ${escapeHtml(activeProductLine.label)}.</small>
          `
          : ""
      }
    </section>
  `;
}

function renderAccordionSection(
  panelKey: CollapsiblePanelKey,
  eyebrow: string,
  title: string,
  body: string,
  isCollapsed: boolean
) {
  return `
    <section class="accordion-panel${isCollapsed ? " is-collapsed" : ""}">
      <button
        class="accordion-toggle"
        data-panel-toggle="${panelKey}"
        aria-expanded="${isCollapsed ? "false" : "true"}"
        ${renderTitleAttr(isCollapsed ? `Expand ${title}.` : `Collapse ${title}.`)}
      >
        <div>
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <strong>${escapeHtml(title)}</strong>
        </div>
        <span class="accordion-icon">${isCollapsed ? "+" : "-"}</span>
      </button>
      ${isCollapsed ? "" : `<div class="accordion-body">${body}</div>`}
    </section>
  `;
}

function renderRoleActionStrip(actions: LauncherAction[]) {
  return `
    <section class="action-strip">
      ${actions
        .map(
          (item) => `
            <button
              class="action-card"
              ${item.workflow ? `data-workflow-open="${item.workflow}"` : `data-view="${item.view}"`}
              ${renderTitleAttr(item.detail)}
            >
              <span class="action-card-icon">${escapeHtml(item.icon)}</span>
              <div>
                <strong>${escapeHtml(item.title)}</strong>
                <small>${escapeHtml(item.detail)}</small>
              </div>
            </button>
          `
        )
        .join("")}
    </section>
  `;
}


function getViewMeta(view: ViewKey, role: RoleKey) {
  if (view === "today") {
    if (role === "product_manager") {
      applyManagerAccessRule();
      const line = PRODUCT_LINE_META[state.productLine];
      const manager = MANAGER_ROLE_META[state.managerRole];
      return {
        title: `${line.label} Manager Dashboard`,
        summary: `${manager.label} can manage only ${line.label} products, BOM coverage, and support-period data.`
      };
    }

    return {
      title: ROLE_META[role].dashboardTitle,
      summary: ROLE_META[role].dashboardSummary
    };
  }

  return VIEW_META[view];
}



function renderProducts(filteredProducts: ProductRecord[], activeProduct: ProductRecord | null, portfolio: ProductPortfolioRecord[]) {
  const filteredRows = portfolio.filter((item) => filteredProducts.some((product) => product.id === item.product.id));
  const selectedRow = filteredRows.find((item) => item.product.id === activeProduct?.id) ?? filteredRows[0] ?? null;
  const productFilters: Array<{ key: ProductFilterKey; label: string; count: number }> = [
    { key: "all", label: "All", count: portfolio.length },
    { key: "critical", label: "Critical / high", count: portfolio.filter((item) => item.openCriticalCount || item.openHighCount).length },
    { key: "reportable", label: "CRA obligations", count: portfolio.filter((item) => item.reportingState.startsWith("Open CRA") || item.reportingState.includes("assessment")).length },
    { key: "missing_sbom", label: "Missing SBOM", count: portfolio.filter((item) => item.sbomStatus.startsWith("Missing")).length },
    { key: "missing_hbom", label: "Missing HBOM", count: portfolio.filter((item) => item.hbomStatus.startsWith("Missing")).length },
    { key: "evidence", label: "Evidence gaps", count: portfolio.filter((item) => item.evidenceState !== "Audit-ready").length },
    { key: "lifecycle", label: "Lifecycle review", count: portfolio.filter((item) => item.product.supportStatus !== "Active support").length }
  ];

  return `
    <section class="content-grid">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Portfolio controls",
            "Search and filter the full product set",
            "Manufacturers with a large catalog should start from a sortable portfolio table, not from a single product lookup. Search narrows the set while filters keep the work mode visible."
          )}
        </div>
        <div class="panel-controls">
          <label class="search-field">
            <span>Model, family, release</span>
            <input
              id="productSearch"
              type="text"
              value="${escapeHtml(state.productQuery)}"
              ${renderTitleAttr("Search by model, family, or release in the current product filter scope.")}
              placeholder="Type EG-410, gateway, 3.2.1..."
            />
          </label>
          <div class="filter-group">
            ${productFilters
              .map(
                (item) => `
                  <button
                    class="ghost-btn${state.productFilter === item.key ? " is-active" : ""}"
                    data-product-filter="${item.key}"
                    ${renderTitleAttr("Apply this portfolio filter.")}
                  >
                    ${escapeHtml(item.label)} (${item.count})
                  </button>
                `
              )
              .join("")}
          </div>
        </div>
      </article>

      <article class="panel span-8">
        <div class="panel-head">
          ${renderSectionHeading(
            "Portfolio table",
            "Manage products as a portfolio",
            "The portfolio table keeps lifecycle, BOM coverage, reporting exposure, and evidence posture visible in one place."
          )}
          ${renderChip(`${filteredRows.length} visible`, "teal")}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Family / model</th>
                <th>Release</th>
                <th>Owner</th>
                <th>Lifecycle</th>
                <th>SBOM</th>
                <th>HBOM</th>
                <th>Risk</th>
                <th>Reporting</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredRows.length
                  ? filteredRows
                      .map(
                        (item) => `
                          <tr
                            class="table-row${selectedRow?.product.id === item.product.id ? " is-active" : ""}"
                            data-product="${item.product.id}"
                            data-target-view="products"
                            ${renderTitleAttr("Open this product and its detailed portfolio dossier.")}
                          >
                            <td><strong>${escapeHtml(item.product.model)}</strong><span>${escapeHtml(item.product.family)}</span></td>
                            <td>${escapeHtml(item.product.release)}</td>
                            <td>${escapeHtml(formatOwnerDisplay(item.product.owner))}</td>
                            <td>${escapeHtml(item.product.supportStatus)}</td>
                            <td>${escapeHtml(item.sbomStatus)}</td>
                            <td>${escapeHtml(item.hbomStatus)}</td>
                            <td>${renderChip(item.risk, item.riskTone)}</td>
                            <td>${escapeHtml(item.reportingState)}</td>
                            <td>${escapeHtml(item.evidenceState)}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `<tr><td colspan="9">No product matches the current search and filter.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-4">
        <div class="panel-head">
          ${renderSectionHeading(
            "Selected product",
            selectedRow ? `${selectedRow.product.model} / ${selectedRow.product.release}` : "No result selected",
            "This summary tells the manager why the product matters now before they open the full dossier."
          )}
          ${selectedRow ? renderChip(selectedRow.product.supportStatus, "navy") : ""}
        </div>
        ${
          selectedRow
            ? `
              <div class="facts-grid">
                ${renderFact("Risk", selectedRow.risk)}
                ${renderFact("Reporting", selectedRow.reportingState)}
                ${renderFact("Evidence", selectedRow.evidenceState)}
                ${renderFact("BOM freshness", selectedRow.bomFreshness)}
                ${renderFact("Lifecycle review", selectedRow.lifecycleReviewDue)}
                ${renderFact("Region", selectedRow.product.region)}
              </div>
              <div class="stack-card">
                <strong>Next action</strong>
                <p>${escapeHtml(selectedRow.nextAction)}</p>
              </div>
              <div class="chip-row">
                <button class="ghost-btn" data-product="${selectedRow.product.id}" data-target-view="lifecycle" ${renderTitleAttr("Open the lifecycle page focused on this product.")}>Lifecycle view</button>
                <button class="ghost-btn" data-product="${selectedRow.product.id}" data-target-view="bom" ${renderTitleAttr("Open BOM operations and inspect the linked baselines for this product.")}>BOM view</button>
              </div>
            `
            : `<div class="empty-card">Adjust the search or filter to restore a visible product row.</div>`
        }
      </article>
    </section>

    ${selectedRow ? renderProductDossier(selectedRow.product) : renderEmptyProductState()}
  `;
}

function renderLiveReportingWorkspace() {
  const workspace = getReportingWorkspaceState();
  const rows = workspace.queue?.rows || [];
  const totals = {
    all: rows.length,
    blocked: rows.filter((item) => item.openBlockerCount > 0).length,
    due_24h: rows.filter((item) =>
      isDueWithinHours(parseDueTime(item.nextDeadlineAt || ""), 24),
    ).length,
    due_72h: rows.filter((item) =>
      String(item.currentStep || "").toLowerCase().includes("72"),
    ).length,
    user_notice: rows.filter((item) =>
      item.badges.some((badge) => badge.toLowerCase().includes("user notice")),
    ).length,
  };
  const filters: Array<{ key: ReportingFilterKey; label: string; count: number }> = [
    { key: "all", label: "All cases", count: totals.all },
    { key: "blocked", label: "Blocked cases", count: totals.blocked },
    { key: "due_24h", label: "24h due cases", count: totals.due_24h },
    { key: "due_72h", label: "72h cases", count: totals.due_72h },
    { key: "user_notice", label: "User-notice cases", count: totals.user_notice },
  ];

  if (workspace.status === "error") {
    return `
      <section class="content-grid">
        <article class="panel span-12">
          <div class="empty-card">
            <strong>Unable to load reporting cases</strong>
            <p>${escapeHtml(workspace.detail || "The case-centric reporting board could not be loaded right now.")}</p>
            <div class="chip-row">
              <button class="primary-btn" data-reporting-reload="true">Retry reporting board</button>
            </div>
          </div>
        </article>
      </section>
    `;
  }

  if (workspace.status === "idle" || workspace.status === "loading") {
    return `
      <section class="content-grid">
        <article class="panel span-12">
          <div class="empty-card">
            <strong>Loading case-centric reporting board</strong>
            <p>${escapeHtml(workspace.detail || "Preparing the reporting queue, case card, and lane workspace...")}</p>
          </div>
        </article>
      </section>
    `;
  }

  const card = workspace.card;
  const lane = workspace.lane;
  const selectedLaneState =
    card?.rail?.lanes.find((item) => item.laneType === lane?.lane.laneType) || null;
  if (card && lane) {
    syncLiveLaneDraftState(card, lane);
  } else {
    resetLiveLaneDraftState();
  }

  return `
    <section class="content-grid">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Case queue",
            "Choose one case from reporting obligations",
            "The table now stays case-centric. Pick one case, then stay inside the same case card while the lane rail keeps the legal order visible.",
          )}
          ${renderChip(`${rows.length} visible`, "teal")}
        </div>
        <div class="filter-group">
          ${filters
            .map(
              (item) => `
                <button
                  class="ghost-btn${state.reportingFilter === item.key ? " is-active" : ""}"
                  data-reporting-filter="${item.key}"
                  ${renderTitleAttr("Apply this case filter on the reporting queue.")}
                >
                  ${escapeHtml(item.label)} (${item.count})
                </button>
              `,
            )
            .join("")}
        </div>
        <p class="reporting-case-table-note">One row equals one case. Click a row to open the case card, then follow the highlighted legal rail in sequence.</p>
        <div class="table-wrap">
          <table class="data-table reporting-case-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Path</th>
                <th>Description</th>
                <th>Affected model / release</th>
                <th>Current step</th>
                <th>Target date</th>
                <th>Person in charge</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows.length
                  ? rows
                      .map((row) =>
                        renderLiveReportingCaseQueueRow(
                          row,
                          workspace.selectedCaseId === row.caseId,
                        ),
                      )
                      .join("")
                  : `<tr><td colspan="8">No case matches the current reporting filter.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      ${
        card
          ? `
            <article class="panel span-12 reporting-case-workspace-anchor">
              <div class="panel-head">
                ${renderSectionHeading(
                  "Case card",
                  card.case.caseKey,
                  "Everything stays inside one case: qualification, progress rail, package status, blockers, downloads, and the next role action.",
                )}
                ${renderChip(card.case.statusLabel, liveReportingStatusTone(card.case.statusLabel))}
              </div>

              <section class="reporting-case-card-shell">
                <div class="case-card-topbar">
                  <div>
                    <p class="eyebrow">Current status</p>
                    <strong class="case-card-status-line">${escapeHtml(card.scoreCard?.currentStep || card.case.statusLabel)}</strong>
                  </div>
                  <div class="case-card-downloads">
                    ${renderLiveReportingDownloads(card, lane)}
                  </div>
                </div>

                <div class="facts-grid">
                  ${renderFact("Case ID", card.case.caseKey)}
                  ${renderFact("Tracking ID", card.case.vulnerabilityId || "Not assigned yet")}
                  ${renderFact("Description", card.case.caseSummary)}
                  ${renderFact("Owner", formatOwnerDisplay(card.case.currentOwner || "Unassigned"))}
                  ${renderFact("Target date", formatIsoOrFallback(card.case.nextDeadlineAt, "No deadline recorded"))}
                </div>

                <div class="chip-row">
                  ${renderLiveReportingPathChip(card.case.pathType)}
                  ${renderChip(formatLiveSeverity(card.case.severity), liveReportingSeverityTone(card.case.severity))}
                </div>

                <div class="reporting-progress-strip">
                  ${(card.rail?.lanes || [])
                    .map((item) =>
                      renderLiveReportingProgressStep(
                        card.case.caseId,
                        item,
                        item.laneType === lane?.lane.laneType,
                      ),
                    )
                    .join("")}
                </div>

                <div class="content-grid content-grid--nested">
                  <article class="panel panel--soft span-3 reporting-case-context-panel">
                    <div class="panel-head panel-head--compact">
                      ${renderSectionHeading(
                        "Case context",
                        "Key facts",
                        "Keep the left column short. This panel only shows the core case facts you need while working the current lane.",
                      )}
                    </div>
                    <div class="key-value-list">
                      ${renderKeyValueRow("Intake source", card.qualification?.intakeSourceType || "Not recorded yet")}
                      ${renderKeyValueRow("Awareness", formatIsoOrFallback(card.qualification?.awarenessAt, "Pending"))}
                      ${renderKeyValueRow("Awareness locked", formatIsoOrFallback(card.qualification?.awarenessLockedAt, "Pending"))}
                      ${renderKeyValueRow("Product scope", card.case.productSummary)}
                      ${renderKeyValueRow("Deadline rule", card.scoreCard?.nextDeadlineRule || "No statutory rule yet")}
                    </div>
                    ${
                      card.scoreCard?.blockers?.length
                        ? `
                          <div class="stack-card stack-card--compact">
                            <strong>Current blockers</strong>
                            <ul class="simple-list">${card.scoreCard.blockers
                              .map((item) => `<li>${escapeHtml(item)}</li>`)
                              .join("")}</ul>
                          </div>
                        `
                        : ""
                    }
                  </article>

                  <article class="panel span-5 workflow-panel reporting-case-step-panel">
                    <div class="panel-head panel-head--compact">
                      ${renderSectionHeading(
                        "Current step",
                        lane?.lane?.label || card.selectedLane?.label || "No lane selected",
                        selectedLaneState?.state === "LOCKED"
                          ? "This lane is locked until the prior lane is completed."
                          : selectedLaneState?.state === "READ_ONLY"
                            ? "This lane is completed and now stays read-only."
                            : "This lane is the active working surface for the current case.",
                      )}
                    </div>
                    ${renderLiveReportingValidationSummary(lane)}
                    <div class="workflow-step-body">
                      <div class="stack-card">
                        <strong>What happens next</strong>
                        <p>${escapeHtml(buildLiveReportingNextStep(card, lane, selectedLaneState))}</p>
                      </div>
                      <div class="template-section-list">
                        ${renderLiveLaneEditor(card, lane, selectedLaneState)}
                        <article class="template-section">
                          <div class="template-section-head">
                            <strong>Required fields</strong>
                            <p>These are the fields the current lane package expects before approval or filing.</p>
                          </div>
                          ${
                            lane
                              ? `<div class="field-list">${resolveLiveLaneRequiredFields(card, lane)
                                  .map(
                                    (field) => `
                                      <article class="field-card">
                                        <div class="field-head">
                                          <strong>${escapeHtml(field.label)}</strong>
                                          ${renderChip(field.required ? "Required" : "Optional", field.required ? "rose" : "teal")}
                                        </div>
                                      </article>
                                    `,
                                  )
                                  .join("")}</div>`
                              : `<div class="empty-card">No lane-specific required fields are visible yet.</div>`
                          }
                        </article>
                        <article class="template-section">
                          <div class="template-section-head">
                            <strong>Saved lane content</strong>
                            <p>The latest saved lane draft snapshot from the backend appears here.</p>
                          </div>
                          ${renderLiveLaneDraftPreview(lane)}
                        </article>
                      </div>
                    </div>
                    <div class="reporting-inline-actions">
                      ${renderLiveReportingRoleActions(card, lane, selectedLaneState)}
                    </div>
                  </article>

                  <article class="panel panel--soft span-4 reporting-case-package-panel">
                    <div class="panel-head panel-head--compact">
                      ${renderSectionHeading(
                        "Package status",
                        lane?.lane?.label || card.packagePanel?.label || "Current lane package",
                        "Each lane can generate Word and JSON. Approved and submitted snapshots stay visible here without repeating the whole case context.",
                      )}
                    </div>
                    <div class="key-value-list">
                      ${renderKeyValueRow("Report ID", lane?.package?.reportId || card.packagePanel?.reportId || "No report ID yet")}
                      ${renderKeyValueRow("Package status", lane?.package?.status || card.packagePanel?.status || "Draft")}
                      ${renderKeyValueRow("Readiness", lane?.package?.packageReadiness || card.packagePanel?.packageReadiness || "Pending")}
                      ${renderKeyValueRow("Revision", `${lane?.package?.packageRevision || card.packagePanel?.packageRevision || 1}`)}
                      ${renderKeyValueRow("Owner", formatOwnerDisplay(lane?.lane?.owner || card.packagePanel?.owner || card.case.currentOwner || "Unassigned"))}
                    </div>
                    <div class="stack-card">
                      <strong>Receipt and retention</strong>
                      <p>${escapeHtml(
                        card.receiptSummary
                          ? `${card.receiptSummary.status} · ${formatIsoOrFallback(card.receiptSummary.submittedAt, "Pending")} · ${card.receiptSummary.receiptId || "No receipt ID"}`
                          : "No submission receipt is retained yet.",
                      )}</p>
                    </div>
                    <div class="stack-card">
                      <strong>User notice</strong>
                      <p>${escapeHtml(card.userNotice?.detail || "No user-notice wording is staged yet.")}</p>
                      ${card.userNotice?.state ? renderChip(card.userNotice.state, liveReportingStatusTone(card.userNotice.state)) : ""}
                    </div>
                  </article>
                </div>
              </section>
            </article>
          `
          : `
            <article class="panel span-12">
              <div class="empty-card">Select one case above to open the full case card.</div>
            </article>
          `
      }
    </section>
  `;
}

function renderLiveReportingCaseQueueRow(
  row: LiveReportingQueueRow,
  active: boolean,
) {
  return `
    <tr
      class="table-row reporting-case-row${active ? " is-active" : ""}"
      data-live-case="${escapeHtml(row.caseId)}"
      role="button"
      tabindex="0"
      aria-pressed="${active ? "true" : "false"}"
      ${renderTitleAttr("Open this case card and continue work inside the same case.")}
    >
      <td>
        <div class="reporting-case-id-cell">
          <button
            type="button"
            class="ghost-btn reporting-open-case-btn"
            data-live-case="${escapeHtml(row.caseId)}"
            ${renderTitleAttr("Open this case.")}
          >
            ${escapeHtml(row.caseKey)}
          </button>
          <small class="reporting-case-open-hint">${
            row.vulnerabilityId
              ? `Tracking ID: ${escapeHtml(row.vulnerabilityId)}`
              : "Open case"
          }</small>
        </div>
      </td>
      <td>
        <div class="chip-row">
          ${renderLiveReportingPathChip(row.pathType)}
          ${renderChip(formatLiveSeverity(row.severity), liveReportingSeverityTone(row.severity))}
        </div>
      </td>
      <td>
        <strong>${escapeHtml(row.caseTitle)}</strong>
        <span>${escapeHtml(row.badges.join(" · ") || "No additional case badge")}</span>
      </td>
      <td>${escapeHtml(row.productSummary)}</td>
      <td>${escapeHtml(row.currentStep)}</td>
      <td>${escapeHtml(formatIsoOrFallback(row.nextDeadlineAt, "No deadline"))}</td>
      <td>${escapeHtml(formatOwnerDisplay(row.currentOwner || "Unassigned"))}</td>
      <td>${escapeHtml(row.statusLabel)}</td>
    </tr>
  `;
}

function renderLiveReportingPathChip(pathType: string) {
  if (pathType === "AEV") {
    return renderChip("Actively exploited vulnerability", "amber");
  }

  if (pathType === "SEVERE_INCIDENT") {
    return renderChip("Severe incident", "rose");
  }

  return renderChip("Assessment", "navy");
}

function renderLiveReportingProgressStep(
  caseId: string,
  lane: NonNullable<LiveReportingCaseCard["rail"]>["lanes"][number],
  active: boolean,
) {
  const toneClass =
    lane.state === "LOCKED"
      ? "is-locked"
      : lane.state === "READ_ONLY"
        ? "is-complete"
        : active
          ? "is-active"
          : "is-pending";
  const laneClass =
    lane.laneType === "EARLY_WARNING_24H"
      ? "is-24h"
      : lane.laneType === "NOTIFICATION_72H"
        ? "is-72h"
        : lane.laneType === "FINAL_REPORT"
          ? "is-final"
          : "is-notice";
  const disabled = lane.state === "LOCKED";

  return `
    <div class="reporting-progress-lane">
      <button
        type="button"
        class="reporting-progress-step ${toneClass} ${laneClass}"
        ${disabled ? `disabled aria-disabled="true"` : `data-live-case="${escapeHtml(caseId)}" data-live-lane="${escapeHtml(lane.laneType)}"`}
        ${renderTitleAttr(
          disabled
            ? "This lane is locked until the previous legal step is completed."
            : "Open this lane inside the current case card.",
        )}
      >
        <span class="reporting-progress-label">${escapeHtml(liveLaneShortLabel(lane.label))}</span>
      </button>
      <div class="reporting-progress-meta">
        <strong>${escapeHtml(liveLaneStateLabel(lane.state, lane.packageStatus))}</strong>
        <small>${escapeHtml(formatIsoOrFallback(lane.dueAt, "No deadline"))}</small>
        <small>${escapeHtml(formatOwnerDisplay(lane.owner || "Unassigned"))}</small>
      </div>
    </div>
  `;
}

function resetLiveLaneDraftState() {
  state.liveLaneDraftValues = {};
  state.liveLaneDraftCaseId = "";
  state.liveLaneDraftLaneType = "";
  state.liveLaneDraftDirty = false;
  state.liveLaneDraftSaving = false;
  state.liveLanePackageGenerating = false;
  state.liveLaneNotice = "";
  state.liveLaneNoticeTone = "navy";
}

function getLiveLaneOwnerFieldKey(laneType: string) {
  if (laneType === "USER_NOTICE") {
    return "psirt_notice_owner";
  }

  if (laneType === "FINAL_REPORT") {
    return "psirt_final_owner";
  }

  return "psirt_owner";
}

function normalizeLiveDraftValue(value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch (_) {
    return String(value);
  }
}

function formatLiveDateTimeLocalValue(value: unknown) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return "";
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return normalized;
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function normalizeLiveDateTimeToIso(value: unknown) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return "";
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return normalized;
  }

  return parsed.toISOString();
}

function resolveLiveLaneOwnerValue(
  value: unknown,
  ownerFieldKey: string,
  fallback = "",
) {
  const member =
    findCraTeamMemberByValue(String(value || ""), ownerFieldKey) ||
    findCraTeamMemberByValue(fallback, ownerFieldKey);
  return member?.userEmail || "";
}

function getLiveLaneFormSchema(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail,
): LiveLaneFormField[] {
  const pathType = lane.lane.pathType || card.case.pathType;
  const ownerFieldKey = getLiveLaneOwnerFieldKey(lane.lane.laneType);

  switch (lane.lane.laneType) {
    case "EARLY_WARNING_24H":
      return [
        {
          key: "ownerUserId",
          label: "Lane owner",
          kind: "owner_select",
          ownerFieldKey,
          hint: "Pick the tenant CRA member responsible for the current 24-hour filing lane.",
          required: true,
        },
        {
          key: "awarenessBasis",
          label: "Awareness basis",
          kind: "textarea",
          hint: "Record what made PSIRT aware and why this case is entering the 24-hour track now.",
          placeholder: "Example: Customer email plus PSIRT validation confirms credible awareness of exploitation / incident scope.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: pathType === "SEVERE_INCIDENT" ? "initialAssessment" : "natureOfExploit",
          label:
            pathType === "SEVERE_INCIDENT"
              ? "Initial incident assessment"
              : "Known exploitation signal",
          kind: "textarea",
          hint:
            pathType === "SEVERE_INCIDENT"
              ? "Summarize the currently known impact, affected systems, and why the incident is severe."
              : "Summarize the currently known malicious exploitation pattern or observed exploit activity.",
          placeholder:
            pathType === "SEVERE_INCIDENT"
              ? "Example: Update channel compromise may affect deployed gateways in EU production clusters."
              : "Example: Multiple customer reports and analyst review indicate active exploitation against exposed management interfaces.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "customerImpactSummary",
          label: "Known customer or operator impact",
          kind: "textarea",
          hint: "Keep the current impact story short, factual, and useful for the next filing step.",
          placeholder: "Example: No confirmed data loss yet, but affected operators may face elevated takeover risk.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "sensitivityAssessment",
          label: "Sensitivity or authority note",
          kind: "textarea",
          hint: "Capture any authority-facing handling note, public sensitivity, or disclosure caution.",
          placeholder: "Example: Keep technical indicators high-level until user mitigation wording is aligned.",
          rows: 3,
          fullWidth: true,
        },
      ];
    case "NOTIFICATION_72H":
      return [
        {
          key: "ownerUserId",
          label: "Lane owner",
          kind: "owner_select",
          ownerFieldKey,
          hint: "Pick the tenant CRA member leading the 72-hour filing package.",
          required: true,
        },
        {
          key: "awarenessBasis",
          label:
            pathType === "SEVERE_INCIDENT"
              ? "Nature of incident"
              : "Nature of vulnerability",
          kind: "textarea",
          hint:
            pathType === "SEVERE_INCIDENT"
              ? "Describe the incident in business-clear language for the 72-hour notification."
              : "Describe the vulnerability clearly enough for the 72-hour notification package.",
          placeholder:
            pathType === "SEVERE_INCIDENT"
              ? "Example: Unauthorized code reached the product update path and affected integrity controls."
              : "Example: Authentication bypass in gateway management flow allows privilege escalation when exposed.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "natureOfExploit",
          label:
            pathType === "SEVERE_INCIDENT"
              ? "Observed trigger or threat activity"
              : "General nature of exploit",
          kind: "textarea",
          hint:
            pathType === "SEVERE_INCIDENT"
              ? "Summarize the observed trigger, malicious act, or threat activity behind the incident."
              : "Summarize how the exploit is being used or observed in the field.",
          placeholder:
            pathType === "SEVERE_INCIDENT"
              ? "Example: Compromised signing path and malicious package propagation are under active containment."
              : "Example: Exploit attempts are targeting public management portals with repeated token bypass behaviour.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "initialAssessment",
          label: "Current impact assessment",
          kind: "textarea",
          hint: "Explain affected scope, current confidence, and what is still being validated.",
          placeholder: "Example: EU customer deployments are under review; no confirmed fleet-wide compromise yet.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "correctiveMeasures",
          label: "Corrective or mitigating measures taken",
          kind: "textarea",
          hint: "List the measures already taken internally or provided to customers.",
          placeholder: "Example: Access control tightened, exposure reduced, and mitigation bulletin drafted for affected operators.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "userMitigation",
          label: "What users can do now",
          kind: "textarea",
          hint: "Keep this aligned with the future user-notice wording.",
          placeholder: "Example: Restrict external management access, rotate credentials, and apply the interim configuration guidance.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "sensitivityAssessment",
          label: "Sensitivity or authority note",
          kind: "textarea",
          hint: "Capture legal / authority caution, uncertainty, or disclosure sensitivity.",
          placeholder: "Example: Public disclosure remains controlled until customer notice and regulator filing align.",
          rows: 3,
          fullWidth: true,
        },
      ];
    case "FINAL_REPORT":
      return [
        {
          key: "ownerUserId",
          label: "Lane owner",
          kind: "owner_select",
          ownerFieldKey,
          hint: "Pick the tenant CRA member currently responsible for the final package.",
          required: true,
        },
        {
          key: "fixAvailableAt",
          label: "Corrective or mitigating measure available at",
          kind: "datetime",
          hint:
            pathType === "AEV"
              ? "Required for actively exploited vulnerability final reporting. This starts the 14-day final-report clock."
              : "Optional for severe incidents. Keep this timestamp if a concrete fix-available point is known.",
          required: pathType === "AEV",
          fullWidth: true,
        },
        {
          key: "awarenessBasis",
          label:
            pathType === "SEVERE_INCIDENT"
              ? "Detailed incident description"
              : "Vulnerability description",
          kind: "textarea",
          hint:
            pathType === "SEVERE_INCIDENT"
              ? "Describe what happened, how it unfolded, and what is now confirmed."
              : "Describe the vulnerability, affected release scope, and the final confirmed story.",
          placeholder:
            pathType === "SEVERE_INCIDENT"
              ? "Example: Incident timeline confirms compromise path, affected release channel, and containment scope."
              : "Example: Final analysis confirms the affected authentication flow, impacted releases, and exploit window.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "customerImpactSummary",
          label: "Severity and impact",
          kind: "textarea",
          hint: "State customer / operator impact clearly, including residual risk if any remains.",
          placeholder: "Example: Exploitation could allow elevated control of exposed product instances before mitigation was applied.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "mitigationPlan",
          label:
            pathType === "SEVERE_INCIDENT"
              ? "Applied and ongoing mitigation measures"
              : "Security update or corrective measures available",
          kind: "textarea",
          hint:
            pathType === "SEVERE_INCIDENT"
              ? "Describe what is already mitigated and what remains ongoing."
              : "Describe the corrective measure or security update that is now available.",
          placeholder:
            pathType === "SEVERE_INCIDENT"
              ? "Example: Signing path rotated, trust anchors updated, and downstream packages reissued."
              : "Example: Hotfix package and configuration guidance are now available to affected customers.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "workaroundOrPatchInformation",
          label: "Workaround or patch detail",
          kind: "textarea",
          hint: "Capture the final operator-facing patch / workaround note that supports the final filing package.",
          placeholder: "Example: Patch bundle 1.8.3 plus temporary network restriction guidance for customers not yet patched.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "authorityStatus",
          label: "Filing handoff note",
          kind: "textarea",
          hint: "Use this for the final authority-facing or compliance handoff note.",
          placeholder: "Example: Final package ready for compliance submission with retained evidence and release note linkage.",
          rows: 3,
          fullWidth: true,
        },
      ];
    case "USER_NOTICE":
    default:
      return [
        {
          key: "noticeOwnerUserId",
          label: "Notice owner",
          kind: "owner_select",
          ownerFieldKey,
          hint: "Pick the tenant CRA member who owns the customer-facing notice wording.",
          required: true,
        },
        {
          key: "noticeSummary",
          label: "User notice summary",
          kind: "textarea",
          hint: "Write the short customer-facing summary that explains why this notice exists.",
          placeholder: "Example: We identified a product security issue affecting selected releases and are issuing mitigation guidance.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "whatUsersShouldDoNow",
          label: "What users should do now",
          kind: "textarea",
          hint: "Keep this action-oriented and suitable for direct customer communication.",
          placeholder: "Example: Limit exposure, apply the temporary configuration guidance, and prepare to install the released update.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "workaroundOrPatchInformation",
          label: "Workaround or patch information",
          kind: "textarea",
          hint: "Explain the workaround or patch path in plain language.",
          placeholder: "Example: Update package 1.8.3 is available; customers who cannot patch immediately should apply the interim restriction policy.",
          required: true,
          rows: 4,
          fullWidth: true,
        },
        {
          key: "supportContactAndChannel",
          label: "Support contact and channel",
          kind: "textarea",
          hint: "Tell customers how to get help or report follow-up concerns.",
          placeholder: "Example: security@theone.example · customer advisory portal · tenant support hotline",
          required: true,
          rows: 3,
          fullWidth: true,
        },
      ];
  }
}

function buildLiveLaneDraftSeed(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail,
  schema: LiveLaneFormField[],
) {
  const seed: Record<string, string> = {};

  schema.forEach((field) => {
    let candidate: unknown = lane.draft?.[field.key];

    if (!candidate && field.key === "noticeSummary") {
      candidate = card.userNotice?.detail || "";
    }

    if (!candidate && field.key === "awarenessBasis") {
      candidate = card.qualification?.evidenceBasis || card.qualification?.rationale || "";
    }

    if (!candidate && field.key === "customerImpactSummary") {
      candidate = card.case.caseSummary || "";
    }

    if (!candidate && field.key === "fixAvailableAt") {
      candidate = card.case.fixAvailableAt || "";
    }

    if (field.kind === "owner_select") {
      seed[field.key] = resolveLiveLaneOwnerValue(
        candidate,
        field.ownerFieldKey || getLiveLaneOwnerFieldKey(lane.lane.laneType),
        lane.lane.owner || card.case.currentOwner || "",
      );
      return;
    }

    seed[field.key] = normalizeLiveDraftValue(candidate);
  });

  return seed;
}

function syncLiveLaneDraftState(
  card: LiveReportingCaseCard | null,
  lane: LiveReportingLaneDetail | null,
  force = false,
) {
  if (!card || !lane) {
    resetLiveLaneDraftState();
    return;
  }

  if (
    !force &&
    state.liveLaneDraftCaseId === card.case.caseId &&
    state.liveLaneDraftLaneType === lane.lane.laneType
  ) {
    return;
  }

  const schema = getLiveLaneFormSchema(card, lane);
  state.liveLaneDraftValues = buildLiveLaneDraftSeed(card, lane, schema);
  state.liveLaneDraftCaseId = card.case.caseId;
  state.liveLaneDraftLaneType = lane.lane.laneType;
  state.liveLaneDraftDirty = false;
  state.liveLaneDraftSaving = false;
  state.liveLanePackageGenerating = false;
  state.liveLaneNotice = "";
  state.liveLaneNoticeTone = "navy";
}

function isLiveLaneEditable(
  lane: LiveReportingLaneDetail | null,
  selectedLaneState:
    | NonNullable<LiveReportingCaseCard["rail"]>["lanes"][number]
    | null,
) {
  if (!lane || !selectedLaneState) {
    return false;
  }

  if (selectedLaneState.state === "LOCKED" || selectedLaneState.state === "READ_ONLY") {
    return false;
  }

  if (state.role === "legal") {
    return false;
  }

  if (state.role === "product_manager") {
    return lane.lane.laneType === "FINAL_REPORT" || lane.lane.laneType === "USER_NOTICE";
  }

  return lane.lane.editableNow !== false;
}

function collectLiveLaneMissingFields(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail,
) {
  return getLiveLaneFormSchema(card, lane)
    .filter((field) => field.required)
    .filter((field) => !String(state.liveLaneDraftValues[field.key] || "").trim())
    .map((field) => field.label);
}

function renderLiveLaneEditorField(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail,
  field: LiveLaneFormField,
  editable: boolean,
  missingLabels: string[],
  showValidation: boolean,
) {
  const value = String(state.liveLaneDraftValues[field.key] || "");
  const invalid =
    editable &&
    showValidation &&
    field.required &&
    missingLabels.includes(field.label);
  const fieldClass = [
    "workflow-field",
    field.fullWidth ? "workflow-field--full" : "",
    invalid ? "workflow-field--invalid" : "",
    !editable ? "workflow-field--readonly" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (field.kind === "owner_select") {
    const options = getCraOwnerOptions(
      field.ownerFieldKey || getLiveLaneOwnerFieldKey(lane.lane.laneType),
      lane.lane.owner || card.case.currentOwner || "",
    );

    return `
      <label class="${fieldClass}">
        <span>${escapeHtml(field.label)}</span>
        <select
          data-live-lane-field="${escapeHtml(field.key)}"
          data-live-owner-field-key="${escapeHtml(field.ownerFieldKey || getLiveLaneOwnerFieldKey(lane.lane.laneType))}"
          ${editable ? "" : "disabled"}
        >
          <option value="">Select one tenant CRA owner</option>
          ${options
            .map(
              (option) => `
                <option
                  value="${escapeHtml(option.value)}"
                  ${option.value === value ? "selected" : ""}
                  ${option.disabled ? "disabled" : ""}
                >
                  ${escapeHtml(option.label)}
                </option>
              `,
            )
            .join("")}
        </select>
        <small class="workflow-field-hint">${escapeHtml(field.hint)}</small>
        ${invalid ? `<small class="workflow-field-error">${escapeHtml(field.label)} is required before the lane package can be generated.</small>` : ""}
      </label>
    `;
  }

  if (field.kind === "datetime") {
    return `
      <label class="${fieldClass}">
        <span>${escapeHtml(field.label)}</span>
        <input
          type="datetime-local"
          data-live-lane-field="${escapeHtml(field.key)}"
          value="${escapeHtml(formatLiveDateTimeLocalValue(value))}"
          ${editable ? "" : "readonly"}
          ${editable ? "" : "disabled"}
        />
        <small class="workflow-field-hint">${escapeHtml(field.hint)}</small>
        ${invalid ? `<small class="workflow-field-error">${escapeHtml(field.label)} is required before the lane package can be generated.</small>` : ""}
      </label>
    `;
  }

  return `
    <label class="${fieldClass}">
      <span>${escapeHtml(field.label)}</span>
      <textarea
        rows="${field.rows || 4}"
        data-live-lane-field="${escapeHtml(field.key)}"
        placeholder="${escapeHtml(field.placeholder || "")}"
        ${editable ? "" : "readonly"}
      >${escapeHtml(value)}</textarea>
      <small class="workflow-field-hint">${escapeHtml(field.hint)}</small>
      ${invalid ? `<small class="workflow-field-error">${escapeHtml(field.label)} is required before the lane package can be generated.</small>` : ""}
    </label>
  `;
}

function renderLiveLaneEditor(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail | null,
  selectedLaneState:
    | NonNullable<LiveReportingCaseCard["rail"]>["lanes"][number]
    | null,
) {
  if (!lane) {
    return `<div class="empty-card">Open a lane to edit the current case package.</div>`;
  }

  const editable = isLiveLaneEditable(lane, selectedLaneState);
  const schema = getLiveLaneFormSchema(card, lane);
  const missingLabels = collectLiveLaneMissingFields(card, lane);
  const showValidation =
    editable && (state.liveLaneDraftDirty || state.liveLaneNoticeTone === "rose");
  const laneLabel = lane.lane.label || "selected lane";
  const showEditorActions = state.role !== "legal";

  return `
    <article class="template-section">
      <div class="template-section-head">
        <strong>Fill lane content</strong>
        <p>Work directly inside this case card. Save the lane draft, then generate the Word / JSON package for approval or filing.</p>
      </div>
      ${
        state.liveLaneNotice
          ? `
            <article class="workflow-callout workflow-callout--${state.liveLaneNoticeTone}">
              <strong>${escapeHtml(state.liveLaneNoticeTone === "rose" ? "Needs attention" : "Lane update")}</strong>
              <p>${escapeHtml(state.liveLaneNotice)}</p>
            </article>
          `
          : ""
      }
      ${
        showValidation && missingLabels.length
          ? `
            <article class="workflow-callout workflow-callout--rose workflow-callout--validation">
              <strong>Complete these required fields before generating the package</strong>
              <ul class="simple-list">
                ${missingLabels.map((label) => `<li>${escapeHtml(label)}</li>`).join("")}
              </ul>
            </article>
          `
          : ""
      }
      ${
        editable
          ? `
            <div class="workflow-form-grid live-lane-form">
              ${schema
                .map((field) =>
                  renderLiveLaneEditorField(
                    card,
                    lane,
                    field,
                    editable,
                    missingLabels,
                    showValidation,
                  ),
                )
                .join("")}
            </div>
          `
          : `
            <div class="empty-card">
              ${escapeHtml(
                selectedLaneState?.state === "LOCKED"
                  ? "This lane is locked until the earlier legal step is completed."
                  : state.role === "legal"
                    ? `Compliance reviews and submits from this case card, but editing stays with PSIRT / Product roles for ${laneLabel}.`
                  : `This ${laneLabel} package is already completed. You can review the saved snapshot and downloads, but editing is now read-only.`,
              )}
            </div>
          `
      }
      ${
        showEditorActions
          ? `
            <div class="reporting-inline-actions reporting-inline-actions--editor">
              <button
                class="ghost-btn"
                type="button"
                data-live-lane-save="${escapeHtml(card.case.caseId)}"
                data-live-lane-type="${escapeHtml(lane.lane.laneType)}"
                ${editable && !state.liveLaneDraftSaving && !state.liveLanePackageGenerating ? "" : "disabled"}
              >
                ${state.liveLaneDraftSaving ? "Saving..." : "Save draft"}
              </button>
              <button
                class="primary-btn"
                type="button"
                data-live-lane-generate="${escapeHtml(card.case.caseId)}"
                data-live-lane-type="${escapeHtml(lane.lane.laneType)}"
                ${editable && !state.liveLaneDraftSaving && !state.liveLanePackageGenerating ? "" : "disabled"}
                ${renderTitleAttr(
                  missingLabels.length
                    ? "Complete the required lane fields first."
                    : "Generate the current lane's Word and JSON package.",
                )}
              >
                ${state.liveLanePackageGenerating ? "Generating..." : "Generate Word / JSON"}
              </button>
            </div>
          `
          : ""
      }
    </article>
  `;
}

function resolveLiveLaneRequiredFields(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail | null,
) {
  if (!lane) {
    return [];
  }

  if (lane.requiredFields?.length) {
    return lane.requiredFields;
  }

  return getLiveLaneFormSchema(card, lane).map((field) => ({
    label: field.label,
    required: Boolean(field.required),
  }));
}

function renderLiveReportingDownloads(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail | null,
) {
  const packageId =
    lane?.package?.packageId || card.packagePanel?.packageId || "";
  if (!packageId) {
    return `
      <button class="ghost-btn" disabled>Report Word</button>
      <button class="ghost-btn" disabled>Report JSON</button>
    `;
  }

  return `
    <button class="primary-btn" data-report-export="${escapeHtml(packageId)}" data-report-export-format="docx">Report Word</button>
    <button class="ghost-btn" data-report-export="${escapeHtml(packageId)}" data-report-export-format="json">Report JSON</button>
  `;
}

function renderLiveReportingValidationSummary(lane: LiveReportingLaneDetail | null) {
  if (!lane || lane.validation.valid) {
    return "";
  }

  return `
    <article class="workflow-callout workflow-callout--amber">
      <strong>Required before continuing</strong>
      <ul class="simple-list">
        ${lane.validation.blockingMessages
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join("")}
      </ul>
    </article>
  `;
}

function renderLiveLaneDraftPreview(lane: LiveReportingLaneDetail | null) {
  const entries = Object.entries(lane?.draft || {}).filter(([, value]) => {
    if (value === null || value === undefined) {
      return false;
    }
    return String(value).trim().length > 0;
  });

  if (!entries.length) {
    return `<div class="empty-card">No saved lane draft values are visible yet.</div>`;
  }

  return `
    <div class="key-value-list">
      ${entries
        .slice(0, 8)
        .map(([key, value]) =>
          renderKeyValueRow(
            humanizeLiveDraftKey(key),
            typeof value === "string" ? value : JSON.stringify(value),
          ),
        )
        .join("")}
    </div>
  `;
}

function renderLiveReportingRoleActions(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail | null,
  selectedLaneState:
    | NonNullable<LiveReportingCaseCard["rail"]>["lanes"][number]
    | null,
) {
  const actions: string[] = [];
  const packageId = lane?.package?.packageId || card.packagePanel?.packageId || "";
  const laneType = lane?.lane?.laneType || selectedLaneState?.laneType || "";
  const isStatutoryLane = laneType && laneType !== "USER_NOTICE";
  const laneCompleted = selectedLaneState?.state === "READ_ONLY";
  const laneLocked = selectedLaneState?.state === "LOCKED";
  const packageStatus = String(lane?.package?.status || card.packagePanel?.status || "").toUpperCase();
  const hasValidationBlocking = Boolean(lane?.validation?.blockingMessages?.length);
  const validationBlockerHint = lane?.validation?.blockingMessages?.[0] || "Resolve lane blockers before continuing.";

  if (state.role === "psirt" && isStatutoryLane) {
    actions.push(
      laneLocked
        ? `<button class="primary-btn" disabled ${renderTitleAttr("Finish the prior legal lane first.")}>Lane locked</button>`
        : hasValidationBlocking
          ? `<button class="primary-btn" disabled ${renderTitleAttr(validationBlockerHint)}>Resolve blockers first</button>`
        : !packageId
          ? `<button class="primary-btn" disabled ${renderTitleAttr("Generate the current lane package before PSIRT approval.")}>Generate package first</button>`
        : laneCompleted
          ? `<button class="ghost-btn" disabled ${renderTitleAttr("This lane is already completed and stays read-only.")}>Approved / submitted</button>`
          : `<button class="primary-btn" data-live-lane-approve="${escapeHtml(card.case.caseId)}" data-live-lane-type="${escapeHtml(laneType)}" data-live-package-id="${escapeHtml(packageId)}">Approve ${escapeHtml(lane?.lane?.label || "selected lane")}</button>`,
    );
  }

  if (state.role === "legal" && isStatutoryLane) {
    actions.push(
      !packageId
        ? `<button class="primary-btn" disabled ${renderTitleAttr("Generate and approve the lane package before compliance can submit it.")}>Waiting for generated package</button>`
        : hasValidationBlocking
          ? `<button class="primary-btn" disabled ${renderTitleAttr(validationBlockerHint)}>Resolve blockers first</button>`
        : packageStatus === "APPROVED"
        ? `<button class="primary-btn" data-live-lane-submit="${escapeHtml(card.case.caseId)}" data-live-lane-type="${escapeHtml(laneType)}" data-live-package-id="${escapeHtml(packageId)}">Submit ${escapeHtml(lane?.lane?.label || "selected lane")}</button>`
        : `<button class="primary-btn" disabled ${renderTitleAttr("PSIRT approval is still required before compliance can submit this package.")}>Waiting for PSIRT approval</button>`,
    );
  }

  if (laneType === "USER_NOTICE") {
    actions.push(
      !packageId
        ? `<button class="primary-btn" disabled ${renderTitleAttr("Generate the user-notice package before publishing it.")}>Generate notice package first</button>`
        : packageStatus === "SUBMITTED"
          ? `<button class="ghost-btn" disabled ${renderTitleAttr("This user notice is already marked as published.")}>Published</button>`
          : `<button class="primary-btn" data-live-lane-submit="${escapeHtml(card.case.caseId)}" data-live-lane-type="${escapeHtml(laneType)}" data-live-package-id="${escapeHtml(packageId)}">Publish user notice</button>`,
    );
  }

  if (state.role === "product_manager" && card.case.qualificationState === "ASSESSMENT") {
    actions.push(
      `<button class="ghost-btn" data-view="products">Open affected products</button>`,
    );
  }

  if (packageId) {
    actions.push(
      `<button class="ghost-btn" data-report-export="${escapeHtml(packageId)}" data-report-export-format="docx">Download Word</button>`,
      `<button class="ghost-btn" data-report-export="${escapeHtml(packageId)}" data-report-export-format="json">Download JSON</button>`,
    );
  }

  return actions.length
    ? `<div class="chip-row">${actions.join("")}</div>`
    : `<div class="empty-card">No direct action is available for this lane yet.</div>`;
}

function buildLiveReportingNextStep(
  card: LiveReportingCaseCard,
  lane: LiveReportingLaneDetail | null,
  selectedLaneState:
    | NonNullable<LiveReportingCaseCard["rail"]>["lanes"][number]
    | null,
) {
  if (card.case.qualificationState === "ASSESSMENT") {
    return "PSIRT still needs to confirm whether this intake stays in assessment or enters the AEV / Severe Incident reporting path.";
  }

  if (selectedLaneState?.state === "LOCKED") {
    return "Finish the earlier legal lane first. Once the prior lane is approved or submitted, this lane unlocks automatically.";
  }

  if (selectedLaneState?.state === "READ_ONLY") {
    return "This lane is already completed. Review the retained package and move to the next active lane in the rail.";
  }

  if (state.role === "legal") {
    return packageNeedsComplianceSubmission(lane)
      ? "Compliance should download the current package, submit it through SRP, and record the receipt immediately after filing."
      : "Wait for PSIRT approval or keep the receipt and retention details current.";
  }

  return lane?.lane?.laneType === "USER_NOTICE"
    ? "Keep the affected-user wording aligned with the approved technical story, then publish and retain the communication proof."
    : "Review the current package against the case facts, then approve it for the next role in the sequence.";
}

function packageNeedsComplianceSubmission(lane: LiveReportingLaneDetail | null) {
  return String(lane?.package?.status || "").toUpperCase() === "APPROVED";
}

function formatIsoOrFallback(value: string | null | undefined, fallback: string) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return fallback;
  }

  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return normalized;
  }

  return date.toLocaleString("zh-HK", {
    hour: "2-digit",
    minute: "2-digit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function formatLiveSeverity(severity: string) {
  if (severity === "CRITICAL") {
    return "Critical";
  }
  if (severity === "MEDIUM") {
    return "Medium";
  }
  return "High";
}

function liveReportingSeverityTone(severity: string): Tone {
  if (severity === "CRITICAL") {
    return "rose";
  }
  if (severity === "HIGH") {
    return "amber";
  }
  return "navy";
}

function liveReportingHelpTone(color: string): Tone {
  if (color === "red") {
    return "rose";
  }
  if (color === "orange") {
    return "amber";
  }
  return "navy";
}

function liveReportingStatusTone(value: string): Tone {
  return statusTone(value || "pending");
}

function liveLaneShortLabel(label: string) {
  const normalized = String(label || "").toLowerCase();
  if (normalized.includes("24")) {
    return "24 hr";
  }
  if (normalized.includes("72")) {
    return "72 hr";
  }
  if (normalized.includes("user")) {
    return "User notice";
  }
  return "Final report";
}

function liveLaneStateLabel(stateValue: string, packageStatus: string | null) {
  if (stateValue === "READ_ONLY") {
    return String(packageStatus || "Completed");
  }
  if (stateValue === "CURRENT") {
    return "Current";
  }
  if (stateValue === "LOCKED") {
    return "Locked";
  }
  return "Ready";
}

function humanizeLiveDraftKey(value: string) {
  return String(value || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (match) => match.toUpperCase());
}

function renderReportingWorkspace(activeObligation: ReportingObligation | null, obligations: ReportingObligation[]) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const scopedProductIds = new Set(scopedProducts.map((item) => item.id));
  const scopedCases = getRoleScopedCases(state.role, scopedProducts);
  const portfolio = buildProductPortfolio(scopedProducts);
  const filteredObligations = obligations.filter((item) =>
    matchesReportingFilter(item, state.reportingFilter),
  );
  const caseRows = buildReportingCaseBoardRows(
    scopedCases,
    filteredObligations,
    obligations,
  );
  const selectedCaseRow =
    caseRows.find((item) => item.caseRecord.id === state.reportingOpenedCaseId) ||
    null;
  const selectedCase = selectedCaseRow?.caseRecord || null;
  const selectedCaseObligations = selectedCase
    ? selectedCaseRow?.allObligations ||
      getSortedCaseObligations(selectedCase.id, obligations)
    : [];
  const selectedLaneAccess = buildCaseLaneAccessMap(selectedCaseObligations);
  const selectedObligation = selectedCase
    ? selectPreferredCaseLane(
        selectedCaseObligations,
        state.activeCaseId === selectedCase.id
          ? state.activeObligationId || activeObligation?.id
          : "",
      )
    : null;
  const selectedLaneAccessState: ReportingLaneAccessState = selectedObligation
    ? selectedLaneAccess.laneStates[selectedObligation.id] || "locked"
    : "locked";
  const selectedLaneReadOnly = selectedLaneAccessState === "completed";
  const selectedLaneLocked = selectedLaneAccessState === "locked";
  const selectedReport = resolveLaneReport(selectedObligation);
  const selectedProducts = scopedProducts.filter(
    (item) =>
      selectedCase?.affectedProductIds.includes(item.id) &&
      scopedProductIds.has(item.id),
  );
  const selectedSubmission =
    (selectedReport &&
      SUBMISSION_LOGS.find((item) => item.reportId === selectedReport.id)) ||
    (selectedObligation &&
      SUBMISSION_LOGS.find(
        (item) =>
          item.caseId === selectedObligation.caseId &&
          item.artefactType ===
            mapObligationToReportType(selectedObligation.type),
      )) ||
    null;
  const roleBrief = buildReportingRoleBrief(
    state.role,
    selectedObligation,
    selectedCase,
    selectedReport,
    selectedSubmission,
    obligations,
  );
  const inlineWorkflow =
    selectedLaneReadOnly || selectedLaneLocked
      ? ""
      : getInlineReportingWorkflow(state.role, selectedObligation);
  syncReportingInlineWorkflow(
    inlineWorkflow,
    selectedLaneLocked ? null : selectedObligation,
  );
  const reportingFilters: Array<{
    key: ReportingFilterKey;
    label: string;
    count: number;
  }> = [
    {
      key: "all",
      label: "All cases",
      count: countCasesMatchingReportingFilter(obligations, "all"),
    },
    {
      key: "blocked",
      label: "Blocked cases",
      count: countCasesMatchingReportingFilter(obligations, "blocked"),
    },
    {
      key: "due_24h",
      label: "24h due cases",
      count: countCasesMatchingReportingFilter(obligations, "due_24h"),
    },
    {
      key: "due_72h",
      label: "72h cases",
      count: countCasesMatchingReportingFilter(obligations, "due_72h"),
    },
    {
      key: "user_notice",
      label: "User-notice cases",
      count: countCasesMatchingReportingFilter(obligations, "user_notice"),
    },
  ];
  const detailTimeline = selectedCase
    ? [...selectedCase.timeline, ...(selectedReport?.timeline ?? [])].sort(
        (left, right) => right.at.localeCompare(left.at),
      )
    : [];
  const selectedCaseDescription = selectedCase
    ? describeCaseSummary(selectedCase, selectedProducts)
    : "";
  const currentStatusLabel = selectedObligation
    ? `${formatReportingLaneShortLabel(selectedObligation.type)} reporting`
    : "Select one case";
  const selectedSbomLabels = selectedProducts
    .map((item) => item.sbomLinkageId || "")
    .filter(Boolean);
  const selectedHbomLabels = selectedProducts
    .map((item) => item.hbomLinkageId || "")
    .filter(Boolean);
  const caseContextCollapsed = state.collapsedPanels.reporting_case_context;
  const reportDownloadActions =
    selectedReport && isDownloadableReport(selectedReport)
      ? `
          <button class="primary-btn" data-report-export="${escapeHtml(selectedReport.id)}" data-report-export-format="docx" ${renderTitleAttr("Download the current Word report package for this case lane.")}>Report Word</button>
          <button class="ghost-btn" data-report-export="${escapeHtml(selectedReport.id)}" data-report-export-format="json" ${renderTitleAttr("Download the current JSON report package for this case lane.")}>Report JSON</button>
        `
      : `<button class="ghost-btn" disabled ${renderTitleAttr("Select a reportable 24h, 72h, or final lane before downloading a report package.")}>Report Word</button>
         <button class="ghost-btn" disabled ${renderTitleAttr("Select a reportable 24h, 72h, or final lane before downloading a report package.")}>Report JSON</button>`;

  return `
    <section class="content-grid">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Follow Up Current Cases",
            "Clickable case table",
            "Choose one case from the table. The selected case then opens as one case card with a visible reporting rail and a single step-by-step work area below.",
          )}
          ${renderChip(`${caseRows.length} visible`, "teal")}
        </div>
        <div class="filter-group">
          ${reportingFilters
            .map(
              (item) => `
                <button
                  class="ghost-btn${state.reportingFilter === item.key ? " is-active" : ""}"
                  data-reporting-filter="${item.key}"
                  ${renderTitleAttr("Apply this reporting case filter.")}
                >
                  ${escapeHtml(item.label)} (${item.count})
                </button>
              `,
            )
            .join("")}
        </div>
        <p class="reporting-case-table-note">Click one case row or the <strong>Open case</strong> button to open the full case card below. Once the card is open, stay inside that same case and work down the reporting rail step by step.</p>
        <div class="table-wrap">
          <table class="data-table reporting-case-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Affected Model No.</th>
                <th>Affected SBOM</th>
                <th>Affected HBOM</th>
                <th>Status</th>
                <th>Target Date</th>
                <th>Person in Charge</th>
              </tr>
            </thead>
            <tbody>
              ${
                caseRows.length
                  ? caseRows
                      .map((item) =>
                        renderReportingCaseQueueCard(
                          item,
                          scopedProducts,
                          state.reportingOpenedCaseId === item.caseRecord.id,
                        ),
                      )
                      .join("")
                  : `<tr><td colspan="9">No case matches the current reporting filter.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      ${
        selectedCase && selectedObligation
          ? `
            <article class="panel span-12">
              <div class="panel-head">
                ${renderSectionHeading(
                  "Case Card",
                  selectedCase.vulnerability,
                  "Stay inside one case. The rail follows strict order: 24h -> 72h -> final -> user notice. Completed lanes are read-only, and future lanes stay locked until prior approval is done.",
                )}
                ${renderChip(roleBrief.badge, roleBrief.tone)}
              </div>

              <section class="reporting-case-card-shell">
                <div class="case-card-topbar">
                  <div>
                    <p class="eyebrow">Current status</p>
                    <strong class="case-card-status-line">${escapeHtml(currentStatusLabel)}</strong>
                  </div>
                  <div class="case-card-downloads">
                    ${reportDownloadActions}
                  </div>
                </div>

                <div class="facts-grid">
                  ${renderFact("Case ID", selectedCase.vulnerability)}
                  ${renderFact("Description", selectedCaseDescription)}
                  ${renderFact("Owner", formatOwnerDisplay(selectedObligation.owner || selectedCase.owner))}
                  ${renderFact("Target date", selectedObligation.dueAt || selectedCase.nextStatutoryDeadline)}
                </div>

                <div class="reporting-progress-strip">
                  ${selectedCaseObligations
                    .map((item) =>
                      renderReportingProgressStep(
                        item,
                        resolveLaneReport(item),
                        item.id === selectedObligation.id,
                        selectedLaneAccess.laneStates[item.id] || "locked",
                      ),
                    )
                    .join("")}
                </div>

                <div class="content-grid content-grid--nested reporting-case-workspace${caseContextCollapsed ? " is-context-collapsed" : ""}">
                  ${
                    caseContextCollapsed
                      ? `
                        <div class="span-12 reporting-context-collapsed-row">
                          <button
                            class="ghost-btn reporting-context-collapsed-toggle"
                            data-panel-toggle="reporting_case_context"
                            ${renderTitleAttr("Expand case context details.")}
                          >
                            Show case context (${escapeHtml(selectedObligation.type)} summary)
                          </button>
                        </div>
                      `
                      : `
                        <article class="panel panel--soft span-4">
                          ${renderAccordionSection(
                            "reporting_case_context",
                            "Case context",
                            `${selectedObligation.type} summary`,
                            `
                              <div class="stack-card">
                                <strong>${escapeHtml(roleBrief.title)}</strong>
                                <p>${escapeHtml(roleBrief.summary)}</p>
                              </div>
                              <div class="key-value-list">
                                ${renderKeyValueRow("Blocker", selectedObligation.blocker || selectedCase.nextAction)}
                                ${renderKeyValueRow("Submission state", selectedReport?.status || selectedObligation.status || "Pending")}
                                ${renderKeyValueRow("Affected model", selectedProducts.map((item) => `${item.model} / ${item.release}`).join(", ") || "Not linked yet")}
                                ${renderKeyValueRow("Affected SBOM", selectedSbomLabels.join(", ") || "Not linked yet")}
                                ${renderKeyValueRow("Affected HBOM", selectedHbomLabels.join(", ") || "Not linked yet")}
                                ${renderKeyValueRow("Person in charge", formatOwnerDisplay(selectedObligation.owner || selectedCase.owner))}
                              </div>
                              <div class="stack-card">
                                <strong>Recent case story</strong>
                                <div class="timeline-list">
                                  ${
                                    detailTimeline.length
                                      ? renderTimelineCards(detailTimeline.slice(0, 3))
                                      : `<div class="empty-card">No case timeline is visible yet.</div>`
                                  }
                                </div>
                              </div>
                            `,
                            false,
                          )}
                        </article>
                      `
                  }

                  <div class="${caseContextCollapsed ? "span-12" : "span-8"} reporting-case-main">
                    ${
                      inlineWorkflow
                        ? renderInlineWorkflowPanel(inlineWorkflow, portfolio, obligations)
                        : `
                          <article class="panel workflow-panel">
                            <div class="panel-head">
                              ${renderSectionHeading(
                                "Step-by-step content",
                                selectedObligation.type,
                                selectedLaneReadOnly
                                  ? "This lane is already approved/submitted. You can review details and download files, but editing is locked."
                                  : "Fill the required content for this current step, then use the action buttons below to continue or download the current package.",
                              )}
                            </div>
                            <div class="stack-card">
                              <strong>${escapeHtml(roleBrief.title)}</strong>
                              <p>${escapeHtml(roleBrief.nextStep)}</p>
                            </div>
                            <div class="reporting-inline-actions">
                              ${
                                selectedLaneReadOnly
                                  ? `<div class="empty-card">This step is locked after approval. Open the current active lane to continue editing.</div>`
                                  : renderReportingRoleActions(
                                      state.role,
                                      selectedReport,
                                      selectedObligation,
                                      selectedCase,
                                      selectedProducts[0] ?? null,
                                    )
                              }
                            </div>
                            ${
                              selectedReport
                                ? `
                                  <div class="template-section-list">
                                    <article class="template-section">
                                      <div class="template-section-head">
                                        <strong>Report contents</strong>
                                        <p>Fill the content below according to CRA requirements before downloading or submitting the report.</p>
                                      </div>
                                      <div class="field-list">
                                        ${selectedReport.requiredFields
                                          .map((item) =>
                                            renderTemplateField(
                                              item,
                                              true,
                                              "Keep this step self-contained and do not mix 24h, 72h, and final-report content together.",
                                            ),
                                          )
                                          .join("")}
                                      </div>
                                    </article>
                                    ${
                                      selectedSubmission
                                        ? renderSubmissionLogCard(selectedSubmission)
                                        : ""
                                    }
                                  </div>
                                `
                                : ""
                            }
                          </article>
                        `
                    }
                  </div>
                </div>
              </section>
            </article>
          `
          : `
            <article class="panel span-12">
              <div class="empty-card">Click one case in the table above to open the case card and continue the reporting flow.</div>
            </article>
          `
      }
    </section>
  `;
}

function isReportSubmitted(report: ReportRecord | null | undefined) {
  return Boolean(report && report.submittedAt && report.submittedAt !== "Not submitted");
}

function isReportApproved(report: ReportRecord | null | undefined) {
  if (!report) {
    return false;
  }

  if (isReportSubmitted(report)) {
    return true;
  }

  return Boolean(report.approvedAt && report.approvedAt !== "Not approved");
}

function isDownloadableReport(report: ReportRecord | null | undefined) {
  return Boolean(report);
}

function findNextOpenCaseObligation(
  caseId: string,
  obligations: ReportingObligation[],
  excludeId?: string,
) {
  return obligations
    .filter((item) => item.caseId === caseId && item.isOpen && item.id !== excludeId)
    .sort(compareObligations)[0] ?? null;
}

type ReportingCaseBoardRow = {
  activeLane: ReportingObligation | null;
  affectedProductLabels: string[];
  allObligations: ReportingObligation[];
  blockedLaneCount: number;
  caseRecord: CaseRecord;
  nextDueLane: ReportingObligation | null;
  openLaneCount: number;
  submittedLaneCount: number;
  visibleObligations: ReportingObligation[];
};

function getSortedCaseObligations(
  caseId: string,
  obligations: ReportingObligation[],
) {
  const laneOrder: Record<ReportingObligation["type"], number> = {
    "24h Early Warning": 0,
    "72h Notification": 1,
    "Final Report": 2,
    "Affected User Notice": 3,
  };

  return obligations
    .filter((item) => item.caseId === caseId)
    .sort((left, right) => {
      const leftOrder = laneOrder[left.type];
      const rightOrder = laneOrder[right.type];
      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }

      return compareObligations(left, right);
    });
}

type ReportingLaneAccessState = "completed" | "current" | "locked";

function buildCaseLaneAccessMap(obligations: ReportingObligation[]) {
  const laneStates: Record<string, ReportingLaneAccessState> = {};
  const firstPendingLane = obligations.find((item) => {
    const report = resolveLaneReport(item);
    return !isReportApproved(report) && !isReportSubmitted(report);
  });

  obligations.forEach((item) => {
    const report = resolveLaneReport(item);
    if (isReportApproved(report) || isReportSubmitted(report)) {
      laneStates[item.id] = "completed";
      return;
    }

    if (firstPendingLane?.id === item.id) {
      laneStates[item.id] = "current";
      return;
    }

    laneStates[item.id] = "locked";
  });

  return {
    firstPendingLaneId: firstPendingLane?.id || "",
    laneStates,
  };
}

function selectPreferredCaseLane(
  obligations: ReportingObligation[],
  preferredObligationId?: string,
) {
  const laneAccess = buildCaseLaneAccessMap(obligations);
  const preferredLane = obligations.find((item) => item.id === preferredObligationId);

  if (preferredLane && laneAccess.laneStates[preferredLane.id] !== "locked") {
    return preferredLane;
  }

  if (laneAccess.firstPendingLaneId) {
    const pendingLane = obligations.find(
      (item) => item.id === laneAccess.firstPendingLaneId,
    );
    if (pendingLane) {
      return pendingLane;
    }
  }

  const lastCompletedLane = [...obligations]
    .reverse()
    .find((item) => laneAccess.laneStates[item.id] === "completed");

  return (
    lastCompletedLane ||
    obligations.find((item) => laneAccess.laneStates[item.id] !== "locked") ||
    obligations[0] ||
    null
  );
}

function findObligationForReport(
  report: ReportRecord | null | undefined,
  obligations: ReportingObligation[],
) {
  if (!report) {
    return null;
  }

  const laneType =
    report.type === "User Notification Draft"
      ? "Affected User Notice"
      : report.type;

  return (
    obligations.find((item) => item.linkedReportId === report.id) ||
    obligations.find(
      (item) =>
        item.caseId === report.caseId &&
        item.type === laneType,
    ) ||
    obligations.find((item) => item.caseId === report.caseId) ||
    null
  );
}

function resolveLaneReport(
  obligation: ReportingObligation | null | undefined,
  options: {
    requireApproved?: boolean;
  } = {},
) {
  if (!obligation) {
    return null;
  }

  const candidates = getCaseReportCandidates(obligation.caseId).filter(
    (item) => !options.requireApproved || isReportApproved(item),
  );

  if (!candidates.length) {
    return null;
  }

  return (
    candidates.find((item) => item.id === obligation.linkedReportId) ||
    candidates.find(
      (item) => item.type === mapObligationToReportType(obligation.type),
    ) ||
    candidates.find((item) => item.id === state.activeReportId) ||
    candidates[0] ||
    null
  );
}

function syncSelectionToCaseLane(
  caseId: string,
  preferredObligationId = "",
  options: {
    requireApproved?: boolean;
  } = {},
) {
  if (!caseId) {
    state.activeCaseId = "";
    state.activeObligationId = "";
    state.activeReportId = "";
    state.reportingOpenedCaseId = "";
    state.reportingOpenedLaneType = "";
    return {
      obligation: null,
      report: null,
    };
  }

  const scopedObligations = getCurrentScopedObligations();
  const obligation = selectPreferredCaseLane(
    getSortedCaseObligations(caseId, scopedObligations),
    preferredObligationId,
  );
  const report = resolveLaneReport(obligation, options);

  state.activeCaseId = caseId;
  state.activeObligationId = obligation?.id ?? "";
  state.activeReportId = report?.id ?? "";
  state.reportingOpenedCaseId = caseId;
  state.reportingOpenedLaneType = report ? mapReportToLaneType(report) : "";

  return {
    obligation,
    report,
  };
}

function syncSelectionToReportLane(
  report: ReportRecord | null | undefined,
  options: {
    requireApproved?: boolean;
  } = {},
) {
  if (!report || (options.requireApproved && !isReportApproved(report))) {
    state.activeReportId = "";
    state.reportingOpenedLaneType = "";
    return null;
  }

  const scopedObligations = getCurrentScopedObligations();
  const obligation = findObligationForReport(report, scopedObligations);

  state.activeCaseId = report.caseId;
  state.activeReportId = report.id;
  state.activeObligationId = obligation?.id ?? "";
  state.reportingOpenedCaseId = report.caseId;
  state.reportingOpenedLaneType = mapReportToLaneType(report);

  return obligation;
}

function getInlineReportingWorkflow(
  role: RoleKey,
  obligation: ReportingObligation | null,
): WorkflowKey | "" {
  if (!obligation || obligation.type === "Affected User Notice") {
    return "";
  }

  if (role === "psirt") {
    return "psirt_reportability";
  }

  if (role === "legal") {
    return "legal_filing";
  }

  return "";
}

function syncReportingInlineWorkflow(
  workflow: WorkflowKey | "",
  obligation: ReportingObligation | null,
) {
  const isReportingWorkflow =
    state.activeWorkflowId === "psirt_reportability" ||
    state.activeWorkflowId === "legal_filing";

  if (!workflow || !obligation) {
    if (isReportingWorkflow) {
      state.activeWorkflowId = "";
      state.workflowStepIndex = 0;
      clearWorkflowValidationState();
      state.workflowNotice = "";
      state.workflowNoticeTone = "navy";
      state.workflowSubmissionState = "idle";
      delete state.workflowFormValues.__reporting_inline_context;
    }
    return;
  }

  const contextKey = `${workflow}:${obligation.id}`;
  const workflowChanged = state.activeWorkflowId !== workflow;
  const contextChanged =
    state.workflowFormValues.__reporting_inline_context !== contextKey;
  if (workflowChanged || contextChanged) {
    state.activeWorkflowId = workflow;
    state.workflowStepIndex = 0;
    clearWorkflowValidationState();
    state.workflowNotice = "";
    state.workflowNoticeTone = "navy";
    state.workflowSubmissionState = "idle";
  }
  state.workflowFormValues.__reporting_inline_context = contextKey;

  if (workflow === "psirt_reportability") {
    state.workflowFormValues.psirt_case_id = obligation.caseId;
  }

  if (workflow === "legal_filing") {
    state.workflowFormValues.legal_case_id = obligation.caseId;
  }

  syncWorkflowReportSelection(workflow);
}

function shouldRenderWorkflowOverlay() {
  if (!state.activeWorkflowId) {
    return false;
  }

  if (
    state.view === "reporting" &&
    (state.activeWorkflowId === "psirt_reportability" ||
      state.activeWorkflowId === "legal_filing")
  ) {
    return false;
  }

  return true;
}

function buildReportingCaseBoardRows(
  caseRecords: CaseRecord[],
  visibleObligations: ReportingObligation[],
  allObligations: ReportingObligation[],
) {
  const visibleCaseIds = new Set(visibleObligations.map((item) => item.caseId));

  return caseRecords
    .filter((item) => visibleCaseIds.has(item.id))
    .map((caseRecord) => {
      const caseAllObligations = getSortedCaseObligations(
        caseRecord.id,
        allObligations,
      );
      const caseVisibleObligations = getSortedCaseObligations(
        caseRecord.id,
        visibleObligations,
      );
      const activeLane = selectPreferredCaseLane(
        caseAllObligations,
        state.activeCaseId === caseRecord.id ? state.activeObligationId : "",
      );
      const nextDueLane =
        caseAllObligations.find((item) => item.isOpen) ||
        caseAllObligations[0] ||
        null;
      const affectedProductLabels = Array.from(
        new Set(
          caseAllObligations.flatMap((item) => item.affectedProductLabels),
        ),
      ).filter(Boolean);

      return {
        activeLane,
        affectedProductLabels: affectedProductLabels.length
          ? affectedProductLabels
          : [caseRecord.family],
        allObligations: caseAllObligations,
        blockedLaneCount: caseAllObligations.filter((item) =>
          isObligationBlocked(item),
        ).length,
        caseRecord,
        nextDueLane,
        openLaneCount: caseAllObligations.filter((item) => item.isOpen).length,
        submittedLaneCount: caseAllObligations.filter((item) =>
          String(item.status).toLowerCase().includes("submitted"),
        ).length,
        visibleObligations: caseVisibleObligations,
      } satisfies ReportingCaseBoardRow;
    })
    .sort((left, right) => {
      const leftDue = left.nextDueLane?.dueTime ?? Number.MAX_SAFE_INTEGER;
      const rightDue = right.nextDueLane?.dueTime ?? Number.MAX_SAFE_INTEGER;
      if (leftDue !== rightDue) {
        return leftDue - rightDue;
      }

      return left.caseRecord.vulnerability.localeCompare(
        right.caseRecord.vulnerability,
      );
    });
}

function countCasesMatchingReportingFilter(
  obligations: ReportingObligation[],
  filter: ReportingFilterKey,
) {
  return new Set(
    obligations
      .filter((item) => matchesReportingFilter(item, filter))
      .map((item) => item.caseId),
  ).size;
}

function getReportingCaseLinkedProducts(
  caseRecord: CaseRecord,
  products: ProductRecord[],
) {
  return products.filter((item) =>
    caseRecord.affectedProductIds.includes(item.id),
  );
}

function describeReportingCaseName(caseRecord: CaseRecord) {
  if (caseRecord.caseType === "Actively exploited vulnerability") {
    return "Actively exploited vulnerability";
  }

  if (caseRecord.caseType === "Severe incident") {
    return "Severe incident";
  }

  return "Other vulnerability";
}

function describeReportingCaseRowDetail(
  caseRecord: CaseRecord,
  products: ProductRecord[],
) {
  const summary = [
    caseRecord.discoverySource,
    caseRecord.customerImpact,
    products.length
      ? products.map((item) => `${item.model} / ${item.release}`).join(", ")
      : caseRecord.family,
  ].filter(Boolean);

  return summary.join(" · ");
}

function describeReportingLinkedBom(
  products: ProductRecord[],
  key: "sbomLinkageId" | "hbomLinkageId",
) {
  const values = Array.from(
    new Set(products.map((item) => item[key] || "").filter(Boolean)),
  );
  return values.join(", ") || "Not linked yet";
}

function formatReportingLaneShortLabel(
  type: ReportingObligation["type"],
) {
  switch (type) {
    case "24h Early Warning":
      return "24 hr";
    case "72h Notification":
      return "72 hr";
    case "Final Report":
      return "Final report";
    case "Affected User Notice":
    default:
      return "User notice";
  }
}

function getReportingLaneKindClass(
  type: ReportingObligation["type"],
) {
  switch (type) {
    case "24h Early Warning":
      return "is-24h";
    case "72h Notification":
      return "is-72h";
    case "Final Report":
      return "is-final";
    case "Affected User Notice":
    default:
      return "is-notice";
  }
}

function renderReportingCaseQueueCard(
  row: ReportingCaseBoardRow,
  scopedProducts: ProductRecord[],
  active: boolean,
) {
  const defaultLane = selectPreferredCaseLane(row.allObligations);
  const focusLane = active
    ? row.activeLane || defaultLane || row.nextDueLane
    : defaultLane || row.nextDueLane;
  const linkedProducts = getReportingCaseLinkedProducts(
    row.caseRecord,
    scopedProducts,
  );
  const affectedModels = linkedProducts.length
    ? linkedProducts.map((item) => `${item.model} / ${item.release}`).join(", ")
    : row.affectedProductLabels.join(", ");

  return `
    <tr
      class="table-row reporting-case-row${active ? " is-active" : ""}"
      data-case="${escapeHtml(row.caseRecord.id)}"
      data-case-primary-obligation="${escapeHtml(focusLane?.id || "")}"
      data-target-view="reporting"
      role="button"
      tabindex="0"
      aria-pressed="${active ? "true" : "false"}"
      ${renderTitleAttr("Open this case, then work down its 24h, 72h, final, and affected-user lanes in one place.")}
    >
      <td>
        <div class="reporting-case-id-cell">
          <button
            type="button"
            class="ghost-btn reporting-open-case-btn"
            data-case="${escapeHtml(row.caseRecord.id)}"
            data-case-primary-obligation="${escapeHtml(focusLane?.id || "")}"
            data-target-view="reporting"
            ${renderTitleAttr("Open this case card and continue the reporting workflow below.")}
          >
            ${escapeHtml(row.caseRecord.vulnerability)}
          </button>
          <small class="reporting-case-open-hint">Open case</small>
        </div>
      </td>
      <td>${escapeHtml(describeReportingCaseName(row.caseRecord))}</td>
      <td>${escapeHtml(describeReportingCaseRowDetail(row.caseRecord, linkedProducts))}</td>
      <td>${escapeHtml(affectedModels || "Not linked yet")}</td>
      <td>${escapeHtml(describeReportingLinkedBom(linkedProducts, "sbomLinkageId"))}</td>
      <td>${escapeHtml(describeReportingLinkedBom(linkedProducts, "hbomLinkageId"))}</td>
      <td>${escapeHtml(focusLane?.type || row.caseRecord.reportability)}</td>
      <td>${escapeHtml(focusLane?.dueAt || row.nextDueLane?.dueAt || row.caseRecord.nextStatutoryDeadline)}</td>
      <td>${escapeHtml(formatOwnerDisplay(focusLane?.owner || row.caseRecord.owner))}</td>
    </tr>
  `;
}

function describeCaseSummary(caseRecord: CaseRecord, products: ProductRecord[]) {
  const productSummary = products.length
    ? products.map((item) => `${item.model} / ${item.release}`).join(", ")
    : caseRecord.family;
  return `${caseRecord.caseType} · ${caseRecord.discoverySource} · ${productSummary}`;
}

function renderReportingProgressStep(
  obligation: ReportingObligation,
  report: ReportRecord | null,
  active: boolean,
  laneAccessState: ReportingLaneAccessState,
) {
  const statusLabel = laneAccessState === "locked"
    ? "Locked"
    : isReportSubmitted(report)
    ? "Submitted"
    : isReportApproved(report)
      ? "Approved"
      : obligation.isOpen
        ? "Current"
        : "Pending";
  const toneClass = laneAccessState === "locked"
    ? "is-locked"
    : isReportSubmitted(report)
    ? "is-complete"
    : active
      ? "is-active"
      : "is-pending";
  const laneClass = getReportingLaneKindClass(obligation.type);
  const isLocked = laneAccessState === "locked";
  const isCompleted = laneAccessState === "completed";
  const interactionAttrs = isLocked
    ? `disabled aria-disabled="true"`
    : `data-obligation="${escapeHtml(obligation.id)}" data-target-view="reporting"`;
  const titleText = isLocked
    ? "Finish the current lane first. This lane becomes editable only after the prior step is approved."
    : isCompleted
      ? "This lane is completed. You can open it in read-only mode."
      : "Open this step inside the selected case card.";

  return `
    <div class="reporting-progress-lane">
      <button
        type="button"
        class="reporting-progress-step ${toneClass} ${laneClass}"
        ${interactionAttrs}
        ${renderTitleAttr(titleText)}
      >
        <span class="reporting-progress-label">${escapeHtml(formatReportingLaneShortLabel(obligation.type))}</span>
      </button>
      <div class="reporting-progress-meta">
        <strong>${escapeHtml(statusLabel)}</strong>
        <small>${escapeHtml(obligation.dueAt)}</small>
        <small>${escapeHtml(formatOwnerDisplay(obligation.owner))}</small>
      </div>
    </div>
  `;
}

function buildReportingRoleBrief(
  role: RoleKey,
  obligation: ReportingObligation | null,
  caseRecord: CaseRecord | null,
  report: ReportRecord | null,
  submission: SubmissionLog | null,
  obligations: ReportingObligation[],
) {
  if (!obligation || !caseRecord) {
    return {
      badge: "No selected case",
      nextStep: "Select one case first. The board will then focus one reporting lane inside that case instead of scattering the work across separate event cards.",
      summary: "This board is now case-centric: one case, one visible lane at a time, and one next action for your role.",
      title: "Select one case",
      tone: "navy" as Tone,
    };
  }

  const reportLabel = report?.type || obligation.type;
  const submitted = isReportSubmitted(report) || Boolean(submission && submission.status !== "Draft");
  const approved = isReportApproved(report);
  const nextCaseObligation = findNextOpenCaseObligation(caseRecord.id, obligations, obligation.id);
  const dueSoon = obligation.isOpen && isDueWithinHours(obligation.dueTime, 24);

  const base = {
    badge: submitted
      ? "Submitted"
      : role === "legal" && !approved
        ? "Waiting for PSIRT"
        : approved
          ? "Ready for filing"
          : dueSoon
            ? "Due within 24h"
            : "Needs PSIRT review",
    title: "",
    summary: "",
    nextStep: "",
    tone: submitted ? "green" : role === "legal" && !approved ? "navy" : approved ? "teal" : dueSoon ? "rose" : "amber",
  };

  if (role === "psirt") {
    return {
      ...base,
      title: submitted ? "PSIRT follow-up" : approved ? "PSIRT handoff complete" : "PSIRT review required",
      summary: submitted
        ? `${reportLabel} has already been recorded as submitted. PSIRT should keep the technical story, affected scope, and next reporting rail aligned.`
        : approved
          ? `${reportLabel} has been reviewed and approved by PSIRT. Compliance now owns the filing step while PSIRT keeps the technical story aligned.`
          : `The system already generated the ${reportLabel} package. PSIRT now needs to review the scope, trigger, and technical narrative before ${obligation.dueAt}.`,
      nextStep: submitted
        ? nextCaseObligation
          ? `Stay ahead of ${nextCaseObligation.type} and keep customer-impact wording aligned with the submitted package.`
          : `Track receipt updates and keep the final remediation path visible for audit and follow-on reporting.`
        : approved
          ? "Wait for compliance to submit the approved package, and stay ready to answer technical questions or update the mitigation story."
          : `Open "Review and approve report", confirm the generated package, then hand it to compliance before ${obligation.dueAt}.`,
    };
  }

  if (role === "legal") {
    return {
      ...base,
      title: submitted ? "Compliance retention focus" : approved ? "Compliance submission focus" : "Waiting for PSIRT approval",
      summary: submitted
        ? `${reportLabel} has been submitted. Compliance now owns receipt retention, acknowledgement follow-up, and audit-proof filing history.`
        : approved
          ? `PSIRT has approved the ${reportLabel} package. Compliance should now download it and submit it through CRA SRP before ${obligation.dueAt}.`
          : `Compliance cannot submit this package yet. PSIRT must review and approve the generated ${reportLabel} first.`,
      nextStep: submitted
        ? submission?.acknowledgedAt && submission.acknowledgedAt !== "Pending"
          ? "Receipt acknowledgement is already linked. Keep the retained package, receipt, and decision note together."
          : "Keep the SRP reference, receipt note, and retention location current until acknowledgement is fully retained."
        : approved
          ? "Open the filing workflow, download Word/JSON, submit externally, then record the SRP reference and receipt immediately after submission."
          : "Return to the reporting board and ask PSIRT to click 'Review and approve report' on the selected package.",
    };
  }

  return {
    ...base,
    title: "Product line input focus",
    summary:
      obligation.type === "Final Report"
        ? `The final report depends on product-side remediation facts. Product management should keep fix availability, rollout status, and operator guidance current.`
        : `PSIRT and compliance need current product-side facts for ${reportLabel}. Product management should keep affected releases, updates, and customer wording aligned.`,
    nextStep: caseRecord.fixAvailableAt
      ? "Fix availability is already recorded. Confirm shipped scope, update posture, and customer messaging remain aligned with the case."
      : `Provide the current fix status, affected release confirmation, and user-update wording before ${obligation.dueAt}.`,
  };
}

function renderReportingRoleActions(
  role: RoleKey,
  report: ReportRecord | null,
  obligation: ReportingObligation | null,
  caseRecord: CaseRecord | null,
  selectedProduct: ProductRecord | null,
) {
  const actions: string[] = [];
  const approved = isReportApproved(report);
  const reviewLabel = report?.type || obligation?.type || "selected lane";
  const isUserNoticeLane = obligation?.type === "Affected User Notice";

  if (role === "psirt") {
    if (!isUserNoticeLane) {
      actions.push(
        `<button class="primary-btn" data-workflow-open="psirt_reportability" ${renderTitleAttr("Open the PSIRT review flow for the currently selected case lane and hand it to compliance when ready.")}>${approved ? `Update ${escapeHtml(reviewLabel)} review` : `Review and approve ${escapeHtml(reviewLabel)}`}</button>`,
      );
    }
  } else if (role === "legal") {
    if (!isUserNoticeLane) {
      actions.push(
        approved
          ? `<button class="primary-btn" data-workflow-open="legal_filing" ${renderTitleAttr("Open the approved filing workflow for the currently selected case lane to download the package and record submission.")}>Download and submit ${escapeHtml(reviewLabel)}</button>`
          : `<button class="primary-btn" disabled ${renderTitleAttr("Wait for PSIRT to review and approve the currently selected lane first.")}>Waiting for PSIRT approval</button>`,
      );
    }
  }

  if (isDownloadableReport(report) && (role !== "legal" || approved)) {
    actions.push(
      `<button class="ghost-btn" data-report-export="${escapeHtml(report.id)}" data-report-export-format="docx" ${renderTitleAttr("Download the Word package for human review and manual CRA SRP submission.")}>Download Word</button>`,
    );
    if (role !== "product_manager") {
      actions.push(
        `<button class="ghost-btn" data-report-export="${escapeHtml(report.id)}" data-report-export-format="json" ${renderTitleAttr("Download the canonical JSON payload for this CRA report artifact.")}>Download JSON</button>`,
      );
    }
  }

  if (role === "product_manager" && selectedProduct) {
    actions.push(
      `<button class="ghost-btn" data-product="${escapeHtml(selectedProduct.id)}" data-target-view="products" ${renderTitleAttr("Open the affected product and update release facts, fix status, or customer wording.")}>Open affected product</button>`,
    );
  } else if (role === "product_manager" && caseRecord?.affectedProductIds[0]) {
    actions.push(
      `<button class="ghost-btn" data-product="${escapeHtml(caseRecord.affectedProductIds[0])}" data-target-view="products" ${renderTitleAttr("Open the affected product and update release facts, fix status, or customer wording.")}>Open affected product</button>`,
    );
  }

  return actions.length
    ? `<div class="chip-row">${actions.join("")}</div>`
    : `<div class="empty-card">No direct action is available until a report package or affected product is selected.</div>`;
}

function renderBomOperations(activeBaseline: BaselineRecord | null) {
  const portfolio = buildProductPortfolio(getRoleScopedProducts(state.role, state.productLine));
  const bomGapRows = portfolio.filter(
    (item) => item.sbomStatus.startsWith("Missing") || item.hbomStatus.startsWith("Missing") || !item.bomFreshness.startsWith("Updated ")
  );
  const activeUploadList = UPLOAD_PRODUCT_LISTS.find((item) => item.id === state.activeUploadListId) ?? UPLOAD_PRODUCT_LISTS[0] ?? null;
  const overviewBody = `
    <div class="content-grid content-grid--nested">
      <article class="panel panel--soft span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Coverage queue",
            "Products still needing BOM attention",
            "Review missing SBOM/HBOM coverage and the next action before opening deeper intake or baseline work."
          )}
          ${renderChip(`${bomGapRows.length} items`, bomGapRows.length ? "amber" : "green")}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SBOM</th>
                <th>HBOM</th>
                <th>Freshness</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              ${
                bomGapRows.length
                  ? bomGapRows
                      .map(
                        (item) => `
                          <tr class="table-row" data-product="${item.product.id}" data-target-view="products" ${renderTitleAttr("Open this product in the portfolio workspace.")}>
                            <td><strong>${escapeHtml(item.product.model)}</strong><span>${escapeHtml(item.product.release)}</span></td>
                            <td>${escapeHtml(item.sbomStatus)}</td>
                            <td>${escapeHtml(item.hbomStatus)}</td>
                            <td>${escapeHtml(item.bomFreshness)}</td>
                            <td>${escapeHtml(item.nextAction)}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `<tr><td colspan="5">Every visible product has current BOM coverage.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel panel--soft span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Baseline focus",
            activeBaseline ? activeBaseline.id : "No baseline selected",
            "Keep one baseline summary visible without forcing the page into many equal-weight cards."
          )}
          ${activeBaseline ? renderChip(activeBaseline.type, activeBaseline.type === "SBOM" ? "navy" : "teal") : ""}
        </div>
        ${
          activeBaseline
            ? `
              <div class="facts-grid">
                ${renderFact("Status", activeBaseline.status)}
                ${renderFact("Mapping quality", activeBaseline.mappingQuality)}
                ${renderFact("Coverage", activeBaseline.coverage)}
                ${renderFact("Owner", activeBaseline.owner)}
              </div>
              <div class="stack-card">
                <strong>Open exceptions</strong>
                <ul class="simple-list">
                  ${activeBaseline.exceptions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
            `
            : `<div class="empty-card">No tenant BOM baseline is linked yet. Upload the first SBOM or HBOM to populate this section.</div>`
        }
        <div class="stack-card">
          <strong>Current blockers</strong>
          <ul class="simple-list">
            ${SCAN_EXCEPTIONS.slice(0, 3).map((item) => `<li>${escapeHtml(item.title)}: ${escapeHtml(item.nextAction)}</li>`).join("")}
          </ul>
        </div>
        <div class="stack-card">
          <strong>Upload scope</strong>
          <p>${
            activeUploadList
              ? `${escapeHtml(activeUploadList.label)} · ${activeUploadList.productIds.length} products · ${activeUploadList.groupingIds.length} groupings`
              : "No tenant upload list is available yet."
          }</p>
        </div>
      </article>
    </div>
  `;

  return `
    <article class="feature-banner banner-teal">
      <div>
        <p class="eyebrow">BOM operations</p>
        <strong>Keep SBOM and HBOM upkeep operable</strong>
        <span>Use this page to manage intake, normalization, publish state, and the product rows still missing supportable BOM coverage.</span>
      </div>
      <div class="banner-meta">
        ${renderChip(activeUploadList?.label || "No upload scope", "navy")}
        <small>${escapeHtml(activeBaseline ? `${activeBaseline.name} · ${activeBaseline.status}` : "Awaiting tenant BOM records")}</small>
      </div>
    </article>

    <section class="accordion-stack">
      ${renderAccordionSection(
        "bom_overview",
        "Overview",
        "Coverage gaps, baseline focus, and blockers",
        overviewBody,
        state.collapsedPanels.bom_overview
      )}
      ${renderAccordionSection(
        "bom_intake",
        "Upload Intake",
        "Lists, lanes, and recent BOM jobs",
        renderUploads(),
        state.collapsedPanels.bom_intake
      )}
      ${renderAccordionSection(
        "bom_baselines",
        "Shared Baselines",
        "Reuse scope, exceptions, and scan history",
        renderBaselines(activeBaseline),
        state.collapsedPanels.bom_baselines
      )}
    </section>
  `;
}

function renderAuditReadiness(activeCase: CaseRecord | null) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const scopedCases = getRoleScopedCases(state.role, scopedProducts);
  const portfolio = buildProductPortfolio(scopedProducts);
  const acknowledgedReceipts = SUBMISSION_LOGS.filter((item) => item.status === "Acknowledged").length;

  return `
    <section class="content-grid">
      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Readiness signals",
            "What would block an assessment now",
            "Use these signals to judge whether the manufacturer can defend vulnerability handling, retained submissions, and current maintenance proof."
          )}
        </div>
        <div class="signal-grid">
          ${READINESS_SIGNALS.map(
            (item) => `
              <article class="signal-card">
                <div class="signal-top">
                  <div>
                    <strong>${escapeHtml(item.label)}</strong>
                    <p>${escapeHtml(item.detail)}</p>
                  </div>
                  ${renderChip(item.value, item.tone)}
                </div>
              </article>
            `
          ).join("")}
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Retention checklist",
            "Evidence that should stay exportable",
            "Assessment pressure is usually about proving upkeep over time, not just showing a single submission draft."
          )}
        </div>
        <div class="key-value-list">
          ${renderKeyValueRow("Cases with retained proof", `${scopedCases.filter((item) => statusTone(item.evidenceStatus) === "green").length}`)}
          ${renderKeyValueRow("Products not audit-ready", `${portfolio.filter((item) => item.evidenceState !== "Audit-ready").length}`)}
          ${renderKeyValueRow("Acknowledged receipts", `${acknowledgedReceipts}`)}
          ${renderKeyValueRow("Evidence records stored", `${EVIDENCE_RECORDS.length}`)}
        </div>
      </article>
    </section>

    ${
      activeCase
        ? renderEvidence(activeCase)
        : `
          <section class="content-grid">
            <article class="panel span-12">
              <div class="panel-head">
                ${renderSectionHeading(
                  "Evidence workspace",
                  "Tenant evidence timeline will appear here",
                  "The original audit layout stays visible in production mode, but this tenant does not yet have CRA cases, reports, or evidence items linked into the backend."
                )}
              </div>
              <p class="lead">Once case, report, and evidence APIs are wired, this page will show retained receipts, validation proof, and the same audit-ready evidence trail as the original demo design.</p>
            </article>
          </section>
        `
    }
  `;
}

function renderLifecycleWorkspace(filteredProducts: ProductRecord[], activeProduct: ProductRecord | null, portfolio: ProductPortfolioRecord[]) {
  const filteredRows = portfolio.filter((item) => filteredProducts.some((product) => product.id === item.product.id));
  const selectedRow = filteredRows.find((item) => item.product.id === activeProduct?.id) ?? filteredRows[0] ?? null;

  return `
    <section class="content-grid">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Lifecycle portfolio table",
            "Support state, review due, BOM obligation, next action",
            "Lifecycle should be managed as a portfolio. This table keeps support period, long-tail duty, and BOM upkeep visible together."
          )}
          <button class="ghost-btn" data-product-filter="lifecycle" ${renderTitleAttr("Filter the portfolio to products needing lifecycle attention.")}>Show lifecycle-only</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Release</th>
                <th>Lifecycle</th>
                <th>Review due</th>
                <th>BOM obligation</th>
                <th>Risk</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredRows.length
                  ? filteredRows
                      .map(
                        (item) => `
                          <tr class="table-row${selectedRow?.product.id === item.product.id ? " is-active" : ""}" data-product="${item.product.id}" data-target-view="lifecycle" ${renderTitleAttr("Open this product in the lifecycle workspace.")}>
                            <td><strong>${escapeHtml(item.product.model)}</strong><span>${escapeHtml(item.product.family)}</span></td>
                            <td>${escapeHtml(item.product.release)}</td>
                            <td>${escapeHtml(item.product.supportStatus)}</td>
                            <td>${escapeHtml(item.lifecycleReviewDue)}</td>
                            <td>${escapeHtml(getLifecycleDuty(item.product.supportStatus))}</td>
                            <td>${renderChip(item.risk, item.riskTone)}</td>
                            <td>${escapeHtml(item.nextAction)}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `<tr><td colspan="7">No product matches the current lifecycle scope.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Selected lifecycle detail",
            selectedRow ? `${selectedRow.product.model} / ${selectedRow.product.release}` : "No product selected",
            "This summary keeps lifecycle duty explicit: support state, BOM duty, evidence retention, and open case pressure."
          )}
        </div>
        ${
          selectedRow
            ? `
              <div class="facts-grid">
                ${renderFact("Support state", selectedRow.product.supportStatus)}
                ${renderFact("Review due", selectedRow.lifecycleReviewDue)}
                ${renderFact("BOM duty", getLifecycleDuty(selectedRow.product.supportStatus))}
                ${renderFact("Evidence posture", selectedRow.evidenceState)}
                ${renderFact("Reporting", selectedRow.reportingState)}
                ${renderFact("Owner", selectedRow.product.owner)}
              </div>
              <div class="stack-card">
                <strong>Lifecycle next action</strong>
                <p>${escapeHtml(selectedRow.nextAction)}</p>
              </div>
            `
            : `<div class="empty-card">Select a product row to review its lifecycle obligations.</div>`
        }
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Lifecycle policy reminders",
            "What each support state means operationally",
            "This keeps the support-period rules visible so the team does not confuse active support, rollout control, and long-tail maintenance."
          )}
        </div>
        <div class="step-list">
          ${[
            {
              id: "life-1",
              label: "Active support",
              state: "done" as const,
              owner: "Product security + engineering",
              detail: "Keep vulnerability handling, SBOM/HBOM upkeep, and security update evidence current during the supported period.",
              due: "Continuous",
              evidence: "Maintenance logs + active BOM baselines"
            },
            {
              id: "life-2",
              label: "Controlled rollout",
              state: "active" as const,
              owner: "Release management",
              detail: "Keep rollout checkpoints, update availability, and customer guidance visible while the release is stabilizing.",
              due: "Release checkpoint",
              evidence: "Rollout decision + update proof"
            },
            {
              id: "life-3",
              label: "Legacy + long tail support",
              state: "pending" as const,
              owner: "Portfolio governance",
              detail: "Retain maintenance evidence, keep BOMs supportable for remaining installs, and decide when retirement messaging should start.",
              due: "Lifecycle review",
              evidence: "Retention record + support decision"
            }
          ].map((item, index) => renderChecklistItem(item, index)).join("")}
        </div>
      </article>

      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Recent maintenance trail",
            "Last seven days for the selected product",
            "Lifecycle review still needs operational proof. This trail shows whether vulnerability handling and maintenance activity are being retained over time."
          )}
        </div>
        <div class="timeline-list">
          ${
            selectedRow
              ? getProductMaintenanceWindow(selectedRow.product)
                  .slice(0, 7)
                  .map((item) =>
                    renderMaintenanceTimelineCard({
                      at: item.at,
                      title: `${item.logType} · ${item.title}`,
                      detail: `${item.detail} Owner: ${formatOwnerDisplay(item.owner)}.`,
                      tone: item.tone
                    })
                  )
                  .join("")
              : `<div class="empty-card">Select a product row to review its recent maintenance trail.</div>`
          }
        </div>
      </article>
    </section>
  `;
}

function parseReadinessPercent(value: string) {
  const match = value.match(/(\d{1,3})%/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

function getLifecycleReviewDue(status: string) {
  if (status === "Legacy + long tail support") {
    return "Long-tail review due now";
  }

  if (status === "Controlled rollout") {
    return "Rollout checkpoint due this week";
  }

  return "Support review due this month";
}

function getLifecycleDuty(status: string) {
  if (status === "Legacy + long tail support") {
    return "Retain evidence, keep BOM usable, review retirement messaging";
  }

  if (status === "Controlled rollout") {
    return "Confirm rollout proof, keep BOM current, prepare security update evidence";
  }

  return "Maintain BOMs, monitor vulnerabilities, ship security updates during support";
}

function humanizeWorkflowState(state: "done" | "active" | "pending" | "not_needed") {
  switch (state) {
    case "done":
      return "Done";
    case "active":
      return "Active";
    case "pending":
      return "Pending";
    case "not_needed":
      return "Not needed";
    default:
      return state;
  }
}

function getObligationBlocker(
  caseRecord: CaseRecord,
  type: ReportingObligation["type"],
  state: "done" | "active" | "pending" | "not_needed",
  linkedReport: ReportRecord | undefined
) {
  if (state === "done") {
    return "Receipt retained and linked";
  }

  if (state === "not_needed") {
    return caseRecord.craDecision.reportable ? "Waiting for clock start" : "No CRA reporting trigger active";
  }

  if (linkedReport?.status.toLowerCase().includes("blocked")) {
    return linkedReport.summary;
  }

  if (linkedReport && !isReportSubmitted(linkedReport)) {
    if (!isReportApproved(linkedReport)) {
      return "PSIRT review and approval still required";
    }

    return "Compliance submission and retained receipt still pending";
  }

  if (type === "Final Report" && state === "pending") {
    return "Clock starts when a corrective or mitigating measure is available";
  }

  if (type === "Affected User Notice") {
    return caseRecord.userNotification.detail;
  }

  return caseRecord.nextAction;
}

function formatObligationDestination(scope: string) {
  if (scope.toLowerCase().includes("cra srp")) {
    return "CRA single reporting platform -> coordinating CSIRT + ENISA";
  }

  return scope;
}

function parseDueTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) {
    return null;
  }

  const parsed = new Date(value.replace(" ", "T")).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function isDueWithinHours(dueTime: number | null, hours: number) {
  if (dueTime === null) {
    return false;
  }

  const now = Date.now();
  return dueTime >= now && dueTime - now <= hours * 60 * 60 * 1000;
}

function isObligationBlocked(item: ReportingObligation) {
  const text = `${item.status} ${item.readiness} ${item.blocker}`.toLowerCase();
  return text.includes("blocked") || text.includes("awaiting") || text.includes("review") || text.includes("pending");
}

function matchesReportingFilter(item: ReportingObligation, filter: ReportingFilterKey) {
  switch (filter) {
    case "blocked":
      return item.isOpen && isObligationBlocked(item);
    case "due_24h":
      return item.isOpen && isDueWithinHours(item.dueTime, 24);
    case "due_72h":
      return item.isOpen && item.type === "72h Notification";
    case "user_notice":
      return item.isOpen && item.type === "Affected User Notice";
    case "all":
    default:
      return item.isOpen;
  }
}

function renderKeyValueRow(label: string, value: string) {
  return `
    <div class="key-value-row">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function mapObligationToReportType(type: ReportingObligation["type"]): ReportRecord["type"] {
  if (type === "Affected User Notice") {
    return "User Notification Draft";
  }

  return type;
}

function mapReportToLaneType(report: ReportRecord) {
  switch (report.type) {
    case "24h Early Warning":
      return "EARLY_WARNING_24H";
    case "72h Notification":
      return "NOTIFICATION_72H";
    case "Final Report":
      return "FINAL_REPORT";
    case "User Notification Draft":
    default:
      return "USER_NOTICE";
  }
}

function renderRegistry(filteredProducts: ProductRecord[], activeProduct: ProductRecord | null) {
  return `
    <section class="product-layout">
      <aside class="panel product-list-panel">
        <div class="panel-head">
          ${renderSectionHeading(
            "Model lookup",
            "Search by model number",
            "Search by model, family, or release. Select a result to open the product dossier and inspect linked cases, baselines, and customer exposure."
          )}
        </div>
        <label class="search-field">
          <span>Model number, family, release</span>
          <input
            id="productSearch"
            type="text"
            value="${escapeHtml(state.productQuery)}"
            ${renderTitleAttr("Search by model number, family, or release. Selecting a result opens the product dossier with linked case and baseline detail.")}
            placeholder="Type EG-410, MSH-220, FVC-320..."
          />
        </label>
        <div class="product-list">
          ${
            filteredProducts.length
              ? filteredProducts
                  .map(
                    (product) => `
                      <button
                        class="product-card${activeProduct?.id === product.id ? " is-active" : ""}"
                        data-product="${product.id}"
                        ${renderTitleAttr("Open this product dossier to review exact release linkage, affected cases, customer scope, and evidence readiness.")}
                      >
                        <div class="product-top">
                          <strong>${escapeHtml(product.model)}</strong>
                          ${renderChip(product.evidenceReadiness, statusTone(product.evidenceReadiness))}
                        </div>
                        <p>${escapeHtml(product.family)} / ${escapeHtml(product.variant)}</p>
                        <small>${escapeHtml(product.release)} · ${escapeHtml(product.region)}</small>
                      </button>
                    `
                  )
                  .join("")
              : `<div class="empty-card">No matching product found. Try another model number or family.</div>`
          }
        </div>
      </aside>

      <div class="product-detail">
        ${activeProduct ? renderProductDossier(activeProduct) : renderEmptyProductState()}
      </div>
    </section>
  `;
}

function renderProductDossier(product: ProductRecord) {
  const linkedBaselines = BASELINE_RECORDS.filter((item) => product.linkedBaselineIds.includes(item.id));
  const linkedCases = CASE_RECORDS.filter((item) => product.linkedCaseIds.includes(item.id));
  const linkedReports = REPORT_RECORDS.filter((item) => linkedCases.some((record) => record.id === item.caseId));
  const maintenanceWindow = getProductMaintenanceWindow(product);

  return `
    <article class="feature-banner banner-${statusTone(product.exposure)}">
      <div>
        <p class="eyebrow">Selected product dossier</p>
        <strong>${escapeHtml(product.model)} / ${escapeHtml(product.release)}</strong>
        <span>${escapeHtml(product.notes)}</span>
      </div>
      <div class="banner-meta">
        ${renderChip(product.exposure, statusTone(product.exposure))}
        <small>${escapeHtml(product.family)} · ${escapeHtml(product.customerDeployments)}</small>
      </div>
    </article>

    <section class="content-grid">
      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Product profile",
            "Exact release and customer context",
            "Use this section to confirm which release, region, owner, and customer footprint are tied to the selected product before you assess reporting impact."
          )}
          ${renderChip(product.supportStatus, "navy")}
        </div>
        <div class="facts-grid">
          ${renderFact("Family", product.family)}
          ${renderFact("Category", product.category)}
          ${renderFact("Model number", product.model)}
          ${renderFact("Variant", product.variant)}
          ${renderFact("Release", product.release)}
          ${renderFact("Region", product.region)}
          ${renderFact("Owner", product.owner)}
          ${renderFact("Customer deployments", product.customerDeployments)}
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Exposure summary",
            "Customer-facing readiness",
            "This is the quick health view for the selected product. It tells you how exposed the product is and whether the supporting evidence is complete enough to answer a customer."
          )}
        </div>
        <div class="facts-grid">
          ${renderFact("Exposure", product.exposure)}
          ${renderFact("Evidence readiness", product.evidenceReadiness)}
          ${renderFact("Linked cases", `${linkedCases.length}`)}
          ${renderFact("Linked baselines", `${linkedBaselines.length}`)}
        </div>
      </article>

      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "CRA product master",
            "Tenant-backed product fields",
            "These fields are now stored in the tenant DB so product ownership, support profile, and future SBOM/HBOM linkage stay attached to the product record itself."
          )}
        </div>
        <div class="facts-grid">
          ${renderFact("Support start", product.supportStartMonth || "Not set")}
          ${renderFact("Support end", product.supportEndMonth || "Not set")}
          ${renderFact("Security support", product.securitySupportType || "Not set")}
          ${renderFact("Reporting contact", product.reportingContactEmail || "Not set")}
          ${renderFact("SBOM linkage ID", product.sbomLinkageId || "Not linked yet")}
          ${renderFact("HBOM linkage ID", product.hbomLinkageId || "Not linked yet")}
        </div>
        <div class="content-grid content-grid--nested">
          <article class="panel panel--soft span-6">
            <div class="panel-head">
              ${renderSectionHeading(
                "Intended use",
                "Expected product usage",
                "This text anchors future lifecycle and CRA support decisions."
              )}
            </div>
            <p class="lead">${escapeHtml(product.intendedUse || "Not recorded yet.")}</p>
            <p class="card-note">${escapeHtml(product.expectedUseBasis || "Expected-use basis not recorded yet.")}</p>
          </article>
          <article class="panel panel--soft span-6">
            <div class="panel-head">
              ${renderSectionHeading(
                "Customer and update posture",
                "Segment, CVD path, and user update behavior",
                "These fields prepare the product record for future file-server and security-support workflows."
              )}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Customer segment", product.customerSegment || "Not set")}
              ${renderKeyValueRow("CVD policy", product.cvdPolicyUrl || "Not set")}
              ${renderKeyValueRow("User update behavior", product.userUpdateBehavior || "Not set")}
              ${renderKeyValueRow("Auto-update behavior", product.autoUpdateBehavior || "Not set")}
            </div>
          </article>
        </div>
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Linked cases",
            "Open vulnerability work for this product",
            "Each row is a vulnerability case affecting this product. Click one to jump into the case workspace and continue triage, mitigation, or reporting work."
          )}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Case</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Reportability</th>
                <th>Next due</th>
              </tr>
            </thead>
            <tbody>
              ${
                linkedCases.length
                  ? linkedCases
                      .map(
                        (item) => `
                          <tr
                            class="table-row"
                            data-case="${item.id}"
                            data-target-view="reporting"
                            ${renderTitleAttr("Open this linked case to review impact, mitigation, and report status for the selected product.")}
                          >
                            <td><strong>${escapeHtml(item.vulnerability)}</strong><span>${escapeHtml(item.id)}</span></td>
                            <td>${renderChip(item.severity, severityTone(item.severity))}</td>
                            <td>${escapeHtml(item.status)}</td>
                            <td>${escapeHtml(item.reportability)}</td>
                            <td>${escapeHtml(item.nextDue)}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `<tr><td colspan="5">No linked cases for this product.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Linked reports",
            "Submission posture",
            "These are the report packages tied to the selected product through its linked cases. Click a card to inspect the current draft and missing fields."
          )}
        </div>
        <div class="issue-list">
          ${
            linkedReports.length
              ? linkedReports
                  .map(
                    (item) => `
                      <button
                        class="issue-card issue-card--clickable"
                        data-report="${item.id}"
                        data-target-view="reporting"
                        ${renderTitleAttr("Open this report draft to review deadline, required fields, and submission readiness.")}
                      >
                        <div class="issue-top">
                          <strong>${escapeHtml(item.type)}</strong>
                          ${renderChip(item.status, statusTone(item.status))}
                        </div>
                        <p>${escapeHtml(item.summary)}</p>
                        <small>${escapeHtml(item.deadline)}</small>
                      </button>
                    `
                  )
                  .join("")
              : `<div class="empty-card">No report records are linked to this product yet.</div>`
          }
        </div>
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Linked baselines",
            "Release evidence chain",
            "These shared SBOM and HBOM baselines support the release evidence for this product. Click a row to inspect mapping quality, exceptions, and scan history."
          )}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Baseline</th>
                <th>Type</th>
                <th>Status</th>
                <th>Mapping quality</th>
                <th>Last scan</th>
              </tr>
            </thead>
            <tbody>
              ${linkedBaselines
                .map(
                  (item) => `
                    <tr
                      class="table-row"
                      data-baseline="${item.id}"
                      data-target-view="bom"
                      ${renderTitleAttr("Open this baseline to inspect reuse scope, mapping quality, exceptions, and scan logs.")}
                    >
                      <td><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.id)}</span></td>
                      <td>${renderChip(item.type, item.type === "SBOM" ? "navy" : "teal")}</td>
                      <td>${escapeHtml(item.status)}</td>
                      <td>${escapeHtml(item.mappingQuality)}</td>
                      <td>${escapeHtml(item.lastScan)}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Vulnerability maintenance log",
            "Last 7 days of product maintenance",
            "This is the per-product maintenance trail for the last seven days. It combines scan hits, triage decisions, mitigation work, submissions, and customer notices so you can defend how the product was maintained over time."
          )}
          <div class="chip-row">
            ${renderChip(`${maintenanceWindow.length} entries in 7-day view`, "teal")}
            <button
              class="ghost-btn"
              data-download-log="csv"
              data-product="${product.id}"
              ${renderTitleAttr("Download the selected product's seven-day maintenance log as a CSV file.")}
            >
              Download CSV
            </button>
            <button
              class="ghost-btn"
              data-download-log="excel"
              data-product="${product.id}"
              ${renderTitleAttr("Download the selected product's seven-day maintenance log as an Excel-compatible file.")}
            >
              Download Excel
            </button>
          </div>
        </div>
        <div class="timeline-list">
          ${maintenanceWindow
            .map((item) =>
              renderMaintenanceTimelineCard({
                at: item.at,
                title: `${item.logType} · ${item.title}`,
                detail: `${item.detail} Owner: ${formatOwnerDisplay(item.owner)}.`,
                tone: item.tone
              })
            )
            .join("")}
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Dossier timeline",
            "What changed recently",
            "Follow the latest product-specific changes here, including impact review, customer scope updates, and evidence requests."
          )}
        </div>
        <div class="timeline-list">
          ${renderTimelineCards(product.timeline)}
        </div>
      </article>
    </section>
  `;
}

function renderEmptyProductState() {
  return `
    <article class="panel">
      <h3>No product selected</h3>
      <p class="lead">Use the model search to open a product dossier.</p>
    </article>
  `;
}

function renderCases(activeCase: CaseRecord) {
  const affectedProducts = PRODUCT_RECORDS.filter((item) => activeCase.affectedProductIds.includes(item.id));
  const affectedBaselines = BASELINE_RECORDS.filter((item) => activeCase.affectedBaselineIds.includes(item.id));
  const linkedReports = REPORT_RECORDS.filter((item) => item.caseId === activeCase.id);
  const completedSteps = activeCase.workflowStages.filter((item) => item.state === "done").length;

  return `
    <section class="case-layout">
      <aside class="panel case-list-panel">
        <div class="panel-head">
          ${renderSectionHeading(
            "Case queue",
            "Open vulnerability cases",
            "Select a case to work it end-to-end. This queue is where analysts move from awareness to impact confirmation, mitigation planning, and reporting readiness."
          )}
        </div>
        <div class="impact-list">
          ${CASE_RECORDS.map(
            (item) => `
              <button
                class="impact-card${item.id === activeCase.id ? " is-active" : ""}"
                data-case="${item.id}"
                ${renderTitleAttr("Open this case to review the CRA decision, legal clocks, affected products, mitigation, and linked report tracks.")}
              >
                <div class="impact-top">
                  <strong>${escapeHtml(item.vulnerability)}</strong>
                  ${renderChip(item.severity, severityTone(item.severity))}
                </div>
                <p>${escapeHtml(item.family)}</p>
                <small>${escapeHtml(item.status)} · ${escapeHtml(item.reportability)}</small>
              </button>
            `
          ).join("")}
        </div>
      </aside>

      <div class="impact-detail">
        <article class="feature-banner banner-${severityTone(activeCase.severity)}">
          <div>
            <p class="eyebrow">Selected case</p>
            <strong>${escapeHtml(activeCase.vulnerability)}</strong>
            <span>${escapeHtml(activeCase.nextAction)}</span>
          </div>
          <div class="banner-meta">
            ${renderChip(activeCase.status, statusTone(activeCase.status))}
            <small>${escapeHtml(activeCase.craDecision.classification)} · ${escapeHtml(activeCase.nextStatutoryDeadline)}</small>
          </div>
        </article>

        <section class="content-grid">
          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Handling progress",
                "Multi-step case progress",
                "This rail shows the current handling progress of the selected vulnerability. Each point represents a stage, shows its owner, and makes handoff status easier to understand at a glance."
              )}
              ${renderChip(`${completedSteps} / ${activeCase.workflowStages.length} stages done`, completedSteps === activeCase.workflowStages.length ? "green" : "amber")}
            </div>
            <div class="progress-rail">
              ${activeCase.workflowStages.map((item, index) => renderProgressStage(item, index, activeCase.workflowStages.length)).join("")}
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Assessment",
                "Case handling posture",
                "Review the core facts for the selected vulnerability here: when it was known, who owns it, how it was discovered, and why it matters."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Case ID", activeCase.id)}
              ${renderFact("Case type", activeCase.caseType)}
              ${renderFact("Family", activeCase.family)}
              ${renderFact("Awareness date", activeCase.awarenessDate)}
              ${renderFact("Awareness locked", activeCase.awarenessLockedAt)}
              ${renderFact("Triage date", activeCase.triageDate)}
              ${renderFact("Discovery source", activeCase.discoverySource)}
              ${renderFact("Owner", activeCase.owner)}
              ${renderFact("Next statutory deadline", activeCase.nextStatutoryDeadline)}
              ${renderFact("Exploitability", activeCase.exploitability)}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "CRA decision",
                "Why this case is or is not reportable",
                "This is the formal CRA gate. It should explain the classification, who approved it, and the evidence used to justify the decision."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Classification", activeCase.craDecision.classification)}
              ${renderFact("Reportability", activeCase.reportability)}
              ${renderFact("Approved by", activeCase.craDecision.approvedBy)}
              ${renderFact("Decision time", activeCase.craDecision.decidedAt)}
            </div>
            <div class="stack-card">
              <strong>Decision rationale</strong>
              <p>${escapeHtml(activeCase.craDecision.rationale)}</p>
            </div>
            <div class="stack-card">
              <strong>Decision evidence</strong>
              <p>${escapeHtml(activeCase.craDecision.evidence)}</p>
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "CRA clocks",
                "Statutory deadlines and user notification",
                "These cards show the active legal clocks and the parallel user-notification track. This is the minimum compliance view needed to know what must happen next."
              )}
            </div>
            <div class="signal-grid">
              ${activeCase.legalClocks.map((item) => renderLegalClockCard(item)).join("")}
              ${renderUserNotificationCard(activeCase)}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Handling posture",
                "Status the team can defend",
                "This summarizes authority status, user communication posture, evidence completeness, and current customer impact."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Severity", activeCase.severity)}
              ${renderFact("Authority status", activeCase.authorityStatus)}
              ${renderFact("Customer comms", activeCase.communicationStatus)}
              ${renderFact("Evidence status", activeCase.evidenceStatus)}
              ${renderFact("Customer impact", activeCase.customerImpact)}
              ${renderFact("Next action", activeCase.nextAction)}
              ${renderFact("Next due", activeCase.nextDue)}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Affected products",
                "Exact release linkage",
                "Each row shows the precise model, release, and customer scope affected by the selected case. Click a row to open the related product dossier."
              )}
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Release</th>
                    <th>Customer scope</th>
                    <th>Evidence readiness</th>
                  </tr>
                </thead>
                <tbody>
                  ${affectedProducts
                    .map(
                      (item) => `
                        <tr
                          class="table-row"
                          data-product="${item.id}"
                          data-target-view="products"
                          ${renderTitleAttr("Open the selected product dossier to inspect release context, customer deployments, and linked evidence.")}
                        >
                          <td><strong>${escapeHtml(item.model)}</strong><span>${escapeHtml(item.family)}</span></td>
                          <td>${escapeHtml(item.release)}</td>
                          <td>${escapeHtml(item.customerDeployments)}</td>
                          <td>${escapeHtml(item.evidenceReadiness)}</td>
                        </tr>
                      `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Mitigation",
                "Plan and workaround",
                "Use this area to understand the long-term fix, any temporary workaround, and the reference sources supporting the response."
              )}
            </div>
            <div class="stack-card">
              <strong>Mitigation plan</strong>
              <p>${escapeHtml(activeCase.mitigationPlan)}</p>
            </div>
            <div class="stack-card">
              <strong>Temporary workaround</strong>
              <p>${escapeHtml(activeCase.workaround)}</p>
            </div>
            <div class="stack-card">
              <strong>Supporting references</strong>
              <ul class="simple-list">
                ${activeCase.references.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Stage details",
                "Who owns each step now",
                "This list expands the progress rail. Use it to see the owner, target time, and exact meaning of each stage in the vulnerability handling flow."
              )}
            </div>
            <div class="step-list">
              ${activeCase.workflowStages.map((item, index) => renderChecklistItem(item, index)).join("")}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Linked reports",
                "Submission work in flight",
                "These are the formal submission drafts tied to the current case. Click one to review the package, deadline, and required fields."
              )}
            </div>
            <div class="issue-list">
              ${linkedReports
                .map(
                  (item) => `
                    <button
                      class="issue-card issue-card--clickable"
                      data-report="${item.id}"
                      data-target-view="reporting"
                      ${renderTitleAttr("Open the report draft linked to this case to inspect readiness and deadline status.")}
                    >
                      <div class="issue-top">
                        <strong>${escapeHtml(item.type)}</strong>
                        ${renderChip(item.status, statusTone(item.status))}
                      </div>
                      <p>${escapeHtml(item.summary)}</p>
                      <small>${escapeHtml(item.deadline)}</small>
                    </button>
                  `
                )
                .join("")}
            </div>
          </article>

          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Case timeline",
                "Why the team made each decision",
                "Use the timeline as the audit story for the case. It shows when key decisions, validations, and reporting steps happened."
              )}
              ${renderChip(`${affectedBaselines.length} linked baselines`, "teal")}
            </div>
            <div class="timeline-list">
              ${renderTimelineCards(activeCase.timeline)}
            </div>
          </article>
        </section>
      </div>
    </section>
  `;
}

function renderReporting(activeCase: CaseRecord, activeReport: ReportRecord) {
  const reportingCases = CASE_RECORDS.filter((item) => item.craDecision.reportable || item.reportability === "Assessment in progress");
  const linkedProducts = PRODUCT_RECORDS.filter((item) => activeCase.affectedProductIds.includes(item.id));
  const linkedReports = REPORT_RECORDS.filter((item) => item.caseId === activeCase.id);
  const submissionLogs = SUBMISSION_LOGS.filter((item) => item.caseId === activeCase.id);
  const selectedReport = linkedReports.find((item) => item.id === activeReport.id) ?? linkedReports[0] ?? null;
  const reportTimeline = linkedReports
    .flatMap((item) => item.timeline)
    .sort((left, right) => right.at.localeCompare(left.at));

  return `
    <section class="report-layout">
      <aside class="panel report-list-panel">
        <div class="panel-head">
          ${renderSectionHeading(
            "Reporting queue",
            "Cases on the CRA reporting track",
            "Select a case to inspect its 24h, 72h, final-report, and user-notification lanes. This queue is case-centric because CRA obligations attach to the case, not to one single draft."
          )}
        </div>
        <div class="impact-list">
          ${reportingCases
            .map(
              (item) => `
                <button
                  class="impact-card${item.id === activeCase.id ? " is-active" : ""}"
                  data-case="${item.id}"
                  data-target-view="reporting"
                  ${renderTitleAttr("Open this case in the reporting center to review statutory clocks, submission lanes, and linked reporting artefacts.")}
                >
                  <div class="impact-top">
                    <strong>${escapeHtml(item.vulnerability)}</strong>
                    ${renderChip(item.craDecision.classification, statusTone(item.reportability))}
                  </div>
                  <p>${escapeHtml(item.family)}</p>
                  <small>${escapeHtml(item.nextStatutoryDeadline)}</small>
                </button>
              `
            )
            .join("")}
        </div>
      </aside>

      <div class="impact-detail">
        <article class="feature-banner banner-${statusTone(activeCase.authorityStatus)}">
          <div>
            <p class="eyebrow">Selected CRA reporting track</p>
            <strong>${escapeHtml(activeCase.vulnerability)}</strong>
            <span>${escapeHtml(activeCase.nextAction)}</span>
          </div>
          <div class="banner-meta">
            ${renderChip(activeCase.authorityStatus, statusTone(activeCase.authorityStatus))}
            <small>${escapeHtml(activeCase.craDecision.classification)} · ${escapeHtml(activeCase.nextStatutoryDeadline)}</small>
          </div>
        </article>

        <section class="content-grid">
          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Reporting lanes",
                "24h, 72h, final report, and user notification",
                "This is the compliance control surface for the case. Each lane represents one statutory or customer-facing output stream and shows owner, status, and deadline."
              )}
            </div>
            <div class="signal-grid reporting-lane-grid">
              ${renderReportingLaneCard(
                activeCase.legalClocks.find((item) => item.id === "clk-24h") ?? activeCase.legalClocks[0],
                linkedReports.find((item) => item.type === "24h Early Warning"),
                "24h early warning"
              )}
              ${renderReportingLaneCard(
                activeCase.legalClocks.find((item) => item.id === "clk-72h") ?? activeCase.legalClocks[0],
                linkedReports.find((item) => item.type === "72h Notification"),
                "72h notification"
              )}
              ${renderReportingLaneCard(
                activeCase.legalClocks.find((item) => item.id === "clk-final") ?? activeCase.legalClocks[0],
                linkedReports.find((item) => item.type === "Final Report"),
                "final report"
              )}
              ${renderUserNotificationLane(activeCase, linkedReports.find((item) => item.type === "User Notification Draft"))}
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Statutory tracker",
                "Awareness, decision, and current reporting posture",
                "Use this section to verify the legal timing logic behind the selected case before you act on any report lane."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Awareness date", activeCase.awarenessDate)}
              ${renderFact("Awareness locked", activeCase.awarenessLockedAt)}
              ${renderFact("CRA decision", activeCase.craDecision.classification)}
              ${renderFact("Approved by", activeCase.craDecision.approvedBy)}
              ${renderFact("Decision time", activeCase.craDecision.decidedAt)}
              ${renderFact("Authority status", activeCase.authorityStatus)}
              ${renderFact("User notice", activeCase.communicationStatus)}
              ${renderFact("Evidence status", activeCase.evidenceStatus)}
            </div>
            <div class="stack-card">
              <strong>Decision rationale</strong>
              <p>${escapeHtml(activeCase.craDecision.rationale)}</p>
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Linked products",
                "Release scope in the reporting track",
                "Confirm the exact products and releases carried by the selected case before finalizing any reporting output."
              )}
            </div>
            <ul class="simple-list simple-list--boxed">
              ${linkedProducts
                .map(
                  (item) => `
                    <li>
                      <strong>${escapeHtml(item.model)} / ${escapeHtml(item.release)}</strong><br />
                      ${escapeHtml(item.customerDeployments)}
                    </li>
                  `
                )
                .join("")}
            </ul>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "User communication workspace",
                "What affected users will receive",
                "This is the operational workspace for customer communication. Keep target audience, channel, approval, and delivery posture visible separately from the authority submissions."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Audience", activeCase.userNotification.target)}
              ${renderFact("Channel", activeCase.userNotification.channel)}
              ${renderFact("Owner", activeCase.userNotification.owner)}
              ${renderFact("Due", activeCase.userNotification.dueAt)}
              ${renderFact("Approved by", activeCase.userNotification.approvedBy)}
              ${renderFact("Completed", activeCase.userNotification.completedAt)}
            </div>
            <div class="stack-card">
              <strong>Communication posture</strong>
              <p>${escapeHtml(activeCase.userNotification.detail)}</p>
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Selected artefact",
                "Current draft or submission detail",
                "This card expands the currently selected reporting artefact so the user can inspect deadline, fields, narrative sections, and submission state."
              )}
            </div>
            ${
              selectedReport
                ? `
                  <div class="facts-grid">
                    ${renderFact("Artefact", selectedReport.type)}
                    ${renderFact("Owner", selectedReport.owner)}
                    ${renderFact("Deadline", selectedReport.deadline)}
                    ${renderFact("Authority scope", selectedReport.authorityScope)}
                    ${renderFact("Readiness", selectedReport.packageReadiness)}
                    ${renderFact("Submitted at", selectedReport.submittedAt)}
                  </div>
                  <div class="stack-card">
                    <strong>Summary</strong>
                    <p>${escapeHtml(selectedReport.summary)}</p>
                  </div>
                  <div class="stack-card">
                    <strong>Required fields</strong>
                    <ul class="simple-list">
                      ${selectedReport.requiredFields.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                    </ul>
                  </div>
                `
                : `<div class="empty-card">No reporting artefact exists yet for the selected case.</div>`
            }
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Submission log",
                "Receipts, acknowledgments, and destination history",
                "Use this log to prove what was submitted, where it went, when it was acknowledged, and which receipt belongs to each artefact."
              )}
              ${renderChip(`${submissionLogs.length} records`, submissionLogs.length ? "green" : "amber")}
            </div>
            <div class="signal-grid">
              ${
                submissionLogs.length
                  ? submissionLogs.map((item) => renderSubmissionLogCard(item)).join("")
                  : `<div class="empty-card">No submission or delivery record is stored for this case yet.</div>`
              }
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Report artefacts",
                "Drafts and submissions linked to this case",
                "Each card represents one reporting artefact. Click a card to inspect it in detail without leaving the case-level reporting view."
              )}
            </div>
            <div class="issue-list">
              ${linkedReports.length
                ? linkedReports
                    .map(
                      (item) => `
                        <button
                          class="issue-card issue-card--clickable"
                          data-report="${item.id}"
                          data-target-view="reporting"
                          ${renderTitleAttr("Open this reporting artefact to inspect required fields, summary, and timing information.")}
                        >
                          <div class="issue-top">
                            <strong>${escapeHtml(item.type)}</strong>
                            ${renderChip(item.status, statusTone(item.status))}
                          </div>
                          <p>${escapeHtml(item.summary)}</p>
                          <small>${escapeHtml(item.deadline)}</small>
                        </button>
                      `
                    )
                    .join("")
                : `<div class="empty-card">No reporting artefacts are linked to this case yet.</div>`
              }
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Public advisory and fix release",
                "Post-fix disclosure and rollout tracking",
                "This panel tracks when the fix is available, how the public advisory will be published, and whether rollout has started across the affected products."
              )}
            </div>
            ${renderPublicAdvisoryCard(activeCase)}
          </article>

          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Reporting timeline",
                "How the reporting track is progressing",
                "This timeline focuses on reporting artefacts and their progress, not the whole technical case. Use the quick button to jump back to the full case workspace."
              )}
              <button class="ghost-btn" data-case="${activeCase.id}" data-target-view="reporting" ${renderTitleAttr("Open the linked reporting workspace to review the underlying technical analysis, CRA decision, and workflow stages.")}>Open linked case</button>
            </div>
            <div class="timeline-list">
              ${renderTimelineCards(reportTimeline.length ? reportTimeline : activeCase.timeline)}
            </div>
          </article>
        </section>
      </div>
    </section>
  `;
}

function renderTemplatePage() {
  return `
    <article class="feature-banner banner-teal">
      <div>
        <p class="eyebrow">CRA template set</p>
        <strong>Three templates for three reporting moments</strong>
        <span>Potential users should not guess what belongs in a report. This page shows the exact input expectations and a sample output shape for the 24h, 72h, and final-report stages.</span>
      </div>
      <div class="banner-meta">
        ${renderChip("24h / 72h / Final", "navy")}
        <small>Template guidance aligned to the CRA reporting flow</small>
      </div>
    </article>

    <section class="content-grid">
      ${REPORT_TEMPLATES.map((template) => renderTemplatePanel(template)).join("")}
    </section>
  `;
}

function renderUploads() {
  const activeUploadList = UPLOAD_PRODUCT_LISTS.find((item) => item.id === state.activeUploadListId) ?? UPLOAD_PRODUCT_LISTS[0];
  if (!activeUploadList) {
    return `
      <section class="content-grid">
        <article class="panel span-12">
          <div class="panel-head">
            ${renderSectionHeading(
              "Upload Intake",
              "No tenant upload scope yet",
              "Upload lists are derived from the tenant product portfolio. Add product releases first, then BOM intake will reuse that live scope."
            )}
          </div>
          <div class="empty-card">No tenant product list is available yet for BOM intake.</div>
        </article>
      </section>
    `;
  }
  const scopedProducts = PRODUCT_RECORDS.filter((item) => activeUploadList.productIds.includes(item.id));
  const scopedGroupings = UPLOAD_GROUPINGS.filter((item) => activeUploadList.groupingIds.includes(item.id));
  const scopedJobs = UPLOAD_JOBS.filter((item) => item.productListId === activeUploadList.id);

  return `
    <section class="product-layout">
      <aside class="panel product-list-panel">
        <div class="panel-head">
          ${renderSectionHeading(
            "Product lists",
            "Choose the upload target list",
            "Customers should be able to upload BOM files against different predefined product lists. Select a list first, then use the upload lanes against that exact scope."
          )}
        </div>
        <div class="product-list">
          ${UPLOAD_PRODUCT_LISTS.map(
            (item) => `
              <button
                class="product-card${item.id === activeUploadList.id ? " is-active" : ""}"
                data-upload-list="${item.id}"
                ${renderTitleAttr("Choose this product list as the upload target before uploading a BOM file.")}
              >
                <div class="product-top">
                  <strong>${escapeHtml(item.label)}</strong>
                  ${renderChip(`${item.productIds.length} products`, "teal")}
                </div>
                <p>${escapeHtml(item.summary)}</p>
                <small>${escapeHtml(formatOwnerDisplay(item.owner))}</small>
              </button>
            `
          ).join("")}
        </div>
      </aside>

      <div class="product-detail">
        <article class="feature-banner banner-teal">
          <div>
            <p class="eyebrow">BOM intake workspace</p>
            <strong>${escapeHtml(activeUploadList.label)}</strong>
            <span>${escapeHtml(activeUploadList.summary)}</span>
          </div>
          <div class="banner-meta">
            ${renderChip("SBOM + HBOM", "navy")}
            <small>${scopedProducts.length} products · ${scopedGroupings.length} groupings · ${scopedJobs.length} upload jobs</small>
          </div>
        </article>

        <section class="content-grid">
          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Upload lanes",
                "Where users place SBOM and HBOM files",
                "Each lane tells the user what kind of file belongs here, which formats are accepted, and which selected product list the upload will target."
              )}
            </div>
            <div class="signal-grid">
              ${UPLOAD_LANES.map((item) => renderUploadLaneCard(item, activeUploadList, scopedProducts)).join("")}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Selected upload scope",
                "Which products this upload will touch",
                "This panel makes the chosen upload scope explicit before the customer submits a BOM file."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Product list", activeUploadList.label)}
              ${renderFact("Owner", activeUploadList.owner)}
              ${renderFact("Products", `${scopedProducts.length}`)}
              ${renderFact("Groupings", `${scopedGroupings.length}`)}
            </div>
            <ul class="simple-list simple-list--boxed">
              ${scopedProducts
                .map((item) => `<li><strong>${escapeHtml(item.model)} / ${escapeHtml(item.release)}</strong><br />${escapeHtml(item.family)}</li>`)
                .join("")}
            </ul>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Grouping library",
                "Reusable classifications for the selected list",
                "These are the grouped product definitions available to the currently selected product list."
              )}
            </div>
            <div class="signal-grid">
              ${scopedGroupings.map((item) => renderUploadGroupingCard(item)).join("")}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "What happens after upload",
                "The intake-to-scan path",
                "This is the simplified workflow after a user uploads a BOM. It explains how the file becomes part of the product maintenance and vulnerability story."
              )}
            </div>
            <div class="step-list">
              ${[
                {
                  id: "up-1",
                  label: "Select product list",
                  state: "done" as const,
                  owner: "Customer or analyst",
                  detail: "Pick the exact product list before you choose the BOM file so downstream scans stay tied to the correct products.",
                  due: "Before upload",
                  evidence: "Selected upload target"
                },
                {
                  id: "up-2",
                  label: "Upload and classify",
                  state: "active" as const,
                  owner: "Product owner or analyst",
                  detail: "Choose SBOM or HBOM, then assign the grouped product family and exact releases within the selected list.",
                  due: "Immediately after list selection",
                  evidence: "Uploaded BOM file"
                },
                {
                  id: "up-3",
                  label: "Normalize and validate",
                  state: "pending" as const,
                  owner: "BOM operations",
                  detail: "Resolve aliases, supplier references, and structural issues before publishing reuse.",
                  due: "Before scan reuse",
                  evidence: "Normalization log"
                },
                {
                  id: "up-4",
                  label: "Publish to baseline",
                  state: "pending" as const,
                  owner: "Compliance or product security",
                  detail: "Promote the upload into a reusable baseline that can feed product scans and case linkage.",
                  due: "After validation",
                  evidence: "Baseline publication record"
                }
              ].map((item, index) => renderChecklistItem(item, index)).join("")}
            </div>
          </article>

          <article class="panel span-12">
            <div class="panel-head">
              ${renderSectionHeading(
                "Upload activity log",
                "Recent SBOM and HBOM ingestion jobs for the selected list",
                "This table shows the recent BOM uploads tied to the selected product list and whether the upload is ready for downstream scanning and vulnerability maintenance."
              )}
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Upload</th>
                    <th>Type</th>
                    <th>Product list</th>
                    <th>Grouping</th>
                    <th>Models / releases</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Uploaded at</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    scopedJobs.length
                      ? scopedJobs.map((item) => renderUploadJobRow(item)).join("")
                      : `<tr><td colspan="8">No upload job is recorded yet for this product list.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </div>
    </section>
  `;
}

function renderBaselines(activeBaseline: BaselineRecord | null) {
  if (!activeBaseline || !BASELINE_RECORDS.length) {
    return `
      <section class="content-grid">
        <article class="panel span-12">
          <div class="panel-head">
            ${renderSectionHeading(
              "Shared Baselines",
              "No tenant baseline yet",
              "This table will light up after the tenant uploads SBOM or HBOM records that CRA can track as reusable BOM coverage."
            )}
          </div>
          <div class="empty-card">No tenant BOM baseline is stored yet.</div>
        </article>
      </section>
    `;
  }

  const linkedProducts = PRODUCT_RECORDS.filter((item) => activeBaseline.linkedModels.includes(item.model));
  const linkedCases = CASE_RECORDS.filter((item) => item.affectedBaselineIds.includes(activeBaseline.id));

  return `
    <section class="content-grid">
      <article class="panel span-8">
        <div class="panel-head">
          ${renderSectionHeading(
            "Shared baselines",
            "Coverage and publishing state",
            "Use this table to inspect each shared SBOM or HBOM baseline. Click a row to review where it is reused and whether any exceptions could block reporting."
          )}
          ${renderChip("Click a row to inspect", "navy")}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Baseline</th>
                <th>Type</th>
                <th>Status</th>
                <th>Coverage</th>
                <th>Mapping quality</th>
                <th>Last scan</th>
              </tr>
            </thead>
            <tbody>
              ${BASELINE_RECORDS.map(
                (item) => `
                  <tr
                    class="table-row${item.id === activeBaseline.id ? " is-active" : ""}"
                    data-baseline="${item.id}"
                    ${renderTitleAttr("Open this shared baseline to review coverage, mapping quality, exceptions, and scan history.")}
                  >
                    <td><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.id)}</span></td>
                    <td>${renderChip(item.type, item.type === "SBOM" ? "navy" : "teal")}</td>
                    <td>${escapeHtml(item.status)}</td>
                    <td>${escapeHtml(item.coverage)}</td>
                    <td>${escapeHtml(item.mappingQuality)}</td>
                    <td>${escapeHtml(item.lastScan)}</td>
                  </tr>
                `
              ).join("")}
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-4">
        <div class="panel-head">
          ${renderSectionHeading(
            "Selected baseline",
            activeBaseline.id,
            "This detail view explains what the baseline covers, who owns it, and why it matters to product linkage and reporting evidence."
          )}
          ${renderChip(activeBaseline.status, statusTone(activeBaseline.status))}
        </div>
        <p class="lead">${escapeHtml(activeBaseline.notes)}</p>
        <div class="facts-grid">
          ${renderFact("Family", activeBaseline.family)}
          ${renderFact("Linked models", activeBaseline.linkedModels.join(", "))}
          ${renderFact("Linked releases", activeBaseline.linkedReleases.join(", "))}
          ${renderFact("Owner", activeBaseline.owner)}
          ${renderFact("Last upload", activeBaseline.lastUpload)}
          ${renderFact("Last scan", activeBaseline.lastScan)}
        </div>
        <div class="stack-card">
          <strong>Key components</strong>
          <ul class="simple-list">
            ${activeBaseline.components.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Linked products",
            "Where this baseline is reused",
            "These cards show which products depend on the selected shared baseline. Click one to open the product dossier and inspect downstream impact."
          )}
        </div>
        <div class="signal-grid">
          ${linkedProducts
            .map(
              (item) => `
                <button
                  class="signal-card signal-card--clickable"
                  data-product="${item.id}"
                  data-target-view="products"
                  ${renderTitleAttr("Open this product dossier to review how the selected baseline supports its release evidence.")}
                >
                  <div class="signal-top">
                    <strong>${escapeHtml(item.model)} / ${escapeHtml(item.release)}</strong>
                    ${renderChip(item.evidenceReadiness, statusTone(item.evidenceReadiness))}
                  </div>
                  <p>${escapeHtml(item.family)} · ${escapeHtml(item.customerDeployments)}</p>
                </button>
              `
            )
            .join("")}
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Open exceptions",
            "Why this baseline may block reporting",
            "Review this section when the selected baseline still has mapping gaps, approval holds, or supplier notes that prevent a clean reporting story."
          )}
        </div>
        <ul class="simple-list simple-list--boxed">
          ${activeBaseline.exceptions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
        <div class="stack-card">
          <strong>Linked cases</strong>
          <ul class="simple-list">
            ${linkedCases.map((item) => `<li>${escapeHtml(item.vulnerability)} · ${escapeHtml(item.status)}</li>`).join("")}
          </ul>
        </div>
      </article>

      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Scan log history",
            "Signals that support the case record",
            "This timeline shows the scan events behind the selected baseline. Use it to trace when a match appeared or when a baseline changed status."
          )}
        </div>
        <div class="timeline-list">
          ${renderTimelineCards(
            activeBaseline.scanLogs.map((item) => ({
              at: item.at,
              title: item.status,
              detail: item.summary,
              tone: item.tone
            }))
          )}
        </div>
      </article>
    </section>
  `;
}

function renderEvidence(activeCase: CaseRecord) {
  const evidenceItems = EVIDENCE_RECORDS.filter((item) => item.linkedCaseId === activeCase.id);
  const linkedReports = REPORT_RECORDS.filter((item) => item.caseId === activeCase.id);
  const submissionLogs = SUBMISSION_LOGS.filter((item) => item.caseId === activeCase.id);
  const evidenceTimeline = [...activeCase.timeline, ...linkedReports.flatMap((item) => item.timeline)].sort((left, right) =>
    right.at.localeCompare(left.at)
  );

  return `
    <section class="case-layout">
      <aside class="panel case-list-panel">
        <div class="panel-head">
          ${renderSectionHeading(
            "Evidence by case",
            "Select a case vault",
            "Choose a case to inspect its audit trail, attached proof, and export readiness. This is the fastest way to answer inspection questions."
          )}
        </div>
        <div class="impact-list">
          ${CASE_RECORDS.map(
            (item) => `
              <button
                class="impact-card${item.id === activeCase.id ? " is-active" : ""}"
                data-case="${item.id}"
                ${renderTitleAttr("Open the evidence vault for this case to review attached proof, timeline, and export readiness.")}
              >
                <div class="impact-top">
                  <strong>${escapeHtml(item.vulnerability)}</strong>
                  ${renderChip(item.evidenceStatus, statusTone(item.evidenceStatus))}
                </div>
                <p>${escapeHtml(item.family)}</p>
                <small>${escapeHtml(item.reportability)}</small>
              </button>
            `
          ).join("")}
        </div>
      </aside>

      <div class="impact-detail">
        <article class="feature-banner banner-${statusTone(activeCase.evidenceStatus)}">
          <div>
            <p class="eyebrow">Selected evidence vault</p>
            <strong>${escapeHtml(activeCase.vulnerability)}</strong>
            <span>${escapeHtml(activeCase.evidenceStatus)}</span>
          </div>
          <div class="banner-meta">
            ${renderChip(`${evidenceItems.length} evidence items`, "teal")}
            <small>${escapeHtml(activeCase.family)} · ${escapeHtml(formatOwnerDisplay(activeCase.owner))}</small>
          </div>
        </article>

        <section class="content-grid">
          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Attached evidence",
                "Supporting records linked to the case",
                "Each card is a concrete supporting record for the selected case, such as release linkage, validation proof, or communication text."
              )}
            </div>
            <div class="signal-grid">
              ${evidenceItems
                .map((item) => renderEvidenceCard(item))
                .join("")}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Export readiness",
                "Can this case be inspected now?",
                "This area tells the user whether the current evidence set is complete enough for inspection, escalation, or customer response."
              )}
            </div>
            <div class="facts-grid">
              ${renderFact("Evidence status", activeCase.evidenceStatus)}
              ${renderFact("Authority status", activeCase.authorityStatus)}
              ${renderFact("Customer comms", activeCase.communicationStatus)}
              ${renderFact("Next action", activeCase.nextAction)}
            </div>
            <div class="stack-card">
              <strong>Readiness checklist</strong>
              <ul class="simple-list">
                ${activeCase.workflowStages.map((item) => `<li>${escapeHtml(item.label)} · ${escapeHtml(item.state)}</li>`).join("")}
              </ul>
            </div>
          </article>

          <article class="panel span-7">
            <div class="panel-head">
              ${renderSectionHeading(
                "Audit timeline",
                "Case and report history combined",
                "This merged timeline combines case actions and report actions so the handling story can be followed from detection to draft preparation."
              )}
            </div>
            <div class="timeline-list">
              ${renderTimelineCards(evidenceTimeline)}
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Regulatory and disclosure proof",
                "Receipts and external-facing evidence",
                "Keep the retained submission receipts, notice copies, and public-advisory posture visible in the same vault as the technical proof."
              )}
            </div>
            <div class="signal-grid">
              ${
                submissionLogs.length
                  ? submissionLogs.map((item) => renderSubmissionLogCard(item)).join("")
                  : `<div class="empty-card">No retained submission receipt is linked to this case yet.</div>`
              }
            </div>
            <div class="stack-card">
              <strong>Public advisory posture</strong>
              <p>${escapeHtml(activeCase.publicAdvisory.detail)}</p>
              <p class="card-note">${escapeHtml(activeCase.publicAdvisory.channel)} · ${escapeHtml(activeCase.publicAdvisory.rolloutStatus)}</p>
            </div>
          </article>

          <article class="panel span-5">
            <div class="panel-head">
              ${renderSectionHeading(
                "Reference set",
                "Evidence context around the case",
                "Use this section to review the source references behind the case and jump back to the detailed case or report workspace."
              )}
            </div>
            <div class="stack-card">
              <strong>Source references</strong>
              <ul class="simple-list">
                ${activeCase.references.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </div>
            <div class="stack-card">
              <strong>Jump points</strong>
              <div class="chip-row">
                <button class="ghost-btn" data-case="${activeCase.id}" data-target-view="reporting" ${renderTitleAttr("Open the reporting workspace and linked case context for technical analysis, mitigation, and checklist updates.")}>Open case</button>
                <button class="ghost-btn" data-report="${linkedReports[0]?.id ?? ""}" data-target-view="reporting"${linkedReports.length ? "" : " disabled"} ${renderTitleAttr("Open the linked report package for submission fields, narrative blocks, and deadline tracking.")}>Open report</button>
              </div>
            </div>
          </article>
        </section>
      </div>
    </section>
  `;
}

function renderEvidenceCard(item: EvidenceRecord) {
  const linkedProduct = PRODUCT_RECORDS.find((product) => product.id === item.linkedProductId);

  return `
    <article class="signal-card">
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.type)}</p>
        </div>
        ${renderChip(item.status, statusTone(item.status))}
      </div>
      <div class="signal-meta">
        <span>${escapeHtml(item.source)}</span>
        <span>${escapeHtml(item.updatedAt)}</span>
      </div>
      <p>${escapeHtml(item.summary)}</p>
      <small>${escapeHtml(formatOwnerDisplay(item.owner))}${linkedProduct ? ` · ${escapeHtml(linkedProduct.model)}` : ""}</small>
    </article>
  `;
}

function renderSubmissionLogCard(item: SubmissionLog) {
  return `
    <article class="signal-card">
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(item.artefactType)}</strong>
          <p>${escapeHtml(item.destination)}</p>
        </div>
        ${renderChip(item.status, statusTone(item.status))}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Submitted", item.submittedAt)}
        ${renderFact("Acknowledged", item.acknowledgedAt)}
        ${renderFact("Receipt", item.receiptId)}
        ${renderFact("Owner", item.owner)}
      </div>
      <small>${escapeHtml(item.notes)}</small>
    </article>
  `;
}

function renderPublicAdvisoryCard(activeCase: CaseRecord) {
  const advisory = activeCase.publicAdvisory;

  return `
    <div class="facts-grid">
      ${renderFact("State", advisory.state === "not_needed" ? "Not needed" : advisory.state)}
      ${renderFact("Owner", advisory.owner)}
      ${renderFact("Audience", advisory.audience)}
      ${renderFact("Channel", advisory.channel)}
      ${renderFact("Target release", advisory.targetRelease)}
      ${renderFact("Published at", advisory.publishedAt)}
      ${renderFact("Rollout", advisory.rolloutStatus)}
    </div>
    <div class="stack-card">
      <strong>Advisory note</strong>
      <p>${escapeHtml(advisory.detail)}</p>
    </div>
  `;
}

function renderLegalClockCard(clock: LegalClock) {
  return `
    <article class="signal-card">
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(clock.label)}</strong>
          <p>${escapeHtml(clock.detail)}</p>
        </div>
        ${renderChip(clock.state === "not_needed" ? "Not needed" : clock.state, statusTone(clock.state))}
      </div>
      <div class="signal-meta">
        <span>${escapeHtml(formatOwnerDisplay(clock.owner))}</span>
        <span>${escapeHtml(clock.dueAt)}</span>
      </div>
      <small>${escapeHtml(clock.completedAt)}</small>
    </article>
  `;
}

function renderUserNotificationCard(activeCase: CaseRecord) {
  const notice = activeCase.userNotification;

  return `
    <article class="signal-card">
      <div class="signal-top">
        <div>
          <strong>User notification</strong>
          <p>${escapeHtml(notice.detail)}</p>
        </div>
        ${renderChip(notice.state === "not_needed" ? "Not needed" : notice.state, statusTone(notice.state))}
      </div>
      <div class="signal-meta">
        <span>${escapeHtml(formatOwnerDisplay(notice.owner))}</span>
        <span>${escapeHtml(notice.dueAt)}</span>
      </div>
      <small>${escapeHtml(notice.target)} · ${escapeHtml(notice.channel)}</small>
    </article>
  `;
}

function renderReportingLaneCard(
  obligation: ReportingObligation | null,
  clock: LegalClock | null | undefined,
  report: ReportRecord | undefined,
  label: string,
  active = false,
) {
  const interactionAttrs = obligation
    ? ` data-obligation="${escapeHtml(obligation.id)}" data-target-view="reporting" ${renderTitleAttr("Focus this case lane and show only its matching actions, package state, and blockers.")}`
    : report
      ? ` data-report="${escapeHtml(report.id)}" data-target-view="reporting" ${renderTitleAttr("Focus this case lane and show only its matching actions, package state, and blockers.")}`
      : "";
  const laneState = obligation?.status || (clock?.state === "not_needed" ? "Not needed" : clock?.state) || "Pending";
  const laneOwner = obligation?.owner || report?.owner || clock?.owner || "Unassigned";
  const laneDue = obligation?.dueAt || report?.deadline || clock?.dueAt || "Pending";
  const laneCompleted = report?.submittedAt || clock?.completedAt || "Not completed";
  const laneSummary = report?.summary || obligation?.blocker || clock?.detail || "This lane has not started yet.";
  const laneReportId = report ? report.reportId || report.id : "No artefact";

  return `
    <article class="lane-status-card lane-status-card--${clock?.state || "pending"}${interactionAttrs ? " lane-status-card--interactive" : ""}${active ? " is-selected" : ""}"${interactionAttrs}>
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <p>${escapeHtml(laneSummary)}</p>
        </div>
        ${renderChip(laneState, statusTone(clock?.state || "pending"))}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Owner", formatOwnerDisplay(laneOwner))}
        ${renderFact("Deadline", laneDue)}
        ${renderFact("Completed", laneCompleted)}
        ${renderFact("Artefact", laneReportId)}
      </div>
      ${
        report
          ? `
            <div class="stack-card">
              <strong>${escapeHtml(report.type)}</strong>
              <p>${escapeHtml(report.summary)}</p>
            </div>
            <small>Click this lane to stay inside the case and work only this reporting step.</small>
          `
          : `<div class="stack-card"><strong>No linked artefact</strong><p>This lane exists inside the case rail, but its report package is not attached yet.</p></div>`
      }
    </article>
  `;
}

function renderUserNotificationLane(
  obligation: ReportingObligation | null,
  activeCase: CaseRecord,
  report: ReportRecord | undefined,
  active = false,
) {
  const notice = activeCase.userNotification;
  const interactionAttrs = obligation
    ? ` data-obligation="${escapeHtml(obligation.id)}" data-target-view="reporting" ${renderTitleAttr("Focus this affected-user lane inside the current case.")}`
    : report
    ? ` data-report="${escapeHtml(report.id)}" data-target-view="reporting" ${renderTitleAttr("Focus this affected-user lane inside the current case.")}`
    : ` data-case="${escapeHtml(activeCase.id)}" data-target-view="reporting" ${renderTitleAttr("Open this case and review the affected-user notice context.")}`;

  return `
    <article class="lane-status-card lane-status-card--${notice.state} lane-status-card--interactive${active ? " is-selected" : ""}"${interactionAttrs}>
      <div class="signal-top">
        <div>
          <strong>User notification</strong>
          <p>${escapeHtml(notice.detail)}</p>
        </div>
        ${renderChip(notice.state === "not_needed" ? "Not needed" : notice.state, statusTone(notice.state))}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Owner", formatOwnerDisplay(obligation?.owner || notice.owner))}
        ${renderFact("Target", notice.target)}
        ${renderFact("Due", obligation?.dueAt || notice.dueAt)}
        ${renderFact("Approved by", notice.approvedBy)}
      </div>
      <div class="stack-card">
        <strong>${report ? escapeHtml(report.type) : "Channel and status"}</strong>
        <p>${report ? escapeHtml(report.summary) : `${escapeHtml(notice.channel)} · ${escapeHtml(notice.completedAt)}`}</p>
      </div>
      <small>Click this lane to keep the affected-user work inside the same case.</small>
    </article>
  `;
}

function renderUploadLaneCard(item: UploadLane, uploadList: UploadProductList, scopedProducts: ProductRecord[]) {
  return `
    <button
      type="button"
      class="signal-card signal-card--clickable upload-lane-card"
      data-workflow-open="pm_bom_upload"
      data-bom-kind="${escapeHtml(item.type)}"
      data-bom-upload-list="${escapeHtml(uploadList.id)}"
      ${renderTitleAttr(`Open the ${item.type} upload wizard for ${uploadList.label}.`)}
    >
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.summary)}</p>
        </div>
        ${renderChip(item.type, item.type === "SBOM" ? "navy" : "teal")}
      </div>
      <div class="stack-card">
        <strong>Accepted formats</strong>
        <p>${escapeHtml(item.acceptedFormats.join(", "))}</p>
      </div>
      <div class="stack-card">
        <strong>Grouping rule</strong>
        <p>${escapeHtml(item.groupingRule)}</p>
      </div>
      <div class="stack-card">
        <strong>Selected product list</strong>
        <p>${escapeHtml(uploadList.label)} · ${escapeHtml(scopedProducts.map((product) => `${product.model} ${product.release}`).join(", "))}</p>
      </div>
      <ul class="simple-list">
        ${item.checklist.map((entry) => `<li>${escapeHtml(entry)}</li>`).join("")}
      </ul>
      <div class="chip-row">
        ${renderChip("Open upload wizard", item.type === "SBOM" ? "navy" : "teal")}
      </div>
    </button>
  `;
}

function renderUploadGroupingCard(item: UploadGrouping) {
  return `
    <article class="signal-card">
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(item.family)}</strong>
          <p>${escapeHtml(item.category)}</p>
        </div>
        ${renderChip(item.id, "teal")}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Models", item.models.join(", "))}
        ${renderFact("Releases", item.releases.join(", "))}
        ${renderFact("Owner", item.owner)}
        ${renderFact("Purpose", "Upload grouping")}
      </div>
      <small>${escapeHtml(item.note)}</small>
    </article>
  `;
}

function renderUploadJobRow(item: UploadJob) {
  const grouping = UPLOAD_GROUPINGS.find((group) => group.id === item.groupingId);
  const productList = UPLOAD_PRODUCT_LISTS.find((list) => list.id === item.productListId);

  return `
    <tr>
      <td><strong>${escapeHtml(item.fileName)}</strong><span>${escapeHtml(item.id)}</span></td>
      <td>${renderChip(item.type, item.type === "SBOM" ? "navy" : "teal")}</td>
      <td><strong>${escapeHtml(productList?.label ?? item.productListId)}</strong><span>${escapeHtml(formatOwnerDisplay(productList?.owner ?? "Upload list"))}</span></td>
      <td><strong>${escapeHtml(grouping?.family ?? item.groupingId)}</strong><span>${escapeHtml(grouping?.category ?? "Grouped upload")}</span></td>
      <td>${escapeHtml(grouping ? `${grouping.models.join(", ")} · ${grouping.releases.join(", ")}` : "Pending grouping")}</td>
      <td>${escapeHtml(formatOwnerDisplay(item.owner))}</td>
      <td>${escapeHtml(item.status)}</td>
      <td>${escapeHtml(item.uploadedAt)}</td>
    </tr>
  `;
}

function renderProgressStage(item: CaseWorkflowStage, index: number, total: number) {
  return `
    <article class="progress-step progress-step--${item.state}${index === total - 1 ? " progress-step--last" : ""}">
      <div class="progress-node-wrap">
        <span class="progress-node">${index + 1}</span>
      </div>
      <div class="progress-copy">
        <strong>${escapeHtml(item.label)}</strong>
        <p>${escapeHtml(item.detail)}</p>
        <small>${escapeHtml(formatOwnerDisplay(item.owner))} · ${escapeHtml(item.due)}</small>
      </div>
    </article>
  `;
}

function renderMaintenanceTimelineCard(item: TimelineEvent) {
  return `
    <article class="timeline-card timeline-card--maintenance">
      <div class="timeline-dot timeline-dot--${item.tone}"></div>
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.detail)}</p>
        <small>${escapeHtml(item.at)}</small>
      </div>
    </article>
  `;
}

function renderSectionHeading(eyebrow: string, title: string, helpText: string) {
  return `
    <div>
      <p class="eyebrow">${escapeHtml(eyebrow)}</p>
      <div class="heading-row">
        <h3 title="${escapeHtml(helpText)}">${escapeHtml(title)}</h3>
      </div>
    </div>
  `;
}

function renderHelpDot(text: string) {
  return `<span class="help-dot" tabindex="0" data-tip="${escapeHtml(text)}" aria-label="${escapeHtml(text)}">?</span>`;
}

function renderTitleAttr(text: string) {
  return `title="${escapeHtml(text)}"`;
}

function renderChecklistItem(item: CaseWorkflowStage, index: number) {
  return `
    <article class="step-item step-item--${item.state}">
      <span class="step-index">${index + 1}</span>
      <div>
        <strong>${escapeHtml(item.label)}</strong>
        <p>${escapeHtml(item.detail)}</p>
        <small>${escapeHtml(formatOwnerDisplay(item.owner))} · ${escapeHtml(item.due)} · ${escapeHtml(item.evidence)}</small>
      </div>
    </article>
  `;
}

function renderTemplateField(label: string, required: boolean, guidance: string) {
  return `
    <article class="field-item">
      <div class="field-item-top">
        <strong>${escapeHtml(label)}</strong>
        ${renderChip(required ? "Required" : "Optional", required ? "rose" : "navy")}
      </div>
      <p>${escapeHtml(guidance)}</p>
    </article>
  `;
}

function renderDocumentFact(label: string, value: string) {
  return `
    <article class="document-meta-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </article>
  `;
}

function renderTemplatePanel(template: ReportTemplate) {
  return `
    <article class="panel span-12">
      <div class="panel-head">
        ${renderSectionHeading(
          template.type,
          `${template.type} template`,
          "This template shows the information a user should collect for this reporting moment and a sample structure of the output document."
        )}
        ${renderChip("CRA timing", "amber")}
      </div>
      <p class="lead">${escapeHtml(template.summary)}</p>
      <p class="card-note">${escapeHtml(template.deadlineRule)}</p>
      <div class="template-showcase">
        <div class="template-section-list">
          ${template.sections
            .map(
              (section) => `
                <article class="template-section">
                  <div class="template-section-head">
                    <strong>${escapeHtml(section.title)}</strong>
                    <p>${escapeHtml(section.summary)}</p>
                  </div>
                  <div class="field-list">
                    ${section.fields.map((field) => renderTemplateField(field.label, field.required, field.guidance)).join("")}
                  </div>
                </article>
              `
            )
            .join("")}
        </div>
        <article class="document-preview">
          <header class="document-header">
            <p class="eyebrow">Preview</p>
            <h3>${escapeHtml(template.type)}</h3>
            <p class="lead">${escapeHtml(template.deadlineRule)}</p>
          </header>
          <div class="document-block-list">
            ${template.preview
              .map(
                (block) => `
                  <section class="document-block">
                    <strong>${escapeHtml(block.title)}</strong>
                    <p>${escapeHtml(block.body)}</p>
                  </section>
                `
              )
              .join("")}
          </div>
        </article>
      </div>
    </article>
  `;
}

function renderTimelineCards(items: TimelineEvent[]) {
  return items
    .map(
      (item) => `
        <article class="timeline-card">
          <div class="timeline-dot timeline-dot--${item.tone}"></div>
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.detail)}</p>
            <small>${escapeHtml(item.at)}</small>
          </div>
        </article>
      `
    )
    .join("");
}

function renderFact(label: string, value: string) {
  return `
    <article class="fact-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </article>
  `;
}

function renderChip(label: string, tone: Tone) {
  return `<span class="chip chip--${tone}">${escapeHtml(label)}</span>`;
}

function renderServiceVersionButton() {
  const version = String(getServiceVersion() || "").trim();
  if (!version) {
    return "";
  }

  return `
    <button
      class="service-version-button service-version-button--text"
      type="button"
      data-release-notes-open="true"
      ${renderTitleAttr("Open release notes for this CRA Reporting build.")}
    >
      v${escapeHtml(version)}
    </button>
  `;
}

function renderServiceVersionChip() {
  const version = String(getServiceVersion() || "").trim();
  if (!version) {
    return "";
  }

  return renderChip(`v${version}`, "navy");
}

function renderBrandReleaseRow() {
  const versionButton = renderServiceVersionButton();
  if (!versionButton) {
    return "";
  }

  return `
    <div class="brand-release-row">
      <span class="brand-release-label">Version</span>
      ${versionButton}
    </div>
  `;
}

function renderReleaseNotesOverlay() {
  const version = String(getServiceVersion() || "").trim();
  const currentEntry = findReleaseNoteByVersion(version);
  const orderedEntries = currentEntry
    ? [currentEntry, ...RELEASE_NOTES.filter((entry) => entry.version !== currentEntry.version)]
    : RELEASE_NOTES;

  return `
    <section class="release-notes-overlay" aria-modal="true" role="dialog" aria-label="CRA release notes">
      <div class="release-notes-shell">
        <header class="release-notes-header">
          <div>
            <p class="eyebrow">Release notes</p>
            <h3>CRA Reporting ${version ? `v${escapeHtml(version)}` : ""}</h3>
            <p class="topbar-copy">${
              currentEntry
                ? escapeHtml(currentEntry.summary)
                : "Release notes for this build are not available yet."
            }</p>
          </div>
          <button class="ghost-btn" type="button" data-release-notes-close="true">Close</button>
        </header>
        <div class="release-notes-stack">
          ${
            orderedEntries.length
              ? orderedEntries
                  .map(
                    (entry) => `
                      <article class="release-note-card${entry.version === version ? " is-current" : ""}">
                        <div class="release-note-top">
                          <div>
                            <strong>v${escapeHtml(entry.version)}</strong>
                            <p>${escapeHtml(entry.title)}</p>
                          </div>
                          <span>${escapeHtml(entry.releasedOn)}</span>
                        </div>
                        <p class="release-note-summary">${escapeHtml(entry.summary)}</p>
                        <div class="release-note-sections">
                          ${entry.sections
                            .map(
                              (section) => `
                                <section class="release-note-section">
                                  <h4>${escapeHtml(section.title)}</h4>
                                  <ul class="simple-list">
                                    ${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                                  </ul>
                                </section>
                              `
                            )
                            .join("")}
                        </div>
                      </article>
                    `
                  )
                  .join("")
              : `<article class="release-note-card"><p class="release-note-summary">Release notes have not been written for this build yet.</p></article>`
          }
        </div>
      </div>
    </section>
  `;
}

function renderRenderFailure(error: unknown) {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);

  return `
    <div class="shell shell--error">
      <main class="workspace">
        <header class="topbar">
          <div>
            <p class="eyebrow">Workspace</p>
            <div class="heading-row heading-row--hero">
              <h2>Rendering issue</h2>
            </div>
            <p class="topbar-copy">The selected role view failed to render. Switch role or return to Today to continue the demo.</p>
          </div>
          <div class="topbar-actions">
            <div class="topbar-action-row">
              ${renderRoleSwitcher()}
              <div class="toolbar">
                <button class="ghost-btn" data-view="today">Return to Today</button>
              </div>
            </div>
          </div>
        </header>

        <section class="panel panel--error">
          <p class="eyebrow">Render guard</p>
          <h3>${escapeHtml(ROLE_META[state.role].dashboardTitle)}</h3>
          <p class="topbar-copy">Current role: ${escapeHtml(ROLE_META[state.role].label)}. Current view: ${escapeHtml(VIEW_META.today.title)}.</p>
          <pre class="error-detail">${escapeHtml(detail)}</pre>
        </section>
      </main>
    </div>
  `;
}

function mapSessionRoleToUiRole(session: ServiceSessionContext): RoleKey {
  const explicitCraRole = getExplicitCraRoleFromSession(session);
  if (explicitCraRole) {
    return mapCraRoleToUiRole(explicitCraRole);
  }

  const candidates = [
    session.role.displayRoleKey,
    session.role.tenantRoleName || "",
    session.user.accountType,
  ]
    .map((item) => String(item || "").trim().toLowerCase())
    .filter(Boolean);

  for (const value of candidates) {
    if (
      value === "product_manager" ||
      value === "product_line_manager" ||
      value === "product line manager" ||
      value === "product-line-manager" ||
      value === "product_manager_role"
    ) {
      return "product_manager";
    }

    if (
      value === "psirt" ||
      value === "psirt_manager" ||
      value === "psirt manager" ||
      value === "security_analyst"
    ) {
      return "psirt";
    }

    if (
      value === "legal" ||
      value === "compliance" ||
      value === "compliance_manager" ||
      value === "compliance manager" ||
      value === "legal_compliance"
    ) {
      return "legal";
    }
  }

  return "product_manager";
}

function syncRoleFromSession(session: ServiceSessionContext) {
  const nextRole = mapSessionRoleToUiRole(session);
  if (state.role === nextRole) {
    return;
  }

  state.role = nextRole;
  applyManagerAccessRule();
  state.view = "today";
  state.activeWorkflowId = "";
  state.workflowStepIndex = 0;
  if (getWorkspaceDataMode() === "demo") {
    alignSelectionToRoleScope();
  }
}

function applyManagerAccessRule() {
  if (state.role !== "product_manager") {
    return;
  }

  state.productLine = MANAGER_ROLE_META[state.managerRole].productLine;
}

function getRoleScopedProducts(role: RoleKey, productLine: ProductLineKey) {
  if (role !== "product_manager") {
    return PRODUCT_RECORDS;
  }

  return PRODUCT_RECORDS.filter((item) => resolveProductLineForProduct(item) === productLine);
}

function getRoleScopedCases(role: RoleKey, scopedProducts: ProductRecord[]) {
  if (role !== "product_manager") {
    return CASE_RECORDS;
  }

  const scopedProductIds = new Set(scopedProducts.map((item) => item.id));
  return CASE_RECORDS.filter((item) => item.affectedProductIds.some((productId) => scopedProductIds.has(productId)));
}

function getRoleScopedReports(role: RoleKey, scopedCases: CaseRecord[]) {
  if (role !== "product_manager") {
    return REPORT_RECORDS;
  }

  const scopedCaseIds = new Set(scopedCases.map((item) => item.id));
  return REPORT_RECORDS.filter((item) => scopedCaseIds.has(item.caseId));
}

function getRoleScopedBaselines(role: RoleKey, scopedProducts: ProductRecord[]) {
  if (role !== "product_manager") {
    return BASELINE_RECORDS;
  }

  const baselineIds = new Set(scopedProducts.flatMap((item) => item.linkedBaselineIds));
  return BASELINE_RECORDS.filter((item) => baselineIds.has(item.id));
}

function getCurrentScopedObligations() {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const scopedCases = getRoleScopedCases(state.role, scopedProducts);
  return buildReportingObligations(scopedCases);
}

function getSelectedScopedObligation() {
  return getCurrentScopedObligations().find((item) => item.id === state.activeObligationId) || null;
}

function alignSelectionToRoleScope() {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  if (scopedProducts.length && !scopedProducts.some((item) => item.id === state.activeProductId)) {
    state.activeProductId = scopedProducts[0].id;
  } else if (!scopedProducts.length && isLiveWorkspaceMode()) {
    state.activeProductId = "";
  }

  const scopedCases = getRoleScopedCases(state.role, scopedProducts);
  if (scopedCases.length && !scopedCases.some((item) => item.id === state.activeCaseId)) {
    state.activeCaseId = scopedCases[0].id;
  } else if (!scopedCases.length && isLiveWorkspaceMode()) {
    state.activeCaseId = "";
  }
  if (state.reportingOpenedCaseId && !scopedCases.some((item) => item.id === state.reportingOpenedCaseId)) {
    state.reportingOpenedCaseId = "";
  }

  const scopedReports = getRoleScopedReports(state.role, scopedCases);
  if (scopedReports.length && !scopedReports.some((item) => item.id === state.activeReportId)) {
    state.activeReportId = scopedReports[0].id;
  } else if (!scopedReports.length && isLiveWorkspaceMode()) {
    state.activeReportId = "";
  }

  const scopedObligations = buildReportingObligations(scopedCases);
  if (scopedObligations.length && !scopedObligations.some((item) => item.id === state.activeObligationId)) {
    state.activeObligationId = scopedObligations[0].id;
  } else if (!scopedObligations.length && isLiveWorkspaceMode()) {
    state.activeObligationId = "";
  }

  const scopedBaselines = getRoleScopedBaselines(state.role, scopedProducts);
  if (scopedBaselines.length && !scopedBaselines.some((item) => item.id === state.activeBaselineId)) {
    state.activeBaselineId = scopedBaselines[0].id;
  } else if (!scopedBaselines.length && isLiveWorkspaceMode()) {
    state.activeBaselineId = "";
  }

  if (UPLOAD_PRODUCT_LISTS.length && !UPLOAD_PRODUCT_LISTS.some((item) => item.id === state.activeUploadListId)) {
    state.activeUploadListId = UPLOAD_PRODUCT_LISTS[0].id;
  } else if (!UPLOAD_PRODUCT_LISTS.length && isLiveWorkspaceMode()) {
    state.activeUploadListId = "";
  }
}

function normalizeWorkflowKey(value: string | undefined): WorkflowKey | undefined {
  switch (value) {
    case "pm_bom_upload":
    case "pm_onboard":
    case "pm_change":
    case "pm_followup":
    case "pm_scan_review":
    case "pm_support_update":
    case "psirt_triage":
    case "psirt_reportability":
    case "legal_filing":
      return value;
    default:
      return undefined;
  }
}

type WorkflowValidationIssue = {
  key: string;
  label: string;
  message: string;
};

const WORKFLOW_FIELD_LABELS: Record<string, string> = {
  legal_approval_decision: "Submission readiness",
  legal_deadline_owner: "Deadline owner",
  legal_draft_state: "Draft readiness",
  legal_receipt_note: "Receipt note",
  legal_release_note: "Release note",
  legal_report_package_id: "Report package",
  legal_retention_location: "Retention location",
  legal_review_note: "Legal wording note",
  legal_route_confirmed: "Route confirmed",
  legal_submission_reference: "SRP reference / ticket",
  pm_bom_file_name: "BOM file",
  pm_bom_format: "Document format",
  pm_bom_kind: "BOM type",
  pm_bom_product: "Product release",
  pm_bom_upload_list: "Upload target list",
  pm_followup_bom_action: "BOM follow-up action",
  pm_followup_case_note: "Current follow-up summary",
  pm_followup_change_summary: "Owner update note",
  pm_followup_hbom_state: "HBOM status",
  pm_followup_next_action: "Next action for queue",
  pm_followup_owner: "Product owner",
  pm_followup_product: "Product",
  pm_followup_sbom_state: "SBOM status",
  pm_scan_baseline: "Linked baseline",
  pm_scan_due: "Next review due",
  pm_scan_findings: "Finding summary",
  pm_scan_next_action: "Next action",
  pm_scan_owner: "Action owner",
  pm_scan_product: "Product release",
  pm_scan_reference: "Reference",
  pm_scan_result: "Scan result",
  pm_support_cvd_policy: "CVD policy URL",
  pm_support_end: "Support end",
  pm_support_handoff_note: "Lifecycle handoff note",
  pm_support_owner: "Lifecycle owner",
  pm_support_product: "Product",
  pm_support_reporting_contact: "Reporting contact",
  pm_support_start: "Support start",
  pm_support_type: "Security support type",
  psirt_24h_owner: "24h owner",
  psirt_72h_owner: "72h owner",
  psirt_awareness_lock: "Awareness lock",
  psirt_awareness_signal: "Scan-derived awareness signal",
  psirt_case_id: "Case to review",
  psirt_case_type: "Current case classification",
  psirt_confidence: "Confidence level",
  psirt_customer_effect: "Customer effect",
  psirt_customer_scope: "Affected scope",
  psirt_decision_owner: "Decision owner",
  psirt_evidence_note: "Supporting evidence",
  psirt_evidence_path: "Evidence path",
  psirt_exploit_path: "Exploit path",
  psirt_false_positive_test: "Validation state",
  psirt_final_owner: "Final report owner",
  psirt_lab_evidence: "Validation evidence",
  psirt_legal_handoff_note: "Compliance handoff note",
  psirt_next_action: "Next action",
  psirt_notice_owner: "Affected-user owner",
  psirt_owner: "Assigned analyst",
  psirt_packet_state: "PSIRT decision",
  psirt_product_release_id: "Affected product / release",
  psirt_rationale: "Decision rationale",
  psirt_report_package_id: "Report package to approve",
  psirt_scan_evidence_summary: "Scan evidence summary",
  psirt_scope_summary: "Affected scope summary",
  psirt_severity: "Severity",
  psirt_source_summary: "Intake summary",
  psirt_source_time: "Intake received at",
  psirt_source_type: "Source type",
  psirt_timing_basis: "Timing basis",
  psirt_track_state: "Reporting posture",
  psirt_trigger_test: "Current CRA trigger view",
  psirt_user_harm: "User or operator impact",
};

const WORKFLOW_REACTIVE_FIELD_KEYS = new Set([
  "legal_report_package_id",
  "pm_bom_kind",
  "pm_bom_product",
  "pm_bom_upload_list",
  "pm_followup_product",
  "pm_scan_baseline",
  "pm_scan_product",
  "pm_support_product",
  "psirt_case_id",
  "psirt_case_type",
  "psirt_product_release_id",
  "psirt_report_package_id",
  "psirt_severity",
  "psirt_source_type",
]);

function clearWorkflowValidationState() {
  state.workflowFieldErrors = {};
  state.workflowStepErrorSummary = [];
}

function applyWorkflowValidationIssues(issues: WorkflowValidationIssue[]) {
  clearWorkflowValidationState();
  for (const issue of issues) {
    state.workflowFieldErrors[issue.key] = issue.message;
  }
  state.workflowStepErrorSummary = issues.map((issue) => `${issue.label}: ${issue.message}`);
}

function focusWorkflowField(fieldKey: string) {
  window.requestAnimationFrame(() => {
    const element = document.querySelector<HTMLElement>(`[data-field-key="${fieldKey}"]`);
    if (!element) {
      return;
    }

    element.scrollIntoView({ behavior: "smooth", block: "center" });
    if (
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement
    ) {
      element.focus();
    }
  });
}

function focusReportingCaseWorkspace() {
  window.requestAnimationFrame(() => {
    const element =
      document.querySelector<HTMLElement>(".reporting-case-card-shell") ||
      document.querySelector<HTMLElement>(".reporting-case-workspace") ||
      document.querySelector<HTMLElement>(".reporting-case-list");
    if (!element) {
      return;
    }

    element.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function readRenderedWorkflowFieldValue(fieldKey: string) {
  const element = document.querySelector<HTMLElement>(`[data-field-key="${fieldKey}"]`);
  if (
    !element ||
    !(
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement
    )
  ) {
    return null;
  }

  if (element instanceof HTMLInputElement && element.type === "checkbox") {
    return element.checked ? "1" : "";
  }

  return String(element.value || "").trim();
}

function readActiveWorkflowFieldValue(key: string, fallback = "") {
  const rendered = readRenderedWorkflowFieldValue(key);
  if (rendered !== null) {
    return rendered;
  }

  return readWorkflowFieldValue(key, fallback);
}

function buildRequiredFieldIssue(key: string, label: string, fallback = "") {
  const value = WORKFLOW_OWNER_FIELD_KEYS.includes(key)
    ? readCanonicalCraOwnerFieldValue(key, fallback)
    : readActiveWorkflowFieldValue(key, fallback);

  if (value) {
    return null;
  }

  return {
    key,
    label,
    message: WORKFLOW_OWNER_FIELD_KEYS.includes(key)
      ? "Select one active tenant CRA member before you can continue."
      : "This field is required before you can continue.",
  } satisfies WorkflowValidationIssue;
}

function getWorkflowFieldLabel(fieldKey: string) {
  return WORKFLOW_FIELD_LABELS[fieldKey] || fieldKey;
}

function getCaseReportCandidates(caseId: string | null | undefined) {
  if (!caseId) {
    return [];
  }

  return REPORT_RECORDS.filter(
    (item) => item.caseId === caseId && item.type !== "User Notification Draft",
  );
}

function resolvePsirtSelectedReportRecord() {
  const selectedCase = selectWorkflowCase("psirt_reportability");
  const candidates = getCaseReportCandidates(selectedCase?.id);
  const selectedObligation =
    getSelectedScopedObligation()?.caseId === selectedCase?.id
      ? getSelectedScopedObligation()
      : getCurrentScopedObligations().find(
          (item) =>
            item.caseId === selectedCase?.id &&
            item.type !== "Affected User Notice",
        ) || null;
  const explicitId = readWorkflowFieldValue("psirt_report_package_id");
  const laneType = selectedObligation
    ? mapObligationToReportType(selectedObligation.type)
    : null;

  return (
    candidates.find(
      (item) =>
        item.id === selectedObligation?.linkedReportId &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find(
      (item) =>
        item.id === explicitId &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find(
      (item) =>
        item.id === state.activeReportId &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find((item) => item.type === laneType) ||
    candidates.find((item) => item.type === "24h Early Warning") ||
    candidates.find((item) => item.type === "72h Notification") ||
    candidates.find((item) => item.type === "Final Report") ||
    null
  );
}

function resolveLegalSelectedReportRecord() {
  const selectedCase = selectWorkflowCase("legal_filing");
  const candidates = getCaseReportCandidates(selectedCase?.id);
  const selectedObligation =
    getSelectedScopedObligation()?.caseId === selectedCase?.id
      ? getSelectedScopedObligation()
      : getCurrentScopedObligations().find(
          (item) =>
            item.caseId === selectedCase?.id &&
            item.type !== "Affected User Notice",
        ) || null;
  const explicitId = readWorkflowFieldValue("legal_report_package_id");
  const laneType = selectedObligation
    ? mapObligationToReportType(selectedObligation.type)
    : null;

  return (
    candidates.find(
      (item) =>
        item.id === selectedObligation?.linkedReportId &&
        isReportApproved(item) &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find(
      (item) =>
        item.id === explicitId &&
        isReportApproved(item) &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find(
      (item) =>
        item.id === state.activeReportId &&
        isReportApproved(item) &&
        (!laneType || item.type === laneType),
    ) ||
    candidates.find(
      (item) =>
        isReportApproved(item) &&
        (!laneType || item.type === laneType) &&
        item.type === laneType,
    ) ||
    candidates.find((item) => isReportApproved(item) && item.type === "24h Early Warning") ||
    candidates.find((item) => isReportApproved(item) && item.type === "72h Notification") ||
    candidates.find((item) => isReportApproved(item) && item.type === "Final Report") ||
    candidates.find((item) => isReportApproved(item)) ||
    null
  );
}

function syncWorkflowReportSelection(workflow: WorkflowKey) {
  if (workflow === "psirt_reportability") {
    const report = resolvePsirtSelectedReportRecord();
    if (report) {
      syncSelectionToReportLane(report);
      state.workflowFormValues.psirt_report_package_id = report.id;
    } else {
      state.activeReportId = "";
      delete state.workflowFormValues.psirt_report_package_id;
    }
    return report;
  }

  if (workflow === "legal_filing") {
    const report = resolveLegalSelectedReportRecord();
    if (report) {
      syncSelectionToReportLane(report, { requireApproved: true });
      state.workflowFormValues.legal_report_package_id = report.id;
    } else {
      state.activeReportId = "";
      delete state.workflowFormValues.legal_report_package_id;
    }
    return report;
  }

  return null;
}

function collectWorkflowStepValidationIssues(
  workflow: WorkflowKey,
  stepIndex: number,
): WorkflowValidationIssue[] {
  const issues: WorkflowValidationIssue[] = [];

  const pushRequired = (key: string, label: string, fallback = "") => {
    const issue = buildRequiredFieldIssue(key, label, fallback);
    if (issue) {
      issues.push(issue);
    }
  };

  if (workflow === "psirt_triage") {
    switch (stepIndex) {
      case 0:
        pushRequired("psirt_source_type", "Source type");
        pushRequired("psirt_source_time", "Intake received at", defaultWorkflowDateTimeLocalValue());
        pushRequired("psirt_owner", "Assigned analyst");
        pushRequired("psirt_source_summary", "Intake summary");
        break;
      case 1:
        pushRequired("psirt_evidence_path", "Evidence path");
        pushRequired("psirt_scope_summary", "Affected scope summary");
        break;
      case 2:
        pushRequired("psirt_exploit_path", "Exploit path");
        pushRequired("psirt_lab_evidence", "Validation evidence");
        pushRequired("psirt_false_positive_test", "Validation state");
        pushRequired("psirt_customer_effect", "Customer effect");
        pushRequired("psirt_initial_mitigation", "Initial mitigation path");
        break;
      case 3:
        pushRequired("psirt_severity", "Severity");
        pushRequired("psirt_case_type", "Current case classification");
        pushRequired("psirt_confidence", "Confidence level");
        pushRequired("psirt_timing_basis", "Awareness basis");
        pushRequired("psirt_next_action", "Next action");
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_bom_upload") {
    switch (stepIndex) {
      case 0:
        pushRequired("pm_bom_upload_list", "Upload target list");
        pushRequired("pm_bom_product", "Product release");
        pushRequired("pm_bom_kind", "BOM type");
        break;
      case 1:
      case 2:
        pushRequired("pm_bom_file_name", "BOM file");
        pushRequired("pm_bom_format", "Document format");
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_onboard") {
    switch (stepIndex) {
      case 0:
        pushRequired("pm_family", "Family");
        pushRequired("pm_category", "Category");
        pushRequired("pm_model", "Model");
        pushRequired("pm_owner", "Owner");
        break;
      case 1:
        pushRequired("pm_release_version", "Initial release");
        pushRequired("pm_variant", "Variant / hardware revision");
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_change") {
    switch (stepIndex) {
      case 1:
        if (readActiveWorkflowFieldValue("pm_change_product_info", "1") === "1") {
          pushRequired("pm_change_owner", "Owner");
        }
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_followup") {
    switch (stepIndex) {
      case 0:
        pushRequired("pm_followup_product", "Product");
        pushRequired("pm_followup_case_note", "Current follow-up summary");
        break;
      case 1:
        pushRequired("pm_followup_owner", "Product owner");
        pushRequired("pm_followup_change_summary", "Owner update note");
        break;
      case 2:
        pushRequired("pm_followup_sbom_state", "SBOM status");
        pushRequired("pm_followup_hbom_state", "HBOM status");
        pushRequired("pm_followup_bom_action", "BOM follow-up action");
        break;
      case 3:
        pushRequired("pm_followup_next_action", "Next action for queue");
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_scan_review") {
    switch (stepIndex) {
      case 0:
        pushRequired("pm_scan_product", "Product release");
        pushRequired("pm_scan_baseline", "Linked baseline");
        break;
      case 1:
        pushRequired("pm_scan_result", "Scan result");
        pushRequired("pm_scan_reference", "Reference");
        pushRequired("pm_scan_findings", "Finding summary");
        break;
      case 2:
        pushRequired("pm_scan_owner", "Action owner");
        pushRequired("pm_scan_due", "Next review due");
        pushRequired("pm_scan_next_action", "Next action");
        break;
      default:
        break;
    }
  }

  if (workflow === "pm_support_update") {
    switch (stepIndex) {
      case 0:
        pushRequired("pm_support_product", "Product");
        break;
      case 1:
        pushRequired("pm_support_start", "Support start");
        pushRequired("pm_support_end", "Support end");
        pushRequired("pm_support_type", "Security support type");
        break;
      case 2:
        pushRequired("pm_support_reporting_contact", "Reporting contact");
        pushRequired("pm_support_cvd_policy", "CVD policy URL");
        break;
      case 3:
        pushRequired("pm_support_owner", "Lifecycle owner");
        pushRequired("pm_support_handoff_note", "Lifecycle handoff note");
        break;
      default:
        break;
    }
  }

  if (workflow === "psirt_reportability") {
    switch (stepIndex) {
      case 0:
        pushRequired("psirt_awareness_signal", "Scan-derived awareness signal");
        pushRequired("psirt_awareness_lock", "Awareness lock");
        pushRequired("psirt_decision_owner", "Decision owner");
        pushRequired("psirt_timing_basis", "Timing basis");
        break;
      case 1:
        pushRequired("psirt_customer_scope", "Affected scope");
        pushRequired("psirt_trigger_test", "Current CRA trigger view");
        pushRequired("psirt_user_harm", "User or operator impact");
        pushRequired("psirt_scan_evidence_summary", "Scan evidence summary");
        break;
      case 2:
        pushRequired("psirt_rationale", "Decision rationale");
        pushRequired("psirt_evidence_note", "Supporting evidence");
        break;
      case 3:
        pushRequired("psirt_24h_owner", "24h owner");
        pushRequired("psirt_72h_owner", "72h owner");
        pushRequired("psirt_final_owner", "Final report owner");
        pushRequired("psirt_notice_owner", "Affected-user owner");
        pushRequired("psirt_track_state", "Reporting posture");
        break;
      case 4: {
        const report = syncWorkflowReportSelection("psirt_reportability");
        if (!report) {
          const selectedObligation = getSelectedScopedObligation();
          issues.push({
            key: "psirt_case_id",
            label: "Case lane to review",
            message: selectedObligation
              ? `${selectedObligation.type} does not have a generated report package yet.`
              : "Select one case first, then open the exact reporting lane you want PSIRT to approve.",
          });
        }
        pushRequired("psirt_legal_handoff_note", "Compliance handoff note");
        if (readActiveWorkflowFieldValue("psirt_packet_state") !== "Approve and hand off") {
          issues.push({
            key: "psirt_packet_state",
            label: "PSIRT decision",
            message: "Set this to 'Approve and hand off' before sending the package to Compliance.",
          });
        }
        break;
      }
      default:
        break;
    }
  }

  if (workflow === "legal_filing") {
    switch (stepIndex) {
      case 0:
        pushRequired("legal_route_confirmed", "Route confirmed");
        pushRequired("legal_deadline_owner", "Deadline owner");
        if (readActiveWorkflowFieldValue("legal_route_confirmed") !== "Yes") {
          issues.push({
            key: "legal_route_confirmed",
            label: "Route confirmed",
            message: "Resolve the route escalation before continuing with submission.",
          });
        }
        break;
      case 1:
        pushRequired("legal_draft_state", "Draft readiness");
        pushRequired("legal_review_note", "Legal wording note");
        break;
      case 3:
        pushRequired("legal_approval_decision", "Submission readiness");
        pushRequired("legal_release_note", "Release note");
        if (readActiveWorkflowFieldValue("legal_approval_decision") !== "Ready to submit") {
          issues.push({
            key: "legal_approval_decision",
            label: "Submission readiness",
            message: "Set this to 'Ready to submit' before you move to the receipt step.",
          });
        }
        break;
      case 4:
        pushRequired("legal_submission_reference", "SRP reference / ticket");
        pushRequired("legal_retention_location", "Retention location");
        pushRequired("legal_receipt_note", "Receipt note");
        break;
      default:
        break;
    }
  }

  return issues;
}

function validateWorkflowStep(workflow: WorkflowKey, stepIndex: number) {
  const issues = collectWorkflowStepValidationIssues(workflow, stepIndex);
  applyWorkflowValidationIssues(issues);

  if (!issues.length) {
    state.workflowNotice = "";
    state.workflowNoticeTone = "navy";
    return true;
  }

  state.workflowNotice = "Please complete the required fields highlighted in red before continuing.";
  state.workflowNoticeTone = "rose";
  return false;
}

function openWorkflow(workflow: WorkflowKey) {
  state.activeWorkflowId = workflow;
  state.workflowStepIndex = 0;
  state.workflowSidebarCollapsed = true;
  state.workflowContextCollapsed = true;
  clearWorkflowValidationState();
  state.workflowNotice = "";
  state.workflowNoticeTone = "navy";
  state.workflowSubmissionState = "idle";

  if (workflow === "pm_bom_upload") {
    const resolvedUploadList =
      UPLOAD_PRODUCT_LISTS.find(
        (item) => item.id === readWorkflowFieldValue("pm_bom_upload_list", ""),
      ) ||
      UPLOAD_PRODUCT_LISTS.find((item) => item.id === state.activeUploadListId) ||
      UPLOAD_PRODUCT_LISTS[0] ||
      null;
    const uploadListId = resolvedUploadList?.id || "";
    const scopedProducts = getUploadScopedProducts(uploadListId);
    const explicitProductId = readWorkflowFieldValue("pm_bom_product", "");
    const preferredProductId = explicitProductId || state.activeProductId;
    const selectedProduct =
      scopedProducts.find((item) => item.id === preferredProductId) ||
      scopedProducts[0] ||
      null;
    state.activeUploadListId = uploadListId || state.activeUploadListId;
    state.workflowFormValues.pm_bom_upload_list = uploadListId;
    state.workflowFormValues.pm_bom_product = selectedProduct?.id || "";
    state.workflowFormValues.pm_bom_kind = normalizeBomDocumentKind(
      readWorkflowFieldValue("pm_bom_kind", "SBOM"),
    );
    clearBomUploadFileSelection();
    return;
  }

  if (workflow === "pm_onboard") {
    const activeKind = getOnboardingBomManagerKind();
    setOnboardingBomManagerKind(activeKind);
    for (const kind of ["SBOM", "HBOM"] as const) {
      const panel = getOnboardingBomLibraryPanel(kind);
      panel.search = normalizeOnboardingBomSearch(
        state.workflowFormValues[getOnboardingBomSearchFieldKey(kind)] || "",
      );
      panel.linkProductReleaseId =
        panel.linkProductReleaseId || getDefaultOnboardingLinkProductId();
      if (!panel.lastQueryKey) {
        panel.status = "idle";
      }
    }
  }

  if (workflow === "pm_change") {
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const selectedProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? scopedProducts[0];
    if (selectedProduct) {
      state.workflowFormValues.pm_change_product = selectedProduct.id;
    }
    state.workflowFormValues.pm_change_product_info ??= "1";
    state.workflowFormValues.pm_change_bom ??= "1";
    state.workflowFormValues.pm_change_support ??= "1";
  }

  if (workflow === "pm_followup") {
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const selectedProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? scopedProducts[0];
    if (selectedProduct) {
      state.workflowFormValues.pm_followup_product = selectedProduct.id;
      state.workflowFormValues.pm_followup_owner ??=
        resolveCraOwnerFieldValue("pm_followup_owner", selectedProduct.owner) || "";
      state.workflowFormValues.pm_followup_release ??= selectedProduct.release;
      state.workflowFormValues.pm_followup_region ??= selectedProduct.region;
    }
    state.workflowFormValues.pm_followup_due ??= defaultWorkflowDateTimeLocalValue();
  }

  if (workflow === "pm_scan_review") {
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const selectedProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? scopedProducts[0];
    if (selectedProduct) {
      state.workflowFormValues.pm_scan_product = selectedProduct.id;
      const linkedBaseline =
        BASELINE_RECORDS.find((item) => selectedProduct.linkedBaselineIds.includes(item.id)) || null;
      if (linkedBaseline) {
        state.workflowFormValues.pm_scan_baseline = linkedBaseline.id;
      }
      state.workflowFormValues.pm_scan_owner ??=
        resolveCraOwnerFieldValue("pm_scan_owner", selectedProduct.owner) || "";
    }
    state.workflowFormValues.pm_scan_cycle_at ??= defaultWorkflowDateTimeLocalValue();
    state.workflowFormValues.pm_scan_due ??= defaultWorkflowDateTimeLocalValue();
  }

  if (workflow === "pm_support_update") {
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const selectedProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? scopedProducts[0];
    if (selectedProduct) {
      state.workflowFormValues.pm_support_product = selectedProduct.id;
      state.workflowFormValues.pm_support_owner ??=
        resolveCraOwnerFieldValue("pm_support_owner", selectedProduct.owner) || "";
    }
  }

  if (workflow === "psirt_triage" || workflow === "psirt_reportability") {
    if (workflow === "psirt_triage") {
      state.workflowFormValues.psirt_source_time ??= defaultWorkflowDateTimeLocalValue();
      state.workflowFormValues.psirt_owner ??=
        resolveCraOwnerFieldValue("psirt_owner", "PSIRT Manager") || "";
      state.activeCaseId = "";
      state.activeReportId = "";
      state.activeObligationId = "";
      state.reportingOpenedCaseId = "";
      restoreWorkflowDraft(workflow);
      syncWorkflowReportSelection(workflow);
      return;
    }

    const selectedCase = selectWorkflowCase(workflow);
    if (selectedCase) {
      syncSelectionToCaseLane(
        selectedCase.id,
        getSelectedScopedObligation()?.caseId === selectedCase.id
          ? state.activeObligationId
          : "",
      );
      state.reportingOpenedCaseId = selectedCase.id;
    } else {
      state.activeCaseId = "";
      state.activeReportId = "";
      state.activeObligationId = "";
      state.reportingOpenedCaseId = "";
    }
  }

  if (workflow === "legal_filing") {
    const selectedCase = selectWorkflowCase(workflow);
    if (selectedCase) {
      syncSelectionToCaseLane(
        selectedCase.id,
        getSelectedScopedObligation()?.caseId === selectedCase.id
          ? state.activeObligationId
          : "",
        { requireApproved: true },
      );
      state.reportingOpenedCaseId = selectedCase.id;
    } else {
      state.activeCaseId = "";
      state.activeReportId = "";
      state.activeObligationId = "";
      state.reportingOpenedCaseId = "";
    }
  }

  restoreWorkflowDraft(workflow);
  if (workflow === "psirt_reportability") {
    const selectedCase = selectWorkflowCase(workflow);
    if (selectedCase) {
      syncSelectionToCaseLane(
        selectedCase.id,
        state.activeCaseId === selectedCase.id ? state.activeObligationId : "",
      );
      state.reportingOpenedCaseId = selectedCase.id;
    }
    state.workflowFormValues.psirt_case_id = state.activeCaseId;
  }
  if (workflow === "legal_filing") {
    const selectedCase = selectWorkflowCase(workflow);
    if (selectedCase) {
      syncSelectionToCaseLane(
        selectedCase.id,
        state.activeCaseId === selectedCase.id ? state.activeObligationId : "",
        { requireApproved: true },
      );
      state.reportingOpenedCaseId = selectedCase.id;
    }
    state.workflowFormValues.legal_case_id = state.activeCaseId;
  }
  syncWorkflowReportSelection(workflow);
}

function closeWorkflow() {
  if (state.activeWorkflowId === "pm_bom_upload") {
    clearBomUploadFileSelection();
  }
  state.activeWorkflowId = "";
  state.workflowStepIndex = 0;
  state.workflowSidebarCollapsed = true;
  state.workflowContextCollapsed = true;
  clearWorkflowValidationState();
  state.workflowNotice = "";
  state.workflowNoticeTone = "navy";
  state.workflowSubmissionState = "idle";
}

function completeWorkflow(workflow: WorkflowKey) {
  state.view = WORKFLOW_META[workflow].finalView;
  closeWorkflow();
}

function readWorkflowFieldValue(key: string, fallback = "") {
  return String(state.workflowFormValues[key] ?? fallback).trim();
}

function selectWorkflowCase(workflow: WorkflowKey) {
  const cases = CASE_RECORDS;

  if (!cases.length) {
    return null;
  }

  const explicitCaseId =
    workflow === "psirt_reportability"
      ? readWorkflowFieldValue("psirt_case_id")
      : workflow === "legal_filing"
        ? readWorkflowFieldValue("legal_case_id")
        : "";
  const explicitCase = cases.find((item) => item.id === explicitCaseId) || null;
  const activeCase = explicitCase || cases.find((item) => item.id === state.activeCaseId) || null;

  if (workflow === "psirt_triage") {
    return (
      activeCase ??
      cases.find(
        (item) =>
          item.reportability === "Assessment in progress" ||
          item.craDecision.reportable,
      ) ??
      cases[0]
    );
  }

  if (workflow === "psirt_reportability") {
    return explicitCase ?? (
      activeCase?.craDecision.reportable ? activeCase : null
    ) ?? cases.find((item) => item.craDecision.reportable) ?? activeCase ?? cases[0];
  }

  if (workflow === "legal_filing") {
    return (
      activeCase &&
      REPORT_RECORDS.some((item) => item.caseId === activeCase.id && isReportApproved(item))
        ? activeCase
        : null
    ) ?? cases.find((item) => REPORT_RECORDS.some((report) => report.caseId === item.id && isReportApproved(report))) ?? activeCase ?? cases[0];
  }

  return activeCase ?? cases[0];
}

function buildOnboardingNotes() {
  const details = [
    readWorkflowFieldValue("pm_release_binding"),
    readWorkflowFieldValue("pm_hardware_binding"),
    readWorkflowFieldValue("pm_software_platform"),
    readWorkflowFieldValue("pm_critical_module"),
  ].filter(Boolean);

  return details.length
    ? details.join(" | ")
    : undefined;
}

function compactStrings(values: Array<string | null | undefined>) {
  return values
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

function normalizeBomDocumentKind(value: string | null | undefined): "SBOM" | "HBOM" {
  return String(value || "").trim().toUpperCase() === "HBOM" ? "HBOM" : "SBOM";
}

function getOnboardingBomSearchFieldKey(kind: "SBOM" | "HBOM") {
  return kind === "SBOM" ? "pm_onboard_sbom_search" : "pm_onboard_hbom_search";
}

function getOnboardingBomLinkageFieldKey(kind: "SBOM" | "HBOM") {
  return kind === "SBOM" ? "pm_sbom_linkage_id" : "pm_hbom_linkage_id";
}

function getOnboardingBomManagerKind() {
  return normalizeBomDocumentKind(
    readWorkflowFieldValue("pm_onboard_bom_kind", "SBOM"),
  );
}

function setOnboardingBomManagerKind(kind: "SBOM" | "HBOM") {
  state.workflowFormValues.pm_onboard_bom_kind = kind;
}

function getDefaultOnboardingLinkProductId() {
  return (
    PRODUCT_RECORDS.find((item) => item.id === state.activeProductId)?.id ||
    PRODUCT_RECORDS[0]?.id ||
    ""
  );
}

function normalizeOnboardingBomSearch(value: string) {
  return String(value || "").trim();
}

function formatOnboardingBomDateTime(value: string | null | undefined) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return "Not uploaded yet";
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return normalized;
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function formatOnboardingLinkedProductLabel(linked: BomLibraryLinkedProduct) {
  const model = String(linked.model || "").trim();
  const release = String(linked.releaseVersion || "").trim();
  const variant = String(linked.variant || "").trim();

  const base = model && release ? `${model} / ${release}` : model || release || linked.id;
  return variant ? `${base} (${variant})` : base;
}

function buildOnboardingBomLibraryQueryKey(
  kind: "SBOM" | "HBOM",
  search: string,
) {
  return `${kind}::${normalizeOnboardingBomSearch(search).toLowerCase()}`;
}

function getOnboardingBomLibraryPanel(kind: "SBOM" | "HBOM") {
  const panel = onboardingBomLibraryPanels[kind];
  panel.search = normalizeOnboardingBomSearch(
    state.workflowFormValues[getOnboardingBomSearchFieldKey(kind)] || panel.search,
  );
  if (!panel.linkProductReleaseId) {
    panel.linkProductReleaseId = getDefaultOnboardingLinkProductId();
  }
  return panel;
}

function syncOnboardingPanelSelection(kind: "SBOM" | "HBOM") {
  const panel = getOnboardingBomLibraryPanel(kind);
  if (panel.rows.length && !panel.selectedDocumentId) {
    panel.selectedDocumentId = panel.rows[0]?.id || "";
  }
  if (
    panel.selectedDocumentId &&
    !panel.rows.some((item) => item.id === panel.selectedDocumentId)
  ) {
    panel.selectedDocumentId = panel.rows[0]?.id || "";
  }
  if (
    panel.linkProductReleaseId &&
    !PRODUCT_RECORDS.some((item) => item.id === panel.linkProductReleaseId)
  ) {
    panel.linkProductReleaseId = getDefaultOnboardingLinkProductId();
  }
}

async function ensureOnboardingBomLibraryLoaded(
  kind: "SBOM" | "HBOM",
  options: { force?: boolean } = {},
) {
  const panel = getOnboardingBomLibraryPanel(kind);
  const platform = getPlatformSnapshot();
  const companyCode = String(
    platform.session?.tenantAccess?.effectiveCompanyCode ||
      platform.session?.user.companyCode ||
      "",
  )
    .trim()
    .toUpperCase();
  if (panel.companyCode && panel.companyCode !== companyCode) {
    panel.status = "idle";
    panel.lastQueryKey = "";
    panel.rows = [];
    panel.selectedDocumentId = "";
    panel.promise = null;
  }
  const queryKey = buildOnboardingBomLibraryQueryKey(kind, panel.search);
  if (
    !options.force &&
    panel.status === "ready" &&
    panel.lastQueryKey === queryKey
  ) {
    return;
  }

  if (!options.force && panel.promise && panel.lastQueryKey === queryKey) {
    return panel.promise;
  }

  panel.status = "loading";
  panel.detail = `Loading ${kind} library...`;
  panel.lastQueryKey = queryKey;
  panel.companyCode = companyCode;

  const params = new URLSearchParams();
  params.set("kind", kind);
  if (panel.search) {
    params.set("search", panel.search);
  }

  panel.promise = serviceRequest<BomLibraryResponse>(
    `/api/bom/library?${params.toString()}`,
  )
    .then((response) => {
      panel.rows = Array.isArray(response.data) ? response.data : [];
      panel.companyCode = companyCode;
      panel.status = "ready";
      panel.detail = panel.rows.length
        ? `${panel.rows.length} ${kind} record(s) loaded.`
        : `No ${kind} record matched this filter.`;
      syncOnboardingPanelSelection(kind);
    })
    .catch((error) => {
      panel.status = "error";
      panel.detail =
        error instanceof Error && error.message
          ? error.message
          : `Unable to load ${kind} library right now.`;
    })
    .finally(() => {
      panel.promise = null;
    });

  return panel.promise;
}

function getOnboardingBomLibraryView(kind: "SBOM" | "HBOM") {
  const panel = getOnboardingBomLibraryPanel(kind);
  syncOnboardingPanelSelection(kind);
  return {
    kind,
    search: panel.search,
    selectedDocumentId: panel.selectedDocumentId,
    selectedProductReleaseId: panel.linkProductReleaseId,
    status: panel.status,
    detail: panel.detail,
    rows: panel.rows.map((item) => {
      const linkedProducts = (item.linkedProducts || []).map((linked) => ({
        productReleaseId: linked.id,
        label: formatOnboardingLinkedProductLabel(linked),
      }));
      return {
        id: item.id,
        bomNumber: String(item.bomNumber || "").trim() || item.id,
        logicalBomKey: String(item.logicalBomKey || "").trim() || "-",
        versionLabel:
          String(item.latestVersionLabel || item.versionLabel || "").trim() ||
          "No version label",
        uploadedAt: formatOnboardingBomDateTime(item.uploadedAt),
        fileName: String(item.originalFileName || item.fileName || "").trim(),
        linkedProductCount:
          typeof item.linkedProductCount === "number"
            ? item.linkedProductCount
            : linkedProducts.length,
        linkedProducts,
      };
    }),
  };
}

async function linkOnboardingBomSelectionToProduct(kind: "SBOM" | "HBOM") {
  const panel = getOnboardingBomLibraryPanel(kind);
  const documentId = panel.selectedDocumentId;
  const productReleaseId = panel.linkProductReleaseId;
  if (!documentId || !productReleaseId) {
    state.workflowNotice = `Select one ${kind} and one product release before linking.`;
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = `Linking ${kind} to product release...`;
  state.workflowNoticeTone = "navy";
  render();

  try {
    await serviceRequest<{ success: boolean; data: unknown }>(
      `/api/bom/documents/${encodeURIComponent(documentId)}/links`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productReleaseId,
          linkageSource: "ONBOARDING_MANAGER",
          linkageRole: kind,
        }),
      },
    );
    await ensureOnboardingBomLibraryLoaded(kind, { force: true });
    state.workflowSubmissionState = "idle";
    state.workflowNotice = `${kind} linked to selected product release.`;
    state.workflowNoticeTone = "green";
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : `Unable to link ${kind} right now.`;
    state.workflowNoticeTone = "rose";
    render();
  }
}

async function unlinkOnboardingBomProduct(
  kind: "SBOM" | "HBOM",
  documentId: string,
  productReleaseId: string,
) {
  if (!documentId || !productReleaseId) {
    return;
  }

  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = `Removing ${kind} product linkage...`;
  state.workflowNoticeTone = "navy";
  render();

  try {
    await serviceRequest<{ success: boolean; data: unknown }>(
      `/api/bom/documents/${encodeURIComponent(documentId)}/links/${encodeURIComponent(productReleaseId)}/unlink`,
      {
        method: "POST",
      },
    );
    await ensureOnboardingBomLibraryLoaded(kind, { force: true });
    state.workflowSubmissionState = "idle";
    state.workflowNotice = `${kind} linkage removed.`;
    state.workflowNoticeTone = "green";
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : `Unable to remove ${kind} linkage.`;
    state.workflowNoticeTone = "rose";
    render();
  }
}

function useOnboardingBomSelection(kind: "SBOM" | "HBOM") {
  const panel = getOnboardingBomLibraryPanel(kind);
  const selectedId = panel.selectedDocumentId;
  if (!selectedId) {
    state.workflowNotice = `Select one ${kind} from the library first.`;
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  const linkageField = getOnboardingBomLinkageFieldKey(kind);
  state.workflowFormValues[linkageField] = selectedId;
  setOnboardingBomManagerKind(kind);
  if (state.activeWorkflowId) {
    persistWorkflowDraft(state.activeWorkflowId);
    syncWorkflowDraftPreview();
  }
  state.workflowNotice = `${kind} linkage ID set from selected library item.`;
  state.workflowNoticeTone = "teal";
  render();
}

function clearBomUploadFileSelection() {
  pendingBomUploadFile = null;
  for (const key of BOM_UPLOAD_FILE_FIELD_KEYS) {
    delete state.workflowFormValues[key];
  }
}

function getUploadScopedProducts(uploadListId: string) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const uploadList = UPLOAD_PRODUCT_LISTS.find((item) => item.id === uploadListId) || null;
  if (!uploadList) {
    return scopedProducts;
  }

  const listScopedProducts = scopedProducts.filter((item) =>
    uploadList.productIds.includes(item.id),
  );
  return listScopedProducts.length ? listScopedProducts : scopedProducts;
}

function resolveBomBaselineIdForProduct(
  productId: string,
  documentKind: "SBOM" | "HBOM",
) {
  if (!productId) {
    return "";
  }

  const selectedProduct = PRODUCT_RECORDS.find((item) => item.id === productId);
  if (!selectedProduct) {
    return "";
  }

  const baseline =
    BASELINE_RECORDS.find(
      (item) =>
        item.type === documentKind &&
        selectedProduct.linkedBaselineIds.includes(item.id),
    ) || null;

  return baseline?.id || "";
}

async function computeFileSha256Hex(file: File) {
  try {
    if (!window.isSecureContext || !window.crypto?.subtle) {
      return "";
    }

    const buffer = await file.arrayBuffer();
    const digestBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digestBuffer))
      .map((item) => item.toString(16).padStart(2, "0"))
      .join("");
  } catch (error) {
    console.warn("Unable to compute BOM file SHA-256", error);
    return "";
  }
}

async function syncBomUploadFileSelection(input: HTMLInputElement) {
  const selectedFile = input.files?.[0] || null;
  if (!selectedFile) {
    clearBomUploadFileSelection();
    if (state.workflowFieldErrors.pm_bom_file_name) {
      delete state.workflowFieldErrors.pm_bom_file_name;
      state.workflowStepErrorSummary = state.workflowStepErrorSummary.filter(
        (item) => !item.startsWith(`${getWorkflowFieldLabel("pm_bom_file_name")}:`),
      );
    }
    if (state.activeWorkflowId) {
      persistWorkflowDraft(state.activeWorkflowId);
    }
    render();
    return;
  }

  pendingBomUploadFile = selectedFile;
  state.workflowFormValues.pm_bom_file_name = selectedFile.name;
  state.workflowFormValues.pm_bom_file_size = String(Math.max(0, selectedFile.size || 0));
  state.workflowFormValues.pm_bom_file_mime =
    selectedFile.type || "application/octet-stream";
  delete state.workflowFormValues.pm_bom_file_checksum;
  if (state.workflowFieldErrors.pm_bom_file_name) {
    delete state.workflowFieldErrors.pm_bom_file_name;
    state.workflowStepErrorSummary = state.workflowStepErrorSummary.filter(
      (item) => !item.startsWith(`${getWorkflowFieldLabel("pm_bom_file_name")}:`),
    );
    if (!state.workflowStepErrorSummary.length && state.workflowNoticeTone === "rose") {
      state.workflowNotice = "";
      state.workflowNoticeTone = "navy";
    }
  }
  if (state.activeWorkflowId) {
    persistWorkflowDraft(state.activeWorkflowId);
  }
  render();

  const checksum = await computeFileSha256Hex(selectedFile);
  if (pendingBomUploadFile !== selectedFile) {
    return;
  }

  if (checksum) {
    state.workflowFormValues.pm_bom_file_checksum = checksum;
  } else {
    delete state.workflowFormValues.pm_bom_file_checksum;
  }
  if (state.activeWorkflowId) {
    persistWorkflowDraft(state.activeWorkflowId);
  }
  render();
}

function getApprovalOwnerForReport(report: ReportRecord) {
  switch (report.type) {
    case "24h Early Warning":
      return readCanonicalCraOwnerFieldValue(
        "psirt_24h_owner",
        report.owner || "PSIRT Manager",
      );
    case "72h Notification":
      return readCanonicalCraOwnerFieldValue(
        "psirt_72h_owner",
        report.owner || "PSIRT Manager",
      );
    case "Final Report":
      return readCanonicalCraOwnerFieldValue(
        "psirt_final_owner",
        report.owner || "Compliance Manager",
      );
    default:
      return (
        findCraTeamMemberByValue(report.owner, "psirt_final_owner")?.userEmail ||
        report.owner ||
        resolveCraOwnerFieldValue("psirt_final_owner", "Compliance Manager")
      );
  }
}

function buildReportApprovalPayload(report: ReportRecord) {
  const handoffNote = readWorkflowFieldValue("psirt_legal_handoff_note");
  const owner = getApprovalOwnerForReport(report);

  return {
    packageId: report.id,
    owner,
    ownerUserId: owner,
    approvalNote: readWorkflowFieldValue("psirt_rationale") || undefined,
    handoffNote: handoffNote || undefined,
  };
}

function buildProductOnboardingPayload() {
  return {
    familyName: readWorkflowFieldValue("pm_family"),
    category: readWorkflowFieldValue("pm_category"),
    model: readWorkflowFieldValue("pm_model"),
    variant: readWorkflowFieldValue("pm_variant"),
    releaseVersion: readWorkflowFieldValue("pm_release_version"),
    region: readWorkflowFieldValue("pm_region") || undefined,
    ownerTeam: readCanonicalCraOwnerFieldValue("pm_owner"),
    intendedUse: readWorkflowFieldValue("pm_intended_use") || undefined,
    customerSegment: readWorkflowFieldValue("pm_segment") || undefined,
    supportStartMonth: readWorkflowFieldValue("pm_support_start") || undefined,
    supportEndMonth: readWorkflowFieldValue("pm_support_end") || undefined,
    expectedUseBasis: readWorkflowFieldValue("pm_expected_use") || undefined,
    securitySupportType: readWorkflowFieldValue("pm_security_support") || undefined,
    reportingContactEmail: readWorkflowFieldValue("pm_reporting_contact") || undefined,
    cvdPolicyUrl: readWorkflowFieldValue("pm_cvd_policy") || undefined,
    userUpdateBehavior: readWorkflowFieldValue("pm_user_update_behavior") || undefined,
    autoUpdateBehavior: readWorkflowFieldValue("pm_auto_update") || undefined,
    sbomLinkageId: readWorkflowFieldValue("pm_sbom_linkage_id") || undefined,
    hbomLinkageId: readWorkflowFieldValue("pm_hbom_linkage_id") || undefined,
    notes: buildOnboardingNotes(),
  };
}

function buildBomUploadInitPayload(): BomUploadInitPayload {
  const documentKind = normalizeBomDocumentKind(
    readWorkflowFieldValue("pm_bom_kind", "SBOM"),
  );
  const uploadListId = readWorkflowFieldValue(
    "pm_bom_upload_list",
    state.activeUploadListId,
  );
  const uploadList =
    UPLOAD_PRODUCT_LISTS.find((item) => item.id === uploadListId) || null;
  const productReleaseId = readWorkflowFieldValue("pm_bom_product", "");
  const payload: BomUploadInitPayload = {
    documentKind,
    originalFileName:
      readWorkflowFieldValue("pm_bom_file_name", "") ||
      pendingBomUploadFile?.name ||
      `${documentKind.toLowerCase()}-upload`,
    documentFormat: readWorkflowFieldValue("pm_bom_format", "") || undefined,
    mimeType:
      readWorkflowFieldValue("pm_bom_file_mime", "") ||
      pendingBomUploadFile?.type ||
      undefined,
    productReleaseId: productReleaseId || undefined,
    bomBaselineId:
      resolveBomBaselineIdForProduct(productReleaseId, documentKind) ||
      undefined,
    checksumSha256:
      readWorkflowFieldValue("pm_bom_file_checksum", "") || undefined,
    externalReference: uploadList?.label || undefined,
    notes: readWorkflowFieldValue("pm_bom_notes", "") || undefined,
  };
  const sizeBytes = Number(readWorkflowFieldValue("pm_bom_file_size", ""));
  if (Number.isFinite(sizeBytes) && sizeBytes >= 0) {
    payload.sizeBytes = sizeBytes;
  }

  return payload;
}

function inferBomDocumentFormat(
  documentKind: "SBOM" | "HBOM",
  fileName: string,
  mimeType?: string,
) {
  const normalizedName = String(fileName || "").trim().toLowerCase();
  const extension = normalizedName.includes(".")
    ? normalizedName.split(".").pop() || ""
    : "";
  const normalizedMime = String(mimeType || "").trim().toLowerCase();

  if (documentKind === "HBOM") {
    if (extension === "xlsx") {
      return "xlsx";
    }
    if (extension === "xls") {
      return "xls";
    }
    if (extension === "csv") {
      return "csv";
    }
  } else {
    if (extension === "spdx" || normalizedName.endsWith(".spdx.json")) {
      return "spdx-json";
    }
    if (normalizedName.endsWith(".spdx.xml")) {
      return "spdx-xml";
    }
    if (normalizedName.includes("cyclonedx") && extension === "json") {
      return "cyclonedx-json";
    }
    if (normalizedName.includes("cyclonedx") && extension === "xml") {
      return "cyclonedx-xml";
    }
  }

  if (extension === "json" || normalizedMime.includes("json")) {
    return "json";
  }
  if (extension === "xml" || normalizedMime.includes("xml")) {
    return "xml";
  }
  if (extension === "yaml" || extension === "yml") {
    return "yaml";
  }

  return "";
}

async function uploadOnboardingBomQuick(
  documentKind: "SBOM" | "HBOM",
  file: File,
  input: HTMLInputElement,
) {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.workflowNotice =
      "The CRA session is no longer available. Please relaunch the workspace.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = `Initializing ${documentKind} upload...`;
  state.workflowNoticeTone = "navy";
  render();

  try {
    const checksumSha256 = await computeFileSha256Hex(file);
    const model = readWorkflowFieldValue("pm_model", "");
    const releaseVersion = readWorkflowFieldValue("pm_release_version", "");
    const variant = readWorkflowFieldValue("pm_variant", "");
    const binding =
      documentKind === "SBOM"
        ? readWorkflowFieldValue("pm_release_binding", "")
        : readWorkflowFieldValue("pm_hardware_binding", "");
    const externalReference = compactStrings([
      "Onboarding draft",
      model,
      releaseVersion,
      variant,
    ]).join(" / ");
    const uploadNotes = compactStrings([
      `${documentKind} quick upload from onboarding wizard`,
      binding,
    ]).join(" | ");
    const mimeType = file.type || "application/octet-stream";

    const initPayload: BomUploadInitPayload = {
      documentKind,
      originalFileName: file.name,
      mimeType,
      documentFormat: inferBomDocumentFormat(documentKind, file.name, mimeType) || undefined,
      checksumSha256: checksumSha256 || undefined,
      sizeBytes: Number.isFinite(file.size) ? Math.max(0, file.size) : undefined,
      externalReference: externalReference || undefined,
      notes: uploadNotes || undefined,
    };

    const initResponse = await serviceRequest<BomUploadInitResponse>(
      "/api/bom/documents/init-upload",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(initPayload),
      },
    );

    const uploadHeaders: Record<string, string> = {
      ...(initResponse.data.upload.headers || {}),
    };
    if (
      !Object.keys(uploadHeaders).some((key) => key.toLowerCase() === "content-type")
    ) {
      uploadHeaders["Content-Type"] = mimeType;
    }

    state.workflowNotice = `Uploading ${documentKind} through shared gateway...`;
    render();

    const uploadResponse = await fetch(initResponse.data.upload.url, {
      method: initResponse.data.upload.method || "PUT",
      headers: uploadHeaders,
      body: file,
    });

    if (!uploadResponse.ok) {
      const responseText = (await uploadResponse.text().catch(() => "")).trim();
      const suffix = responseText ? `: ${responseText.slice(0, 180)}` : "";
      throw new Error(
        `${documentKind} upload failed (${uploadResponse.status} ${uploadResponse.statusText}${suffix}).`,
      );
    }

    state.workflowNotice = `Finalizing ${documentKind} linkage...`;
    render();

    const completeResponse = await serviceRequest<BomUploadCompleteResponse>(
      `/api/bom/documents/${encodeURIComponent(
        initResponse.data.document.id,
      )}/complete-upload`,
      {
        method: "POST",
      },
    );

    const linkageField =
      documentKind === "SBOM" ? "pm_sbom_linkage_id" : "pm_hbom_linkage_id";
    state.workflowFormValues[linkageField] = completeResponse.data.id;
    const onboardingPanel = getOnboardingBomLibraryPanel(documentKind);
    onboardingPanel.selectedDocumentId = completeResponse.data.id;
    setOnboardingBomManagerKind(documentKind);
    await ensureOnboardingBomLibraryLoaded(documentKind, { force: true });
    if (state.activeWorkflowId) {
      persistWorkflowDraft(state.activeWorkflowId);
      syncWorkflowDraftPreview();
    }

    state.workflowSubmissionState = "idle";
    state.workflowNotice = `${documentKind} uploaded successfully. Linkage ID was auto-filled.`;
    state.workflowNoticeTone = "teal";
    state.workspaceNotice = `${documentKind} upload completed in onboarding wizard.`;
    state.workspaceNoticeTone = "green";
    input.value = "";
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : `Unable to upload ${documentKind} in onboarding wizard.`;
    state.workflowNoticeTone = "rose";
    input.value = "";
    render();
  }
}

async function submitBomUploadWorkflow() {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.workflowNotice =
      "The CRA session is no longer available. Please relaunch the workspace.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  const combinedIssues = [0, 1, 2]
    .flatMap((stepIndex) =>
      collectWorkflowStepValidationIssues("pm_bom_upload", stepIndex),
    )
    .reduce<WorkflowValidationIssue[]>((accumulator, issue) => {
      if (
        accumulator.some(
          (item) => item.key === issue.key && item.message === issue.message,
        )
      ) {
        return accumulator;
      }
      accumulator.push(issue);
      return accumulator;
    }, []);

  if (combinedIssues.length) {
    applyWorkflowValidationIssues(combinedIssues);
    state.workflowNotice =
      "Please complete the required fields highlighted in red before uploading.";
    state.workflowNoticeTone = "rose";
    const firstIssue = combinedIssues[0];
    render();
    if (firstIssue) {
      focusWorkflowField(firstIssue.key);
    }
    return;
  }

  if (!pendingBomUploadFile) {
    applyWorkflowValidationIssues([
      {
        key: "pm_bom_file_name",
        label: "BOM file",
        message: "Choose one BOM file before uploading.",
      },
    ]);
    state.workflowNotice = "Choose the SBOM/HBOM file first, then upload.";
    state.workflowNoticeTone = "rose";
    render();
    focusWorkflowField("pm_bom_file_name");
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = "Initializing shared upload session...";
  state.workflowNoticeTone = "navy";
  render();

  try {
    const initPayload = buildBomUploadInitPayload();
    const initResponse = await serviceRequest<BomUploadInitResponse>(
      "/api/bom/documents/init-upload",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(initPayload),
      },
    );

    const uploadHeaders: Record<string, string> = {
      ...(initResponse.data.upload.headers || {}),
    };
    const hasContentType = Object.keys(uploadHeaders).some(
      (key) => key.toLowerCase() === "content-type",
    );
    if (!hasContentType) {
      const mimeType =
        initPayload.mimeType || "application/octet-stream";
      uploadHeaders["Content-Type"] = mimeType;
    }

    state.workflowNotice = "Uploading BOM file through shared SSO gateway...";
    render();

    const uploadResponse = await fetch(initResponse.data.upload.url, {
      method: initResponse.data.upload.method || "PUT",
      headers: uploadHeaders,
      body: pendingBomUploadFile,
    });

    if (!uploadResponse.ok) {
      const responseText = (await uploadResponse.text().catch(() => "")).trim();
      const suffix = responseText ? `: ${responseText.slice(0, 180)}` : "";
      throw new Error(
        `BOM file upload failed (${uploadResponse.status} ${uploadResponse.statusText}${suffix}).`,
      );
    }

    state.workflowNotice = "Finalizing BOM document in tenant DB...";
    render();

    const completeResponse = await serviceRequest<BomUploadCompleteResponse>(
      `/api/bom/documents/${encodeURIComponent(
        initResponse.data.document.id,
      )}/complete-upload`,
      {
        method: "POST",
      },
    );

    invalidateLiveWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode ||
        platform.session.user.companyCode,
    );
    invalidateReportingWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode ||
        platform.session.user.companyCode,
    );
    await ensureLiveWorkspaceLoaded(platform.session);

    const productReleaseId = readWorkflowFieldValue("pm_bom_product", "");
    const selectedProduct =
      PRODUCT_RECORDS.find((item) => item.id === productReleaseId) || null;
    const productLabel = selectedProduct
      ? `${selectedProduct.model} / ${selectedProduct.release}`
      : "selected product release";
    const fileName = readWorkflowFieldValue(
      "pm_bom_file_name",
      pendingBomUploadFile.name,
    );

    state.workflowSubmissionState = "idle";
    clearWorkflowValidationState();
    state.view = "bom";
    state.workspaceNotice = `Uploaded ${completeResponse.data.documentKind} ${fileName} for ${productLabel}.`;
    state.workspaceNoticeTone = "green";
    delete state.workflowFormValues.pm_bom_notes;
    delete state.workflowFormValues.pm_bom_format;
    closeWorkflow();
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to upload BOM document right now.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

async function submitProductOnboardingWorkflow() {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.workflowNotice = "The CRA session is no longer available. Please relaunch the workspace.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = "Creating tenant-backed product record...";
  state.workflowNoticeTone = "navy";
  render();

  try {
    const payload = buildProductOnboardingPayload();
    const response = await serviceRequest<CreateProductResponse>("/api/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    try {
      invalidateLiveWorkspace(
        platform.session.tenantAccess?.effectiveCompanyCode ||
          platform.session.user.companyCode,
      );
      invalidateReportingWorkspace(
        platform.session.tenantAccess?.effectiveCompanyCode ||
          platform.session.user.companyCode,
      );
      await ensureLiveWorkspaceLoaded(platform.session);
    } catch (reloadError) {
      clearWorkflowDraft("pm_onboard");
      state.workspaceNotice = `Created ${response.data.model} / ${response.data.releaseVersion}, but the workspace refresh needs one retry.`;
      state.workspaceNoticeTone = "amber";
      state.activeProductId = response.data.id;
      state.view = "products";
      closeWorkflow();
      render();
      return;
    }

    clearWorkflowDraft("pm_onboard");
    state.workspaceNotice = `Created ${response.data.model} / ${response.data.releaseVersion} in the tenant DB.`;
    state.workspaceNoticeTone = "green";
    state.activeProductId = response.data.id;
    state.view = "products";
    closeWorkflow();
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to create the tenant-backed product record.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

function defaultWorkflowDateTimeLocalValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function normalizeWorkflowDateTimeToIso(value: string) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return "";
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString();
}

function mapWorkflowSeverityToApi(value: string) {
  switch (String(value || "").trim().toLowerCase()) {
    case "critical":
      return "CRITICAL";
    case "medium":
      return "MEDIUM";
    case "high":
    default:
      return "HIGH";
  }
}

function mapWorkflowCaseTypeToApi(value: string) {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized.includes("actively exploited")) {
    return "ACTIVELY_EXPLOITED_VULNERABILITY";
  }

  if (normalized.includes("severe incident")) {
    return "SEVERE_INCIDENT";
  }

  return "OTHER_VULNERABILITY";
}

function mapWorkflowCaseTypeToQualificationPayload(value: string) {
  const apiCaseType = mapWorkflowCaseTypeToApi(value);

  if (apiCaseType === "ACTIVELY_EXPLOITED_VULNERABILITY") {
    return {
      qualificationState: "REPORTABLE" as const,
      reportingPathType: "AEV" as const,
    };
  }

  if (apiCaseType === "SEVERE_INCIDENT") {
    return {
      qualificationState: "REPORTABLE" as const,
      reportingPathType: "SEVERE_INCIDENT" as const,
    };
  }

  return {
    qualificationState: "ASSESSMENT" as const,
    reportingPathType: "NONE" as const,
  };
}

function buildSecurityIntakePayload() {
  const sourceType = readWorkflowFieldValue("psirt_source_type");
  const sourceSummary = readWorkflowFieldValue("psirt_source_summary");
  const sourceContact = readWorkflowFieldValue("psirt_source_contact");
  const scopeSummary = readWorkflowFieldValue("psirt_scope_summary");
  const awarenessBasis = readWorkflowFieldValue("psirt_timing_basis");
  const severityLabel = readWorkflowFieldValue("psirt_severity");
  const confidenceLabel = readWorkflowFieldValue("psirt_confidence");
  const intakeDateTimeInput = readWorkflowFieldValue(
    "psirt_source_time",
    defaultWorkflowDateTimeLocalValue(),
  );
  const intakeTimeIso = normalizeWorkflowDateTimeToIso(
    intakeDateTimeInput,
  );
  const productReleaseId = readWorkflowFieldValue("psirt_product_release_id", "");
  const referenceId = readWorkflowFieldValue("psirt_reference_id");
  const confidenceToken = confidenceLabel.toLowerCase();

  return {
    intakeSourceType: sourceType || "Manual intake",
    intakeReceivedAt: intakeTimeIso || new Date().toISOString(),
    intakeReferenceId: referenceId || undefined,
    sourceContact: sourceContact || undefined,
    sourceSummary:
      compactStrings([
        sourceSummary,
        scopeSummary ? `Scope: ${scopeSummary}` : "",
      ]).join(" | ") || "PSIRT intake created.",
    awarenessAt: intakeTimeIso || undefined,
    awarenessBasis:
      compactStrings([
        confidenceLabel ? `Confidence: ${confidenceLabel}` : "",
        awarenessBasis,
      ]).join(" | ") || undefined,
    evidenceConfidence:
      mapWorkflowSeverityToApi(severityLabel) === "CRITICAL"
        ? "HIGH"
        : confidenceToken.includes("low")
          ? "LOW"
          : confidenceToken.includes("medium")
            ? "MEDIUM"
            : "HIGH",
    productReleaseIds: productReleaseId ? [productReleaseId] : undefined,
    linkedSbomId: readWorkflowFieldValue("psirt_linked_sbom_id") || undefined,
    linkedHbomId: readWorkflowFieldValue("psirt_linked_hbom_id") || undefined,
    psirtOwnerUserId: readCanonicalCraOwnerFieldValue("psirt_owner"),
    productOwnerUserId:
      readCanonicalCraOwnerFieldValue(
        "psirt_notice_owner",
        "Product Line Manager",
      ) || undefined,
    complianceOwnerUserId:
      readCanonicalCraOwnerFieldValue(
        "psirt_final_owner",
        "Compliance Manager",
      ) || undefined,
  };
}

function buildCaseQualificationPayload() {
  const caseTypeLabel = readWorkflowFieldValue("psirt_case_type");
  const severityLabel = readWorkflowFieldValue("psirt_severity");
  const intakeDateTimeInput = readWorkflowFieldValue(
    "psirt_source_time",
    defaultWorkflowDateTimeLocalValue(),
  );
  const intakeTimeIso = normalizeWorkflowDateTimeToIso(
    intakeDateTimeInput,
  );
  const nextReviewDueAt = normalizeWorkflowDateTimeToIso(
    computeAutoNextReviewDueInput(
      intakeDateTimeInput,
      severityLabel,
      caseTypeLabel,
    ),
  );
  const sourceSummary = readWorkflowFieldValue("psirt_source_summary");
  const scopeSummary = readWorkflowFieldValue("psirt_scope_summary");
  const evidencePath = readWorkflowFieldValue("psirt_evidence_path");
  const validationEvidence = readWorkflowFieldValue("psirt_lab_evidence");
  const validationState = readWorkflowFieldValue("psirt_false_positive_test", "");
  const mapped = mapWorkflowCaseTypeToQualificationPayload(caseTypeLabel);
  const rationale = compactStrings([
    readWorkflowFieldValue("psirt_rationale"),
    sourceSummary,
    scopeSummary ? `Scope: ${scopeSummary}` : "",
  ]).join(" | ");
  const evidenceBasis = compactStrings([
    readWorkflowFieldValue("psirt_evidence_note"),
    readWorkflowFieldValue("psirt_timing_basis"),
    evidencePath ? `Evidence path: ${evidencePath}` : "",
    validationState ? `Validation state: ${validationState}` : "",
    validationEvidence ? `Validation evidence: ${validationEvidence}` : "",
  ]).join(" | ");

  return {
    qualificationState: mapped.qualificationState,
    reportingPathType: mapped.reportingPathType,
    rationale: rationale || "PSIRT qualification updated from the intake wizard.",
    evidenceBasis:
      evidenceBasis || "PSIRT intake qualification evidence recorded in the wizard.",
    awarenessLockedAt:
      mapped.qualificationState === "REPORTABLE" ? intakeTimeIso || undefined : undefined,
    nextReviewDueAt:
      mapped.qualificationState === "ASSESSMENT" ? nextReviewDueAt || undefined : undefined,
    psirtOwnerUserId: readCanonicalCraOwnerFieldValue("psirt_owner"),
    productOwnerUserId:
      readCanonicalCraOwnerFieldValue(
        "psirt_notice_owner",
        "Product Line Manager",
      ) || undefined,
    complianceOwnerUserId:
      readCanonicalCraOwnerFieldValue(
        "psirt_final_owner",
        "Compliance Manager",
      ) || undefined,
  };
}

async function submitSecurityIntakeWorkflow() {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.workflowNotice = "Your CRA session is not ready yet.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = "Creating the tenant security intake case...";
  state.workflowNoticeTone = "navy";
  render();

  try {
    const response = await serviceRequest<CreateCaseWorkspaceResponse>("/api/cases", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildSecurityIntakePayload()),
    });
    const createdCaseId = response.data.case.caseId;

    await serviceRequest<{ success: boolean; data: unknown }>(
      `/api/cases/${encodeURIComponent(createdCaseId)}/qualification`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildCaseQualificationPayload()),
      },
    );

    invalidateLiveWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    invalidateReportingWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    await ensureLiveWorkspaceLoaded(platform.session);
    await ensureReportingWorkspaceLoaded(platform.session, {
      caseId: createdCaseId,
      filter: state.reportingFilter as LiveReportingFilterKey,
      force: true,
    });

    state.workflowSubmissionState = "idle";
    state.workflowNotice = "";
    state.activeCaseId = createdCaseId;
    state.reportingOpenedCaseId = createdCaseId;
    syncSelectionToCaseLane(createdCaseId);
    state.view = "reporting";
    state.workspaceNotice = response.data.case.vulnerabilityId
      ? `Created security intake ${response.data.case.caseKey} with tracking ID ${response.data.case.vulnerabilityId}.`
      : `Created security intake ${response.data.case.caseKey} in the tenant DB.`;
    state.workspaceNoticeTone = "green";
    closeWorkflow();
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to create the tenant-backed security intake case.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

function setActionNotice(message: string, tone: Tone) {
  if (state.activeWorkflowId) {
    state.workflowNotice = message;
    state.workflowNoticeTone = tone;
    return;
  }

  state.workspaceNotice = message;
  state.workspaceNoticeTone = tone;
}

function clearActionNotice() {
  state.workflowNotice = "";
  state.workspaceNotice = "";
}

function getActiveReportRecord() {
  if (state.activeWorkflowId === "psirt_reportability") {
    return resolvePsirtSelectedReportRecord();
  }

  if (state.activeWorkflowId === "legal_filing") {
    return resolveLegalSelectedReportRecord();
  }

  return REPORT_RECORDS.find((item) => item.id === state.activeReportId) ?? null;
}

function buildManualSubmissionNotes() {
  const notes = [
    readWorkflowFieldValue("legal_release_note"),
    readWorkflowFieldValue("legal_receipt_note"),
    readWorkflowFieldValue("legal_retention_location")
      ? `Retention location: ${readWorkflowFieldValue("legal_retention_location")}`
      : "",
  ].filter(Boolean);

  return notes.join(" | ") || undefined;
}

function buildLiveLaneDraftPayload() {
  return Object.entries(state.liveLaneDraftValues).reduce<Record<string, unknown>>(
    (accumulator, [key, value]) => {
      if (key === "fixAvailableAt") {
        accumulator[key] = normalizeLiveDateTimeToIso(value);
        return accumulator;
      }
      accumulator[key] = String(value || "");
      return accumulator;
    },
    {},
  );
}

async function refreshLiveReportingCaseWorkspace(caseId: string, laneType: string) {
  const platform = getPlatformSnapshot();
  if (!platform.session) {
    throw new Error("Your CRA session is not ready yet.");
  }

  invalidateLiveWorkspace(
    platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
  );
  invalidateReportingWorkspace(
    platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
  );
  await ensureLiveWorkspaceLoaded(platform.session);
  await ensureReportingWorkspaceLoaded(platform.session, {
    caseId,
    filter: state.reportingFilter as LiveReportingFilterKey,
    laneType,
    force: true,
  });
  state.reportingOpenedCaseId = caseId;
  state.reportingOpenedLaneType = laneType;
}

async function syncLiveFinalFixAvailability(caseId: string, laneType: string) {
  if (laneType !== "FINAL_REPORT") {
    return;
  }

  const workspace = getReportingWorkspaceState();
  if (workspace.card?.case.pathType !== "AEV") {
    return;
  }

  if (state.role !== "psirt" && state.role !== "product_manager") {
    return;
  }

  const fixAvailableAt = normalizeLiveDateTimeToIso(
    state.liveLaneDraftValues.fixAvailableAt,
  );
  if (!fixAvailableAt) {
    return;
  }

  await serviceRequest<{ success: boolean }>(
    `/api/security-cases/${encodeURIComponent(caseId)}/fix-availability`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fixAvailableAt,
      }),
    },
  );

  state.liveLaneDraftValues.fixAvailableAt = fixAvailableAt;
}

async function saveLiveLaneDraft(caseId: string, laneType: string) {
  if (state.liveLaneDraftSaving || state.liveLanePackageGenerating) {
    return;
  }

  state.liveLaneDraftSaving = true;
  state.liveLaneNotice = "Saving the current lane draft to the tenant workspace...";
  state.liveLaneNoticeTone = "navy";
  render();

  try {
    await syncLiveFinalFixAvailability(caseId, laneType);

    await serviceRequest<{ success: boolean; data: LiveReportingLaneDetail }>(
      `/api/cases/${encodeURIComponent(caseId)}/lanes/${encodeURIComponent(laneType)}/draft`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fields: buildLiveLaneDraftPayload(),
        }),
      },
    );

    await refreshLiveReportingCaseWorkspace(caseId, laneType);
    syncLiveLaneDraftState(
      getReportingWorkspaceState().card,
      getReportingWorkspaceState().lane,
      true,
    );
    state.liveLaneNotice = "Lane draft saved to the tenant DB.";
    state.liveLaneNoticeTone = "teal";
    state.workspaceNotice = `Saved ${laneType} draft for ${getReportingWorkspaceState().card?.case.caseKey || caseId}.`;
    state.workspaceNoticeTone = "green";
    render();
  } catch (error) {
    state.liveLaneNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to save the live lane draft.";
    state.liveLaneNoticeTone = "rose";
    render();
  } finally {
    state.liveLaneDraftSaving = false;
    render();
  }
}

async function generateLiveLanePackage(caseId: string, laneType: string) {
  if (state.liveLaneDraftSaving || state.liveLanePackageGenerating) {
    return;
  }

  const workspace = getReportingWorkspaceState();
  if (workspace.card && workspace.lane) {
    const missingLabels = collectLiveLaneMissingFields(
      workspace.card,
      workspace.lane,
    );
    const validationMessages = workspace.lane.validation.blockingMessages || [];
    if (missingLabels.length || validationMessages.length) {
      const messages = [
        ...missingLabels.map((label) => `${label} is required.`),
        ...validationMessages,
      ];
      state.liveLaneNotice = `Complete lane requirements first: ${messages.join(" ")}`;
      state.liveLaneNoticeTone = "rose";
      render();
      return;
    }
  }

  state.liveLanePackageGenerating = true;
  state.liveLaneNotice = "Saving the lane draft and generating the current Word / JSON package...";
  state.liveLaneNoticeTone = "navy";
  render();

  try {
    await syncLiveFinalFixAvailability(caseId, laneType);

    await serviceRequest<{ success: boolean; data: LiveReportingLaneDetail }>(
      `/api/cases/${encodeURIComponent(caseId)}/lanes/${encodeURIComponent(laneType)}/draft`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fields: buildLiveLaneDraftPayload(),
        }),
      },
    );

    await serviceRequest<{
      success: boolean;
      data: {
        downloads: {
          jsonReady: boolean;
          wordReady: boolean;
        };
        laneType: string;
        packageId: string;
        packageRevision: number | null;
        packageStatus: string;
      };
    }>(
      `/api/cases/${encodeURIComponent(caseId)}/lanes/${encodeURIComponent(laneType)}/generate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      },
    );

    await refreshLiveReportingCaseWorkspace(caseId, laneType);
    syncLiveLaneDraftState(
      getReportingWorkspaceState().card,
      getReportingWorkspaceState().lane,
      true,
    );
    state.liveLaneNotice = "Lane package generated. Word and JSON downloads are now ready in the package panel.";
    state.liveLaneNoticeTone = "teal";
    state.workspaceNotice = `Generated ${laneType} package for ${getReportingWorkspaceState().card?.case.caseKey || caseId}.`;
    state.workspaceNoticeTone = "green";
    render();
  } catch (error) {
    state.liveLaneNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to generate the live lane package.";
    state.liveLaneNoticeTone = "rose";
    render();
  } finally {
    state.liveLanePackageGenerating = false;
    render();
  }
}

async function approveLiveLanePackage(
  caseId: string,
  laneType: string,
  packageId: string,
) {
  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.liveLaneNotice = "Your CRA session is not ready yet.";
    state.liveLaneNoticeTone = "rose";
    render();
    return;
  }

  state.liveLaneNotice = "Approving the current lane package...";
  state.liveLaneNoticeTone = "navy";
  render();

  try {
    const workspace = getReportingWorkspaceState();
    if (
      workspace.card?.case.caseId === caseId &&
      workspace.lane?.lane.laneType === laneType &&
      workspace.lane.validation.blockingMessages.length
    ) {
      state.liveLaneNotice = `Resolve lane blockers before approval: ${workspace.lane.validation.blockingMessages.join(" ")}`;
      state.liveLaneNoticeTone = "rose";
      render();
      return;
    }

    await serviceRequest<{ success: boolean }>(
      `/api/cases/${encodeURIComponent(caseId)}/lanes/${encodeURIComponent(laneType)}/approve`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          packageId,
          ownerUserId:
            state.liveLaneDraftValues.noticeOwnerUserId ||
            state.liveLaneDraftValues.ownerUserId ||
            undefined,
        }),
      },
    );

    await refreshLiveReportingCaseWorkspace(caseId, laneType);
    syncLiveLaneDraftState(
      getReportingWorkspaceState().card,
      getReportingWorkspaceState().lane,
      true,
    );
    state.liveLaneNotice = "Lane package approved. The next role can continue from the same case card.";
    state.liveLaneNoticeTone = "teal";
    state.workspaceNotice = `Approved ${laneType} package for ${getReportingWorkspaceState().card?.case.caseKey || caseId}.`;
    state.workspaceNoticeTone = "green";
    render();
  } catch (error) {
    state.liveLaneNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to approve the current lane package.";
    state.liveLaneNoticeTone = "rose";
    render();
  }
}

async function submitLiveLanePackage(
  caseId: string,
  laneType: string,
  packageId: string,
) {
  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.liveLaneNotice = "Your CRA session is not ready yet.";
    state.liveLaneNoticeTone = "rose";
    render();
    return;
  }

  state.liveLaneNotice = "Recording package submission from the case card...";
  state.liveLaneNoticeTone = "navy";
  render();

  try {
    const workspace = getReportingWorkspaceState();
    if (
      workspace.card?.case.caseId === caseId &&
      workspace.lane?.lane.laneType === laneType &&
      workspace.lane.validation.blockingMessages.length
    ) {
      state.liveLaneNotice = `Resolve lane blockers before submission: ${workspace.lane.validation.blockingMessages.join(" ")}`;
      state.liveLaneNoticeTone = "rose";
      render();
      return;
    }

    await serviceRequest<{ success: boolean }>(
      `/api/cases/${encodeURIComponent(caseId)}/lanes/${encodeURIComponent(laneType)}/submit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          packageId,
          destination:
            laneType === "USER_NOTICE"
              ? "Customer advisory / direct outreach"
              : "CRA Single Reporting Platform",
          submissionMode: "MANUAL_SRP",
          ownerUserId:
            state.liveLaneDraftValues.noticeOwnerUserId ||
            state.liveLaneDraftValues.ownerUserId ||
            undefined,
        }),
      },
    );

    await refreshLiveReportingCaseWorkspace(caseId, laneType);
    syncLiveLaneDraftState(
      getReportingWorkspaceState().card,
      getReportingWorkspaceState().lane,
      true,
    );
    state.liveLaneNotice =
      laneType === "USER_NOTICE"
        ? "Affected-user notice marked as published from the current case card."
        : "Lane package submission recorded.";
    state.liveLaneNoticeTone = "teal";
    state.workspaceNotice =
      laneType === "USER_NOTICE"
        ? `Published user notice for ${getReportingWorkspaceState().card?.case.caseKey || caseId}.`
        : `Recorded submission for ${getReportingWorkspaceState().card?.case.caseKey || caseId}.`;
    state.workspaceNoticeTone = "green";
    render();
  } catch (error) {
    state.liveLaneNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to record the lane submission.";
    state.liveLaneNoticeTone = "rose";
    render();
  }
}

async function downloadReportArtifact(reportId: string, format: "json" | "docx") {
  const report = REPORT_RECORDS.find((item) => item.id === reportId) ?? null;
  const label = format === "docx" ? "Word package" : "JSON payload";
  setActionNotice(`Preparing ${label.toLowerCase()}...`, "navy");
  render();

  try {
    const payload = await serviceRequestFile(
      `/api/packages/${encodeURIComponent(reportId)}/export?format=${encodeURIComponent(format)}`,
    );
    triggerBlobDownload(
      payload.blob,
      payload.fileName || `${report?.reportId || reportId}.${format}`,
    );
    setActionNotice(
      `${label} downloaded for ${report?.reportId || reportId}.`,
      "green",
    );
    render();
  } catch (error) {
    setActionNotice(
      error instanceof Error && error.message
        ? error.message
        : `Unable to download the ${label.toLowerCase()}.`,
      "rose",
    );
    render();
  }
}

function buildReportSubmissionPayload(report: ReportRecord) {
  const platformReference = readWorkflowFieldValue("legal_submission_reference");
  const receiptId = readWorkflowFieldValue("legal_receipt_id");
  const receiptNote = readWorkflowFieldValue("legal_receipt_note");
  const owner = readCanonicalCraOwnerFieldValue(
    "legal_deadline_owner",
    report.owner || "Compliance Manager",
  );

  return {
    packageId: report.id,
    destination: report.authorityScope || "CRA Single Reporting Platform",
    submissionMode: "MANUAL_SRP" as const,
    submittedText: `${report.type} submitted manually through the CRA Single Reporting Platform for ${report.reportId || report.id}.`,
    platformReference: platformReference || undefined,
    receiptId: receiptId || undefined,
    owner,
    ownerUserId: owner,
    responseSummary: receiptNote || undefined,
    notes: buildManualSubmissionNotes(),
  };
}

async function submitReclassifyCase(caseId: string, caseType: string) {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  if (!platform.session) {
    state.workflowNotice = "Your CRA session is not ready yet.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = "Reclassifying case and generating report packages...";
  state.workflowNoticeTone = "navy";
  render();

  try {
    await serviceRequest<{ success: boolean; data: unknown }>(
      `/api/cases/${encodeURIComponent(caseId)}/qualification`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualificationState: "REPORTABLE",
          reportingPathType:
            caseType === "SEVERE_INCIDENT" ? "SEVERE_INCIDENT" : "AEV",
          rationale:
            readWorkflowFieldValue("psirt_rationale") ||
            "PSIRT promoted the case into a CRA reportable path.",
          evidenceBasis:
            readWorkflowFieldValue("psirt_evidence_note") ||
            readWorkflowFieldValue("psirt_timing_basis") ||
            "PSIRT evidence review supports CRA reporting.",
          awarenessLockedAt:
            normalizeWorkflowDateTimeToIso(
              readWorkflowFieldValue(
                "psirt_source_time",
                defaultWorkflowDateTimeLocalValue(),
              ),
            ) || undefined,
          psirtOwnerUserId: readCanonicalCraOwnerFieldValue("psirt_owner"),
          productOwnerUserId:
            readCanonicalCraOwnerFieldValue(
              "psirt_notice_owner",
              "Product Line Manager",
            ) || undefined,
          complianceOwnerUserId:
            readCanonicalCraOwnerFieldValue(
              "psirt_final_owner",
              "Compliance Manager",
            ) || undefined,
        }),
      },
    );

    invalidateLiveWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    invalidateReportingWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    await ensureLiveWorkspaceLoaded(platform.session);
    await ensureReportingWorkspaceLoaded(platform.session, {
      caseId,
      filter: state.reportingFilter as LiveReportingFilterKey,
      force: true,
    });

    state.workflowSubmissionState = "idle";
    state.workflowNotice = "Case reclassified. Report packages have been generated — select one to approve.";
    state.workflowNoticeTone = "green";
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to reclassify the case right now.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

async function submitPsirtReportabilityWorkflow() {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  const report = syncWorkflowReportSelection("psirt_reportability");
  if (!platform.session) {
    state.workflowNotice = "Your CRA session is not ready yet.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  if (!report || !isDownloadableReport(report)) {
    state.workflowNotice = "Open one case lane with a generated CRA report before PSIRT approval.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  const scopedObligations = getCurrentScopedObligations();
  const caseObligations = getSortedCaseObligations(report.caseId, scopedObligations);
  const laneAccess = buildCaseLaneAccessMap(caseObligations);
  const selectedLane = findObligationForReport(report, scopedObligations);
  if (!selectedLane || laneAccess.laneStates[selectedLane.id] !== "current") {
    state.workflowNotice =
      "This lane is not currently editable. Finish earlier report lanes in order first.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = `Approving ${report.type} for compliance filing...`;
  state.workflowNoticeTone = "navy";
  render();

  try {
    await serviceRequest<{ success: boolean }>(
      `/api/cases/${encodeURIComponent(report.caseId)}/lanes/${encodeURIComponent(mapReportToLaneType(report))}/approve`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildReportApprovalPayload(report)),
      },
    );

    invalidateLiveWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    invalidateReportingWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    await ensureLiveWorkspaceLoaded(platform.session);
    await ensureReportingWorkspaceLoaded(platform.session, {
      caseId: report.caseId,
      filter: state.reportingFilter as LiveReportingFilterKey,
      laneType: mapReportToLaneType(report),
      force: true,
    });

    state.workflowSubmissionState = "idle";
    clearWorkflowValidationState();
    state.reportingOpenedCaseId = report.caseId;
    syncSelectionToCaseLane(report.caseId);
    state.view = "reporting";
    state.workspaceNotice = `PSIRT approved ${report.reportId || report.id}. The case automatically moved to the next lane in sequence.`;
    state.workspaceNoticeTone = "green";
    closeWorkflow();
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to approve the report package right now.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

async function submitLegalFilingWorkflow() {
  if (state.workflowSubmissionState === "submitting") {
    return;
  }

  const platform = getPlatformSnapshot();
  const report = syncWorkflowReportSelection("legal_filing");
  if (!platform.session) {
    state.workflowNotice = "Your CRA session is not ready yet.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  if (!report) {
    state.workflowNotice = "Open one approved case lane before recording submission.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  if (!isReportApproved(report)) {
    state.workflowNotice = "PSIRT must review and approve this package before compliance can submit it.";
    state.workflowNoticeTone = "rose";
    render();
    return;
  }

  state.workflowSubmissionState = "submitting";
  state.workflowNotice = `Recording ${report.type} submission...`;
  state.workflowNoticeTone = "navy";
  render();

  try {
    await serviceRequest<{ success: boolean }>(
      `/api/cases/${encodeURIComponent(report.caseId)}/lanes/${encodeURIComponent(mapReportToLaneType(report))}/submit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildReportSubmissionPayload(report)),
      },
    );

    invalidateLiveWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    invalidateReportingWorkspace(
      platform.session.tenantAccess?.effectiveCompanyCode || platform.session.user.companyCode,
    );
    await ensureLiveWorkspaceLoaded(platform.session);
    await ensureReportingWorkspaceLoaded(platform.session, {
      caseId: report.caseId,
      filter: state.reportingFilter as LiveReportingFilterKey,
      laneType: mapReportToLaneType(report),
      force: true,
    });

    state.workflowSubmissionState = "idle";
    clearWorkflowValidationState();
    state.activeReportId = report.id;
    state.view = "reporting";
    state.workspaceNotice = `Recorded manual submission for ${report.reportId || report.id}.`;
    state.workspaceNoticeTone = "green";
    closeWorkflow();
    render();
  } catch (error) {
    state.workflowSubmissionState = "idle";
    state.workflowNotice =
      error instanceof Error && error.message
        ? error.message
        : "Unable to record the CRA submission.";
    state.workflowNoticeTone = "rose";
    render();
  }
}

async function submitWorkflow(workflow: WorkflowKey) {
  if (workflow === "pm_bom_upload" && isLiveWorkspaceMode()) {
    await submitBomUploadWorkflow();
    return;
  }

  if (workflow === "pm_onboard" && isLiveWorkspaceMode()) {
    await submitProductOnboardingWorkflow();
    return;
  }

  if (workflow === "pm_bom_upload") {
    state.workspaceNotice = "Saved BOM upload notes in this workspace.";
    state.workspaceNoticeTone = "green";
    completeWorkflow(workflow);
    return;
  }

  if (workflow === "psirt_triage" && isLiveWorkspaceMode()) {
    await submitSecurityIntakeWorkflow();
    return;
  }

  if (workflow === "psirt_reportability" && isLiveWorkspaceMode()) {
    await submitPsirtReportabilityWorkflow();
    return;
  }

  if (workflow === "legal_filing" && isLiveWorkspaceMode()) {
    await submitLegalFilingWorkflow();
    return;
  }

  if (workflow === "pm_followup") {
    state.workspaceNotice = "Saved product follow-up draft in this workspace.";
    state.workspaceNoticeTone = "green";
    completeWorkflow(workflow);
    return;
  }

  if (workflow === "pm_scan_review") {
    state.workspaceNotice = "Saved SBOM/HBOM scan review notes in this workspace.";
    state.workspaceNoticeTone = "green";
    completeWorkflow(workflow);
    return;
  }

  if (workflow === "pm_support_update") {
    state.workspaceNotice = "Saved lifecycle update notes in this workspace.";
    state.workspaceNoticeTone = "green";
    completeWorkflow(workflow);
    return;
  }

  completeWorkflow(workflow);
}

function bindEvents() {
  document.querySelectorAll<HTMLElement>("[data-sidebar-toggle]").forEach((element) => {
    element.addEventListener("click", () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-view]").forEach((element) => {
    element.addEventListener("click", () => {
      const nextView = normalizeTargetView(element.dataset.view);
      if (!nextView) {
        return;
      }

      state.view = nextView;
      closeWorkflow();
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-open]").forEach((element) => {
    element.addEventListener("click", () => {
      const workflow = normalizeWorkflowKey(element.dataset.workflowOpen);
      if (!workflow) {
        return;
      }

      if (workflow === "pm_bom_upload") {
        const uploadListId = String(element.dataset.bomUploadList || "").trim();
        if (uploadListId) {
          state.activeUploadListId = uploadListId;
          state.workflowFormValues.pm_bom_upload_list = uploadListId;
        }

        const bomKindRaw = String(element.dataset.bomKind || "").trim();
        if (bomKindRaw) {
          state.workflowFormValues.pm_bom_kind = normalizeBomDocumentKind(bomKindRaw);
          delete state.workflowFormValues.pm_bom_format;
        }

        clearBomUploadFileSelection();
      }

      openWorkflow(workflow);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-upload]").forEach((element) => {
    element.addEventListener("click", () => {
      const documentKind = normalizeBomDocumentKind(
        element.dataset.onboardBomUpload,
      );
      const fileInput = document.querySelector<HTMLInputElement>(
        `[data-onboard-bom-file-input="${documentKind}"]`,
      );
      if (!fileInput) {
        return;
      }
      fileInput.click();
    });
  });

  document
    .querySelectorAll<HTMLInputElement>("[data-onboard-bom-file-input]")
    .forEach((element) => {
      element.addEventListener("change", () => {
        const selectedFile = element.files?.[0] || null;
        if (!selectedFile) {
          return;
        }

        const documentKind = normalizeBomDocumentKind(
          element.dataset.onboardBomFileInput,
        );
        void uploadOnboardingBomQuick(documentKind, selectedFile, element);
      });
    });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-kind]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomKind);
      setOnboardingBomManagerKind(kind);
      const panel = getOnboardingBomLibraryPanel(kind);
      panel.status = panel.status === "error" ? "idle" : panel.status;
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement>("[data-onboard-bom-search]").forEach((element) => {
    element.addEventListener("input", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomSearch);
      const panel = getOnboardingBomLibraryPanel(kind);
      panel.search = normalizeOnboardingBomSearch(element.value);
      state.workflowFormValues[getOnboardingBomSearchFieldKey(kind)] = panel.search;
      panel.lastQueryKey = buildOnboardingBomLibraryQueryKey(kind, panel.search);
      panel.status = "loading";
      panel.detail = `Filtering ${kind} library...`;
      if (onboardingBomSearchTimers[kind] !== null) {
        window.clearTimeout(onboardingBomSearchTimers[kind] as number);
      }
      onboardingBomSearchTimers[kind] = window.setTimeout(() => {
        onboardingBomSearchTimers[kind] = null;
        void ensureOnboardingBomLibraryLoaded(kind, { force: true })
          .then(() => render())
          .catch(() => render());
      }, 240);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-refresh]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomRefresh);
      void ensureOnboardingBomLibraryLoaded(kind, { force: true })
        .then(() => render())
        .catch(() => render());
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-row]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomKind);
      const rowId = String(element.dataset.onboardBomRow || "").trim();
      if (!rowId) {
        return;
      }
      const panel = getOnboardingBomLibraryPanel(kind);
      panel.selectedDocumentId = rowId;
      setOnboardingBomManagerKind(kind);
      render();
    });
  });

  document.querySelectorAll<HTMLSelectElement>("[data-onboard-bom-link-product-select]").forEach((element) => {
    element.addEventListener("change", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomLinkProductSelect);
      const panel = getOnboardingBomLibraryPanel(kind);
      panel.linkProductReleaseId = String(element.value || "").trim();
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-use]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomUse);
      useOnboardingBomSelection(kind);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-link-product]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomLinkProduct);
      void linkOnboardingBomSelectionToProduct(kind);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-unlink-product]").forEach((element) => {
    element.addEventListener("click", () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomKind);
      const documentId = String(element.dataset.onboardBomDocumentId || "").trim();
      const productReleaseId = String(element.dataset.onboardBomUnlinkProduct || "").trim();
      if (!documentId || !productReleaseId) {
        return;
      }
      void unlinkOnboardingBomProduct(kind, documentId, productReleaseId);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-trigger]").forEach((element) => {
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomTrigger);
      const fileInput = document.querySelector<HTMLInputElement>(
        `[data-onboard-bom-manager-file-input="${kind}"]`,
      );
      fileInput?.click();
    });
  });

  document
    .querySelectorAll<HTMLInputElement>("[data-onboard-bom-manager-file-input]")
    .forEach((element) => {
      element.addEventListener("change", () => {
        const selectedFile = element.files?.[0] || null;
        if (!selectedFile) {
          return;
        }
        const kind = normalizeBomDocumentKind(
          element.dataset.onboardBomManagerFileInput,
        );
        setOnboardingBomManagerKind(kind);
        void uploadOnboardingBomQuick(kind, selectedFile, element);
      });
    });

  document.querySelectorAll<HTMLElement>("[data-onboard-bom-dropzone]").forEach((element) => {
    const getManagerInput = () => {
      const kind = normalizeBomDocumentKind(element.dataset.onboardBomDropzone);
      const input = document.querySelector<HTMLInputElement>(
        `[data-onboard-bom-manager-file-input="${kind}"]`,
      );
      return {
        kind,
        input,
      };
    };

    element.addEventListener("click", () => {
      const manager = getManagerInput();
      manager.input?.click();
    });

    element.addEventListener("dragenter", (event) => {
      event.preventDefault();
      element.classList.add("is-dragover");
    });

    element.addEventListener("dragover", (event) => {
      event.preventDefault();
      element.classList.add("is-dragover");
    });

    element.addEventListener("dragleave", (event) => {
      event.preventDefault();
      const nextTarget = event.relatedTarget;
      if (!(nextTarget instanceof Node) || !element.contains(nextTarget)) {
        element.classList.remove("is-dragover");
      }
    });

    element.addEventListener("drop", (event) => {
      event.preventDefault();
      element.classList.remove("is-dragover");
      const file = event.dataTransfer?.files?.[0] || null;
      if (!file) {
        return;
      }
      const manager = getManagerInput();
      if (!manager.input) {
        return;
      }
      setOnboardingBomManagerKind(manager.kind);
      void uploadOnboardingBomQuick(manager.kind, file, manager.input);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-close]").forEach((element) => {
    element.addEventListener("click", () => {
      closeWorkflow();
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-step]").forEach((element) => {
    element.addEventListener("click", () => {
      if (!state.activeWorkflowId) {
        return;
      }

      const index = Number(element.dataset.workflowStep);
      if (Number.isNaN(index)) {
        return;
      }

      const maxIndex = WORKFLOW_META[state.activeWorkflowId].steps.length - 1;
      if (index > state.workflowStepIndex) {
        if (!validateWorkflowStep(state.activeWorkflowId, state.workflowStepIndex)) {
          render();
          const firstFieldKey = Object.keys(state.workflowFieldErrors)[0];
          if (firstFieldKey) {
            focusWorkflowField(firstFieldKey);
          }
          return;
        }

        clearWorkflowValidationState();
        state.workflowNotice = "Use Next step to move forward in order. This keeps each required CRA check visible before approval.";
        state.workflowNoticeTone = "navy";
        state.workflowStepIndex = Math.min(maxIndex, state.workflowStepIndex + 1);
        render();
        return;
      }

      clearWorkflowValidationState();
      state.workflowStepIndex = Math.max(0, Math.min(index, maxIndex));
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-prev]").forEach((element) => {
    element.addEventListener("click", () => {
      if (!state.activeWorkflowId) {
        return;
      }

      clearWorkflowValidationState();
      state.workflowStepIndex = Math.max(0, state.workflowStepIndex - 1);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-next]").forEach((element) => {
    element.addEventListener("click", () => {
      if (!state.activeWorkflowId) {
        return;
      }

      if (!validateWorkflowStep(state.activeWorkflowId, state.workflowStepIndex)) {
        const firstFieldKey = Object.keys(state.workflowFieldErrors)[0];
        render();
        if (firstFieldKey) {
          focusWorkflowField(firstFieldKey);
        }
        return;
      }

      clearWorkflowValidationState();
      const maxIndex = WORKFLOW_META[state.activeWorkflowId].steps.length - 1;
      state.workflowStepIndex = Math.min(maxIndex, state.workflowStepIndex + 1);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-rail-toggle]").forEach((element) => {
    element.addEventListener("click", () => {
      const target = String(element.dataset.workflowRailToggle || "").trim();
      if (target === "sidebar") {
        state.workflowSidebarCollapsed = !state.workflowSidebarCollapsed;
        if (!state.workflowSidebarCollapsed) {
          state.workflowContextCollapsed = true;
        }
        render();
        return;
      }

      if (target === "context") {
        state.workflowContextCollapsed = !state.workflowContextCollapsed;
        if (!state.workflowContextCollapsed) {
          state.workflowSidebarCollapsed = true;
        }
        render();
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-complete]").forEach((element) => {
    element.addEventListener("click", () => {
      const workflow = normalizeWorkflowKey(element.dataset.workflowComplete);
      if (!workflow) {
        return;
      }

      if (!validateWorkflowStep(workflow, state.workflowStepIndex)) {
        const firstFieldKey = Object.keys(state.workflowFieldErrors)[0];
        render();
        if (firstFieldKey) {
          focusWorkflowField(firstFieldKey);
        }
        return;
      }

      void submitWorkflow(workflow).then(() => render());
    });
  });

  document.querySelectorAll<HTMLElement>("[data-reclassify-case]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.reclassifyCase;
      const caseType = element.dataset.reclassifyType;
      if (!caseId || !caseType) {
        return;
      }

      void submitReclassifyCase(caseId, caseType);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-field-key]").forEach((element) => {
    const persistValue = () => {
      const fieldKey = element.dataset.fieldKey;
      if (!fieldKey) {
        return;
      }

      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
      ) {
        if (element instanceof HTMLInputElement && element.type === "checkbox") {
          state.workflowFormValues[fieldKey] = element.checked ? "1" : "0";
          if (state.workflowFieldErrors[fieldKey]) {
            delete state.workflowFieldErrors[fieldKey];
            state.workflowStepErrorSummary = state.workflowStepErrorSummary.filter((item) => !item.startsWith(`${getWorkflowFieldLabel(fieldKey)}:`));
          }
          if (state.activeWorkflowId) {
            persistWorkflowDraft(state.activeWorkflowId);
            syncWorkflowDraftPreview();
          }
          return;
        }

        if (WORKFLOW_OWNER_FIELD_KEYS.includes(fieldKey)) {
          state.workflowFormValues[fieldKey] =
            findCraTeamMemberByValue(element.value, fieldKey)?.userEmail || "";
        } else {
          state.workflowFormValues[fieldKey] = element.value;
        }
        if (fieldKey === "psirt_case_id") {
          syncSelectionToCaseLane(element.value, state.activeObligationId);
          syncWorkflowReportSelection("psirt_reportability");
        }
        if (fieldKey === "psirt_report_package_id") {
          const report =
            REPORT_RECORDS.find((item) => item.id === element.value) || null;
          syncSelectionToReportLane(report);
        }
        if (fieldKey === "legal_report_package_id") {
          const report =
            REPORT_RECORDS.find((item) => item.id === element.value) || null;
          syncSelectionToReportLane(report, { requireApproved: true });
        }
        if (state.workflowFieldErrors[fieldKey]) {
          delete state.workflowFieldErrors[fieldKey];
          state.workflowStepErrorSummary = state.workflowStepErrorSummary.filter((item) => !item.startsWith(`${getWorkflowFieldLabel(fieldKey)}:`));
          if (!state.workflowStepErrorSummary.length && state.workflowNoticeTone === "rose") {
            state.workflowNotice = "";
            state.workflowNoticeTone = "navy";
          }
        }
        if (state.activeWorkflowId) {
          persistWorkflowDraft(state.activeWorkflowId);
          syncWorkflowDraftPreview();
        }
        if (WORKFLOW_REACTIVE_FIELD_KEYS.has(fieldKey)) {
          render();
        }
      }
    };

    element.addEventListener("input", persistValue);
    element.addEventListener("change", persistValue);
  });

  document.querySelectorAll<HTMLInputElement>("[data-bom-file-input]").forEach((element) => {
    element.addEventListener("change", () => {
      void syncBomUploadFileSelection(element);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-release-notes-open]").forEach((element) => {
    element.addEventListener("click", () => {
      state.releaseNotesOpen = true;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-release-notes-close]").forEach((element) => {
    element.addEventListener("click", () => {
      state.releaseNotesOpen = false;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-panel-toggle]").forEach((element) => {
    element.addEventListener("click", () => {
      const panelKey = element.dataset.panelToggle as CollapsiblePanelKey | undefined;
      if (!panelKey) {
        return;
      }

      state.collapsedPanels[panelKey] = !state.collapsedPanels[panelKey];
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-reporting-reload]").forEach((element) => {
    element.addEventListener("click", () => {
      const platform = getPlatformSnapshot();
      invalidateReportingWorkspace(
        platform.session?.tenantAccess?.effectiveCompanyCode ||
          platform.session?.user.companyCode,
      );
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workspace-notice-dismiss]").forEach((element) => {
    element.addEventListener("click", () => {
      state.workspaceNotice = "";
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-product]").forEach((element) => {
    element.addEventListener("click", () => {
      const productId = element.dataset.product;
      if (!productId) {
        return;
      }

      state.activeProductId = productId;
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-case]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.case;
      if (!caseId) {
        return;
      }

      syncSelectionToCaseLane(
        caseId,
        element.dataset.casePrimaryObligation || "",
      );
      state.reportingOpenedCaseId = caseId;
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
      focusReportingCaseWorkspace();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-case]").forEach((element) => {
    const activate = () => {
      const caseId = element.dataset.liveCase;
      if (!caseId) {
        return;
      }

      state.reportingOpenedCaseId = caseId;
      state.reportingOpenedLaneType = "";
      state.activeWorkflowId = "";
      render();
      focusReportingCaseWorkspace();
    };

    element.addEventListener("click", activate);
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.liveCase;
      const laneType = element.dataset.liveLane;
      if (!caseId || !laneType) {
        return;
      }

      state.reportingOpenedCaseId = caseId;
      state.reportingOpenedLaneType = laneType;
      state.activeWorkflowId = "";
      render();
      focusReportingCaseWorkspace();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane-field]").forEach((element) => {
    const persistValue = () => {
      const fieldKey = String(element.dataset.liveLaneField || "").trim();
      if (!fieldKey) {
        return;
      }

      if (element instanceof HTMLTextAreaElement) {
        state.liveLaneDraftValues[fieldKey] = element.value;
      } else if (element instanceof HTMLSelectElement) {
        const ownerFieldKey = String(element.dataset.liveOwnerFieldKey || "").trim();
        state.liveLaneDraftValues[fieldKey] = ownerFieldKey
          ? findCraTeamMemberByValue(element.value, ownerFieldKey)?.userEmail || ""
          : element.value;
      } else if (element instanceof HTMLInputElement) {
        state.liveLaneDraftValues[fieldKey] = element.value;
      }

      state.liveLaneDraftDirty = true;
      if (state.liveLaneNoticeTone === "rose") {
        state.liveLaneNotice = "";
        state.liveLaneNoticeTone = "navy";
      }
    };

    element.addEventListener("input", persistValue);
    element.addEventListener("change", persistValue);
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane-save]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.liveLaneSave;
      const laneType = element.dataset.liveLaneType;
      if (!caseId || !laneType) {
        return;
      }

      void saveLiveLaneDraft(caseId, laneType);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane-generate]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.liveLaneGenerate;
      const laneType = element.dataset.liveLaneType;
      if (!caseId || !laneType) {
        return;
      }

      void generateLiveLanePackage(caseId, laneType);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane-approve]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.liveLaneApprove;
      const laneType = element.dataset.liveLaneType;
      const packageId = element.dataset.livePackageId;
      if (!caseId || !laneType || !packageId) {
        return;
      }

      void approveLiveLanePackage(caseId, laneType, packageId);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-live-lane-submit]").forEach((element) => {
    element.addEventListener("click", () => {
      const caseId = element.dataset.liveLaneSubmit;
      const laneType = element.dataset.liveLaneType;
      const packageId = element.dataset.livePackageId;
      if (!caseId || !laneType || !packageId) {
        return;
      }

      void submitLiveLanePackage(caseId, laneType, packageId);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-obligation]").forEach((element) => {
    element.addEventListener("click", () => {
      const obligationId = element.dataset.obligation;
      if (!obligationId) {
        return;
      }

      const obligation = getCurrentScopedObligations().find((item) => item.id === obligationId);
      if (!obligation) {
        return;
      }

      state.activeCaseId = obligation.caseId;
      state.activeObligationId = obligation.id;
      state.activeReportId = resolveLaneReport(obligation)?.id ?? "";
      state.reportingOpenedCaseId = obligation.caseId;
      state.view = "reporting";
      render();
      focusReportingCaseWorkspace();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-report]").forEach((element) => {
    element.addEventListener("click", () => {
      const reportId = element.dataset.report;
      if (!reportId) {
        return;
      }

      const report = REPORT_RECORDS.find((item) => item.id === reportId);
      if (!report) {
        return;
      }

      syncSelectionToReportLane(report);
      state.reportingOpenedCaseId = report.caseId;
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
      focusReportingCaseWorkspace();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-report-export]").forEach((element) => {
    element.addEventListener("click", () => {
      const reportId = element.dataset.reportExport;
      const format = element.dataset.reportExportFormat;
      if (!reportId || (format !== "json" && format !== "docx")) {
        return;
      }

      void downloadReportArtifact(reportId, format);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-baseline]").forEach((element) => {
    element.addEventListener("click", () => {
      const baselineId = element.dataset.baseline;
      if (!baselineId) {
        return;
      }

      state.activeBaselineId = baselineId;
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-upload-list]").forEach((element) => {
    element.addEventListener("click", () => {
      const uploadListId = element.dataset.uploadList;
      if (!uploadListId) {
        return;
      }

      state.activeUploadListId = uploadListId;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-download-log]").forEach((element) => {
    element.addEventListener("click", () => {
      const productId = element.dataset.product;
      const format = element.dataset.downloadLog;
      if (!productId || (format !== "csv" && format !== "excel")) {
        return;
      }

      downloadProductMaintenanceLog(productId, format);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-product-filter]").forEach((element) => {
    element.addEventListener("click", () => {
      const filter = element.dataset.productFilter as ProductFilterKey | undefined;
      if (!filter) {
        return;
      }

      state.productFilter = filter;
      const filtered = filterProducts(
        state.productQuery,
        buildProductPortfolio(getRoleScopedProducts(state.role, state.productLine))
      );
      if (filtered.length && !filtered.some((item) => item.id === state.activeProductId)) {
        state.activeProductId = filtered[0].id;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-reporting-filter]").forEach((element) => {
    element.addEventListener("click", () => {
      const filter = element.dataset.reportingFilter as ReportingFilterKey | undefined;
      if (!filter) {
        return;
      }

      state.reportingFilter = filter;
      state.reportingOpenedLaneType = "";
      if (isLiveWorkspaceMode() && state.view === "reporting") {
        render();
        return;
      }
      const filtered = getCurrentScopedObligations().filter((item) =>
        matchesReportingFilter(item, filter),
      );
      const nextCaseId =
        Array.from(new Set(filtered.map((item) => item.caseId)))[0] || "";
      if (nextCaseId) {
        syncSelectionToCaseLane(nextCaseId);
      }
      render();
    });
  });

  const search = document.querySelector<HTMLInputElement>("#productSearch");
  if (search) {
    search.addEventListener("input", () => {
      state.productQuery = search.value;
      const filtered = filterProducts(
        state.productQuery,
        buildProductPortfolio(getRoleScopedProducts(state.role, state.productLine))
      );
      if (filtered.length && !filtered.some((item) => item.id === state.activeProductId)) {
        state.activeProductId = filtered[0].id;
      }
      render();
    });
  }
}

function filterProducts(query: string, portfolio: ProductPortfolioRecord[]) {
  const normalized = query.trim().toLowerCase();
  return portfolio
    .filter((item) => {
      const matchesQuery =
        !normalized ||
        `${item.product.model} ${item.product.family} ${item.product.release} ${item.product.variant} ${item.product.owner}`
          .toLowerCase()
          .includes(normalized);

      if (!matchesQuery) {
        return false;
      }

      switch (state.productFilter) {
        case "critical":
          return item.openCriticalCount > 0 || item.openHighCount > 0;
        case "reportable":
          return item.reportingState.startsWith("Open CRA") || item.reportingState.includes("assessment");
        case "missing_sbom":
          return item.sbomStatus.startsWith("Missing");
        case "missing_hbom":
          return item.hbomStatus.startsWith("Missing");
        case "evidence":
          return item.evidenceState !== "Audit-ready";
        case "lifecycle":
          return item.product.supportStatus !== "Active support";
        case "all":
        default:
          return true;
      }
    })
    .map((item) => item.product);
}

function normalizeTargetView(value: string | undefined): ViewKey | undefined {
  switch (value) {
    case "command":
      return "today";
    case "registry":
      return "products";
    case "cases":
      return "reporting";
    case "template":
      return "reporting";
    case "uploads":
    case "baselines":
      return "bom";
    case "evidence":
      return "audit";
    case "today":
    case "products":
    case "reporting":
    case "bom":
    case "audit":
    case "lifecycle":
      return value;
    default:
      return undefined;
  }
}

function getCompactNavLabel(view: ViewKey) {
  switch (view) {
    case "today":
      return "TD";
    case "products":
      return "PR";
    case "reporting":
      return "RP";
    case "bom":
      return "BM";
    case "audit":
      return "AU";
    case "lifecycle":
      return "LC";
    default:
      return "--";
  }
}

function severityTone(severity: CaseRecord["severity"]): Tone {
  if (severity === "Critical") {
    return "rose";
  }

  if (severity === "High") {
    return "amber";
  }

  return "navy";
}

function navHelpText(view: ViewKey) {
  switch (view) {
    case "today":
      return "Open Today to start from the urgent work queue, exposed products, BOM blockers, and lifecycle items that need action first.";
    case "products":
      return "Open Products to manage the full portfolio with filters for lifecycle, BOM health, reporting exposure, and evidence readiness.";
    case "reporting":
      return "Open Reporting Obligations to manage 24h, 72h, final, and affected-user obligations with due time, owner, blocker, and submission state visible.";
    case "bom":
      return "Open BOM Operations to upload, replace, normalize, publish, and review SBOM/HBOM coverage across the portfolio.";
    case "audit":
      return "Open Audit Readiness to review retained receipts, maintenance proof, evidence gaps, and export posture before inspection.";
    case "lifecycle":
      return "Open Lifecycle to review support-period duty, long-tail maintenance, retirement checkpoints, and BOM obligations by product state.";
    default:
      return "";
  }
}

function statusTone(value: string): Tone {
  const normalized = value.toLowerCase();

  if (
    normalized.includes("critical") ||
    normalized.includes("action required") ||
    normalized.includes("due") ||
    normalized.includes("drafting") ||
    normalized.includes("open") ||
    normalized.includes("blocked")
  ) {
    return "rose";
  }

  if (
    normalized.includes("active") ||
    normalized.includes("review") ||
    normalized.includes("awaiting") ||
    normalized.includes("assessment") ||
    normalized.includes("queued") ||
    normalized.includes("pending") ||
    normalized.includes("approval") ||
    normalized.includes("draft")
  ) {
    return "amber";
  }

  if (
    normalized.includes("ready") ||
    normalized.includes("healthy") ||
    normalized.includes("complete") ||
    normalized.includes("done") ||
    normalized.includes("sent") ||
    normalized.includes("submitted") ||
    normalized.includes("acknowledged") ||
    normalized.includes("published") ||
    normalized.includes("normalized")
  ) {
    return "green";
  }

  if (normalized.includes("baseline") || normalized.includes("linked")) {
    return "teal";
  }

  return "navy";
}

function escapeHtml(value: string | number | boolean | null | undefined) {
  const normalized = String(value ?? "");

  return normalized
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getProductMaintenanceWindow(product: ProductRecord): MaintenanceWindowEntry[] {
  const sorted = [...product.maintenanceLogs].sort((left, right) => right.at.localeCompare(left.at));
  const latestDate = sorted[0]?.at.slice(0, 10) ?? formatDate(new Date());
  const days = getLastSevenDates(latestDate);

  return days.flatMap((day) => {
    const dayEntries = sorted
      .filter((item) => item.at.startsWith(day))
      .map((item) => ({
        at: item.at,
        title: item.title,
        detail: item.detail,
        owner: item.owner,
        logType: item.logType,
        tone: item.tone
      }));

    if (dayEntries.length) {
      return dayEntries;
    }

    return [
      {
        at: `${day} 18:00`,
        title: "No new maintenance update recorded",
        detail: "The seven-day journal still retains this date to show that no product-specific vulnerability maintenance change was logged.",
        owner: "System journal",
        logType: "Daily summary",
        tone: "navy" as const
      }
    ];
  });
}

function getLastSevenDates(anchorDate: string) {
  const anchor = new Date(`${anchorDate}T12:00:00`);
  const dates: string[] = [];

  for (let index = 0; index < 7; index += 1) {
    const current = new Date(anchor);
    current.setDate(anchor.getDate() - index);
    dates.push(formatDate(current));
  }

  return dates;
}

function formatDate(value: Date) {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function downloadProductMaintenanceLog(productId: string, format: "csv" | "excel") {
  const product = PRODUCT_RECORDS.find((item) => item.id === productId);
  if (!product) {
    return;
  }

  const rows = [
    ["Product ID", "Model", "Release", "Timestamp", "Log Type", "Title", "Detail", "Owner"],
    ...getProductMaintenanceWindow(product).map((item) => [
      product.id,
      product.model,
      product.release,
      item.at,
      item.logType,
      item.title,
      item.detail,
      item.owner
    ])
  ];

  if (format === "csv") {
    const content = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
    triggerDownload(content, `${product.model}_${product.release}_maintenance_log_7d.csv`, "text/csv;charset=utf-8");
    return;
  }

  const content = rows.map((row) => row.map((cell) => cell.replaceAll("\t", " ").replaceAll("\n", " ")).join("\t")).join("\r\n");
  triggerDownload(content, `${product.model}_${product.release}_maintenance_log_7d.xls`, "application/vnd.ms-excel;charset=utf-8");
}

function escapeCsvCell(value: string) {
  const escaped = value.replaceAll('"', '""');
  return `"${escaped}"`;
}

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, fileName);
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
