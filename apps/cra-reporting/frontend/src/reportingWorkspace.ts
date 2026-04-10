import { serviceRequest, type ServiceSessionContext } from "./platform";

export type LiveReportingFilterKey =
  | "all"
  | "blocked"
  | "due_24h"
  | "due_72h"
  | "user_notice";

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

export type LiveReportingQueueRow = {
  caseId: string;
  caseKey: string;
  vulnerabilityId: string | null;
  caseTitle: string;
  pathType: "AEV" | "SEVERE_INCIDENT" | "NONE";
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  productSummary: string;
  currentStep: string;
  nextDeadlineAt: string | null;
  currentOwner: string | null;
  statusLabel: string;
  badges: string[];
  openBlockerCount: number;
};

export type LiveReportingQueuePayload = {
  rows: LiveReportingQueueRow[];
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

export type LiveReportingCaseCard = {
  case: {
    caseId: string;
    caseKey: string;
    vulnerabilityId: string | null;
    caseTitle: string;
    caseSummary: string;
    pathType: "AEV" | "SEVERE_INCIDENT" | "NONE";
    qualificationState: "ASSESSMENT" | "REPORTABLE";
    severity: "CRITICAL" | "HIGH" | "MEDIUM";
    fixAvailableAt?: string | null;
    currentOwner: string | null;
    productSummary: string;
    nextDeadlineAt: string | null;
    statusLabel: string;
  };
  qualification?: {
    intakeSourceType?: string | null;
    intakeReceivedAt?: string | null;
    awarenessAt?: string | null;
    awarenessLockedAt?: string | null;
    rationale?: string | null;
    evidenceBasis?: string | null;
  };
  scoreCard?: {
    pathType: "AEV" | "SEVERE_INCIDENT" | "NONE";
    qualificationState: "ASSESSMENT" | "REPORTABLE";
    currentStep: string;
    currentOwner: string | null;
    nextDeadlineAt: string | null;
    nextDeadlineRule: string | null;
    blockers: string[];
    availablePackages: Array<{
      packageId: string;
      laneType: string;
      reportId: string | null;
      status: string;
      revision: number | null;
    }>;
    openBlockerCount: number;
  };
  rail?: {
    lanes: Array<{
      laneType: string;
      label: string;
      state: "READY" | "CURRENT" | "LOCKED" | "READ_ONLY";
      dueAt: string | null;
      owner: string | null;
      packageId: string | null;
      packageStatus: string | null;
    }>;
  };
  selectedLane?: {
    laneType: string;
    label: string;
    editable: boolean;
    draft: Record<string, unknown>;
    packageId: string | null;
    packageRevision: number | null;
    packageStatus: string | null;
    dueAt: string | null;
    requiredFields: Array<{
      label: string;
      required: boolean;
    }>;
  } | null;
  packagePanel?: {
    packageId: string;
    packageRevision: number | null;
    laneType: string;
    label: string;
    reportId: string | null;
    status: string;
    packageReadiness: string | null;
    approvedAt: string | null;
    submittedAt: string | null;
    owner: string | null;
    downloads: {
      jsonReady: boolean;
      wordReady: boolean;
    };
  } | null;
  userNotice?: {
    state: string;
    owner: string | null;
    detail: string;
    packageId: string | null;
    packageStatus: string | null;
  } | null;
  receiptSummary?: {
    status: string;
    submittedAt: string | null;
    receiptId: string | null;
    platformReference: string | null;
    destination: string | null;
  } | null;
  helpContext?: {
    title: string;
    color: string;
    summary: string;
  };
};

export type LiveReportingLaneDetail = {
  lane: {
    laneType: string;
    label: string;
    pathType: "AEV" | "SEVERE_INCIDENT" | "NONE";
    state: string;
    editableNow: boolean;
    dueAt: string | null;
    dueText: string | null;
    owner: string | null;
    currentPackageId: string | null;
  };
  requiredFields: Array<{
    label: string;
    required: boolean;
  }>;
  draft: Record<string, unknown>;
  package: {
    packageId: string;
    packageRevision: number | null;
    reportId: string | null;
    status: string;
    packageReadiness: string | null;
    downloads: {
      jsonReady: boolean;
      wordReady: boolean;
    };
  } | null;
  validation: {
    valid: boolean;
    blockingMessages: string[];
  };
};

type LiveReportingStatus = "idle" | "loading" | "ready" | "error";

type LiveReportingWorkspaceState = {
  companyCode: string;
  detail: string;
  filter: LiveReportingFilterKey;
  lane: LiveReportingLaneDetail | null;
  promise: Promise<void> | null;
  queue: LiveReportingQueuePayload | null;
  selectedCaseId: string;
  selectedLaneType: string;
  status: LiveReportingStatus;
  card: LiveReportingCaseCard | null;
};

const reportingWorkspaceState: LiveReportingWorkspaceState = {
  companyCode: "",
  detail: "",
  filter: "all",
  lane: null,
  promise: null,
  queue: null,
  selectedCaseId: "",
  selectedLaneType: "",
  status: "idle",
  card: null,
};

export function getReportingWorkspaceState() {
  return {
    ...reportingWorkspaceState,
  };
}

export function invalidateReportingWorkspace(companyCode?: string) {
  const normalized = String(companyCode || "").trim().toUpperCase();
  if (normalized && normalized !== reportingWorkspaceState.companyCode) {
    return;
  }

  reportingWorkspaceState.companyCode = normalized;
  reportingWorkspaceState.detail = "";
  reportingWorkspaceState.filter = "all";
  reportingWorkspaceState.lane = null;
  reportingWorkspaceState.promise = null;
  reportingWorkspaceState.queue = null;
  reportingWorkspaceState.selectedCaseId = "";
  reportingWorkspaceState.selectedLaneType = "";
  reportingWorkspaceState.status = "idle";
  reportingWorkspaceState.card = null;
}

export async function ensureReportingWorkspaceLoaded(
  session: ServiceSessionContext,
  options: {
    caseId?: string;
    filter?: LiveReportingFilterKey;
    force?: boolean;
    laneType?: string;
  } = {},
) {
  const companyCode = resolveWorkspaceCompanyCode(session);
  if (!companyCode) {
    throw new Error("CRA reporting workspace tenant scope is missing.");
  }

  const filter = options.filter || reportingWorkspaceState.filter || "all";
  const selectedCaseId = String(
    options.caseId || reportingWorkspaceState.selectedCaseId || "",
  ).trim();
  const selectedLaneType = normalizeLaneType(
    options.laneType || reportingWorkspaceState.selectedLaneType || "",
  );

  if (
    !options.force &&
    reportingWorkspaceState.status === "ready" &&
    reportingWorkspaceState.companyCode === companyCode &&
    reportingWorkspaceState.filter === filter &&
    reportingWorkspaceState.selectedCaseId === selectedCaseId &&
    reportingWorkspaceState.selectedLaneType === selectedLaneType
  ) {
    return;
  }

  if (reportingWorkspaceState.promise) {
    return reportingWorkspaceState.promise;
  }

  reportingWorkspaceState.companyCode = companyCode;
  reportingWorkspaceState.filter = filter;
  reportingWorkspaceState.status = "loading";
  reportingWorkspaceState.detail = `Loading ${companyCode} reporting cases...`;

  reportingWorkspaceState.promise = (async () => {
    const queuePayload = await serviceRequest<ApiResponse<LiveReportingQueuePayload>>(
      "/api/cases/queue",
    );
    const baseRows = queuePayload?.data?.rows || [];
    const filteredRows = filterQueueRows(baseRows, filter);
    const effectiveCaseId =
      (selectedCaseId &&
      filteredRows.some((item) => item.caseId === selectedCaseId)
        ? selectedCaseId
        : filteredRows[0]?.caseId) || "";

    let card: LiveReportingCaseCard | null = null;
    let lane: LiveReportingLaneDetail | null = null;
    let effectiveLaneType = selectedLaneType;

    if (effectiveCaseId) {
      const cardPayload = await serviceRequest<ApiResponse<LiveReportingCaseCard>>(
        `/api/cases/${encodeURIComponent(effectiveCaseId)}/card`,
      );
      card = cardPayload?.data || null;
      const caseRail = card?.rail?.lanes || [];
      effectiveLaneType =
        normalizeLaneType(effectiveLaneType) ||
        normalizeLaneType(card?.selectedLane?.laneType || "") ||
        normalizeLaneType(
          caseRail.find((item) => item.state === "CURRENT")?.laneType || "",
        ) ||
        normalizeLaneType(
          caseRail.find((item) => item.state === "READY")?.laneType || "",
        ) ||
        normalizeLaneType(caseRail[0]?.laneType || "");

      if (effectiveLaneType) {
        const lanePayload = await serviceRequest<ApiResponse<LiveReportingLaneDetail>>(
          `/api/cases/${encodeURIComponent(effectiveCaseId)}/lanes/${encodeURIComponent(effectiveLaneType)}`,
        );
        lane = lanePayload?.data || null;
      }
    }

    reportingWorkspaceState.queue = {
      rows: filteredRows,
      totals: buildFilterTotals(baseRows),
    };
    reportingWorkspaceState.card = card;
    reportingWorkspaceState.lane = lane;
    reportingWorkspaceState.selectedCaseId = effectiveCaseId;
    reportingWorkspaceState.selectedLaneType = effectiveLaneType;
    reportingWorkspaceState.detail = "";
    reportingWorkspaceState.status = "ready";
  })()
    .catch((error) => {
      reportingWorkspaceState.status = "error";
      reportingWorkspaceState.detail =
        error instanceof Error && error.message
          ? error.message
          : "Unable to load the reporting case workspace.";
      throw error;
    })
    .finally(() => {
      reportingWorkspaceState.promise = null;
    });

  return reportingWorkspaceState.promise;
}

function buildFilterTotals(rows: LiveReportingQueueRow[]) {
  return {
    all: rows.length,
    blocked: rows.filter((item) => item.openBlockerCount > 0).length,
    due24h: rows.filter((item) => isDueWithinHours(item.nextDeadlineAt, 24)).length,
    due72h: rows.filter((item) =>
      String(item.currentStep || "").toLowerCase().includes("72"),
    ).length,
    userNoticeOpen: rows.filter((item) =>
      item.badges.some((badge) => badge.toLowerCase().includes("user notice")),
    ).length,
  };
}

function filterQueueRows(
  rows: LiveReportingQueueRow[],
  filter: LiveReportingFilterKey,
) {
  switch (filter) {
    case "blocked":
      return rows.filter((item) => item.openBlockerCount > 0);
    case "due_24h":
      return rows.filter((item) => isDueWithinHours(item.nextDeadlineAt, 24));
    case "due_72h":
      return rows.filter((item) =>
        String(item.currentStep || "").toLowerCase().includes("72"),
      );
    case "user_notice":
      return rows.filter((item) =>
        item.badges.some((badge) => badge.toLowerCase().includes("user notice")),
      );
    case "all":
    default:
      return rows;
  }
}

function isDueWithinHours(value: string | null | undefined, hours: number) {
  const parsed = Date.parse(String(value || ""));
  if (Number.isNaN(parsed)) {
    return false;
  }

  return parsed - Date.now() <= hours * 60 * 60 * 1000;
}

function normalizeLaneType(value: string) {
  const normalized = String(value || "").trim().toUpperCase();
  if (
    normalized === "EARLY_WARNING_24H" ||
    normalized === "NOTIFICATION_72H" ||
    normalized === "FINAL_REPORT" ||
    normalized === "USER_NOTICE"
  ) {
    return normalized;
  }
  return "";
}

function resolveWorkspaceCompanyCode(session: ServiceSessionContext) {
  return (
    String(session.tenantAccess?.effectiveCompanyCode || "").trim().toUpperCase() ||
    String(session.user.companyCode || "").trim().toUpperCase()
  );
}
