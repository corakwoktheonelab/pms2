import {
  BASELINE_RECORDS,
  CASE_RECORDS,
  PRODUCT_RECORDS,
  REPORT_RECORDS,
  SUBMISSION_LOGS,
  UPLOAD_PRODUCT_LISTS,
} from "../data";
import type {
  BaselineRecord,
  CaseRecord,
  ProductRecord,
  ReportRecord,
  SubmissionLog,
  Tone,
  UploadProductList,
} from "../types";
import { ROLE_META, WORKFLOW_META } from "./meta";
import type {
  ProductLineKey,
  ProductPortfolioRecord,
  PsirtAlertRecord,
  ReportingObligation,
  RoleKey,
  WorkflowKey,
  WorkspaceState,
} from "./types";
import {
  renderChip,
  renderDocumentFact,
  renderFact,
  renderKeyValueRow,
  renderProgressStage,
  renderSectionHeading,
  renderSubmissionLogCard,
  renderTemplateField,
  renderTitleAttr,
} from "./helpers";
import {
  buildPsirtAlertQueue,
  buildPsirtScanCoverage,
  compareObligations,
} from "./derived";
import {
  computeAutoNextReviewDueInput,
  describeAutoNextReviewDue,
  escapeHtml,
  humanizeWorkflowState,
  isDueWithinHours,
} from "./utils";

type WorkflowRendererDeps = {
  formatWorkflowFieldValue: (fieldKey: string, value: string) => string;
  getCurrentScopedObligations: () => ReportingObligation[];
  getOnboardingBomLibraryView: (
    kind: "SBOM" | "HBOM",
  ) => OnboardingBomLibraryView;
  getOnboardingBomManagerKind: () => "SBOM" | "HBOM";
  getSelectedScopedObligation: () => ReportingObligation | null;
  getCraOwnerOptions: (
    fieldKey: string,
    fallback?: string,
  ) => Array<{ value: string; label: string; disabled?: boolean }>;
  state: WorkspaceState;
  getRoleScopedProducts: (role: RoleKey, productLine: ProductLineKey) => ProductRecord[];
  resolveCraOwnerFieldValue: (fieldKey: string, fallback?: string) => string;
};

type OnboardingBomLibraryRowView = {
  id: string;
  bomNumber: string;
  logicalBomKey: string;
  versionLabel: string;
  uploadedAt: string;
  fileName: string;
  linkedProductCount: number;
  linkedProducts: Array<{
    label: string;
    productReleaseId: string;
  }>;
};

type OnboardingBomLibraryView = {
  detail: string;
  kind: "SBOM" | "HBOM";
  rows: OnboardingBomLibraryRowView[];
  search: string;
  selectedDocumentId: string;
  selectedProductReleaseId: string;
  status: "idle" | "loading" | "ready" | "error";
};

export function createWorkflowRenderer({
  formatWorkflowFieldValue,
  getCurrentScopedObligations,
  getOnboardingBomLibraryView,
  getOnboardingBomManagerKind,
  getSelectedScopedObligation,
  getCraOwnerOptions,
  resolveCraOwnerFieldValue,
  state,
  getRoleScopedProducts,
}: WorkflowRendererDeps) {
function buildWorkflowFrame(
  workflow: WorkflowKey,
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[],
  options: {
    embedded?: boolean;
  } = {},
) {
  const embedded = Boolean(options.embedded);
  if (!workflow) {
    return "";
  }

  const meta = WORKFLOW_META[workflow];
  const stepIndex = Math.max(0, Math.min(state.workflowStepIndex, meta.steps.length - 1));
  const step = meta.steps[stepIndex];
  const completionDisabled = stepIndex === meta.steps.length - 1 && isWorkflowCompletionDisabled(workflow);
  const completionDisabledReason = completionDisabled ? getWorkflowCompletionDisabledReason(workflow) : "";
  const contextRailMarkup = renderWorkflowContextRail(workflow, portfolio, obligations);
  const hasContextRail = Boolean(contextRailMarkup.trim());
  const sidebarCollapsed = Boolean(state.workflowSidebarCollapsed);
  const contextCollapsed = hasContextRail ? Boolean(state.workflowContextCollapsed) : true;
  const layoutClassName = [
    "workflow-layout",
    sidebarCollapsed ? "workflow-layout--sidebar-collapsed" : "",
    contextCollapsed ? "workflow-layout--context-collapsed" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const footerClassName = [
    "workflow-footer",
    !hasContextRail || contextCollapsed ? "workflow-footer--focus-action" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const footerActionClassName = [
    "workflow-footer-actions",
    !hasContextRail || contextCollapsed ? "workflow-footer-actions--focus" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const workflowBody = `
    ${
      embedded
        ? `<section class="workflow-shell workflow-shell--inline">`
        : `<section class="workflow-overlay" aria-modal="true" role="dialog" aria-label="${escapeHtml(meta.title)}"><div class="workflow-shell">`
    }
      <header class="workflow-header">
        <div>
          <p class="eyebrow">${escapeHtml(ROLE_META[meta.role].label)}</p>
          <h3>${escapeHtml(meta.title)}</h3>
          <p class="topbar-copy">${escapeHtml(meta.summary)}</p>
        </div>
        <div class="workflow-header-actions">
          ${renderChip(`Step ${stepIndex + 1} / ${meta.steps.length}`, meta.accent)}
          ${
            embedded
              ? renderChip("Live case workspace", "teal")
              : `<button class="ghost-btn" data-workflow-close="true" ${renderTitleAttr("Close this guided workflow and return to the workspace.")}>Close</button>`
          }
        </div>
      </header>

      ${workflow === "psirt_reportability" ? renderPsirtTimingHeader() : ""}

      <div class="${layoutClassName}">
        ${
          !sidebarCollapsed
            ? `
              <aside class="workflow-sidebar">
                <div class="workflow-rail-head">
                  <p class="eyebrow">Guided steps</p>
                  <button class="ghost-btn ghost-btn--compact" data-workflow-rail-toggle="sidebar">Hide</button>
                </div>
                <div class="workflow-stepper">
                  ${meta.steps
                    .map((item, index) => {
                      const status = index < stepIndex ? "done" : index === stepIndex ? "active" : "pending";
                      return `
                        <button
                          class="workflow-step workflow-step--${status}"
                          data-workflow-step="${index}"
                          ${renderTitleAttr(item.summary)}
                        >
                          <span class="workflow-step-index">${index + 1}</span>
                          <div>
                            <strong>${escapeHtml(item.label)}</strong>
                            <small>${escapeHtml(item.summary)}</small>
                          </div>
                        </button>
                      `;
                    })
                    .join("")}
                </div>
              </aside>
            `
            : ""
        }

        <section class="workflow-main">
          <article class="panel workflow-panel">
            <div class="panel-head">
              ${renderSectionHeading("Guided workflow", step.label, step.summary)}
              <div class="chip-row">
                ${renderChip(ROLE_META[meta.role].label, meta.accent)}
                ${renderChip("Auto-save after each step", "teal")}
                ${
                  sidebarCollapsed
                    ? `<button class="ghost-btn ghost-btn--compact" data-workflow-rail-toggle="sidebar" ${renderTitleAttr("Show guided steps.")}>Show steps</button>`
                    : ""
                }
                ${
                  hasContextRail && contextCollapsed
                    ? `<button class="ghost-btn ghost-btn--compact" data-workflow-rail-toggle="context" ${renderTitleAttr("Show context notes.")}>Show context</button>`
                    : ""
                }
              </div>
            </div>
            ${renderWorkflowValidationSummary()}
            <div class="workflow-step-body">
              ${renderWorkflowStepBody(workflow, stepIndex, portfolio, obligations)}
            </div>
          </article>
        </section>

        ${
          hasContextRail
            ? `
              ${
                contextCollapsed
                  ? ""
                  : `
                    <aside class="workflow-context">
                      <div class="workflow-rail-head">
                        <p class="eyebrow">Context notes</p>
                        <button class="ghost-btn ghost-btn--compact" data-workflow-rail-toggle="context">Hide</button>
                      </div>
                      ${contextRailMarkup}
                    </aside>
                  `
              }
            `
            : ""
        }
      </div>

      <footer class="${footerClassName}">
        ${renderWorkflowFooterNotice()}
        <p class="workflow-note">${
          workflow === "pm_onboard"
            ? "Step transitions stay compact on purpose, and onboarding fields auto-save in this browser while you type so you can close and resume later on the same device."
            : "Step transitions are compact on purpose. The goal is to reduce decision overload and keep CRA-critical fields visible at every step."
        }</p>
        <div class="${footerActionClassName}">
          <button class="ghost-btn" data-workflow-prev="true"${stepIndex === 0 ? " disabled" : ""}>Back</button>
          ${
            stepIndex === meta.steps.length - 1
              ? `<button class="primary-btn" data-workflow-complete="${workflow}"${state.workflowSubmissionState === "submitting" || completionDisabled ? " disabled" : ""}${completionDisabledReason ? renderTitleAttr(completionDisabledReason) : ""}>${escapeHtml(
                  state.workflowSubmissionState === "submitting"
                    ? "Saving..."
                    : meta.completionLabel,
                )}</button>`
              : `<button class="primary-btn" data-workflow-next="true">Next step</button>`
          }
        </div>
      </footer>
    ${embedded ? `</section>` : `</div></section>`}
  `;

  return workflowBody;
}

function renderWorkflowOverlay(portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  if (!state.activeWorkflowId) {
    return "";
  }

  return buildWorkflowFrame(state.activeWorkflowId, portfolio, obligations);
}

function renderInlineWorkflowPanel(
  workflow: WorkflowKey,
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[],
) {
  if (!workflow) {
    return "";
  }

  return buildWorkflowFrame(workflow, portfolio, obligations, {
    embedded: true,
  });
}

function renderWorkflowStepBody(workflow: WorkflowKey, stepIndex: number, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  switch (workflow) {
    case "pm_bom_upload":
      return renderProductBomUploadStep(stepIndex);
    case "pm_onboard":
      return renderProductOnboardingStep(stepIndex);
    case "pm_change":
      return renderProductChangeStep(stepIndex, portfolio);
    case "pm_followup":
      return renderProductFollowUpStep(stepIndex, portfolio);
    case "pm_scan_review":
      return renderProductScanReviewStep(stepIndex);
    case "pm_support_update":
      return renderProductSupportUpdateStep(stepIndex, portfolio);
    case "psirt_triage":
      return renderPsirtTriageStep(stepIndex);
    case "psirt_reportability":
      return renderPsirtReportabilityStep(stepIndex, obligations);
    case "legal_filing":
      return renderLegalFilingStep(stepIndex, portfolio, obligations);
    default:
      return "";
  }
}

function renderWorkflowContextRail(workflow: WorkflowKey, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const psirtFocus = getPsirtFocus();
  const sensorCase = psirtFocus.caseRecord;
  const sensorProduct = psirtFocus.product;
  const sensorBaseline = psirtFocus.baseline;
  const intakeDraft = getPsirtIntakeDraft();
  const automatedAlert = intakeDraft.automatedAlert;
  const sensorCoverage = intakeDraft.baseline
    ? buildPsirtScanCoverage().find((item) => item.baseline.id === intakeDraft.baseline.id)
    : sensorBaseline
      ? buildPsirtScanCoverage().find((item) => item.baseline.id === sensorBaseline.id)
      : null;
  const legalFocus = getLegalFocus();
  const gatewayCase = legalFocus.caseRecord;
  const gatewayReport = legalFocus.report;
  const gatewaySubmission = legalFocus.submission;

  switch (workflow) {
    case "pm_bom_upload": {
      const uploadScope = getBomUploadScope();
      const selectedProduct = uploadScope.selectedProduct;
      const fileName = getWorkflowFieldValue("pm_bom_file_name", "");
      const fileSize = getWorkflowFieldValue("pm_bom_file_size", "");
      const checksum = getWorkflowFieldValue("pm_bom_file_checksum", "");
      const documentKind = getWorkflowFieldValue("pm_bom_kind", "SBOM") || "SBOM";

      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Upload scope</p>
          <div class="facts-grid">
            ${renderFact("Product list", uploadScope.list?.label || "No upload list")}
            ${renderFact("Products", `${uploadScope.products.length}`)}
            ${renderFact("Document", documentKind)}
            ${renderFact("Selected release", selectedProduct ? `${selectedProduct.model} ${selectedProduct.release}` : "Not selected")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Selected file</p>
          ${
            fileName
              ? `
                <div class="key-value-list">
                  ${renderKeyValueRow("File", fileName)}
                  ${renderKeyValueRow("Size", formatUploadFileSize(fileSize))}
                  ${renderKeyValueRow("Checksum", checksum ? `${checksum.slice(0, 12)}...${checksum.slice(-8)}` : "Pending")}
                  ${renderKeyValueRow("Format", getWorkflowFieldValue("pm_bom_format", "Not set"))}
                </div>
              `
              : `<p class="card-note">No file is selected yet. Choose the actual SBOM or HBOM file in step 2.</p>`
          }
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Upload path</p>
          <ul class="simple-list">
            <li>Browser uploads the file through the shared SSO file gateway.</li>
            <li>CRA stores only tenant metadata plus the shared fileAssetId mapping.</li>
            <li>The uploaded BOM becomes visible in BOM Operations after completion.</li>
          </ul>
        </article>
      `;
    }
    case "pm_onboard":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Draft snapshot</p>
          <div class="facts-grid">
            ${renderWorkflowPreviewFact("Family", "pm_family", "")}
            ${renderWorkflowPreviewFact("Owner", "pm_owner", "")}
            ${renderWorkflowPreviewFact("First release", "pm_release_version", "")}
            ${renderWorkflowPreviewFact("Region", "pm_region", "")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">CRA guardrails</p>
          <ul class="simple-list">
            <li>Support period and expected use basis must be documented.</li>
            <li>SBOM is mandatory for the shipped release.</li>
            <li>HBOM must be attached or marked not applicable with justification.</li>
            <li>PSIRT monitoring and disclosure contact must be visible before publish.</li>
          </ul>
        </article>
      `;
    case "pm_change": {
      const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
      const selectedId = getWorkflowFieldValue("pm_change_product", scopedProducts[0]?.id ?? "");
      const selectedProduct = scopedProducts.find((item) => item.id === selectedId) ?? scopedProducts[0] ?? null;
      const selectedPortfolio = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;

      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Change scope</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Product info", getWorkflowFieldValue("pm_change_product_info", "1") === "1" ? "Selected" : "Not selected")}
            ${renderKeyValueRow("SBOM/HBOM", getWorkflowFieldValue("pm_change_bom", "1") === "1" ? "Selected" : "Not selected")}
            ${renderKeyValueRow("Support period", getWorkflowFieldValue("pm_change_support", "1") === "1" ? "Selected" : "Not selected")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Selected product</p>
          ${
            selectedProduct
              ? `
                <div class="facts-grid">
                  ${renderFact("Model", selectedProduct.model)}
                  ${renderFact("Release", selectedProduct.release)}
                  ${renderFact("Owner", selectedProduct.owner)}
                  ${renderFact("Support", selectedProduct.supportStatus)}
                </div>
              `
              : `<p class="card-note">Select a product in step 1 to continue with a scoped change flow.</p>`
          }
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Current readiness</p>
          ${
            selectedPortfolio
              ? `
                <div class="key-value-list">
                  ${renderKeyValueRow("SBOM", selectedPortfolio.sbomStatus)}
                  ${renderKeyValueRow("HBOM", selectedPortfolio.hbomStatus)}
                  ${renderKeyValueRow("Evidence", selectedPortfolio.evidenceState)}
                  ${renderKeyValueRow("Next action", selectedPortfolio.nextAction)}
                </div>
              `
              : `<p class="card-note">No portfolio row is available for the selected product.</p>`
          }
        </article>
      `;
    }
    case "pm_followup": {
      const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
      const selectedId = getWorkflowFieldValue("pm_followup_product", scopedProducts[0]?.id ?? "");
      const selectedProduct = scopedProducts.find((item) => item.id === selectedId) ?? scopedProducts[0] ?? null;
      const selectedPortfolio = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;
      const relatedOpenObligations = obligations.filter(
        (item) => item.isOpen && item.affectedProductIds.includes(selectedProduct?.id ?? ""),
      );

      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Follow-up snapshot</p>
          ${
            selectedProduct
              ? `
                <div class="facts-grid">
                  ${renderFact("Product", `${selectedProduct.model} / ${selectedProduct.release}`)}
                  ${renderFact("Family", selectedProduct.family)}
                  ${renderFact("Owner", selectedProduct.owner)}
                  ${renderFact("Support", selectedProduct.supportStatus)}
                </div>
              `
              : `<p class="card-note">Select one product to start follow-up.</p>`
          }
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Current readiness</p>
          ${
            selectedPortfolio
              ? `
                <div class="key-value-list">
                  ${renderKeyValueRow("SBOM", selectedPortfolio.sbomStatus)}
                  ${renderKeyValueRow("HBOM", selectedPortfolio.hbomStatus)}
                  ${renderKeyValueRow("Evidence", selectedPortfolio.evidenceState)}
                  ${renderKeyValueRow("Reporting", selectedPortfolio.reportingState)}
                </div>
              `
              : `<p class="card-note">No portfolio snapshot is available for this selection yet.</p>`
          }
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Open obligations</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Open items", `${relatedOpenObligations.length}`)}
            ${renderKeyValueRow(
              "Due within 24h",
              `${relatedOpenObligations.filter((item) => isDueWithinHours(item.dueTime, 24)).length}`,
            )}
            ${renderKeyValueRow(
              "Current blocker",
              relatedOpenObligations[0]?.blocker || "No open obligation blocker for this product scope.",
            )}
          </div>
        </article>
      `;
    }
    case "pm_scan_review": {
      const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
      const selectedProductId = getWorkflowFieldValue("pm_scan_product", scopedProducts[0]?.id ?? "");
      const selectedProduct = scopedProducts.find((item) => item.id === selectedProductId) ?? scopedProducts[0] ?? null;
      const baselineOptions = selectedProduct
        ? BASELINE_RECORDS.filter((item) => selectedProduct.linkedBaselineIds.includes(item.id))
        : [];
      const selectedBaselineId = getWorkflowFieldValue("pm_scan_baseline", baselineOptions[0]?.id ?? "");
      const selectedBaseline = baselineOptions.find((item) => item.id === selectedBaselineId) ?? baselineOptions[0] ?? null;

      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Scan scope</p>
          <div class="facts-grid">
            ${renderFact("Product", selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "Not selected")}
            ${renderFact("Baseline", selectedBaseline?.name ?? "Not selected")}
            ${renderFact("Type", selectedBaseline?.type ?? "-")}
            ${renderFact("Last scan", selectedBaseline?.lastScan ?? "-")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Scan hygiene</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Mapping quality", selectedBaseline?.mappingQuality ?? "No baseline selected")}
            ${renderKeyValueRow("Current status", selectedBaseline?.status ?? "No baseline selected")}
            ${renderKeyValueRow("Open exception", selectedBaseline?.exceptionReason || "No exception in this baseline snapshot")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Reminder</p>
          <p class="card-note">This wizard records product-owner scan follow-up notes. Package generation and authority filing still run in the reporting board lanes.</p>
        </article>
      `;
    }
    case "pm_support_update": {
      const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
      const selectedId = getWorkflowFieldValue("pm_support_product", scopedProducts[0]?.id ?? "");
      const selectedProduct = scopedProducts.find((item) => item.id === selectedId) ?? scopedProducts[0] ?? null;
      const selectedPortfolio = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;

      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Lifecycle snapshot</p>
          ${
            selectedProduct
              ? `
                <div class="facts-grid">
                  ${renderFact("Product", `${selectedProduct.model} / ${selectedProduct.release}`)}
                  ${renderFact("Support", selectedProduct.supportStatus)}
                  ${renderFact("Region", selectedProduct.region)}
                  ${renderFact("Owner", selectedProduct.owner)}
                </div>
              `
              : `<p class="card-note">Select one product to update lifecycle settings.</p>`
          }
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Current obligations</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Lifecycle review due", selectedPortfolio?.lifecycleReviewDue ?? "No review timestamp yet")}
            ${renderKeyValueRow("Reporting state", selectedPortfolio?.reportingState ?? "No linked reporting state yet")}
            ${renderKeyValueRow("Evidence state", selectedPortfolio?.evidenceState ?? "No evidence signal yet")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">CRA guardrail</p>
          <p class="card-note">Support window, disclosure contact, and update behavior should stay aligned so product lifecycle data remains defensible for CRA and audits.</p>
        </article>
      `;
    }
    case "psirt_triage":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Intake snapshot</p>
          <div class="facts-grid">
            ${renderFact("Source", intakeDraft.sourceType)}
            ${renderFact("Received", intakeDraft.receivedAtDisplay)}
            ${renderFact("Severity", intakeDraft.severity)}
            ${renderFact("Owner", formatWorkflowFieldValue("psirt_owner", intakeDraft.owner))}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Scope and evidence</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Affected product", intakeDraft.product ? `${intakeDraft.product.model} / ${intakeDraft.product.release}` : "Not linked yet")}
            ${renderKeyValueRow("Linked baseline", intakeDraft.baseline?.name ?? "No linked baseline yet")}
            ${renderKeyValueRow("Evidence path", intakeDraft.sourceEvidenceNote)}
            ${renderKeyValueRow("Scan hygiene", sensorCoverage?.attentionReason ?? "Not scan-driven or no linked baseline")}
          </div>
        </article>
        ${
          automatedAlert
            ? `
              <article class="panel panel--soft workflow-side-panel">
                <p class="eyebrow">Alert content</p>
                <div class="facts-grid">
                  ${renderFact("Alert case", automatedAlert.caseRecord.vulnerability)}
                  ${renderFact("Severity", automatedAlert.caseRecord.severity)}
                  ${renderFact("Last scan", automatedAlert.latestScanAt)}
                  ${renderFact("Scan status", automatedAlert.latestScanStatus)}
                </div>
                <div class="key-value-list">
                  ${renderKeyValueRow("Affected products", automatedAlert.products.map((item) => `${item.model} / ${item.release}`).join(", ") || "No linked product yet")}
                  ${renderKeyValueRow("Linked baselines", automatedAlert.baselines.map((item) => `${item.type}: ${item.name}`).join(", ") || "No linked baseline yet")}
                  ${renderKeyValueRow("Alert reference", automatedAlert.caseRecord.references.join(" / ") || automatedAlert.caseRecord.id)}
                </div>
              </article>
            `
            : ""
        }
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">CRA reminder</p>
          <p class="card-note">A customer email, public report, or competent-authority notice can also start intake. CRA timing still needs a defendable awareness and trigger decision by PSIRT.</p>
        </article>
      `;
    case "psirt_reportability": {
      if (!sensorCase) {
        return renderWorkflowUnavailable(
          "No reportability case ready yet",
          "The live tenant workspace does not have a PSIRT case selected for CRA timing and filing preparation.",
        );
      }
      return "";
    }
    case "legal_filing": {
      if (!gatewayCase || !gatewayReport) {
        return renderWorkflowUnavailable(
          "No approved filing package yet",
          "A reportable case must first generate a report package, and PSIRT must approve it, before compliance can submit it.",
        );
      }
      if (!isReportApproved(gatewayReport)) {
        return renderWorkflowUnavailable(
          "Waiting for PSIRT review and approval",
          `PSIRT must open "Review and approve report" for ${gatewayReport.reportId || gatewayReport.id} before compliance can file it.`,
        );
      }
      const legalLane = getSelectedWorkflowObligation(gatewayCase.id);
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Filing snapshot</p>
          <div class="facts-grid">
            ${renderFact("Case", gatewayCase.vulnerability)}
            ${renderFact("Current lane", legalLane?.type || gatewayReport.type)}
            ${renderFact("Filing", gatewayReport.type)}
            ${renderFact("PSIRT review", gatewayReport.approvedAt || "Approved")}
            ${renderFact("Deadline", gatewayReport.deadline)}
            ${renderFact("Receipt", gatewaySubmission?.status ?? "Pending")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Compliance calendar</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Due within 24h", `${obligations.filter((item) => item.isOpen && isDueWithinHours(item.dueTime, 24)).length}`)}
            ${renderKeyValueRow("72h filings open", `${obligations.filter((item) => item.isOpen && item.type === "72h Notification").length}`)}
            ${renderKeyValueRow("User notices waiting", `${obligations.filter((item) => item.isOpen && item.type === "Affected User Notice").length}`)}
            ${renderKeyValueRow("Receipt gaps", `${SUBMISSION_LOGS.filter((item) => item.status !== "Acknowledged").length}`)}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Route</p>
          <p class="card-note">SRP route, coordinating CSIRT destination, and ENISA visibility must stay visible throughout the approval flow.</p>
        </article>
      `;
    }
    default:
      return "";
  }
}

function getBomUploadScope() {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const activeUploadList =
    UPLOAD_PRODUCT_LISTS.find(
      (item) =>
        item.id ===
        getWorkflowFieldValue(
          "pm_bom_upload_list",
          state.activeUploadListId || UPLOAD_PRODUCT_LISTS[0]?.id || "",
        ),
    ) ||
    UPLOAD_PRODUCT_LISTS.find((item) => item.id === state.activeUploadListId) ||
    UPLOAD_PRODUCT_LISTS[0] ||
    null;
  const products = activeUploadList
    ? scopedProducts.filter((item) => activeUploadList.productIds.includes(item.id))
    : scopedProducts;
  const selectedProductId = getWorkflowFieldValue(
    "pm_bom_product",
    products[0]?.id ?? "",
  );
  const selectedProduct =
    products.find((item) => item.id === selectedProductId) || products[0] || null;

  return {
    list: activeUploadList as UploadProductList | null,
    products,
    selectedProduct,
  };
}

function getBomUploadKindOptions() {
  return [
    { value: "", label: "Select BOM type", disabled: true },
    { value: "SBOM", label: "SBOM" },
    { value: "HBOM", label: "HBOM" },
  ];
}

function getBomUploadFormatOptions(documentKind: string) {
  if (documentKind === "HBOM") {
    return [
      { value: "", label: "Select file format", disabled: true },
      { value: "hbom-spreadsheet", label: "HBOM spreadsheet" },
      { value: "xlsx", label: "XLSX" },
      { value: "xls", label: "XLS" },
      { value: "csv", label: "CSV" },
      { value: "json", label: "JSON" },
      { value: "xml", label: "XML" },
    ];
  }

  return [
    { value: "", label: "Select file format", disabled: true },
    { value: "cyclonedx-json", label: "CycloneDX JSON" },
    { value: "cyclonedx-xml", label: "CycloneDX XML" },
    { value: "spdx-json", label: "SPDX JSON" },
    { value: "spdx-xml", label: "SPDX XML" },
    { value: "spdx-yaml", label: "SPDX YAML" },
    { value: "json", label: "Generic JSON" },
    { value: "xml", label: "Generic XML" },
    { value: "yaml", label: "YAML" },
  ];
}

function getBomUploadAcceptString(documentKind: string) {
  if (documentKind === "HBOM") {
    return ".xlsx,.xls,.csv,.json,.xml,.yaml,.yml,.txt";
  }

  return ".json,.xml,.yaml,.yml,.spdx,.txt";
}

function formatUploadFileSize(sizeValue: string) {
  const parsed = Number(sizeValue || 0);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return "Pending";
  }

  if (parsed < 1024) {
    return `${parsed} B`;
  }

  if (parsed < 1024 * 1024) {
    return `${(parsed / 1024).toFixed(1)} KB`;
  }

  return `${(parsed / (1024 * 1024)).toFixed(2)} MB`;
}

function renderBomUploadFileField(documentKind: string) {
  const error = getWorkflowFieldError("pm_bom_file_name");
  const fileName = getWorkflowFieldValue("pm_bom_file_name", "");
  const fileSize = getWorkflowFieldValue("pm_bom_file_size", "");
  const checksum = getWorkflowFieldValue("pm_bom_file_checksum", "");
  const mimeType = getWorkflowFieldValue("pm_bom_file_mime", "");

  return `
    <label class="workflow-field workflow-field--full${error ? " workflow-field--invalid" : ""}" data-field-key="pm_bom_file_name">
      <span>${escapeHtml(documentKind)} file</span>
      <input
        type="file"
        data-bom-file-input="pm_bom_file"
        accept="${escapeHtml(getBomUploadAcceptString(documentKind))}"
        aria-invalid="${error ? "true" : "false"}"
      />
      <small class="workflow-field-hint">Choose the actual ${escapeHtml(documentKind)} file. The browser will compute file size and SHA-256 before upload.</small>
      ${
        fileName
          ? `
            <div class="workflow-upload-summary">
              <div class="workflow-upload-summary-row">
                <strong>${escapeHtml(fileName)}</strong>
                ${renderChip(documentKind, documentKind === "SBOM" ? "navy" : "teal")}
              </div>
              <div class="workflow-upload-summary-grid">
                ${renderDocumentFact("Size", formatUploadFileSize(fileSize))}
                ${renderDocumentFact("MIME", mimeType || "Detected on upload")}
                ${renderDocumentFact("SHA-256", checksum ? `${checksum.slice(0, 12)}...${checksum.slice(-8)}` : "Pending")}
              </div>
            </div>
          `
          : `<div class="workflow-upload-empty">No BOM file is selected yet.</div>`
      }
      ${error ? `<small class="workflow-field-error">${escapeHtml(error)}</small>` : ""}
    </label>
  `;
}

function renderProductBomUploadStep(stepIndex: number) {
  const uploadScope = getBomUploadScope();
  const documentKind =
    getWorkflowFieldValue("pm_bom_kind", "SBOM") || "SBOM";
  const productOptions = [
    { value: "", label: "Select product release", disabled: true },
    ...uploadScope.products.map((item) => ({
      value: item.id,
      label: `${item.model} / ${item.release}`,
    })),
  ];
  const uploadListOptions = [
    { value: "", label: "Select upload list", disabled: true },
    ...UPLOAD_PRODUCT_LISTS.map((item) => ({
      value: item.id,
      label: item.label,
    })),
  ];
  const formatOptions = getBomUploadFormatOptions(documentKind);

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField(
            "pm_bom_upload_list",
            "Upload target list",
            uploadScope.list?.id || "",
            uploadListOptions,
          )}
          ${renderSelectField(
            "pm_bom_product",
            "Product release",
            uploadScope.selectedProduct?.id || "",
            productOptions,
          )}
          ${renderSelectField(
            "pm_bom_kind",
            "BOM type",
            documentKind,
            getBomUploadKindOptions(),
          )}
          ${renderReadonlyField(
            "Selected scope",
            uploadScope.list
              ? `${uploadScope.list.label} · ${uploadScope.products.length} products`
              : "No upload list available",
            "The wizard keeps one tenant upload scope explicit before the file is attached.",
          )}
        </div>
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderBomUploadFileField(documentKind)}
          ${renderSelectField(
            "pm_bom_format",
            "Document format",
            getWorkflowFieldValue("pm_bom_format", ""),
            formatOptions,
          )}
          ${renderTextAreaField(
            "pm_bom_notes",
            "Upload note",
            "",
            "Example: Release BOM from secure build pipeline, intended for the shipped 0.86.0 gateway release.",
          )}
        </div>
        <div class="workflow-callout">
          <strong>Accepted input for ${escapeHtml(documentKind)}</strong>
          <p>${escapeHtml(
            getBomUploadFormatOptions(documentKind)
              .filter((item) => item.value)
              .map((item) => item.label)
              .join(", "),
          )}</p>
        </div>
      `;
    case 2:
    default:
      return `
        <div class="facts-grid">
          ${renderFact("Product list", uploadScope.list?.label || "Not set")}
          ${renderFact(
            "Product release",
            uploadScope.selectedProduct
              ? `${uploadScope.selectedProduct.model} / ${uploadScope.selectedProduct.release}`
              : "Not set",
          )}
          ${renderFact("BOM type", documentKind)}
          ${renderFact("Format", getWorkflowFieldValue("pm_bom_format", "Not set"))}
          ${renderFact("File", getWorkflowFieldValue("pm_bom_file_name", "No file selected"))}
          ${renderFact("Size", formatUploadFileSize(getWorkflowFieldValue("pm_bom_file_size", "")))}
        </div>
        <div class="workflow-surface">
          <strong>What happens when you click upload</strong>
          <ul class="simple-list">
            <li>CRA asks the shared SSO file service for an upload session.</li>
            <li>Your browser uploads the BOM file directly to the shared object store.</li>
            <li>CRA completes the session, stores the tenant metadata, and refreshes BOM Operations.</li>
          </ul>
        </div>
      `;
  }
}

function renderProductOnboardingStep(stepIndex: number) {
  const model = getWorkflowFieldValue("pm_model", "");
  const releaseVersion = getWorkflowFieldValue("pm_release_version", "");
  const variant = getWorkflowFieldValue("pm_variant", "");
  const releaseBinding = getWorkflowFieldValue("pm_release_binding", "");
  const hardwareBinding = getWorkflowFieldValue("pm_hardware_binding", "");
  const sbomLinkageId = getWorkflowFieldValue("pm_sbom_linkage_id", "");
  const hbomLinkageId = getWorkflowFieldValue("pm_hbom_linkage_id", "");
  const onboardingChecklist = [
    {
      label: "Product identity recorded",
      ready: Boolean(
        getWorkflowFieldValue("pm_family", "") &&
          getWorkflowFieldValue("pm_category", "") &&
          model &&
          getWorkflowFieldValue("pm_owner", ""),
      ),
    },
    {
      label: "Release structure recorded",
      ready: Boolean(releaseVersion && variant),
    },
    {
      label: "Support profile documented",
      ready: Boolean(
        getWorkflowFieldValue("pm_support_start", "") &&
          getWorkflowFieldValue("pm_support_end", "") &&
          getWorkflowFieldValue("pm_expected_use", "") &&
          getWorkflowFieldValue("pm_security_support", ""),
      ),
    },
    {
      label: "Disclosure contact visible",
      ready: Boolean(
        getWorkflowFieldValue("pm_reporting_contact", "") &&
          getWorkflowFieldValue("pm_cvd_policy", ""),
      ),
    },
    {
      label: "SBOM linkage reserved",
      ready: Boolean(sbomLinkageId || releaseBinding),
    },
    {
      label: "HBOM linkage reserved",
      ready: Boolean(hbomLinkageId || hardwareBinding),
    },
  ];
  const onboardingReadyCount = onboardingChecklist.filter((item) => item.ready).length;

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_family", "Family", "", "Example: Secure Edge Gateway")}
          ${renderTextField("pm_category", "Category", "", "Example: Industrial connectivity")}
          ${renderTextField("pm_model", "Model", "", "Example: NX-500")}
          ${renderCraOwnerSelectField("pm_owner", "Owner", "")}
          ${renderTextField("pm_region", "Region", "", "Example: EU / APAC")}
          ${renderTextAreaField("pm_intended_use", "Intended use", "", "Example: Remote telemetry gateway for plant sensors")}
          ${renderTextField("pm_segment", "Customer segment", "", "Example: Critical infrastructure operators")}
        </div>
        ${renderWorkflowCallout("Why this starts with identity", "Keep product identity separate from BOM and disclosure decisions so the onboarding flow answers one operational question at a time.", "navy")}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_release_version", "Initial release", "", "Example: 1.0.0")}
          ${renderTextField("pm_variant", "Variant / hardware revision", "", "Example: Rev A")}
          ${renderTextField("pm_software_platform", "Software platform", "", "Example: EdgeOS 7")}
          ${renderTextField("pm_critical_module", "Critical module", "", "Example: SE-18 secure element")}
        </div>
        ${renderWorkflowCallout("Release structure", "Use this step to define the first shippable release and the hardware/software lineage that the tenant CRA workspace should track from day one.", "navy")}
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_support_start", "Support start", "", "Example: 2026-09", "month")}
          ${renderTextField("pm_support_end", "Support end", "", "Example: 2031-03", "month")}
          ${renderTextAreaField("pm_expected_use", "Expected use basis", "", "Example: Product is planned for a five-year field lifetime")}
          ${renderSelectField("pm_security_support", "Security support type", "", [
            { value: "", label: "Select support type", disabled: true },
            { value: "Full maintenance + security updates", label: "Full maintenance + security updates" },
            { value: "Security updates only", label: "Security updates only" },
            { value: "Long-tail support", label: "Long-tail support" }
          ])}
        </div>
        ${renderWorkflowCallout("CRA guardrail", "Record the support window and expected-use basis clearly enough that lifecycle and audit teams can later explain why the period is defensible.", "amber")}
        <article class="stack-card">
          <strong>What product management must confirm</strong>
          <p>Support period, update policy, and long-tail ownership must remain easy to inspect because they will later drive both customer commitments and lifecycle evidence.</p>
        </article>
      `;
    case 3:
      const activeBomKind = getOnboardingBomManagerKind();
      const sbomLibrary = getOnboardingBomLibraryView("SBOM");
      const hbomLibrary = getOnboardingBomLibraryView("HBOM");
      const activeLibrary = activeBomKind === "HBOM" ? hbomLibrary : sbomLibrary;
      const selectedDocument =
        activeLibrary.rows.find(
          (item) => item.id === activeLibrary.selectedDocumentId,
        ) || activeLibrary.rows[0] || null;
      const linkProductOptions = PRODUCT_RECORDS.map((item) => ({
        value: item.id,
        label: `${item.model} / ${item.release}`,
      }));
      const selectedLinkProductId =
        activeLibrary.selectedProductReleaseId ||
        linkProductOptions[0]?.value ||
        "";

      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_sbom_linkage_id", "SBOM linkage ID", "", "Optional: enter current SBOM linkage ID")}
          ${renderTextField("pm_hbom_linkage_id", "HBOM linkage ID", "", "Optional: enter current HBOM linkage ID")}
          ${renderTextField("pm_release_binding", "Release binding note", "", "Example: NX-500 / 1.0.0")}
          ${renderTextField("pm_hardware_binding", "Hardware binding note", "", "Example: NX-500 / Rev A")}
        </div>
        <div class="onboard-bom-kind-switch">
          <button
            type="button"
            class="ghost-btn${activeBomKind === "SBOM" ? " is-active" : ""}"
            data-onboard-bom-kind="SBOM"
            ${renderTitleAttr("Switch to the SBOM upload and linking manager.")}
          >SBOM manager ${renderChip(`${sbomLibrary.rows.length}`, "teal")}</button>
          <button
            type="button"
            class="ghost-btn${activeBomKind === "HBOM" ? " is-active" : ""}"
            data-onboard-bom-kind="HBOM"
            ${renderTitleAttr("Switch to the HBOM upload and linking manager.")}
          >HBOM manager ${renderChip(`${hbomLibrary.rows.length}`, "amber")}</button>
        </div>
        <div class="onboard-bom-manager-shell">
          <section class="onboard-bom-manager-column">
            <article
              class="onboard-bom-dropzone"
              data-onboard-bom-dropzone="${activeBomKind}"
              ${renderTitleAttr(`Drag and drop one ${activeBomKind} file here, or click to choose manually.`)}
            >
              <p class="eyebrow">${escapeHtml(activeBomKind)} upload</p>
              <strong>Drag and drop ${escapeHtml(activeBomKind)} file</strong>
              <p>Or click to choose file manually. Upload uses the shared SSO file gateway.</p>
              <button
                type="button"
                class="ghost-btn"
                data-onboard-bom-trigger="${activeBomKind}"
              >Choose file</button>
              <input
                class="onboarding-bom-file-input"
                type="file"
                data-onboard-bom-manager-file-input="${activeBomKind}"
                accept="${escapeHtml(getBomUploadAcceptString(activeBomKind))}"
              />
            </article>
            <div class="facts-grid facts-grid--compact">
              ${renderFact(
                "Current linkage",
                activeBomKind === "SBOM"
                  ? sbomLinkageId || "Not linked yet"
                  : hbomLinkageId || "Not linked yet",
              )}
              ${renderFact(
                "Binding",
                activeBomKind === "SBOM"
                  ? releaseBinding ||
                      (model && releaseVersion
                        ? `${model} / ${releaseVersion}`
                        : "Not set yet")
                  : hardwareBinding ||
                      (model && variant ? `${model} / ${variant}` : "Not set yet"),
              )}
              ${renderFact("Upload status", humanizeWorkflowState(activeLibrary.status))}
              ${renderFact("Manager note", activeLibrary.detail || "Ready")}
            </div>
          </section>
          <section class="onboard-bom-manager-column onboard-bom-manager-column--wide">
            <div class="onboard-bom-search-row">
              <label class="workflow-field workflow-field--full">
                <span>Search ${escapeHtml(activeBomKind)} library</span>
                <input
                  type="search"
                  data-onboard-bom-search="${activeBomKind}"
                  value="${escapeHtml(activeLibrary.search)}"
                  placeholder="${escapeHtml(`Search by ${activeBomKind} number, file name, logical key, or linked model`)}"
                />
              </label>
              <button
                type="button"
                class="ghost-btn"
                data-onboard-bom-refresh="${activeBomKind}"
              >Refresh</button>
            </div>
            ${
              activeLibrary.rows.length
                ? `
                  <div class="onboard-bom-library-list">
                    ${activeLibrary.rows
                      .map((item) => {
                        const selected = selectedDocument?.id === item.id;
                        return `
                          <button
                            type="button"
                            class="onboard-bom-library-row${selected ? " is-selected" : ""}"
                            data-onboard-bom-row="${escapeHtml(item.id)}"
                            data-onboard-bom-kind="${activeBomKind}"
                          >
                            <div class="onboard-bom-library-row-head">
                              <strong>${escapeHtml(item.bomNumber || item.id)}</strong>
                              ${renderChip(`${item.linkedProductCount} linked`, item.linkedProductCount ? "teal" : "navy")}
                            </div>
                            <p>${escapeHtml(item.fileName || "No file name recorded")}</p>
                            <small>${escapeHtml(item.versionLabel || "No version label")} · ${escapeHtml(item.uploadedAt || "Not uploaded yet")}</small>
                            <small>${escapeHtml(item.linkedProducts.length ? item.linkedProducts.map((linked) => linked.label).join(", ") : "No linked product model yet")}</small>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>
                `
                : `
                  <div class="empty-card">
                    ${
                      activeLibrary.status === "loading"
                        ? `Loading ${activeBomKind} library...`
                        : `No ${activeBomKind} file matches this filter yet.`
                    }
                  </div>
                `
            }
            <div class="onboard-bom-action-row">
              <button
                type="button"
                class="primary-btn"
                data-onboard-bom-use="${activeBomKind}"
                ${selectedDocument ? "" : "disabled"}
              >Use selected ${escapeHtml(activeBomKind)} in this onboarding</button>
              <label class="workflow-field">
                <span>Link selected ${escapeHtml(activeBomKind)} to existing product release</span>
                <select data-onboard-bom-link-product-select="${activeBomKind}">
                  <option value="">Select product release</option>
                  ${linkProductOptions
                    .map(
                      (item) =>
                        `<option value="${escapeHtml(item.value)}"${
                          item.value === selectedLinkProductId ? " selected" : ""
                        }>${escapeHtml(item.label)}</option>`,
                    )
                    .join("")}
                </select>
              </label>
              <button
                type="button"
                class="ghost-btn"
                data-onboard-bom-link-product="${activeBomKind}"
                ${selectedDocument && selectedLinkProductId ? "" : "disabled"}
              >Link selected ${escapeHtml(activeBomKind)}</button>
            </div>
            ${
              selectedDocument?.linkedProducts.length
                ? `
                  <div class="onboard-bom-linked-products">
                    <strong>Linked product releases</strong>
                    <div class="chip-row">
                      ${selectedDocument.linkedProducts
                        .map(
                          (item) => `
                            <button
                              type="button"
                              class="ghost-btn ghost-btn--compact"
                              data-onboard-bom-unlink-product="${escapeHtml(item.productReleaseId)}"
                              data-onboard-bom-kind="${activeBomKind}"
                              data-onboard-bom-document-id="${escapeHtml(selectedDocument.id)}"
                            >Unlink ${escapeHtml(item.label)}</button>
                          `,
                        )
                        .join("")}
                    </div>
                  </div>
                `
                : ""
            }
          </section>
        </div>
        ${renderWorkflowCallout("Step-by-step delivery", "Use SBOM and HBOM managers separately. Each upload goes through SSO, shows up in its library list, and can be linked to multiple product releases.", "teal")}
      `;
    case 4:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_reporting_contact", "Reporting contact", "", "Example: product-security@example.com", "email")}
          ${renderTextField("pm_cvd_policy", "CVD policy", "", "Example: https://example.com/security", "url")}
          ${renderSelectField("pm_user_update_behavior", "User-facing update behavior", "", [
            { value: "", label: "Select update behavior", disabled: true },
            { value: "Customer advisory + portal banner", label: "Customer advisory + portal banner" },
            { value: "Email advisory only", label: "Email advisory only" },
            { value: "Portal notice only", label: "Portal notice only" }
          ])}
          ${renderSelectField("pm_auto_update", "Automatic update behavior", "", [
            { value: "", label: "Select automatic update behavior", disabled: true },
            { value: "Disabled by default for critical plants", label: "Disabled by default for critical plants" },
            { value: "Manual approval required", label: "Manual approval required" },
            { value: "Enabled for low-risk updates", label: "Enabled for low-risk updates" }
          ])}
        </div>
        <article class="stack-card">
          <strong>Disclosure posture</strong>
          <p>Users need a visible vulnerability-reporting contact and a clear update path before the product is published into the managed portfolio.</p>
        </article>
      `;
    case 5:
      return `
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Publish checklist</strong>
                <p>The onboarding flow should end with a concrete go/no-go list, not a generic success toast.</p>
              </div>
              ${renderChip(`${onboardingReadyCount} / ${onboardingChecklist.length} ready`, onboardingReadyCount === onboardingChecklist.length ? "green" : "amber")}
            </div>
            <ul class="simple-list">
              ${onboardingChecklist
                .map((item) => `<li>${escapeHtml(item.label)}${item.ready ? "" : " (missing)"}</li>`)
                .join("")}
            </ul>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Publish handoff</strong>
                <p>Once published, the product becomes visible to PSIRT, lifecycle review, and audit readiness.</p>
              </div>
              ${renderChip("Cross-role", "teal")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Notify", "PSIRT and Legal")}
              ${renderKeyValueRow("Retain", "Onboarding evidence bundle")}
              ${renderKeyValueRow("Next queue", "Products / Lifecycle")}
            </div>
          </article>
        </div>
        ${renderWorkflowCallout("Before publish", "Resolve the support-period justification so CRA lifecycle expectations remain defensible from day one.", "amber")}
      `;
    default:
      return "";
  }
}

function renderProductChangeStep(stepIndex: number, portfolio: ProductPortfolioRecord[]) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const selectedProductId = getWorkflowFieldValue("pm_change_product", scopedProducts[0]?.id ?? "");
  const selectedProduct = scopedProducts.find((item) => item.id === selectedProductId) ?? scopedProducts[0] ?? null;
  const selectedRow = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;

  const changeProductInfo = getWorkflowFieldValue("pm_change_product_info", "1") === "1";
  const changeBom = getWorkflowFieldValue("pm_change_bom", "1") === "1";
  const changeSupport = getWorkflowFieldValue("pm_change_support", "1") === "1";

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField(
            "pm_change_product",
            "Product",
            selectedProductId,
            scopedProducts.map((item) => ({
              value: item.id,
              label: `${item.model} / ${item.release} (${item.family})`
            }))
          )}
        </div>
        <article class="stack-card">
          <strong>What do you want to change?</strong>
          <div class="chip-row">
            <label class="chip-control">
              <input type="checkbox" data-field-key="pm_change_product_info" value="1"${changeProductInfo ? " checked" : ""} />
              Product information
            </label>
            <label class="chip-control">
              <input type="checkbox" data-field-key="pm_change_bom" value="1"${changeBom ? " checked" : ""} />
              Update SBOM/HBOM
            </label>
            <label class="chip-control">
              <input type="checkbox" data-field-key="pm_change_support" value="1"${changeSupport ? " checked" : ""} />
              Update support period
            </label>
          </div>
        </article>
        ${renderWorkflowCallout("Slim flow", "Only the selected change tracks should be updated. Unselected tracks can be skipped in one click.", "teal")}
      `;
    case 1:
      if (!changeProductInfo) {
        return `<div class="empty-card">Product information update is not selected. Keep this step as-is and continue.</div>`;
      }

      return `
        <div class="workflow-form-grid">
          ${renderCraOwnerSelectField("pm_change_owner", "Owner", selectedProduct?.owner ?? "")}
          ${renderTextField("pm_change_region", "Region", selectedProduct?.region ?? "", "Enter support region")}
          ${renderTextField("pm_change_release", "Release", selectedProduct?.release ?? "", "Enter current release")}
          ${renderTextAreaField("pm_change_notes", "Change note", "", "Example: Updated owner and operating region after product-line realignment")}
        </div>
      `;
    case 2:
      if (!changeBom) {
        return `<div class="empty-card">SBOM/HBOM update is not selected. Continue to the next step.</div>`;
      }

      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_change_sbom_file", "SBOM file", "", "Example: gateway-1.2.0.spdx.json")}
          ${renderTextField("pm_change_hbom_file", "HBOM file", "", "Example: gateway-rev-b.xlsx")}
          ${renderTextField("pm_change_binding", "Release binding", selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "", "Enter release binding")}
          ${renderTextAreaField("pm_change_bom_reason", "BOM update reason", "", "Example: Added updated wireless module and refreshed third-party dependency list")}
        </div>
        ${renderWorkflowCallout("Keep it clean", "Upload only the changed BOM artefacts and keep the reason concise for future audit reuse.", "navy")}
      `;
    case 3:
      if (!changeSupport) {
        return `<div class="empty-card">Support-period update is not selected. Continue to review.</div>`;
      }

      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_change_support_start", "Support start", "", "Example: 2026-01", "month")}
          ${renderTextField("pm_change_support_end", "Support end", "", "Example: 2031-12", "month")}
          ${renderSelectField("pm_change_support_type", "Security support type", "", [
            { value: "", label: "Select support type", disabled: true },
            { value: "Full maintenance + security updates", label: "Full maintenance + security updates" },
            { value: "Security updates only", label: "Security updates only" },
            { value: "Long-tail support", label: "Long-tail support" }
          ])}
          ${renderTextAreaField("pm_change_support_basis", "Expected use basis", "", "Example: Support period extended to match the renewed field deployment contract")}
        </div>
      `;
    case 4:
      return `
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Selected product</strong>
                <p>${selectedProduct ? `${escapeHtml(selectedProduct.model)} / ${escapeHtml(selectedProduct.release)}` : "No product selected"}</p>
              </div>
              ${renderChip(selectedProduct ? "Ready to save" : "Selection needed", selectedProduct ? "green" : "amber")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Product information", changeProductInfo ? "Will update" : "No change")}
              ${renderKeyValueRow("SBOM/HBOM", changeBom ? "Will update" : "No change")}
              ${renderKeyValueRow("Support period", changeSupport ? "Will update" : "No change")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Current product baseline</strong>
                <p>Quick status snapshot before you save this change package.</p>
              </div>
              ${renderChip(selectedRow?.evidenceState ?? "No record", selectedRow ? "teal" : "amber")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("SBOM", selectedRow?.sbomStatus ?? "-")}
              ${renderKeyValueRow("HBOM", selectedRow?.hbomStatus ?? "-")}
              ${renderKeyValueRow("Reporting", selectedRow?.reportingState ?? "-")}
              ${renderKeyValueRow("Next action", selectedRow?.nextAction ?? "-")}
            </div>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderProductFollowUpStep(stepIndex: number, portfolio: ProductPortfolioRecord[]) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const selectedProductId = getWorkflowFieldValue("pm_followup_product", scopedProducts[0]?.id ?? "");
  const selectedProduct = scopedProducts.find((item) => item.id === selectedProductId) ?? scopedProducts[0] ?? null;
  const selectedPortfolio = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;
  const relatedObligations = getCurrentScopedObligations().filter(
    (item) => item.affectedProductIds.includes(selectedProduct?.id ?? ""),
  );

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField(
            "pm_followup_product",
            "Product",
            selectedProductId,
            scopedProducts.map((item) => ({
              value: item.id,
              label: `${item.model} / ${item.release} (${item.family})`,
            })),
          )}
          ${renderTextAreaField(
            "pm_followup_case_note",
            "Current follow-up summary",
            "",
            "Example: PSIRT flagged this release for BOM refresh and support-note alignment.",
          )}
        </div>
        ${renderWorkflowCallout(
          "Case-centric product follow-up",
          "Pick one product first, then keep owner, BOM state, and next action explicit so the queue is easy for the next role to continue.",
          "teal",
        )}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderCraOwnerSelectField("pm_followup_owner", "Product owner", selectedProduct?.owner ?? "")}
          ${renderTextField("pm_followup_region", "Region", selectedProduct?.region ?? "", "Enter operating region")}
          ${renderTextField("pm_followup_release", "Release", selectedProduct?.release ?? "", "Enter release version")}
          ${renderTextAreaField(
            "pm_followup_change_summary",
            "Owner update note",
            "",
            "Example: Ownership moved to gateway PMO after latest tenant rollout.",
          )}
        </div>
        <article class="stack-card">
          <strong>Current product snapshot</strong>
          <p>${escapeHtml(
            selectedPortfolio
              ? `${selectedPortfolio.product.model} / ${selectedPortfolio.product.release} · ${selectedPortfolio.reportingState}`
              : "No portfolio row found for this product selection.",
          )}</p>
        </article>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("pm_followup_sbom_state", "SBOM status", "", [
            { value: "", label: "Select SBOM status", disabled: true },
            { value: "Up to date", label: "Up to date" },
            { value: "Missing SBOM", label: "Missing SBOM" },
            { value: "Needs refresh", label: "Needs refresh" },
          ])}
          ${renderSelectField("pm_followup_hbom_state", "HBOM status", "", [
            { value: "", label: "Select HBOM status", disabled: true },
            { value: "Up to date", label: "Up to date" },
            { value: "Missing HBOM", label: "Missing HBOM" },
            { value: "Needs refresh", label: "Needs refresh" },
          ])}
          ${renderTextAreaField(
            "pm_followup_bom_action",
            "BOM follow-up action",
            "",
            "Example: Request supplier revision delta and bind new SBOM/HBOM to release 0.86.0.",
          )}
          ${renderTextField(
            "pm_followup_due",
            "Target due time",
            "",
            "Select target due time",
            "datetime-local",
          )}
        </div>
        <div class="key-value-list">
          ${renderKeyValueRow("Open obligations on this product", `${relatedObligations.filter((item) => item.isOpen).length}`)}
          ${renderKeyValueRow(
            "Most urgent lane",
            relatedObligations.sort(compareObligations)[0]?.type || "No linked lane",
          )}
          ${renderKeyValueRow(
            "Most urgent blocker",
            relatedObligations.sort(compareObligations)[0]?.blocker || "No blocker",
          )}
        </div>
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderTextAreaField(
            "pm_followup_next_action",
            "Next action for queue",
            "",
            "Example: After BOM refresh package is attached, move this product to lifecycle confirmation.",
          )}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Product</strong>
                <p>${escapeHtml(selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "No selection")}</p>
              </div>
              ${renderChip(selectedProduct ? "Selected" : "Required", selectedProduct ? "green" : "amber")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Owner", formatWorkflowFieldValue("pm_followup_owner", getWorkflowFieldValue("pm_followup_owner", selectedProduct?.owner ?? "")))}
              ${renderKeyValueRow("SBOM", getWorkflowFieldValue("pm_followup_sbom_state", "Not set"))}
              ${renderKeyValueRow("HBOM", getWorkflowFieldValue("pm_followup_hbom_state", "Not set"))}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Handoff note</strong>
                <p>${escapeHtml(getWorkflowFieldValue("pm_followup_next_action", "Not set yet"))}</p>
              </div>
              ${renderChip("Save to product queue", "teal")}
            </div>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderProductScanReviewStep(stepIndex: number) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const selectedProductId = getWorkflowFieldValue("pm_scan_product", scopedProducts[0]?.id ?? "");
  const selectedProduct = scopedProducts.find((item) => item.id === selectedProductId) ?? scopedProducts[0] ?? null;
  const baselineOptions = selectedProduct
    ? BASELINE_RECORDS.filter((item) => selectedProduct.linkedBaselineIds.includes(item.id))
    : [];
  const selectedBaselineId = getWorkflowFieldValue("pm_scan_baseline", baselineOptions[0]?.id ?? "");
  const selectedBaseline = baselineOptions.find((item) => item.id === selectedBaselineId) ?? baselineOptions[0] ?? null;

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField(
            "pm_scan_product",
            "Product release",
            selectedProductId,
            scopedProducts.map((item) => ({
              value: item.id,
              label: `${item.model} / ${item.release} (${item.family})`,
            })),
          )}
          ${renderSelectField(
            "pm_scan_baseline",
            "Linked baseline",
            selectedBaselineId,
            baselineOptions.length
              ? baselineOptions.map((item) => ({
                  value: item.id,
                  label: `${item.name} (${item.type})`,
                }))
              : [{ value: "", label: "No linked baseline for this product", disabled: true }],
          )}
          ${renderTextField(
            "pm_scan_cycle_at",
            "Scan cycle time",
            "",
            "Select scan cycle time",
            "datetime-local",
          )}
        </div>
        <article class="stack-card">
          <strong>Baseline context</strong>
          <p>${escapeHtml(
            selectedBaseline
              ? `${selectedBaseline.name} · ${selectedBaseline.lastScan} · ${selectedBaseline.status}`
              : "No linked baseline selected yet.",
          )}</p>
        </article>
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("pm_scan_result", "Scan result", "", [
            { value: "", label: "Select scan result", disabled: true },
            { value: "No issue found", label: "No issue found" },
            { value: "Potential vulnerability found", label: "Potential vulnerability found" },
            { value: "Confirmed vulnerability found", label: "Confirmed vulnerability found" },
          ])}
          ${renderTextField(
            "pm_scan_reference",
            "Reference (CVE / ticket)",
            "",
            "Example: CVE-2026-12345",
          )}
          ${renderTextAreaField(
            "pm_scan_findings",
            "Finding summary",
            "",
            "Example: Scanner flagged vulnerable dependency in gateway authentication module; awaiting supplier revision map.",
          )}
        </div>
        ${renderWorkflowCallout(
          "Keep finding summary compact",
          "Write one concise finding summary that downstream PSIRT and compliance teams can read without re-parsing raw scan logs.",
          "amber",
        )}
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderCraOwnerSelectField("pm_scan_owner", "Action owner", selectedProduct?.owner ?? "")}
          ${renderTextField(
            "pm_scan_due",
            "Next review due",
            "",
            "Select next review due time",
            "datetime-local",
          )}
          ${renderTextAreaField(
            "pm_scan_next_action",
            "Next action",
            "",
            "Example: Request patched component list and trigger a focused rescanning cycle.",
          )}
          ${renderTextAreaField(
            "pm_scan_escalation_note",
            "Escalation note",
            "",
            "Optional: explain if this finding should be escalated to PSIRT intake immediately.",
          )}
        </div>
      `;
    case 3:
      return `
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Selected scope</strong>
                <p>${escapeHtml(selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "No product selected")}</p>
              </div>
              ${renderChip(selectedBaseline ? selectedBaseline.type : "No baseline", selectedBaseline ? "teal" : "amber")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Scan result", getWorkflowFieldValue("pm_scan_result", "Not set"))}
              ${renderKeyValueRow("Reference", getWorkflowFieldValue("pm_scan_reference", "Not set"))}
              ${renderKeyValueRow("Owner", formatWorkflowFieldValue("pm_scan_owner", getWorkflowFieldValue("pm_scan_owner", selectedProduct?.owner ?? "")))}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Next action package</strong>
                <p>${escapeHtml(getWorkflowFieldValue("pm_scan_next_action", "Not set yet"))}</p>
              </div>
              ${renderChip("Ready to save", "green")}
            </div>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderProductSupportUpdateStep(stepIndex: number, portfolio: ProductPortfolioRecord[]) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const selectedProductId = getWorkflowFieldValue("pm_support_product", scopedProducts[0]?.id ?? "");
  const selectedProduct = scopedProducts.find((item) => item.id === selectedProductId) ?? scopedProducts[0] ?? null;
  const selectedPortfolio = portfolio.find((item) => item.product.id === selectedProduct?.id) ?? null;

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField(
            "pm_support_product",
            "Product",
            selectedProductId,
            scopedProducts.map((item) => ({
              value: item.id,
              label: `${item.model} / ${item.release} (${item.family})`,
            })),
          )}
          ${renderReadonlyField(
            "Current support state",
            selectedProduct?.supportStatus ?? "No product selected",
          )}
          ${renderReadonlyField(
            "Lifecycle review due",
            selectedPortfolio?.lifecycleReviewDue ?? "Not set",
          )}
        </div>
        ${renderWorkflowCallout(
          "Lifecycle first",
          "Start by selecting one release. Keep support updates lane-bound to avoid mixing different product timelines in one save.",
          "navy",
        )}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_support_start", "Support start", "", "Example: 2026-01", "month")}
          ${renderTextField("pm_support_end", "Support end", "", "Example: 2031-12", "month")}
          ${renderSelectField("pm_support_type", "Security support type", "", [
            { value: "", label: "Select support type", disabled: true },
            { value: "Full maintenance + security updates", label: "Full maintenance + security updates" },
            { value: "Security updates only", label: "Security updates only" },
            { value: "Long-tail support", label: "Long-tail support" },
          ])}
          ${renderTextAreaField(
            "pm_support_basis",
            "Expected use basis",
            "",
            "Example: Extended support aligns with long-tail deployment commitments in regulated sites.",
          )}
        </div>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextField(
            "pm_support_reporting_contact",
            "Reporting contact",
            "",
            "Example: product-security@theonelab.co",
            "email",
          )}
          ${renderTextField(
            "pm_support_cvd_policy",
            "CVD policy URL",
            "",
            "Example: https://security.theonelab.co/cvd",
            "url",
          )}
          ${renderSelectField("pm_support_user_update_behavior", "User update behavior", "", [
            { value: "", label: "Select behavior", disabled: true },
            { value: "Customer advisory + portal banner", label: "Customer advisory + portal banner" },
            { value: "Email advisory only", label: "Email advisory only" },
            { value: "Portal notice only", label: "Portal notice only" },
          ])}
          ${renderSelectField("pm_support_auto_update", "Auto update behavior", "", [
            { value: "", label: "Select auto update behavior", disabled: true },
            { value: "Manual approval required", label: "Manual approval required" },
            { value: "Disabled by default for critical plants", label: "Disabled by default for critical plants" },
            { value: "Enabled for low-risk updates", label: "Enabled for low-risk updates" },
          ])}
        </div>
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderCraOwnerSelectField("pm_support_owner", "Lifecycle owner", selectedProduct?.owner ?? "")}
          ${renderTextAreaField(
            "pm_support_handoff_note",
            "Lifecycle handoff note",
            "",
            "Example: Support window updated and disclosure contact confirmed; retain this update with BOM linkage evidence.",
          )}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Selected release</strong>
                <p>${escapeHtml(selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "No selection")}</p>
              </div>
              ${renderChip(selectedProduct ? "Scoped" : "Required", selectedProduct ? "green" : "amber")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Support start", getWorkflowFieldValue("pm_support_start", "Not set"))}
              ${renderKeyValueRow("Support end", getWorkflowFieldValue("pm_support_end", "Not set"))}
              ${renderKeyValueRow("Support type", getWorkflowFieldValue("pm_support_type", "Not set"))}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Handoff</strong>
                <p>${escapeHtml(getWorkflowFieldValue("pm_support_handoff_note", "Not set yet"))}</p>
              </div>
              ${renderChip("Save lifecycle update", "teal")}
            </div>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderPsirtTriageStep(stepIndex: number) {
  const draft = getPsirtIntakeDraft();
  const caseRecord = draft.caseRecord;
  const product = draft.product;
  const baseline = draft.baseline;
  const relatedBaselines = draft.relatedBaselines;
  const siblingProducts = product
    ? PRODUCT_RECORDS.filter((item) => item.family === product.family)
    : [];

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("psirt_source_type", "Source type", draft.sourceType, buildPsirtSourceOptions())}
          ${renderTextField("psirt_source_time", "Intake received at", draft.receivedAtInput, "Select intake time", "datetime-local")}
          ${renderTextField("psirt_reference_id", "Reference ID", draft.referenceId, "Example: CVE-2026-12345, ticket, email thread, or regulator notice")}
          ${renderCraOwnerSelectField("psirt_owner", "Assigned analyst", draft.owner)}
          ${renderTextField("psirt_source_contact", "Reporter / source", draft.sourceContact, "Example: reporter@email.com or authority case officer")}
          ${renderTextAreaField("psirt_source_summary", "Intake summary", draft.sourceSummary, "Example: Customer reported active exploitation on NX-500 gateways in EU plants")}
        </div>
        ${
          draft.automatedAlert
            ? `
              <article class="workflow-surface">
                <p class="eyebrow">Automated alert content</p>
                <div class="facts-grid">
                  ${renderFact("Alert case", draft.automatedAlert.caseRecord.vulnerability)}
                  ${renderFact("Severity", draft.automatedAlert.caseRecord.severity)}
                  ${renderFact("Last scan", draft.automatedAlert.latestScanAt)}
                  ${renderFact("Scan status", draft.automatedAlert.latestScanStatus)}
                </div>
                <div class="key-value-list">
                  ${renderKeyValueRow("Affected products", draft.automatedAlert.products.map((item) => `${item.model} / ${item.release}`).join(", ") || "No linked product yet")}
                  ${renderKeyValueRow("Linked baselines", draft.automatedAlert.baselines.map((item) => `${item.type}: ${item.name}`).join(", ") || "No linked baseline yet")}
                  ${renderKeyValueRow("Alert reference", draft.automatedAlert.caseRecord.references.join(" / ") || draft.automatedAlert.caseRecord.id)}
                  ${renderKeyValueRow("Alert origin", draft.automatedAlert.caseRecord.discoverySource)}
                </div>
              </article>
            `
            : ""
        }
        ${renderWorkflowCallout("Start from any credible intake", "The intake can come from an automated scan, a customer email, public reporting, or a competent-authority notice. CRA timing still needs PSIRT to validate awareness, affected scope, and the reporting trigger.", "navy")}
      `;
    case 1:
      return `
        <div class="workflow-split">
          <article class="workflow-surface">
            <p class="eyebrow">Affected release and linkage</p>
            <div class="workflow-form-grid">
              ${renderSelectField("psirt_product_release_id", "Affected product / release", draft.product?.id ?? "", buildPsirtProductOptions())}
              ${renderSelectField("psirt_evidence_path", "Evidence path", draft.evidencePath, [
                { value: "", label: "Select evidence path", disabled: true },
                { value: "Scanner correlation", label: "Scanner correlation" },
                { value: "Customer-provided evidence", label: "Customer-provided evidence" },
                { value: "Public reporting and analyst validation", label: "Public reporting and analyst validation" },
                { value: "Competent authority notice", label: "Competent authority notice" },
                { value: "Supplier disclosure", label: "Supplier disclosure" },
                { value: "Needs manual product mapping", label: "Needs manual product mapping" }
              ])}
              ${renderTextAreaField("psirt_scope_summary", "Affected scope summary", draft.scopeSummary, "Example: NX-500 / 1.0.0 deployed in EU plants; exact site count still being confirmed")}
            </div>
            <div class="compact-list">
              ${(relatedBaselines.length ? relatedBaselines : baseline ? [baseline] : [])
                .map(
                  (item) => `
                    <div class="compact-row compact-row--static">
                      <div>
                        <strong>${escapeHtml(item.name)}</strong>
                        <small>${escapeHtml(item.type)} · ${escapeHtml(item.lastScan)} · ${escapeHtml(item.mappingQuality)}</small>
                      </div>
                      ${renderChip(item.status, item.scanLogs[0]?.tone ?? "navy")}
                    </div>
                  `
                )
                .join("") || `<div class="empty-card">No linked baseline is attached to this live case yet.</div>`}
            </div>
          </article>
          <article class="workflow-surface">
            <p class="eyebrow">Current product context</p>
            <div class="compact-list">
              ${(siblingProducts.length ? siblingProducts : product ? [product] : [])
                .map(
                  (item) => `
                    <div class="compact-row compact-row--static">
                      <div>
                        <strong>${escapeHtml(item.model)} / ${escapeHtml(item.release)}</strong>
                        <small>${escapeHtml(item.supportStatus)} · ${escapeHtml(item.region)}</small>
                      </div>
                      ${renderChip(item.id === product.id ? "Affected" : "Same family", item.id === product.id ? "rose" : "navy")}
                    </div>
                  `
                )
                .join("") || `<div class="empty-card">You can create an intake case without linking a product yet, but CRA impact assessment will be incomplete until the product scope is mapped.</div>`}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Mapped release", product ? `${product.model} / ${product.release}` : "Not linked yet")}
              ${renderKeyValueRow("SBOM correlation", baseline?.name ?? "No linked baseline yet")}
              ${renderKeyValueRow("HBOM correlation", baseline ? "Check linked HBOM coverage" : "No linked baseline yet")}
              ${renderKeyValueRow("Component match", draft.referenceId || "No component or CVE reference yet")}
              ${renderKeyValueRow("Mapping exceptions", baseline?.mappingQuality ?? "No mapping signal yet")}
            </div>
          </article>
        </div>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextAreaField("psirt_exploit_path", "Exploit path", draft.exploitability, "Example: Unauthenticated remote request can trigger arbitrary session takeover")}
          ${renderTextAreaField("psirt_lab_evidence", "Validation evidence", draft.validationEvidence, "Example: Customer logs, lab reproduction, or scan correlation that supports the finding")}
          ${renderSelectField("psirt_false_positive_test", "Validation state", draft.validationState, [
            { value: "", label: "Select validation state", disabled: true },
            { value: "Likely real finding", label: "Likely real finding" },
            { value: "Needs more reproduction", label: "Needs more reproduction" },
            { value: "Likely false positive", label: "Likely false positive" }
          ])}
          ${renderTextAreaField("psirt_customer_effect", "Customer effect", draft.customerImpact, "Example: Remote telemetry service may be interrupted for affected operators")}
          ${renderTextAreaField("psirt_initial_mitigation", "Initial mitigation path", draft.initialMitigation, "Example: Disable exposed service and isolate the management interface")}
          ${renderTextAreaField("psirt_initial_workaround", "Initial workaround", draft.initialWorkaround, "Example: Block the affected port at the firewall until a fix is ready")}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Exploit path</strong>
                <p>${escapeHtml(draft.exploitability)}</p>
              </div>
              ${renderChip(draft.validationState, draft.validationState === "Likely real finding" ? "amber" : draft.validationState === "Likely false positive" ? "navy" : "teal")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Evidence path</strong>
                <p>${escapeHtml(draft.evidencePath)}</p>
              </div>
              ${renderChip("Needs intake note", "navy")}
            </div>
          </article>
        </div>
        <div class="facts-grid">
          ${renderFact("Source type", draft.sourceType)}
          ${renderFact("Linked product", product ? `${product.model} / ${product.release}` : "Not linked yet")}
          ${renderFact("Customer effect", draft.customerImpact)}
          ${renderFact("Evidence note", draft.validationEvidence)}
        </div>
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("psirt_severity", "Severity", draft.severity, [
            { value: "", label: "Select severity", disabled: true },
            { value: "Critical", label: "Critical" },
            { value: "High", label: "High" },
            { value: "Medium", label: "Medium" }
          ])}
          ${renderSelectField("psirt_case_type", "Current case classification", draft.caseType, [
            { value: "", label: "Select case classification", disabled: true },
            { value: "Other vulnerability", label: "Other vulnerability / assessment in progress" },
            { value: "Actively exploited vulnerability", label: "Actively exploited vulnerability" },
            { value: "Severe incident", label: "Severe incident" }
          ])}
          ${renderSelectField("psirt_confidence", "Confidence level", draft.confidenceLevel, [
            { value: "", label: "Select confidence level", disabled: true },
            { value: "Low", label: "Low" },
            { value: "Medium", label: "Medium" },
            { value: "High", label: "High" }
          ])}
          ${renderTextAreaField("psirt_timing_basis", "Awareness basis", draft.awarenessBasis, "Example: Awareness is not locked until PSIRT confirms the shipped release and reportability trigger")}
          ${renderTextAreaField("psirt_next_action", "Next action", draft.nextAction, "Example: Confirm affected releases, validate exploit path, and prepare the CRA trigger decision")}
          ${renderReadonlyField("Next review due", draft.nextDueInput, draft.nextDueSummary)}
        </div>
        ${renderWorkflowCallout("Separate intake from CRA trigger", "A customer report or authority notice can justify immediate escalation, but PSIRT still has to lock the awareness basis and decide whether the case is an actively exploited vulnerability, a severe incident, or a non-reportable vulnerability under assessment.", "amber")}
      `;
    case 4:
      return `
        <div class="lane-grid">
          <article class="lane-card lane-card--navy">
            <strong>Assessment in progress</strong>
            <p>Create a tenant case, keep the evidence path open, and continue validating scope or trigger.</p>
            ${renderChip(draft.caseType === "Other vulnerability" ? "Selected" : "Optional", draft.caseType === "Other vulnerability" ? "amber" : "navy")}
          </article>
          <article class="lane-card lane-card--teal">
            <strong>Actively exploited vulnerability</strong>
            <p>Open the reportable case now and let 24h / 72h / final reporting rails bootstrap automatically.</p>
            ${renderChip(draft.caseType === "Actively exploited vulnerability" ? "Selected" : "Optional", draft.caseType === "Actively exploited vulnerability" ? "rose" : "teal")}
          </article>
          <article class="lane-card lane-card--navy">
            <strong>Severe incident</strong>
            <p>Create the incident case now so CRA filing preparation and authority coordination can start immediately.</p>
            ${renderChip(draft.caseType === "Severe incident" ? "Selected" : "Optional", draft.caseType === "Severe incident" ? "rose" : "navy")}
          </article>
          <article class="lane-card lane-card--navy">
            <strong>Product linkage can follow later</strong>
            <p>If the intake source is credible but product scope is still incomplete, create the case first and refine the product mapping after intake.</p>
            ${renderChip(product ? "Linked now" : "Link later", product ? "green" : "amber")}
          </article>
        </div>
        <article class="stack-card">
          <strong>Next action</strong>
          <p>${escapeHtml(draft.nextAction)}</p>
        </article>
      `;
    default:
      return "";
  }
}

function renderPsirtReportabilityStep(stepIndex: number, obligations: ReportingObligation[]) {
  const { caseRecord, product } = getPsirtFocus();
  const availableReports = getPsirtAvailableReports(caseRecord?.id);
  const activeLane = caseRecord ? getSelectedWorkflowObligation(caseRecord.id) : null;

  if (!caseRecord) {
    return renderWorkflowUnavailable(
      "No CRA-prep case selected",
      "Select a tenant security case inside this wizard first so PSIRT can lock awareness, review the trigger, and prepare the filing handoff.",
    );
  }

  const stagedReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "72h Notification");
  const primaryReport = getPsirtPrimaryReport();
  const tracks = [
    ...caseRecord.legalClocks.map((clock) => ({
      id: clock.id,
      label: clock.label,
      state: clock.state,
      owner: formatWorkflowFieldValue(
        clock.label === "24h Early Warning"
          ? "psirt_24h_owner"
          : clock.label === "72h Notification"
            ? "psirt_72h_owner"
            : "psirt_final_owner",
        clock.owner,
      ),
      detail: clock.detail,
      due: clock.dueAt,
      evidence: ""
    })),
    {
      id: "user-notice",
      label: "Affected User Notice",
      state: caseRecord.userNotification.state,
      owner: formatWorkflowFieldValue(
        "psirt_notice_owner",
        caseRecord.userNotification.owner,
      ),
      detail: caseRecord.userNotification.detail,
      due: caseRecord.userNotification.dueAt,
      evidence: ""
    }
  ] satisfies CaseWorkflowStage[];

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderReadonlyField("Current case", caseRecord.vulnerability, caseRecord.caseType)}
          ${renderReadonlyField(
            "Current reporting lane",
            activeLane?.type || primaryReport?.type || "No active reporting lane",
            "This wizard stays bound to the lane you opened from the reporting board.",
          )}
          ${renderReadonlyField(
            "Linked product",
            product ? `${product.model} / ${product.release}` : "Not linked yet",
            product
              ? "This case is already linked to a tenant product release."
              : "You can still review awareness and reportability before the product release is linked.",
          )}
        </div>
        <div class="workflow-form-grid">
          ${renderTextField("psirt_awareness_signal", "Scan-derived awareness signal", caseRecord.awarenessDate, "Enter initial signal time")}
          ${renderSelectField("psirt_awareness_lock", "Awareness lock", getWorkflowFieldValue("psirt_awareness_lock", caseRecord.awarenessLockedAt || "Pending CRA awareness lock"), [
            { value: "Pending CRA awareness lock", label: "Pending CRA awareness lock" },
            ...(caseRecord.awarenessLockedAt && caseRecord.awarenessLockedAt !== "Pending CRA awareness lock"
              ? [{ value: caseRecord.awarenessLockedAt, label: `Locked at ${caseRecord.awarenessLockedAt}` }]
              : []),
            { value: "Locked during this review", label: "Locked during this review" }
          ])}
          ${renderCraOwnerSelectField("psirt_decision_owner", "Decision owner", caseRecord.craDecision.approvedBy)}
          ${renderTextAreaField("psirt_timing_basis", "Timing basis", caseRecord.craDecision.evidence || "", "Example: CRA awareness is locked only after PSIRT confirms shipped-release impact and reportability")}
        </div>
        ${renderWorkflowCallout("CRA timing rule", "Do not treat raw scanner time as the automatic legal start. Once awareness is defensibly locked for a reportable case, the 24h and 72h obligations become operationally binding.", "rose")}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("psirt_customer_scope", "Affected scope", caseRecord.customerImpact, "Describe affected products and deployments")}
          ${renderSelectField("psirt_trigger_test", "Current CRA trigger view", getWorkflowFieldValue("psirt_trigger_test", "Still under assessment"), [
            { value: "Still under assessment", label: "Still under assessment" },
            { value: "Actively exploited vulnerability", label: "Actively exploited vulnerability" },
            { value: "Severe incident", label: "Severe incident" },
            { value: "Not reportable vulnerability", label: "Not reportable vulnerability" }
          ])}
          ${renderTextAreaField("psirt_user_harm", "User or operator impact", caseRecord.workaround, "Describe operator guidance or likely user harm")}
          ${renderTextAreaField("psirt_scan_evidence_summary", "Scan evidence summary", "", "Example: Scan matched the affected component on the shipped release baseline; manual alias review still open")}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Actively exploited?</strong>
                <p>No approved field evidence of active exploitation yet.</p>
              </div>
              ${renderChip("Not proven", "navy")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Severe incident?</strong>
                <p>No confirmed severe-incident threshold based on current customer impact.</p>
              </div>
              ${renderChip("Not met", "navy")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Current outcome</strong>
                <p>${escapeHtml(caseRecord.reportability)}</p>
              </div>
              ${renderChip("Still open", "amber")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>User impact</strong>
                <p>${escapeHtml(product ? `${product.model} / ${product.release}` : "No linked product yet")} · ${escapeHtml(caseRecord.customerImpact)}</p>
              </div>
              ${renderChip(product ? "Monitor wording" : "Link product soon", product ? "teal" : "amber")}
            </div>
          </article>
        </div>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextAreaField("psirt_rationale", "Decision rationale", caseRecord.craDecision.rationale, "Record the reportability rationale")}
          ${renderTextAreaField("psirt_evidence_note", "Supporting evidence", caseRecord.craDecision.evidence, "Record the supporting evidence")}
        </div>
        <div class="workflow-split">
          <article class="workflow-surface">
            <p class="eyebrow">Decision rationale</p>
            <p class="lead">${escapeHtml(caseRecord.craDecision.rationale)}</p>
          </article>
          <article class="workflow-surface">
            <p class="eyebrow">Supporting evidence</p>
            <p class="lead">${escapeHtml(caseRecord.craDecision.evidence)}</p>
          </article>
        </div>
        ${renderWorkflowCallout("Record what is still uncertain", "Legal review needs the technical rationale and the remaining uncertainty side by side. Do not hide the open points inside long notes.", "teal")}
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderCraOwnerSelectField("psirt_24h_owner", "24h owner", tracks.find((item) => item.label === "24h Early Warning")?.owner ?? "PSIRT Manager")}
          ${renderCraOwnerSelectField("psirt_72h_owner", "72h owner", tracks.find((item) => item.label === "72h Notification")?.owner ?? "PSIRT Manager")}
          ${renderCraOwnerSelectField("psirt_final_owner", "Final report owner", tracks.find((item) => item.label === "Final Report")?.owner ?? "Compliance Manager")}
          ${renderCraOwnerSelectField("psirt_notice_owner", "Affected-user owner", tracks.find((item) => item.label === "Affected User Notice")?.owner ?? caseRecord.userNotification.owner ?? "Product Line Manager")}
          ${renderSelectField("psirt_track_state", "Reporting posture", getWorkflowFieldValue("psirt_track_state", caseRecord.reportability), [
            { value: "Assessment in progress", label: "Assessment in progress" },
            { value: "CRA reporting required", label: "CRA reporting required" },
            { value: "Not currently reportable", label: "Not currently reportable" }
          ])}
        </div>
        <div class="progress-rail workflow-progress-rail">
          ${tracks.map((item, index) => renderProgressStage(item, index, tracks.length)).join("")}
        </div>
        <article class="stack-card">
          <strong>Current reporting posture</strong>
          <p>${escapeHtml(stagedReport?.summary ?? "No staged draft exists yet.")}</p>
        </article>
      `;
    case 4:
      if (!availableReports.length) {
        return `
          <article class="stack-card">
            <strong>No generated report package yet</strong>
            <p>PSIRT can only approve a package after the case becomes reportable. This case is still <strong>${escapeHtml(caseRecord.caseType)}</strong>, so 24h / 72h / final packages do not exist yet.</p>
          </article>
          <article class="stack-card">
            <strong>Reclassify this case</strong>
            <p>If this case should be reportable under CRA, reclassify it as <strong>Actively exploited vulnerability</strong> to generate the required 24h / 72h / final report packages.</p>
            <div style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
              <button class="action-btn action-btn--teal" data-reclassify-case="${escapeHtml(caseRecord.id)}" data-reclassify-type="ACTIVELY_EXPLOITED_VULNERABILITY">Reclassify as actively exploited vulnerability</button>
              <button class="action-btn action-btn--navy" data-reclassify-case="${escapeHtml(caseRecord.id)}" data-reclassify-type="SEVERE_INCIDENT">Reclassify as severe incident</button>
            </div>
          </article>
        `;
      }

      const selectedObligation =
        obligations.find((item) => item.id === state.activeObligationId && item.caseId === caseRecord.id) ||
        obligations.find(
          (item) =>
            item.caseId === caseRecord.id &&
            item.type !== "Affected User Notice",
        ) ||
        null;
      const obligationLabel = selectedObligation?.type || primaryReport?.type || "Selected report";

      return `
        <article class="workflow-callout workflow-callout--amber">
          <strong>Required before approval</strong>
          <p>PSIRT approval now follows the case lane you already opened. If you entered from the 72h lane, this step approves the 72h package; 24h and final follow the same rule.</p>
        </article>
        <div class="workflow-form-grid">
          ${renderReadonlyField("Current reporting lane", obligationLabel)}
          ${renderReadonlyField(
            "Report package under review",
            primaryReport
              ? `${primaryReport.type} · ${primaryReport.reportId || primaryReport.id}`
              : "No generated package yet",
            primaryReport
              ? primaryReport.packageReadiness
              : "This case lane does not have a generated package yet.",
          )}
          ${renderSelectField("psirt_packet_state", "PSIRT decision", "", [
            { value: "", label: "Select PSIRT decision", disabled: true },
            { value: "Approve and hand off", label: "Approve and hand off" },
            { value: "Missing technical evidence", label: "Missing technical evidence" },
            { value: "Waiting for product wording", label: "Waiting for product wording" }
          ])}
          ${renderTextAreaField("psirt_legal_handoff_note", "Compliance handoff note", "", "Example: 24h package approved; submit now and retain the SRP receipt under the same report ID")}
        </div>
        <article class="stack-card">
          <strong>Approval flow</strong>
          <p>PSIRT approves only the current lane package. After approval, the case moves to the next lane in sequence and this lane becomes read-only.</p>
        </article>
        ${renderPsirtApprovalChecklist(primaryReport)}
      `;
    default:
      return "";
  }
}

function renderLegalFilingStep(stepIndex: number, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const { caseRecord, report, submission: receipt } = getLegalFocus();

  if (!caseRecord || !report) {
    return renderWorkflowUnavailable(
      "No approved case lane selected",
      "Select one reportable case lane first. Compliance can only file a package that already exists and has been approved by PSIRT.",
    );
  }

  if (!isReportApproved(report)) {
    return renderWorkflowUnavailable(
      "Waiting for PSIRT review and approval",
      `PSIRT must review and approve ${report.reportId || report.id} before compliance can download or submit it.`,
    );
  }

  const affectedRows = portfolio.filter((item) => caseRecord.affectedProductIds.includes(item.product.id));
  const userNotice = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "User Notification Draft");
  const currentLane =
    getSelectedWorkflowObligation(caseRecord.id) ||
    obligations.find((item) => item.caseId === caseRecord.id && item.type !== "Affected User Notice") ||
    null;
  const nextObligation = obligations.find(
    (item) =>
      item.caseId === caseRecord.id &&
      item.id !== currentLane?.id &&
      item.isOpen &&
      item.type !== "Affected User Notice",
  );

  switch (stepIndex) {
    case 0:
      return `
        <div class="document-meta-grid">
          ${renderDocumentFact("Report ID", report.reportId || report.id)}
          ${renderDocumentFact("Filing type", report.type)}
          ${renderDocumentFact("PSIRT review", report.approvedAt || "Approved")}
          ${renderDocumentFact("Route", "SRP -> coordinating CSIRT + ENISA")}
          ${renderDocumentFact("Deadline", report.deadline)}
          ${renderDocumentFact("Receipt status", receipt?.status ?? "Pending")}
        </div>
        <div class="workflow-form-grid">
          ${renderSelectField("legal_route_confirmed", "Route confirmed", "", [
            { value: "", label: "Confirm the filing route", disabled: true },
            { value: "Yes", label: "Yes" },
            { value: "Needs escalation", label: "Needs escalation" }
          ])}
          ${renderCraOwnerSelectField("legal_deadline_owner", "Deadline owner", report.owner || "Compliance Manager")}
        </div>
        ${renderWorkflowCallout("CRA filing visibility", "Keep the SRP route, coordinating CSIRT destination, ENISA visibility, and receipt state visible through the whole approval flow.", "teal")}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("legal_draft_state", "Draft readiness", report.packageReadiness, [
            { value: report.packageReadiness, label: report.packageReadiness },
            { value: "Needs legal edits", label: "Needs legal edits" },
            { value: "Ready for release", label: "Ready for release" }
          ])}
          ${renderTextAreaField("legal_review_note", "Legal wording note", "", "Example: Confirm ENISA-facing wording, affected scope, and any remaining caveats")}
        </div>
        <div class="template-section-list">
          <article class="template-section">
            <div class="template-section-head">
              <strong>Required fields</strong>
              <p>Use the review step to inspect missing fields before legal sign-off.</p>
            </div>
            <div class="field-list">
              ${report.requiredFields.map((item) => renderTemplateField(item, true, `Required before ${report.type} can be released.`)).join("")}
            </div>
          </article>
          <article class="template-section">
            <div class="template-section-head">
              <strong>Current narrative blocks</strong>
              <p>The legal review should focus on wording risk and timing defensibility, not raw technical archives.</p>
            </div>
            <ul class="simple-list">
              ${report.narrativeBlocks.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
            </ul>
          </article>
        </div>
      `;
    case 2:
      return `
        <div class="signal-grid">
          ${affectedRows
            .map(
              (item) => `
                <article class="signal-card">
                  <div class="signal-top">
                    <div>
                      <strong>${escapeHtml(item.product.model)} / ${escapeHtml(item.product.release)}</strong>
                      <p>${escapeHtml(item.product.family)} · ${escapeHtml(item.product.customerDeployments)}</p>
                    </div>
                    ${renderChip(item.risk, item.riskTone)}
                  </div>
                  <div class="facts-grid facts-grid--compact">
                    ${renderFact("SBOM", item.sbomStatus)}
                    ${renderFact("HBOM", item.hbomStatus)}
                    ${renderFact("Evidence", item.evidenceState)}
                    ${renderFact("Next action", item.nextAction)}
                  </div>
                </article>
              `
            )
            .join("")}
        </div>
        ${renderWorkflowCallout("Cross-check", "Before approval, legal should confirm the filing scope matches the affected products and that the unresolved evidence blocker is explicitly visible.", "amber")}
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("legal_approval_decision", "Submission readiness", "", [
            { value: "", label: "Select submission readiness", disabled: true },
            { value: "Ready to submit", label: "Ready to submit" },
            { value: "Needs compliance edits", label: "Needs compliance edits" },
            { value: "Return to PSIRT", label: "Return to PSIRT" }
          ])}
          ${renderTextAreaField("legal_release_note", "Release note", "", "Example: Ready for SRP submission after wording review and scope confirmation")}
        </div>
        <div class="facts-grid">
          ${renderFact("Current lane state", currentLane?.status ?? report.status)}
          ${renderFact("Current blocker", currentLane?.blocker ?? report.summary)}
          ${renderFact("User notice dependency", userNotice?.status ?? "No linked draft")}
          ${renderFact("Next open lane", nextObligation?.type ?? "No later lane open")}
        </div>
        <article class="stack-card">
          <strong>Submission note</strong>
          <p>Submit only after you confirm the PSIRT-approved package, affected scope, and user-facing wording are still aligned.</p>
        </article>
      `;
    case 4:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("legal_submission_reference", "SRP reference / ticket", "", "Enter SRP ticket or submission reference")}
          ${renderTextField("legal_receipt_id", "Receipt ID", receipt?.receiptId === "Pending" ? "" : receipt?.receiptId ?? "", "Optional until acknowledgement arrives")}
          ${renderTextField("legal_retention_location", "Retention location", "", "Example: Evidence vault / retained receipts")}
          ${renderTextAreaField("legal_receipt_note", "Receipt note", receipt?.notes ?? "", "Example: SRP confirmation received and stored with the approved filing package")}
        </div>
        <article class="stack-card">
          <strong>Submission sequence</strong>
          <p>Download the official package, submit it through CRA SRP, then click Record submission so the receipt history and current status stay visible to compliance and audit.</p>
          ${renderReportDownloadActions(report, "Download the official filing package before recording the submission.")}
        </article>
        <div class="signal-grid">
          ${receipt ? renderSubmissionLogCard(receipt) : `<div class="empty-card">No submission log exists yet.</div>`}
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Retention plan</strong>
                <p>Store the receipt, approved draft, and legal decision note together.</p>
              </div>
              ${renderChip("Retention required", "teal")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Storage", "Evidence vault / retained receipts")}
              ${renderKeyValueRow("Owner", receipt?.owner ?? "Regulatory Response Desk")}
              ${renderKeyValueRow("Current state", receipt?.status ?? "Pending")}
            </div>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderPsirtTimingHeader() {
  const { caseRecord } = getPsirtFocus();

  if (!caseRecord) {
    return `
      <section class="workflow-timing-bar">
        <div class="document-meta-grid">
          ${renderDocumentFact("PSIRT status", "No live case selected")}
          ${renderDocumentFact("24h early warning", "Starts after a reportable case is defensibly aware and locked.")}
          ${renderDocumentFact("72h notification", "Follows the locked awareness time for the selected reportable case.")}
          ${renderDocumentFact("Final report", "Runs from fix availability for exploited vulnerabilities or 72h submission for severe incidents.")}
        </div>
      </section>
    `;
  }

  return `
    <section class="workflow-timing-bar">
      <div class="document-meta-grid">
        ${renderDocumentFact("Scan alert detected", caseRecord.awarenessDate)}
        ${renderDocumentFact("CRA awareness lock", caseRecord.awarenessLockedAt)}
        ${renderDocumentFact("24h early warning", "Send the first authority signal once awareness is locked and the CRA trigger is confirmed.")}
        ${renderDocumentFact("72h notification", "Submit the main filing package with affected scope, known impact, and mitigation status.")}
        ${renderDocumentFact("Final report", "Due after corrective or mitigating measures are available: 14 days if actively exploited, 1 month if severe incident.")}
        ${renderDocumentFact("Affected-user notice", "Run the user-facing notice track in parallel when customers need operational guidance or mitigation instructions.")}
      </div>
    </section>
  `;
}

function renderWorkflowCallout(title: string, body: string, tone: Tone) {
  return `
    <article class="workflow-callout workflow-callout--${tone}">
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(body)}</p>
    </article>
  `;
}

function renderWorkflowValidationSummary() {
  if (!state.workflowStepErrorSummary.length) {
    return "";
  }

  return `
    <article class="workflow-callout workflow-callout--rose workflow-callout--validation" role="alert">
      <strong>Complete these required fields before you continue</strong>
      <ul class="simple-list">
        ${state.workflowStepErrorSummary.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </article>
  `;
}

function renderWorkflowFooterNotice() {
  if (!state.workflowNotice) {
    return "";
  }

  const tone = state.workflowNoticeTone || "navy";
  const summary = state.workflowStepErrorSummary.length
    ? `${state.workflowNotice} ${state.workflowStepErrorSummary.join("; ")}`
    : state.workflowNotice;
  return `
    <p class="workflow-warning-inline workflow-warning-inline--${tone}" role="${tone === "rose" ? "alert" : "status"}">${escapeHtml(summary)}</p>
  `;
}

function renderWorkflowChecklistItem(label: string, ready: boolean, detail: string) {
  return `
    <div class="workflow-checklist-item workflow-checklist-item--${ready ? "ready" : "missing"}">
      <div class="workflow-checklist-badge">${ready ? "Ready" : "Required"}</div>
      <div>
        <strong>${escapeHtml(label)}</strong>
        <p>${escapeHtml(detail)}</p>
      </div>
    </div>
  `;
}

function renderPsirtApprovalChecklist(
  primaryReport: ReportRecord | null | undefined,
) {
  const handoffNote = String(getWorkflowFieldValue("psirt_legal_handoff_note", "") || "").trim();
  const decision = String(getWorkflowFieldValue("psirt_packet_state", "") || "").trim();
  const selectedReport = primaryReport || null;

  const checklist = [
    {
      label: "Report package selected",
      ready: Boolean(selectedReport),
      detail: selectedReport
        ? `${selectedReport.reportId || selectedReport.id} · ${selectedReport.type}`
        : "Open a 24h, 72h, or final case lane that already has a generated package before approval.",
    },
    {
      label: "PSIRT decision locked",
      ready: decision === "Approve and hand off",
      detail:
        decision === "Approve and hand off"
          ? "The package is marked for compliance handoff."
          : "Set PSIRT decision to 'Approve and hand off' before continuing.",
    },
    {
      label: "Compliance handoff note added",
      ready: Boolean(handoffNote),
      detail: handoffNote
        ? handoffNote
        : "Add a handoff note so Compliance knows what was approved and what receipt to retain.",
    },
  ];
  const readyCount = checklist.filter((item) => item.ready).length;

  return `
    <article class="stack-card workflow-readiness-card">
      <div class="signal-top">
        <div>
          <strong>Approval readiness checklist</strong>
          <p>Use this quick check before clicking Approve and hand off. If anything below still says Required, the approval will stay blocked.</p>
        </div>
        ${renderChip(`${readyCount}/${checklist.length} ready`, readyCount === checklist.length ? "teal" : "amber")}
      </div>
      <div class="workflow-checklist">
        ${checklist.map((item) => renderWorkflowChecklistItem(item.label, item.ready, item.detail)).join("")}
      </div>
    </article>
  `;
}

function getWorkflowFieldValue(key: string, fallback: string) {
  return state.workflowFormValues[key] ?? fallback;
}

function getWorkflowFieldError(key: string) {
  return String(state.workflowFieldErrors[key] || "").trim();
}

function renderWorkflowPreviewFact(label: string, fieldKey: string, fallback: string) {
  const value = String(state.workflowFormValues[fieldKey] ?? "").trim() || fallback || "Not set";

  return `
    <div class="fact-card">
      <span>${escapeHtml(label)}</span>
      <strong data-workflow-preview="${escapeHtml(fieldKey)}">${escapeHtml(formatWorkflowFieldValue(fieldKey, value))}</strong>
    </div>
  `;
}

function renderTextField(key: string, label: string, fallback: string, placeholder: string, type = "text") {
  const error = getWorkflowFieldError(key);
  return `
    <label class="workflow-field${error ? " workflow-field--invalid" : ""}">
      <span>${escapeHtml(label)}</span>
      <input
        type="${escapeHtml(type)}"
        value="${escapeHtml(getWorkflowFieldValue(key, fallback))}"
        data-field-key="${escapeHtml(key)}"
        placeholder="${escapeHtml(placeholder)}"
        aria-invalid="${error ? "true" : "false"}"
      />
      ${error ? `<small class="workflow-field-error">${escapeHtml(error)}</small>` : ""}
    </label>
  `;
}

function renderReadonlyField(label: string, value: string, hint = "") {
  return `
    <label class="workflow-field workflow-field--readonly">
      <span>${escapeHtml(label)}</span>
      <input type="text" value="${escapeHtml(value)}" readonly tabindex="-1" />
      ${hint ? `<small class="workflow-field-hint">${escapeHtml(hint)}</small>` : ""}
    </label>
  `;
}

function renderCraOwnerSelectField(key: string, label: string, fallback: string) {
  const options = getCraOwnerOptions(key, fallback);
  const resolvedValue = resolveCraOwnerFieldValue(key, fallback);
  const normalizedOptions = options.some((item) => item.value === "")
    ? options
    : [{ value: "", label: "Select tenant CRA member", disabled: true }, ...options];

  return renderSelectField(
    key,
    label,
    resolvedValue,
    normalizedOptions,
  );
}

function renderTextAreaField(key: string, label: string, fallback: string, placeholder: string) {
  const error = getWorkflowFieldError(key);
  return `
    <label class="workflow-field workflow-field--textarea${error ? " workflow-field--invalid" : ""}">
      <span>${escapeHtml(label)}</span>
      <textarea data-field-key="${escapeHtml(key)}" placeholder="${escapeHtml(placeholder)}" aria-invalid="${error ? "true" : "false"}">${escapeHtml(getWorkflowFieldValue(key, fallback))}</textarea>
      ${error ? `<small class="workflow-field-error">${escapeHtml(error)}</small>` : ""}
    </label>
  `;
}

function renderSelectField(
  key: string,
  label: string,
  fallback: string,
  options: Array<{ value: string; label: string; disabled?: boolean }>,
) {
  const current = getWorkflowFieldValue(key, fallback);
  const error = getWorkflowFieldError(key);

  return `
    <label class="workflow-field${error ? " workflow-field--invalid" : ""}">
      <span>${escapeHtml(label)}</span>
      <select data-field-key="${escapeHtml(key)}" aria-invalid="${error ? "true" : "false"}">
        ${options
          .map(
            (item) => `
              <option value="${escapeHtml(item.value)}"${item.value === current ? " selected" : ""}${item.disabled ? " disabled" : ""}>${escapeHtml(item.label)}</option>
            `
          )
          .join("")}
      </select>
      ${error ? `<small class="workflow-field-error">${escapeHtml(error)}</small>` : ""}
    </label>
  `;
}

function getPsirtFocus() {
  const explicitCaseId =
    state.activeWorkflowId === "psirt_reportability"
      ? String(state.workflowFormValues.psirt_case_id || "").trim()
      : "";
  const preferredCaseId = explicitCaseId || state.activeCaseId;
  const caseRecord =
    CASE_RECORDS.find((item) => item.id === preferredCaseId) ??
    CASE_RECORDS.find(
      (item) =>
        item.reportability === "Assessment in progress" ||
        item.craDecision.reportable,
    ) ??
    CASE_RECORDS[0] ??
    null;
  const product =
    (caseRecord &&
      PRODUCT_RECORDS.find((item) =>
        caseRecord.affectedProductIds.includes(item.id),
      )) ||
    PRODUCT_RECORDS.find((item) => item.id === state.activeProductId) ||
    PRODUCT_RECORDS[0] ||
    null;
  const relatedBaselines = caseRecord
    ? BASELINE_RECORDS.filter((item) =>
        caseRecord.affectedBaselineIds.includes(item.id),
      )
    : [];
  const baseline =
    relatedBaselines[0] ||
    (product
      ? BASELINE_RECORDS.find((item) => product.linkedBaselineIds.includes(item.id)) ||
        null
      : null);

  return {
    caseRecord,
    product,
    baseline,
    relatedBaselines,
  };
}

function getPsirtIntakeDraft() {
  const alertCatalog = getAutomatedAlertCatalog();
  const rawSourceType = getWorkflowFieldValue(
    "psirt_source_type",
    "",
  );
  const automatedAlert = resolveAutomatedAlertForSource(rawSourceType, alertCatalog);
  const sourceType =
    isAutomatedScanSource(rawSourceType) && !automatedAlert
      ? ""
      : rawSourceType;
  const seededCaseRecord = automatedAlert?.caseRecord ?? null;
  const defaultProduct = automatedAlert?.products[0] ?? null;
  const hasExplicitProductSelection = Object.prototype.hasOwnProperty.call(
    state.workflowFormValues,
    "psirt_product_release_id",
  );
  const selectedProductId = hasExplicitProductSelection
    ? String(state.workflowFormValues.psirt_product_release_id || "").trim()
    : defaultProduct?.id ?? "";
  const product = selectedProductId
    ? PRODUCT_RECORDS.find((item) => item.id === selectedProductId) || null
    : hasExplicitProductSelection
      ? null
      : defaultProduct;
  const relatedBaselines = automatedAlert?.baselines.length
    ? automatedAlert.baselines
    : product
      ? BASELINE_RECORDS.filter((item) => product.linkedBaselineIds.includes(item.id))
      : [];
  const baseline = automatedAlert?.baselines[0] || relatedBaselines[0] || null;
  const caseRecord = seededCaseRecord;
  const automatedReceivedAt = toDateTimeLocalValue(automatedAlert?.latestScanAt);
  const receivedAtInput = getWorkflowFieldValue(
    "psirt_source_time",
    automatedReceivedAt || toDateTimeLocalValue(caseRecord?.awarenessDate) || defaultDateTimeLocalValue(),
  );
  const referenceId = getWorkflowFieldValue(
    "psirt_reference_id",
    automatedAlert?.caseRecord.references.join(" / ") || "",
  );
  const owner = getWorkflowFieldValue(
    "psirt_owner",
    automatedAlert?.caseRecord.owner || "",
  );
  const sourceContact = getWorkflowFieldValue(
    "psirt_source_contact",
    "",
  );
  const sourceSummary = getWorkflowFieldValue(
    "psirt_source_summary",
    "",
  );
  const evidencePath = getWorkflowFieldValue(
    "psirt_evidence_path",
    deriveEvidencePath(sourceType, baseline),
  );
  const scopeSummary = getWorkflowFieldValue(
    "psirt_scope_summary",
    "",
  );
  const exploitability = getWorkflowFieldValue(
    "psirt_exploit_path",
    caseRecord?.exploitability || "",
  );
  const validationEvidence = getWorkflowFieldValue(
    "psirt_lab_evidence",
    "",
  );
  const validationState = getWorkflowFieldValue(
    "psirt_false_positive_test",
    "",
  );
  const customerImpact = getWorkflowFieldValue(
    "psirt_customer_effect",
    caseRecord?.customerImpact || "",
  );
  const initialMitigation = getWorkflowFieldValue(
    "psirt_initial_mitigation",
    caseRecord?.mitigationPlan || "",
  );
  const initialWorkaround = getWorkflowFieldValue(
    "psirt_initial_workaround",
    caseRecord?.workaround || "",
  );
  const severity = getWorkflowFieldValue(
    "psirt_severity",
    automatedAlert?.caseRecord.severity || "",
  );
  const caseType = getWorkflowFieldValue(
    "psirt_case_type",
    "",
  );
  const confidenceLevel = getWorkflowFieldValue("psirt_confidence", "");
  const awarenessBasis = getWorkflowFieldValue(
    "psirt_timing_basis",
    "",
  );
  const nextAction = getWorkflowFieldValue(
    "psirt_next_action",
    "",
  );
  const nextDueInput = computeAutoNextReviewDueInput(
    receivedAtInput,
    severity,
    caseType,
  );

  return {
    automatedAlert,
    baseline,
    caseRecord,
    caseType,
    confidenceLevel,
    customerImpact,
    evidencePath,
    exploitability,
    initialMitigation,
    initialWorkaround,
    nextAction,
    nextDueInput,
    nextDueSummary: describeAutoNextReviewDue(severity, caseType),
    owner,
    product,
    receivedAtDisplay: formatDateTimeDisplay(receivedAtInput),
    receivedAtInput,
    referenceId,
    relatedBaselines,
    scopeSummary,
    severity,
    sourceContact,
    sourceEvidenceNote: evidencePath,
    sourceSummary,
    sourceType,
    validationEvidence,
    validationState,
    awarenessBasis,
  };
}

function getLegalFocus() {
  const caseRecord =
    CASE_RECORDS.find((item) => item.id === state.activeCaseId) ??
    CASE_RECORDS.find((item) => item.craDecision.reportable) ??
    CASE_RECORDS[0] ??
    null;
  const selectedLane = getSelectedWorkflowObligation(caseRecord?.id);
  const preferredType = mapLaneTypeToReportType(selectedLane?.type);
  const report =
    REPORT_RECORDS.find(
      (item) =>
        item.id === selectedLane?.linkedReportId &&
        isReportApproved(item) &&
        item.caseId === caseRecord?.id,
    ) ||
    REPORT_RECORDS.find(
      (item) =>
        item.id === state.activeReportId &&
        isReportApproved(item) &&
        item.caseId === caseRecord?.id &&
        item.type === preferredType,
    ) ||
    REPORT_RECORDS.find(
      (item) =>
        item.caseId === caseRecord?.id &&
        isReportApproved(item) &&
        item.type === preferredType,
    ) ||
    (caseRecord &&
      (REPORT_RECORDS.find(
        (item) =>
          item.caseId === caseRecord.id &&
          isReportApproved(item) &&
          item.type === "24h Early Warning",
      ) ||
        REPORT_RECORDS.find(
          (item) =>
            item.caseId === caseRecord.id &&
            isReportApproved(item) &&
            item.type === "72h Notification",
        ) ||
        REPORT_RECORDS.find(
          (item) =>
            item.caseId === caseRecord.id &&
            isReportApproved(item) &&
            item.type === "Final Report",
        ) ||
        REPORT_RECORDS.find(
        (item) => item.caseId === caseRecord.id && item.type === "72h Notification",
      ) ||
        REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "24h Early Warning") ||
        REPORT_RECORDS.find((item) => item.caseId === caseRecord.id))) ||
    REPORT_RECORDS[0] ||
    null;
  const submission = report
    ? SUBMISSION_LOGS.find((item) => item.reportId === report.id) || null
    : null;

  return {
    caseRecord,
    report,
    submission,
  };
}

function renderWorkflowUnavailable(title: string, detail: string) {
  return `
    <article class="stack-card">
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(detail)}</p>
    </article>
  `;
}

function buildPsirtReportabilityCaseOptions() {
  if (!CASE_RECORDS.length) {
    return [{ value: "", label: "No tenant security cases available yet", disabled: true }];
  }

  return [
    { value: "", label: "Select tenant security case", disabled: true },
    ...CASE_RECORDS.map((item) => ({
      value: item.id,
      label: `${item.vulnerability} · ${item.severity} · ${item.reportability}`,
    })),
  ];
}

function mapLaneTypeToReportType(
  type: ReportingObligation["type"] | ReportRecord["type"] | null | undefined,
) {
  if (!type || type === "Affected User Notice") {
    return "User Notification Draft";
  }

  return type as ReportRecord["type"];
}

function getSelectedWorkflowObligation(caseId?: string | null) {
  if (!caseId) {
    return null;
  }

  const currentObligation =
    getSelectedScopedObligation()?.caseId === caseId
      ? getSelectedScopedObligation()
      : null;

  return (
    currentObligation ||
    getCurrentScopedObligations().find(
      (item) => item.caseId === caseId && item.type !== "Affected User Notice",
    ) ||
    getCurrentScopedObligations().find((item) => item.caseId === caseId) ||
    null
  );
}

function isDownloadableReport(report: ReportRecord | null | undefined) {
  return Boolean(report && report.type !== "User Notification Draft");
}

function isReportApproved(report: ReportRecord | null | undefined) {
  return Boolean(
    report &&
      ((report.approvedAt && report.approvedAt !== "Not approved") ||
        (report.submittedAt && report.submittedAt !== "Not submitted")),
  );
}

function getPsirtPrimaryReport() {
  const { caseRecord } = getPsirtFocus();
  if (!caseRecord) {
    return null;
  }
  const selectedLane = getSelectedWorkflowObligation(caseRecord.id);
  const preferredType = mapLaneTypeToReportType(selectedLane?.type);

  return (
    REPORT_RECORDS.find(
      (item) =>
        item.id === selectedLane?.linkedReportId &&
        item.caseId === caseRecord.id,
    ) ||
    REPORT_RECORDS.find(
      (item) =>
        item.id === String(state.workflowFormValues.psirt_report_package_id || "").trim() &&
        item.caseId === caseRecord.id &&
        item.type === preferredType,
    ) ||
    REPORT_RECORDS.find(
      (item) =>
        item.id === state.activeReportId &&
        item.caseId === caseRecord.id &&
        item.type === preferredType,
    ) ||
    REPORT_RECORDS.find(
      (item) => item.caseId === caseRecord.id && item.type === preferredType,
    ) ||
    REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "24h Early Warning") ||
    REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "72h Notification") ||
    REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "Final Report") ||
    null
  );
}

function getPsirtAvailableReports(caseId?: string | null) {
  if (!caseId) {
    return [];
  }

  return REPORT_RECORDS.filter(
    (item) => item.caseId === caseId && item.type !== "User Notification Draft",
  );
}

function isWorkflowCompletionDisabled(workflow: WorkflowKey) {
  if (workflow === "psirt_reportability") {
    return !getPsirtPrimaryReport();
  }

  if (workflow === "legal_filing") {
    const { report } = getLegalFocus();
    return !report || !isReportApproved(report);
  }

  return false;
}

function getWorkflowCompletionDisabledReason(workflow: WorkflowKey) {
  if (workflow === "psirt_reportability") {
    return "A generated report package must exist on the selected case lane before PSIRT can approve and hand it off.";
  }

  if (workflow === "legal_filing") {
    return "PSIRT must review and approve the selected case lane before compliance can record submission.";
  }

  return "";
}

function renderReportDownloadActions(report: ReportRecord | null, detail: string) {
  if (!isDownloadableReport(report)) {
    return "";
  }

  return `
    <div class="caption-row">
      <span>${escapeHtml(detail)}</span>
      <div class="chip-row">
        <button class="ghost-btn" data-report-export="${escapeHtml(report.id)}" data-report-export-format="docx" ${renderTitleAttr("Download the Word package for human review and manual CRA SRP filing.")}>Download Word</button>
        <button class="ghost-btn" data-report-export="${escapeHtml(report.id)}" data-report-export-format="json" ${renderTitleAttr("Download the canonical JSON payload for the selected CRA report package.")}>Download JSON</button>
      </div>
    </div>
  `;
}

function getAutomatedAlertCatalog() {
  return buildPsirtAlertQueue();
}

function resolveAutomatedAlertForSource(sourceType: string, catalog: PsirtAlertRecord[] = getAutomatedAlertCatalog()) {
  const normalized = String(sourceType || "").trim().toLowerCase();
  if (!isAutomatedScanSource(normalized)) {
    return null;
  }

  if (normalized.includes("sbom")) {
    return catalog.find((item) => item.baselines.some((baseline) => baseline.type === "SBOM")) || null;
  }

  if (normalized.includes("hbom")) {
    return catalog.find((item) => item.baselines.some((baseline) => baseline.type === "HBOM")) || null;
  }

  return catalog[0] || null;
}

function isAutomatedScanSource(sourceType: string) {
  const normalized = String(sourceType || "").trim().toLowerCase();
  return normalized.includes("automated") && normalized.includes("scan");
}

function buildPsirtSourceOptions() {
  const alertCatalog = getAutomatedAlertCatalog();
  const hasSbomAlert = alertCatalog.some((item) => item.baselines.some((baseline) => baseline.type === "SBOM"));
  const hasHbomAlert = alertCatalog.some((item) => item.baselines.some((baseline) => baseline.type === "HBOM"));

  return [
    { value: "", label: "Select intake source", disabled: true },
    { value: "Automated SBOM scan alert", label: "Automated SBOM scan alert", disabled: !hasSbomAlert },
    { value: "Automated HBOM scan alert", label: "Automated HBOM scan alert", disabled: !hasHbomAlert },
    { value: "Customer email report", label: "Customer email report" },
    { value: "Public incident or news report", label: "Public incident or news report" },
    { value: "Competent authority notice", label: "Competent authority notice" },
    { value: "Supplier disclosure", label: "Supplier disclosure" },
    { value: "Internal escalation", label: "Internal escalation" },
  ];
}

function buildPsirtProductOptions() {
  return [
    { value: "", label: "Not linked yet" },
    ...PRODUCT_RECORDS.map((item) => ({
      value: item.id,
      label: `${item.model} / ${item.release} · ${item.family}`,
    })),
  ];
}

function deriveEvidencePath(sourceType: string, baseline: BaselineRecord | null) {
  if (!String(sourceType || "").trim()) {
    return "";
  }
  const normalized = sourceType.toLowerCase();
  if (normalized.includes("authority")) {
    return "Competent authority notice";
  }
  if (normalized.includes("email")) {
    return "Customer-provided evidence";
  }
  if (normalized.includes("public") || normalized.includes("news")) {
    return "Public reporting and analyst validation";
  }
  if (normalized.includes("supplier")) {
    return "Supplier disclosure";
  }
  if (baseline) {
    return "Scanner correlation";
  }
  return "Needs manual product mapping";
}

function toDateTimeLocalValue(value: string | undefined) {
  const normalized = String(value || "").trim();
  if (!normalized || normalized.toLowerCase().includes("pending")) {
    return "";
  }

  const direct = normalized.replace(" ", "T");
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(direct)) {
    return direct;
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function defaultDateTimeLocalValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDateTimeDisplay(value: string) {
  const normalized = String(value || "").trim();
  return normalized ? normalized.replace("T", " ") : "Not recorded";
}


  return {
    renderInlineWorkflowPanel,
    renderWorkflowOverlay,
  };
}
