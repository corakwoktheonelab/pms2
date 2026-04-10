import {
  BASELINE_RECORDS,
  CASE_RECORDS,
  SCAN_EXCEPTIONS,
  SUBMISSION_LOGS,
  UPLOAD_JOBS,
} from "../data";
import type { ViewKey } from "../types";
import type {
  ProductPortfolioRecord,
  ReportingObligation,
  RoleKey,
} from "./types";
import {
  renderChip,
  renderKeyValueRow,
  renderRoleActionStrip,
  renderSectionHeading,
  renderTitleAttr,
} from "./helpers";
import {
  escapeHtml,
  isDueWithinHours,
  isObligationBlocked,
  severityTone,
  statusTone,
} from "./utils";
import {
  buildPsirtAlertQueue,
  buildPsirtScanCoverage,
  compareObligations,
} from "./derived";

export function getSummaryCards(view: ViewKey, role: RoleKey, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const openObligations = obligations.filter((item) => item.isOpen);
  const dueWithin24h = openObligations.filter((item) => isDueWithinHours(item.dueTime, 24)).length;
  const blockedObligations = openObligations.filter((item) => isObligationBlocked(item)).length;
  const missingBom = portfolio.filter((item) => item.sbomStatus.startsWith("Missing") || item.hbomStatus.startsWith("Missing")).length;
  const lifecycleDue = portfolio.filter((item) => item.lifecycleReviewDue.toLowerCase().includes("due") || item.lifecycleReviewDue.toLowerCase().includes("now")).length;
  const evidenceGaps = portfolio.filter((item) => item.evidenceState !== "Audit-ready").length;
  const psirtScanCoverage = buildPsirtScanCoverage();
  const psirtAlerts = buildPsirtAlertQueue();
  const psirtActiveAlerts = psirtAlerts.filter(
    (item) => item.caseRecord.craDecision.reportable || item.caseRecord.reportability === "Assessment in progress"
  );
  const psirtScanBlockers = psirtScanCoverage.filter((item) => item.needsAttention);

  switch (view) {
    case "today":
      switch (role) {
        case "product_manager":
          return [
            { label: "BOM refresh queue", value: `${missingBom}`, detail: "Products still missing complete SBOM or HBOM upkeep.", tone: missingBom ? "rose" : "green" },
            { label: "Support reviews", value: `${lifecycleDue}`, detail: "Products requiring lifecycle or support-period review.", tone: lifecycleDue ? "amber" : "green" },
            { label: "PSIRT impact", value: `${portfolio.filter((item) => item.reportingState.startsWith("Open CRA") || item.reportingState.includes("assessment")).length}`, detail: "Products linked to active PSIRT review or CRA handling.", tone: "amber" },
            { label: "Audit gaps", value: `${evidenceGaps}`, detail: "Product records that still need evidence completion.", tone: evidenceGaps ? "teal" : "green" }
          ];
        case "psirt":
          return [];
        case "legal":
          return [
            { label: "Review queue", value: `${CASE_RECORDS.filter((item) => item.craDecision.reportable || item.reportability === "Assessment in progress").length}`, detail: "Cases or filings still needing legal or compliance review.", tone: "amber" },
            { label: "Due today / 24h", value: `${dueWithin24h}`, detail: "Filings or notices needing immediate timing attention.", tone: dueWithin24h ? "rose" : "green" },
            { label: "User notices", value: `${openObligations.filter((item) => item.type === "Affected User Notice").length}`, detail: "Affected-user notices awaiting approval or delivery.", tone: "amber" },
            { label: "Receipt gaps", value: `${SUBMISSION_LOGS.filter((item) => item.status !== "Acknowledged").length}`, detail: "Tracked submissions or notices still missing complete retained receipts.", tone: "teal" }
          ];
        default:
          return [];
      }
    case "products":
      return [
        { label: "Managed products", value: `${portfolio.length}`, detail: "Releases visible in the portfolio workspace.", tone: "navy" },
        { label: "Critical / high exposure", value: `${portfolio.filter((item) => item.openCriticalCount || item.openHighCount).length}`, detail: "Products with at least one open critical or high-severity case.", tone: "rose" },
        { label: "Missing BOM coverage", value: `${missingBom}`, detail: "Releases where SBOM or HBOM upkeep is incomplete.", tone: "amber" },
        { label: "Evidence gaps", value: `${evidenceGaps}`, detail: "Products that are not yet audit-ready.", tone: "teal" }
      ];
    case "reporting":
      return role === "psirt"
        ? []
        : [
            { label: "Open obligations", value: `${openObligations.length}`, detail: "24h, 72h, final, and affected-user obligations still in flight.", tone: openObligations.length ? "rose" : "green" },
            { label: "Due within 24h", value: `${dueWithin24h}`, detail: "Open obligations that need attention before the next day closes.", tone: dueWithin24h ? "rose" : "green" },
            { label: "Blocked items", value: `${blockedObligations}`, detail: "Obligations held by approval, missing validation, or unresolved decision gates.", tone: blockedObligations ? "amber" : "green" },
            { label: "Receipts retained", value: `${SUBMISSION_LOGS.filter((item) => item.status === "Acknowledged").length}`, detail: "Submission receipts already acknowledged and stored.", tone: "teal" }
          ];
    case "bom":
      return [
        { label: "Missing SBOM/HBOM", value: `${missingBom}`, detail: "Products still missing a complete BOM pair.", tone: missingBom ? "rose" : "green" },
        { label: "Publish holds", value: `${BASELINE_RECORDS.filter((item) => item.status.toLowerCase().includes("pending") || item.status.toLowerCase().includes("hold")).length}`, detail: "Baselines that are uploaded but not yet active for reuse.", tone: "amber" },
        { label: "Open exceptions", value: `${SCAN_EXCEPTIONS.length}`, detail: "Normalization or approval blockers that still threaten BOM reuse.", tone: "amber" },
        { label: "Recent uploads", value: `${UPLOAD_JOBS.length}`, detail: "Tracked BOM ingestion jobs across product lists.", tone: "teal" }
      ];
    case "audit":
      return [
        { label: "Audit-ready cases", value: `${CASE_RECORDS.filter((item) => statusTone(item.evidenceStatus) === "green").length}`, detail: "Cases whose current evidence posture looks inspection-ready.", tone: "green" },
        { label: "Blocked evidence", value: `${CASE_RECORDS.filter((item) => statusTone(item.evidenceStatus) !== "green").length}`, detail: "Cases still waiting on validation proof, mapping closure, or retained receipts.", tone: "rose" },
        { label: "Products incomplete", value: `${evidenceGaps}`, detail: "Product records that still need evidence cleanup.", tone: "amber" },
        { label: "Stored receipts", value: `${SUBMISSION_LOGS.filter((item) => item.receiptId !== "Pending" && item.receiptId !== "Draft").length}`, detail: "Retained proof records linked to authority or user-facing deliveries.", tone: "teal" }
      ];
    case "lifecycle":
      return [
        { label: "Active support", value: `${portfolio.filter((item) => item.product.supportStatus === "Active support").length}`, detail: "Products still in the main support period and requiring continuous upkeep.", tone: "green" },
        { label: "Controlled rollout", value: `${portfolio.filter((item) => item.product.supportStatus === "Controlled rollout").length}`, detail: "Products needing rollout-specific tracking and evidence.", tone: "amber" },
        { label: "Long-tail support", value: `${portfolio.filter((item) => item.product.supportStatus.includes("Legacy")).length}`, detail: "Products in long-tail support that still carry retained maintenance duties.", tone: "navy" },
        { label: "Reviews due", value: `${lifecycleDue}`, detail: "Lifecycle checkpoints that need attention now.", tone: lifecycleDue ? "amber" : "green" }
      ];
    default:
      return [];
  }
}

export function renderToday(
  role: RoleKey,
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[],
  options?: { liveMode?: boolean },
) {
  switch (role) {
    case "product_manager":
      return renderProductManagerDashboard(
        portfolio,
        obligations,
        options?.liveMode === true,
      );
    case "psirt":
      return renderPsirtDashboard(portfolio, obligations);
    case "legal":
      return renderLegalDashboard(obligations);
    default:
      return "";
  }
}

export function renderProductManagerDashboard(
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[],
  _liveMode = false,
) {
  const openObligations = obligations.filter((item) => item.isOpen).sort(compareObligations);
  const bomGapCount = portfolio.filter(
    (item) =>
      item.sbomStatus.startsWith("Missing") ||
      item.hbomStatus.startsWith("Missing"),
  ).length;
  const lifecycleReviewCount = portfolio.filter(
    (item) => item.product.supportStatus !== "Active support",
  ).length;
  const followUpCount = openObligations.length;
  const onboardingCount = portfolio.filter(
    (item) =>
      item.sbomStatus.startsWith("Missing") && item.hbomStatus.startsWith("Missing"),
  ).length;

  const renderTile = (
    title: string,
    detail: string,
    action: string,
    pendingCount: number,
    workflow: "pm_onboard" | "pm_followup" | "pm_scan_review" | "pm_support_update",
  ) => `
    <button
      type="button"
      class="psirt-home-tile"
      data-workflow-open="${workflow}"
      ${renderTitleAttr(detail)}
    >
      <span
        class="psirt-home-tile-badge ${pendingCount > 0 ? "is-pending" : "is-clear"}"
        aria-label="${pendingCount} ${pendingCount === 1 ? "item" : "items"} pending"
      >
        ${pendingCount}
      </span>
      <div class="psirt-home-tile-copy">
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(detail)}</p>
      </div>
      <span class="psirt-home-tile-link">${escapeHtml(action)}</span>
    </button>
  `;

  return `
    <section class="psirt-home-shell">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Product Line Manager",
            "Select a task",
            "Use one guided wizard at a time. Every task opens with editable fields so product ownership, BOM upkeep, and lifecycle decisions stay traceable.",
          )}
        </div>
        <div class="psirt-home-grid">
          ${renderTile(
            "Onboard New Product",
            onboardingCount
              ? `${onboardingCount} product release${onboardingCount === 1 ? "" : "s"} still need complete onboarding context.`
              : "No backlog is waiting for fresh product onboarding right now.",
            "Open wizard",
            onboardingCount,
            "pm_onboard",
          )}
          ${renderTile(
            "Follow Up Current Products",
            `${followUpCount} open CRA obligation${followUpCount === 1 ? "" : "s"} may need product-owner follow-up.`,
            "Open follow-up wizard",
            followUpCount,
            "pm_followup",
          )}
          ${renderTile(
            "Review SBOM / HBOM Scan History",
            bomGapCount
              ? `${bomGapCount} product release${bomGapCount === 1 ? "" : "s"} still have SBOM/HBOM coverage gaps or scan follow-up.`
              : "SBOM and HBOM coverage currently looks clean for the visible product scope.",
            "Open scan-review wizard",
            bomGapCount,
            "pm_scan_review",
          )}
          ${renderTile(
            "Change Lifecycle Settings",
            lifecycleReviewCount
              ? `${lifecycleReviewCount} product release${lifecycleReviewCount === 1 ? "" : "s"} still need lifecycle or support-window updates.`
              : "No lifecycle-support update is waiting right now.",
            "Open lifecycle wizard",
            lifecycleReviewCount,
            "pm_support_update",
          )}
        </div>
      </article>
    </section>
  `;
}

export function renderPsirtDashboard(portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const scanCoverage = buildPsirtScanCoverage();
  const scanBlockers = scanCoverage.filter((item) => item.needsAttention);
  const alertQueue = buildPsirtAlertQueue();
  const activeAlerts = alertQueue.filter(
    (item) => item.caseRecord.craDecision.reportable || item.caseRecord.reportability === "Assessment in progress"
  );
  const followUpCases = new Set(
    obligations
      .filter((item) => item.isOpen || item.status.toLowerCase().includes("review"))
      .map((item) => item.caseId),
  ).size;
  const scannedCoverage = scanCoverage.filter((item) => item.latestScan).length;
  const intakeCount = alertQueue.length;
  const scanReviewCount = activeAlerts.length;
  const settingsCount = scanBlockers.length;

  const renderTile = (
    title: string,
    detail: string,
    action: string,
    pendingCount: number,
    options: { view?: ViewKey; workflow?: "psirt_triage" | "psirt_reportability" },
  ) => `
    <button
      type="button"
      class="psirt-home-tile"
      ${options.workflow ? `data-workflow-open="${options.workflow}"` : `data-view="${options.view}"`}
      ${renderTitleAttr(detail)}
    >
      <span
        class="psirt-home-tile-badge ${pendingCount > 0 ? "is-pending" : "is-clear"}"
        aria-label="${pendingCount} ${pendingCount === 1 ? "item" : "items"} pending"
      >
        ${pendingCount}
      </span>
      <div class="psirt-home-tile-copy">
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(detail)}</p>
      </div>
      <span class="psirt-home-tile-link">${escapeHtml(action)}</span>
    </button>
  `;

  return `
    <section class="psirt-home-shell">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "PSIRT Manager",
            "Select a task",
            "Start from one of these four actions. Case intake keeps the original wizard; follow-up work opens the current case table; scan history and settings stay under BOM operations."
          )}
        </div>
        <div class="psirt-home-grid">
          ${renderTile(
            "Case Intake",
            intakeCount
              ? `${intakeCount} scan-driven vulnerability alert${intakeCount === 1 ? "" : "s"} need intake or triage handling.`
              : "No new scan-driven vulnerability alert is waiting for intake right now.",
            "Open wizard",
            intakeCount,
            { workflow: "psirt_triage" },
          )}
          ${renderTile(
            "Follow Up Current Cases",
            `${followUpCases} case${followUpCases === 1 ? "" : "s"} currently need review, approval, filing, or notice follow-up.`,
            "Open case list",
            followUpCases,
            { view: "reporting" },
          )}
          ${renderTile(
            "Review SBOM / HBOM Scan History",
            scanReviewCount
              ? `${scanReviewCount} scan-derived case${scanReviewCount === 1 ? "" : "s"} still need PSIRT security review.`
              : `${scannedCoverage}/${scanCoverage.length} monitored baselines currently show a visible scan result.`,
            "Open scan history",
            scanReviewCount,
            { view: "bom" },
          )}
          ${renderTile(
            "Change Scan Settings",
            settingsCount
              ? `${settingsCount} scan hygiene blocker${settingsCount === 1 ? "" : "s"} may need baseline mapping or monitoring cleanup.`
              : "No scan hygiene blocker is waiting for settings update right now.",
            "Open BOM settings",
            settingsCount,
            { view: "bom" },
          )}
        </div>
      </article>
    </section>
  `;
}

export function renderLegalDashboard(obligations: ReportingObligation[]) {
  const legalQueue = obligations
    .filter((item) => item.isOpen || item.status.toLowerCase().includes("review") || item.status.toLowerCase().includes("draft"))
    .slice(0, 6);
  const dueToday = legalQueue.filter((item) => isDueWithinHours(item.dueTime, 24)).length;
  const receiptGaps = SUBMISSION_LOGS.filter((item) => item.status !== "Acknowledged").slice(0, 4);
  const noticeQueue = legalQueue.filter((item) => item.type === "Affected User Notice").slice(0, 4);
  const nextLegalItem = legalQueue[0] ?? null;

  return `
    <article class="feature-banner banner-amber">
      <div>
        <p class="eyebrow">Role focus</p>
        <strong>${escapeHtml(nextLegalItem ? nextLegalItem.type : "No urgent filing review")}</strong>
        <span>${escapeHtml(
          nextLegalItem
            ? `${nextLegalItem.caseLabel} · ${nextLegalItem.dueAt} · ${nextLegalItem.blocker}`
            : "No urgent filing or notice is waiting. Review retention gaps and audit requests."
        )}</span>
      </div>
      <div class="banner-meta">
        ${renderChip(nextLegalItem ? nextLegalItem.status : "Stable", nextLegalItem ? statusTone(nextLegalItem.status) : "green")}
        <small>${escapeHtml(nextLegalItem ? nextLegalItem.destination : "Compliance queue review")}</small>
      </div>
    </article>

    ${renderRoleActionStrip([
      { icon: "REV", title: "Review reportable candidate", detail: "Check timing, trigger, and legal wording risk.", view: "reporting" },
      { icon: "FIL", title: "Submit filing", detail: "Download the official package, submit it, and retain the receipt.", workflow: "legal_filing" },
      { icon: "NOT", title: "Approve user notice", detail: "Review affected-user wording and release timing.", view: "reporting" },
      { icon: "AUD", title: "Respond to audit", detail: "Open evidence, receipt, and retention proof.", view: "audit" }
    ])}

    <section class="content-grid">
      <article class="panel span-8">
        <div class="panel-head">
          ${renderSectionHeading(
            "Legal review queue",
            "Filings and notices needing review",
            "Main queue for reportability review, filing approval, and affected-user notice approval."
          )}
          <div class="chip-row">
            ${renderChip(`${legalQueue.length} items`, "navy")}
            ${renderChip(`${dueToday} due soon`, dueToday ? "rose" : "green")}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Case</th>
                <th>Due</th>
                <th>Destination</th>
                <th>State</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${
                legalQueue.length
                  ? legalQueue
                      .map((item) => {
                        const receipt = item.linkedReportId ? SUBMISSION_LOGS.find((log) => log.reportId === item.linkedReportId) : null;
                        return `
                          <tr class="table-row" data-obligation="${item.id}" ${renderTitleAttr("Open this filing or notice in the reporting workspace.")}>
                            <td><strong>${escapeHtml(item.type)}</strong><span>${escapeHtml(item.status)}</span></td>
                            <td>${escapeHtml(item.caseLabel)}</td>
                            <td>${escapeHtml(item.dueAt)}</td>
                            <td>${escapeHtml(item.destination)}</td>
                            <td>${escapeHtml(item.blocker)}</td>
                            <td>${escapeHtml(receipt?.status ?? "No receipt yet")}</td>
                          </tr>
                        `;
                      })
                      .join("")
                  : `<tr><td colspan="6">No legal or compliance review item is waiting right now.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-4">
        <div class="panel-head">
          ${renderSectionHeading(
            "Calendar and retention",
            "Immediate compliance context",
            "Keep due timing and retained-proof completeness visible together."
          )}
        </div>
        <div class="compact-stack">
          <section class="compact-section">
            <p class="eyebrow">Compliance calendar</p>
            <div class="key-value-list">
              ${renderKeyValueRow("Due within 24h", `${dueToday}`)}
              ${renderKeyValueRow("72h filings open", `${obligations.filter((item) => item.isOpen && item.type === "72h Notification").length}`)}
              ${renderKeyValueRow("User notices waiting", `${noticeQueue.length}`)}
              ${renderKeyValueRow("Receipt gaps", `${receiptGaps.length}`)}
            </div>
          </section>
          <section class="compact-section">
            <p class="eyebrow">Receipt retention</p>
            <div class="compact-list">
              ${receiptGaps
                .map(
                  (item) => `
                    <article class="compact-row compact-row--static">
                      <div>
                        <strong>${escapeHtml(item.artefactType)}</strong>
                        <small>${escapeHtml(item.status)}</small>
                      </div>
                      ${renderChip(item.owner, "navy")}
                    </article>
                  `
                )
                .join("")}
            </div>
          </section>
        </div>
      </article>

      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "CRA filing route",
            "What legal and compliance must keep visible",
            "Filing timing, affected-user notice timing, and retained receipts must remain explicit on every review flow."
          )}
        </div>
        <div class="key-value-grid">
          ${renderKeyValueRow("Route", "SRP -> coordinating CSIRT + ENISA")}
          ${renderKeyValueRow("24h warning", `${obligations.filter((item) => item.type === "24h Early Warning" && item.isOpen).length} open`)}
          ${renderKeyValueRow("Final reports", `${obligations.filter((item) => item.type === "Final Report").length} tracked`)}
          ${renderKeyValueRow("Impacted-user notices", `${noticeQueue.length} in queue`)}
        </div>
      </article>
    </section>
  `;
}
