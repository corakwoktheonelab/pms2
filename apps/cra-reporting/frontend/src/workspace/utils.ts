import { PRODUCT_RECORDS } from "../data";
import { getPlatformSnapshot, type ServiceSessionCraTeamMember } from "../platform";
import type {
  CaseRecord,
  ProductRecord,
  ReportRecord,
  Tone,
  ViewKey,
} from "../types";
import type {
  MaintenanceWindowEntry,
  ReportingFilterKey,
  ReportingObligation,
} from "./types";

function parseDateTimeInput(value: string | null | undefined) {
  const normalized = String(value || "").trim();
  if (!normalized) {
    return null;
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function formatDateTimeLocalInput(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getAutoReviewWindowHours(severity: string, caseType: string) {
  const normalizedCaseType = normalizeCraValue(caseType);
  const normalizedSeverity = normalizeCraValue(severity);

  if (
    normalizedCaseType.includes("actively exploited") ||
    normalizedCaseType.includes("severe incident") ||
    normalizedSeverity === "critical"
  ) {
    return 24;
  }

  if (normalizedSeverity === "high") {
    return 72;
  }

  return 7 * 24;
}

export function computeAutoNextReviewDueInput(
  receivedAtInput: string | null | undefined,
  severity: string,
  caseType: string,
) {
  const base = parseDateTimeInput(receivedAtInput) || new Date();
  const next = new Date(
    base.getTime() + getAutoReviewWindowHours(severity, caseType) * 60 * 60 * 1000,
  );
  return formatDateTimeLocalInput(next);
}

export function describeAutoNextReviewDue(
  severity: string,
  caseType: string,
) {
  if (!normalizeCraValue(severity) && !normalizeCraValue(caseType)) {
    return "System assigned after you confirm severity and case classification. The due time updates automatically.";
  }

  const hours = getAutoReviewWindowHours(severity, caseType);
  if (hours === 24) {
    return "System assigned to 24 hours after intake because the case is reportable or critical.";
  }

  if (hours === 72) {
    return "System assigned to 72 hours after intake for a high-severity review cycle.";
  }

  return "System assigned to 7 days after intake for medium-severity follow-up.";
}

export function parseReadinessPercent(value: string) {
  const match = value.match(/(\d{1,3})%/);
  return match ? Number.parseInt(match[1], 10) : 0;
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

function getCraRoleLabel(role: ServiceSessionCraTeamMember["craRole"]) {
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

function matchesRoleAlias(
  input: string,
  role: ServiceSessionCraTeamMember["craRole"],
) {
  const normalized = normalizeCraValue(input);
  return [
    normalizeCraValue(role),
    normalizeCraValue(role).replace(/_/g, " "),
    normalizeCraValue(getCraRoleLabel(role)),
  ].includes(normalized);
}

function findCraTeamMember(value: string | null | undefined) {
  const normalized = normalizeCraValue(value);
  if (!normalized) {
    return null;
  }

  const members = (getPlatformSnapshot().session?.craTeamMembers || []).filter(
    (item) => normalizeCraValue(item.status) === "active",
  );
  const emailToken = extractEmailToken(normalized) || normalized;

  return (
    members.find((item) => normalizeCraValue(item.userEmail) === emailToken) ||
    members.find((item) => normalizeCraValue(item.displayName) === normalized) ||
    members.find((item) => matchesRoleAlias(normalized, item.craRole)) ||
    null
  );
}

export function formatOwnerDisplay(value: string | null | undefined) {
  const member = findCraTeamMember(value);
  if (!member) {
    return String(value || "");
  }

  const display = String(member.displayName || "").trim() || member.userEmail;
  return `${display} / ${getCraRoleLabel(member.craRole)}`;
}

export function formatDisplayValueByLabel(label: string, value: string) {
  const normalizedLabel = normalizeCraValue(label);
  if (
    normalizedLabel.includes("owner") ||
    normalizedLabel.includes("approved by")
  ) {
    return formatOwnerDisplay(value);
  }

  return value;
}

export function getLifecycleReviewDue(status: string) {
  if (status === "Legacy + long tail support") {
    return "Long-tail review due now";
  }

  if (status === "Controlled rollout") {
    return "Rollout checkpoint due this week";
  }

  return "Support review due this month";
}

export function getLifecycleDuty(status: string) {
  if (status === "Legacy + long tail support") {
    return "Retain evidence, keep BOM usable, review retirement messaging";
  }

  if (status === "Controlled rollout") {
    return "Confirm rollout proof, keep BOM current, prepare security update evidence";
  }

  return "Maintain BOMs, monitor vulnerabilities, ship security updates during support";
}

export function humanizeWorkflowState(state: "done" | "active" | "pending" | "not_needed") {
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

export function getObligationBlocker(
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

  if (type === "Final Report" && state === "pending") {
    return "Clock starts when a corrective or mitigating measure is available";
  }

  if (type === "Affected User Notice") {
    return caseRecord.userNotification.detail;
  }

  return caseRecord.nextAction;
}

export function formatObligationDestination(scope: string) {
  if (scope.toLowerCase().includes("cra srp")) {
    return "CRA single reporting platform -> coordinating CSIRT + ENISA";
  }

  return scope;
}

export function parseDueTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) {
    return null;
  }

  const parsed = new Date(value.replace(" ", "T")).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export function isDueWithinHours(dueTime: number | null, hours: number) {
  if (dueTime === null) {
    return false;
  }

  const now = Date.now();
  return dueTime >= now && dueTime - now <= hours * 60 * 60 * 1000;
}

export function isObligationBlocked(item: ReportingObligation) {
  const text = `${item.status} ${item.readiness} ${item.blocker}`.toLowerCase();
  return text.includes("blocked") || text.includes("awaiting") || text.includes("review") || text.includes("pending");
}

export function matchesReportingFilter(item: ReportingObligation, filter: ReportingFilterKey) {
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

export function normalizeTargetView(value: string | undefined): ViewKey | undefined {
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

export function getCompactNavLabel(view: ViewKey) {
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

export function severityTone(severity: CaseRecord["severity"]): Tone {
  if (severity === "Critical") {
    return "rose";
  }

  if (severity === "High") {
    return "amber";
  }

  return "navy";
}

export function navHelpText(view: ViewKey) {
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

export function statusTone(value: string): Tone {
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

export function escapeHtml(value: string | number | boolean | null | undefined) {
  const normalized = String(value ?? "");

  return normalized
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getProductMaintenanceWindow(product: ProductRecord): MaintenanceWindowEntry[] {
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

export function getLastSevenDates(anchorDate: string) {
  const anchor = new Date(`${anchorDate}T12:00:00`);
  const dates: string[] = [];

  for (let index = 0; index < 7; index += 1) {
    const current = new Date(anchor);
    current.setDate(anchor.getDate() - index);
    dates.push(formatDate(current));
  }

  return dates;
}

export function formatDate(value: Date) {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function downloadProductMaintenanceLog(productId: string, format: "csv" | "excel") {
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

export function escapeCsvCell(value: string) {
  const escaped = value.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
