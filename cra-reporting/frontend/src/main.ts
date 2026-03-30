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
  fetchApiJson,
  getPlatformSnapshot,
  localLogin,
  localLogout,
  type PlatformSnapshot,
  type ServiceSessionContext
} from "./platform";

const root = document.querySelector<HTMLDivElement>("#app");
const logoUrl = new URL("../assets/logo.png", import.meta.url).href;

if (!root) {
  throw new Error("Missing #app root");
}

function isEmbeddedInShellFrame() {
  try {
    return window.parent !== window;
  } catch (_) {
    return false;
  }
}

root.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const roleToggle = target.closest<HTMLElement>("[data-role]");
  if (roleToggle) {
    const nextRole = normalizeRoleKey(roleToggle.dataset.role);
    if (!nextRole || nextRole === state.role) {
      return;
    }

    state.role = nextRole;
    applyManagerAccessRule();
    state.view = "today";
    state.activeWorkflowId = "";
    state.workflowStepIndex = 0;
    alignSelectionToRoleScope();
    render();
    return;
  }

  const managerToggle = target.closest<HTMLElement>("[data-manager-role]");
  if (!managerToggle || state.role !== "product_manager") {
    return;
  }

  const nextManagerRole = normalizeManagerRoleKey(managerToggle.dataset.managerRole);
  if (!nextManagerRole || nextManagerRole === state.managerRole) {
    return;
  }

  state.managerRole = nextManagerRole;
  applyManagerAccessRule();
  state.view = "today";
  state.activeWorkflowId = "";
  state.workflowStepIndex = 0;
  alignSelectionToRoleScope();
  render();
});

root.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }

  if (target.id === "roleSwitcher") {
    const nextRole = normalizeRoleKey(target.value);
    if (!nextRole) {
      return;
    }

    state.role = nextRole;
    applyManagerAccessRule();
    state.view = "today";
    state.activeWorkflowId = "";
    state.workflowStepIndex = 0;
    alignSelectionToRoleScope();
    render();
    return;
  }

  if (target.id === "managerRoleSwitcher" && state.role === "product_manager") {
    const nextManagerRole = normalizeManagerRoleKey(target.value);
    if (!nextManagerRole) {
      return;
    }

    state.managerRole = nextManagerRole;
    applyManagerAccessRule();
    state.view = "today";
    state.activeWorkflowId = "";
    state.workflowStepIndex = 0;
    alignSelectionToRoleScope();
    render();
  }
});

root.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }

  if (target.id === "roleSwitcher") {
    const nextRole = normalizeRoleKey(target.value);
    if (!nextRole) {
      return;
    }

    state.role = nextRole;
    applyManagerAccessRule();
    state.view = "today";
    state.activeWorkflowId = "";
    state.workflowStepIndex = 0;
    alignSelectionToRoleScope();
    render();
    return;
  }

  if (target.id === "managerRoleSwitcher" && state.role === "product_manager") {
    const nextManagerRole = normalizeManagerRoleKey(target.value);
    if (!nextManagerRole) {
      return;
    }

    state.managerRole = nextManagerRole;
    applyManagerAccessRule();
    state.view = "today";
    state.activeWorkflowId = "";
    state.workflowStepIndex = 0;
    alignSelectionToRoleScope();
    render();
  }
});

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
  productQuery: string;
  productFilter: ProductFilterKey;
  reportingFilter: ReportingFilterKey;
  sidebarCollapsed: boolean;
  collapsedPanels: Record<CollapsiblePanelKey, boolean>;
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
  productQuery: "",
  productFilter: "all",
  reportingFilter: "all",
  sidebarCollapsed: false,
  collapsedPanels: {
    bom_overview: false,
    bom_intake: true,
    bom_baselines: true
  }
};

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

type CollapsiblePanelKey = "bom_overview" | "bom_intake" | "bom_baselines";

type RoleKey = "product_manager" | "psirt" | "legal";

type ProductLineKey = "secure_edge_gateway" | "medical_sensor_hub" | "factory_vision_controller";

type ManagerRoleKey = "gateway_manager" | "sensor_manager" | "vision_manager";

type WorkflowKey = "pm_onboard" | "pm_change" | "psirt_triage" | "psirt_reportability" | "legal_filing";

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
  linkedReportId: string | null;
  type: "24h Early Warning" | "72h Notification" | "Final Report" | "Affected User Notice";
  owner: string;
  dueAt: string;
  destination: string;
  status: string;
  readiness: string;
  blocker: string;
  affectedProductIds: string[];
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
    summary: "24h, 72h, final, and affected-user obligations in one board."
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
  },
  admin: {
    title: "User Management",
    summary: "Create, activate, and manage user accounts. Activated users have 7-day access."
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
    dashboardSummary: "Review filings, approve notices, and keep retention and timing defensible."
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
  psirt_triage: {
    role: "psirt",
    title: "Review Scan Alert",
    summary: "Start from the automated SBOM/HBOM risk hit, verify scan coverage and affected scope, and decide whether the alert becomes a managed case.",
    accent: "rose",
    finalView: "reporting",
    completionLabel: "Route alert",
    steps: [
      { id: "alert", label: "Scan alert intake", summary: "Record the automated alert source, scan time, reference, and assigned analyst." },
      { id: "coverage", label: "Coverage and correlation", summary: "Check the daily scan cycle, BOM coverage, and matched product or release scope." },
      { id: "technical", label: "Technical validation", summary: "Confirm exploit path, customer effect, and whether the alert is real or a false positive." },
      { id: "routing", label: "Severity and routing", summary: "Score the alert and decide whether it stays in monitoring, assessment, or CRA review." },
      { id: "handoff", label: "Queue next action", summary: "Push the validated alert into the right PSIRT or CRA work queue." }
    ]
  },
  psirt_reportability: {
    role: "psirt",
    title: "Prepare CRA Reporting Path",
    summary: "Once a scan alert is validated, lock awareness, test the CRA trigger, and assemble the handoff package for reporting and legal review.",
    accent: "amber",
    finalView: "reporting",
    completionLabel: "Send to legal review",
    steps: [
      { id: "awareness", label: "Awareness and scan evidence", summary: "Lock the CRA awareness point and keep the scan-origin evidence defensible." },
      { id: "trigger", label: "Impact and trigger test", summary: "Check customer impact and whether actively exploited or severe-incident conditions are met." },
      { id: "rationale", label: "Record CRA rationale", summary: "Capture the decision text, supporting evidence, and open uncertainty." },
      { id: "tracks", label: "Open reporting rails", summary: "Assign 24h, 72h, final, and affected-user work owners and queue states." },
      { id: "legal", label: "Handoff packet", summary: "Package the reporting note, blockers, and wording dependencies for legal review." }
    ]
  },
  legal_filing: {
    role: "legal",
    title: "Approve Filing",
    summary: "Review the filing route, draft content, affected scope, and receipt posture before releasing the package.",
    accent: "teal",
    finalView: "reporting",
    completionLabel: "Approve filing",
    steps: [
      { id: "route", label: "Filing route and deadline", summary: "Keep the SRP route, coordinating CSIRT path, ENISA visibility, and deadline visible." },
      { id: "draft", label: "Draft review", summary: "Review the filing summary, required fields, and current narrative blocks." },
      { id: "scope", label: "Scope and evidence check", summary: "Confirm product scope, evidence completeness, and customer-facing dependencies." },
      { id: "approval", label: "Approval and release", summary: "Record the legal sign-off, release gate, and affected-user alignment." },
      { id: "receipt", label: "Receipt and retention", summary: "Keep submission receipts and retained evidence defensible for audit." }
    ]
  }
};

alignSelectionToRoleScope();
render();
void bootstrapServiceSession(() => render());

function render() {
  try {
    const platform = getPlatformSnapshot();
    if (platform.status !== "ready" || !platform.session) {
      root.innerHTML = renderAuthShell(platform);
      bindAuthShellEvents();
      return;
    }

    captureWorkflowDraftValues();
    const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
    const scopedCases = getRoleScopedCases(state.role, scopedProducts);
    const scopedReports = getRoleScopedReports(state.role, scopedCases);
    const scopedBaselines = getRoleScopedBaselines(state.role, scopedProducts);
    const portfolio = buildProductPortfolio(scopedProducts);
    const filteredProducts = filterProducts(state.productQuery, portfolio);
    const activeProduct = scopedProducts.find((item) => item.id === state.activeProductId) ?? filteredProducts[0] ?? scopedProducts[0] ?? null;
    const activeBaseline = scopedBaselines.find((item) => item.id === state.activeBaselineId) ?? scopedBaselines[0] ?? BASELINE_RECORDS[0];
    const activeCase = scopedCases.find((item) => item.id === state.activeCaseId) ?? scopedCases[0] ?? CASE_RECORDS[0];
    const activeReport = scopedReports.find((item) => item.id === state.activeReportId) ?? scopedReports[0] ?? REPORT_RECORDS[0];
    const obligations = buildReportingObligations(scopedCases);
    const activeObligation = obligations.find((item) => item.id === state.activeObligationId) ?? obligations[0] ?? null;
    const viewMeta = getViewMeta(state.view, state.role);
    const summaryCards = getSummaryCards(state.view, state.role, portfolio, obligations);

    root.innerHTML = `
      <div class="shell${state.sidebarCollapsed ? " shell--sidebar-collapsed" : ""}">
        <aside class="sidebar${state.sidebarCollapsed ? " sidebar--collapsed" : ""}">
          <section class="brand-panel">
            <div class="sidebar-top">
              <div class="brand-row">
                <img src="${logoUrl}" alt="The One" />
                <div class="brand-copy-wrap">
                  <p class="eyebrow">Manufacturer cyber workspace</p>
                  <h1>Portfolio Security</h1>
                </div>
              </div>
              <button
                class="sidebar-toggle"
                data-sidebar-toggle="true"
                ${renderTitleAttr(state.sidebarCollapsed ? "Expand the main navigation." : "Collapse the main navigation.")}
              >
                ${state.sidebarCollapsed ? ">" : "<"}
              </button>
            </div>
            ${
              state.sidebarCollapsed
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

          <section class="sidebar-panel">
            ${state.sidebarCollapsed ? "" : `<p class="eyebrow">Main navigation</p>`}
            <div class="nav-list">
              ${NAV_ITEMS.map(
                (item) => `
                  <button
                    class="nav-item${item.key === state.view ? " is-active" : ""}"
                    data-view="${item.key}"
                    ${renderTitleAttr(navHelpText(item.key))}
                  >
                    <span class="nav-item-full">${escapeHtml(item.label)}</span>
                    <span class="nav-item-compact">${escapeHtml(getCompactNavLabel(item.key))}</span>
                    ${item.key === state.view && !state.sidebarCollapsed ? `<small>${escapeHtml(item.summary)}</small>` : ""}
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
              ${renderRoleSwitcher()}
              ${renderToolbar(state.view, state.role, obligations)}
            </div>
          </header>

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

          ${renderView(filteredProducts, activeProduct, activeBaseline, activeCase, activeReport, activeObligation, portfolio, obligations)}
        </main>
      </div>
      ${state.activeWorkflowId ? renderWorkflowOverlay(portfolio, obligations) : ""}
    `;

    bindEvents();
  } catch (error) {
    console.error("Workspace render failed", error);
    root.innerHTML = renderRenderFailure(error);
    bindEvents();
  }
}

function renderAuthShell(platform: PlatformSnapshot) {
  const showLoginForm = platform.status === "login" && !isEmbeddedInShellFrame();
  const tone = platform.status === "error" ? "rose" : showLoginForm ? "teal" : "navy";
  const label = platform.status === "error"
    ? "Connection issue"
    : showLoginForm
      ? "Sign in"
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
        </div>

        <p class="auth-copy">
          ${escapeHtml(platform.detail)}
        </p>

        ${showLoginForm ? `
          <form id="loginForm" class="login-form" autocomplete="off" data-lpignore="true">
            <div class="form-field">
              <label for="loginEmail">Email</label>
              <input id="loginEmail" name="cra_email" type="email" required placeholder="your@email.com" autocomplete="off" autocapitalize="off" spellcheck="false" />
            </div>
            <div class="form-field">
              <label for="loginPassword">Password</label>
              <input id="loginPassword" name="cra_password" type="password" required placeholder="Password" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true" />
            </div>
            <p id="loginError" class="login-error" style="display:none;"></p>
            <button class="auth-action auth-action--primary" type="submit">Sign in</button>
          </form>
        ` : `
          <div class="auth-actions">
            <button class="auth-action auth-action--ghost" data-auth-retry="true" type="button">
              Retry session check
            </button>
          </div>
        `}
      </section>
    </div>
  `;
}

function renderWorkspaceIdentity(session: ServiceSessionContext) {
  const companyCode = session.user.companyCode || "THE ONE";
  const roleLabel = session.role.displayRoleKey || session.user.accountType || "workspace";
  const isAdmin = session.role.displayRoleKey === "admin" || session.role.permissions.includes("admin");

  return `
    <article class="identity-card" ${renderTitleAttr("Signed-in SSO context for this service session.")}>
      <span>Signed in</span>
      <strong>${escapeHtml(session.user.email || "SSO user")}</strong>
      <small>${escapeHtml(`${companyCode} / ${roleLabel}`)}</small>
      <div class="identity-actions">
        ${isAdmin ? `<button class="identity-btn" data-view="admin" type="button">User Management</button>` : ""}
        <button class="identity-btn identity-btn--logout" data-logout="true" type="button">Logout</button>
      </div>
    </article>
  `;
}

function bindAuthShellEvents() {
  const loginForm = document.getElementById("loginForm") as HTMLFormElement | null;
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = (document.getElementById("loginEmail") as HTMLInputElement).value.trim();
      const password = (document.getElementById("loginPassword") as HTMLInputElement).value;
      const errorEl = document.getElementById("loginError");

      if (errorEl) {
        errorEl.style.display = "none";
      }

      void localLogin(email, password).catch((err) => {
        if (errorEl) {
          errorEl.textContent = err?.message || "Login failed";
          errorEl.style.display = "block";
        }
      });
    });
  }

  document.querySelectorAll<HTMLElement>("[data-auth-retry]").forEach((element) => {
    element.addEventListener("click", () => {
      void bootstrapServiceSession(() => render());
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
}

function renderView(
  filteredProducts: ProductRecord[],
  activeProduct: ProductRecord | null,
  activeBaseline: BaselineRecord,
  activeCase: CaseRecord,
  activeReport: ReportRecord,
  activeObligation: ReportingObligation | null,
  portfolio: ProductPortfolioRecord[],
  obligations: ReportingObligation[]
) {
  switch (state.view) {
    case "today":
      return renderToday(state.role, portfolio, obligations);
    case "products":
      return renderProducts(filteredProducts, activeProduct, portfolio);
    case "reporting":
      return renderReportingWorkspace(activeObligation, obligations);
    case "bom":
      return renderBomOperations(activeBaseline);
    case "audit":
      return renderAuditReadiness(activeCase);
    case "lifecycle":
      return renderLifecycleWorkspace(filteredProducts, activeProduct, portfolio);
    case "admin":
      return renderAdminPanel();
    default:
      return "";
  }
}
function renderToolbar(view: ViewKey, role: RoleKey, obligations: ReportingObligation[]) {
  const nextOpenObligation = obligations.filter((item) => item.isOpen).sort(compareObligations)[0] ?? null;

  switch (view) {
    case "today":
      switch (role) {
        case "product_manager":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="products" ${renderTitleAttr("Open the product portfolio to review releases, BOM coverage, and lifecycle state.")}>Open portfolio</button>
              <button class="primary-btn" data-workflow-open="pm_onboard" ${renderTitleAttr("Open the guided onboarding flow for a new product and its first BOM set.")}>Onboard product</button>
            </div>
          `;
        case "psirt":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="bom" ${renderTitleAttr("Open BOM operations to review daily scan coverage, exceptions, and scan blockers.")}>Open scan coverage</button>
              <button class="primary-btn" data-workflow-open="psirt_triage" ${renderTitleAttr("Open the guided scan-alert review flow to confirm affected scope and route the alert.")}>Review scan alert</button>
            </div>
          `;
        case "legal":
          return `
            <div class="toolbar">
              <button class="ghost-btn" data-view="audit" ${renderTitleAttr("Open audit readiness to review receipts and retained evidence.")}>Open audit view</button>
              <button class="primary-btn" data-workflow-open="legal_filing" ${renderTitleAttr("Open the filing approval workflow and keep route, deadline, and receipt state visible.")}>Approve filing</button>
            </div>
          `;
        default:
          return "";
      }
    case "products":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="audit" ${renderTitleAttr("Open audit readiness to review missing proof and retained receipts for the current portfolio.")}>Open audit readiness</button>
          <button class="primary-btn" data-view="bom" ${renderTitleAttr("Open BOM operations to upload, replace, normalize, or publish SBOM/HBOM coverage.")}>Add product BOM</button>
        </div>
      `;
    case "reporting":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Jump back to the product portfolio to inspect affected releases and lifecycle context.")}>Open portfolio</button>
          ${
            nextOpenObligation
              ? `<button class="primary-btn" data-obligation="${nextOpenObligation.id}" ${renderTitleAttr("Open the next due reporting obligation on the CRA timeline and review its blockers.")}>Open next due obligation</button>`
              : `<button class="primary-btn" data-view="reporting" disabled ${renderTitleAttr("No open reporting obligation exists right now.")}>All obligations reviewed</button>`
          }
        </div>
      `;
    case "bom":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Return to the product portfolio to see which releases still lack BOM coverage.")}>Open portfolio</button>
          <button class="primary-btn" data-view="today" ${renderTitleAttr("Return to Today to review BOM gaps alongside reporting, audit, and lifecycle priorities.")}>Review BOM gaps</button>
        </div>
      `;
    case "audit":
      return `
        <div class="toolbar">
          <button class="ghost-btn" data-view="reporting" ${renderTitleAttr("Open the reporting obligations board to review which submissions are blocked by missing evidence.")}>Open reporting obligations</button>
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
    <section class="role-switcher" ${renderTitleAttr("Switch the demo between Product Line Manager, PSIRT, and Legal views.")}>
      <span>Role view</span>
      <div class="role-toggle-group" role="tablist" aria-label="Demo role view">
        ${Object.entries(ROLE_META)
          .map(
            ([key, meta]) => `
              <button
                type="button"
                class="role-toggle${state.role === key ? " is-active" : ""}"
                data-role="${escapeHtml(key)}"
                aria-pressed="${state.role === key ? "true" : "false"}"
              >
                ${escapeHtml(meta.label)}
              </button>
            `
          )
          .join("")}
      </div>
      ${
        state.role === "product_manager"
          ? `
            <span>Manager role</span>
            <div class="role-toggle-group" role="tablist" aria-label="Product line manager role">
              ${Object.entries(MANAGER_ROLE_META)
                .map(
                  ([key, meta]) => `
                    <button
                      type="button"
                      class="role-toggle${state.managerRole === key ? " is-active" : ""}"
                      data-manager-role="${escapeHtml(key)}"
                      aria-pressed="${state.managerRole === key ? "true" : "false"}"
                    >
                      ${escapeHtml(meta.label)}
                    </button>
                  `
                )
                .join("")}
            </div>
            <small class="role-switcher-note">Access rule: ${escapeHtml(activeManagerRole.label)} is fixed to ${escapeHtml(activeProductLine.label)}.</small>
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

function renderWorkflowOverlay(portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  if (!state.activeWorkflowId) {
    return "";
  }

  const meta = WORKFLOW_META[state.activeWorkflowId];
  const stepIndex = Math.max(0, Math.min(state.workflowStepIndex, meta.steps.length - 1));
  const step = meta.steps[stepIndex];

  return `
    <section class="workflow-overlay" aria-modal="true" role="dialog" aria-label="${escapeHtml(meta.title)}">
      <div class="workflow-shell">
        <header class="workflow-header">
          <div>
            <p class="eyebrow">${escapeHtml(ROLE_META[meta.role].label)}</p>
            <h3>${escapeHtml(meta.title)}</h3>
            <p class="topbar-copy">${escapeHtml(meta.summary)}</p>
          </div>
          <div class="workflow-header-actions">
            ${renderChip(`Step ${stepIndex + 1} / ${meta.steps.length}`, meta.accent)}
            <button class="ghost-btn" data-workflow-close="true" ${renderTitleAttr("Close this guided workflow and return to the workspace.")}>Close</button>
          </div>
        </header>

        ${state.activeWorkflowId === "psirt_reportability" ? renderPsirtTimingHeader() : ""}

        <div class="workflow-layout">
          <aside class="workflow-sidebar">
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

          <section class="workflow-main">
            <article class="panel workflow-panel">
              <div class="panel-head">
                ${renderSectionHeading("Guided workflow", step.label, step.summary)}
                <div class="chip-row">
                  ${renderChip(ROLE_META[meta.role].label, meta.accent)}
                  ${renderChip("Auto-save after each step", "teal")}
                </div>
              </div>
              <div class="workflow-step-body">
                ${renderWorkflowStepBody(state.activeWorkflowId, stepIndex, portfolio, obligations)}
              </div>
            </article>
          </section>

          <aside class="workflow-context">
            ${renderWorkflowContextRail(state.activeWorkflowId, portfolio, obligations)}
          </aside>
        </div>

        <footer class="workflow-footer">
          <p class="workflow-note">Step transitions are compact on purpose. The goal is to reduce decision overload and keep CRA-critical fields visible at every step.</p>
          <div class="workflow-footer-actions">
            <button class="ghost-btn" data-workflow-prev="true"${stepIndex === 0 ? " disabled" : ""}>Back</button>
            ${
              stepIndex === meta.steps.length - 1
                ? `<button class="primary-btn" data-workflow-complete="${state.activeWorkflowId}">${escapeHtml(meta.completionLabel)}</button>`
                : `<button class="primary-btn" data-workflow-next="true">Next step</button>`
            }
          </div>
        </footer>
      </div>
    </section>
  `;
}

function renderWorkflowStepBody(workflow: WorkflowKey, stepIndex: number, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  switch (workflow) {
    case "pm_onboard":
      return renderProductOnboardingStep(stepIndex);
    case "pm_change":
      return renderProductChangeStep(stepIndex, portfolio);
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
  const sensorCase = CASE_RECORDS.find((item) => item.id === "CASE-009") ?? CASE_RECORDS[0];
  const sensorProduct = PRODUCT_RECORDS.find((item) => item.id === "PROD-003") ?? PRODUCT_RECORDS[0];
  const sensorBaseline = BASELINE_RECORDS.find((item) => item.id === "BASE-003") ?? BASELINE_RECORDS[0];
  const sensorCoverage = buildPsirtScanCoverage().find((item) => item.baseline.id === sensorBaseline.id);
  const gatewayCase = CASE_RECORDS.find((item) => item.id === "CASE-014") ?? CASE_RECORDS[0];
  const gatewayReport = REPORT_RECORDS.find((item) => item.id === "RPT-202") ?? REPORT_RECORDS[0];
  const gatewaySubmission = SUBMISSION_LOGS.find((item) => item.reportId === "RPT-202");

  switch (workflow) {
    case "pm_onboard":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Draft snapshot</p>
          <div class="facts-grid">
            ${renderFact("Family", "NX-500 Secure Sensor Gateway")}
            ${renderFact("Owner", "Industrial Platform PMO")}
            ${renderFact("First release", "1.0.0")}
            ${renderFact("Region", "EU / APAC")}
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
    case "psirt_triage":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Alert snapshot</p>
          <div class="facts-grid">
            ${renderFact("Alert source", sensorCase.discoverySource)}
            ${renderFact("Severity", sensorCase.severity)}
            ${renderFact("Owner", sensorCase.owner)}
            ${renderFact("Last scan", sensorBaseline.lastScan)}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Scan and mapping summary</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Affected product", `${sensorProduct.model} / ${sensorProduct.release}`)}
            ${renderKeyValueRow("Monitored baseline", sensorBaseline.name)}
            ${renderKeyValueRow("HBOM coverage", "Missing on affected release")}
            ${renderKeyValueRow("Scan hygiene", sensorCoverage?.attentionReason ?? "Daily scan visible")}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">CRA reminder</p>
          <p class="card-note">Daily scan detection is the start of investigation, not automatic CRA reporting. Awareness and trigger still need a defendable PSIRT decision.</p>
        </article>
      `;
    case "psirt_reportability":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">CRA handoff watch</p>
          <div class="facts-grid">
            ${renderFact("Case", sensorCase.id)}
            ${renderFact("Alert origin", sensorCase.discoverySource)}
            ${renderFact("Awareness", sensorCase.awarenessLockedAt)}
            ${renderFact("User notice", humanizeWorkflowState(sensorCase.userNotification.state))}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Scan-derived scope</p>
          <div class="key-value-list">
            ${renderKeyValueRow("Product", `${sensorProduct.model} / ${sensorProduct.release}`)}
            ${renderKeyValueRow("Support", sensorProduct.supportStatus)}
            ${renderKeyValueRow("BOM baseline", sensorBaseline.name)}
            ${renderKeyValueRow("Mapping quality", sensorBaseline.mappingQuality)}
          </div>
        </article>
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Legal handoff</p>
          <ul class="simple-list">
            <li>Timing basis and awareness decision note</li>
            <li>Current trigger rationale and open uncertainties</li>
            <li>Affected product and release mapping</li>
            <li>Any staged draft or user-notice wording</li>
          </ul>
        </article>
      `;
    case "legal_filing":
      return `
        <article class="panel panel--soft workflow-side-panel">
          <p class="eyebrow">Filing snapshot</p>
          <div class="facts-grid">
            ${renderFact("Case", gatewayCase.id)}
            ${renderFact("Filing", gatewayReport.type)}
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
    default:
      return "";
  }
}

function renderProductOnboardingStep(stepIndex: number) {
  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_family", "Family", "NX-500 Secure Sensor Gateway", "Enter product family")}
          ${renderTextField("pm_model", "Model", "NX-500", "Enter model number")}
          ${renderTextField("pm_owner", "Owner", "Industrial Platform PMO", "Enter owner team")}
          ${renderTextField("pm_region", "Region", "EU / APAC", "Enter support region")}
          ${renderTextAreaField("pm_intended_use", "Intended use", "Remote plant telemetry and secure sensor aggregation", "Describe intended use")}
          ${renderTextField("pm_segment", "Customer segment", "Critical infrastructure operators", "Describe customer segment")}
        </div>
        ${renderWorkflowCallout("Why this starts with identity", "Keep product identity separate from BOM and disclosure decisions so the onboarding flow answers one operational question at a time.", "navy")}
      `;
    case 1:
      return `
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Release structure</strong>
                <p>Bind the first shippable version to software and hardware lineage.</p>
              </div>
              ${renderChip("Release draft", "navy")}
            </div>
            <div class="facts-grid facts-grid--compact">
              ${renderFact("Initial release", "1.0.0")}
              ${renderFact("Software platform", "EdgeOS 7")}
              ${renderFact("Hardware revision", "Rev A")}
              ${renderFact("Critical module", "SE-18 secure element")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Critical third-party components</strong>
                <p>Show the minimum shared-component summary before deeper BOM parsing.</p>
              </div>
              ${renderChip("4 tracked", "teal")}
            </div>
            <div class="chip-row">
              ${renderChip("OpenSSL 3.0.13", "navy")}
              ${renderChip("SE-18", "teal")}
              ${renderChip("RM520N modem", "navy")}
              ${renderChip("OTA agent 1.2.0", "amber")}
            </div>
          </article>
        </div>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_support_start", "Support start", "2026-09", "YYYY-MM", "month")}
          ${renderTextField("pm_support_end", "Support end", "2031-03", "YYYY-MM", "month")}
          ${renderTextAreaField("pm_expected_use", "Expected use basis", "Pending field-lifetime note", "Record expected use basis")}
          ${renderSelectField("pm_security_support", "Security support type", "Full maintenance + security updates", [
            { value: "Full maintenance + security updates", label: "Full maintenance + security updates" },
            { value: "Security updates only", label: "Security updates only" },
            { value: "Long-tail support", label: "Long-tail support" }
          ])}
        </div>
        ${renderWorkflowCallout("CRA guardrail", "Planned support is under 5 years and expected use is not yet documented. Add the expected-use basis or extend the support period before publishing.", "amber")}
        <article class="stack-card">
          <strong>What product management must confirm</strong>
          <p>Support period, update policy, and long-tail ownership must remain easy to inspect because they will later drive both customer commitments and lifecycle evidence.</p>
        </article>
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_sbom_file", "SBOM file", "nx500-release-1.0.0.spdx.json", "Enter SBOM filename")}
          ${renderTextField("pm_hbom_file", "HBOM file", "nx500-hbom-reva.xlsx", "Enter HBOM filename")}
          ${renderTextField("pm_release_binding", "Release binding", "NX-500 / 1.0.0", "Enter release binding")}
          ${renderTextField("pm_hardware_binding", "Hardware binding", "NX-500 / Rev A", "Enter hardware binding")}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>SBOM intake</strong>
                <p>Software BOM uploaded in SPDX 2.3 and bound to release 1.0.0.</p>
              </div>
              ${renderChip("Validated", "green")}
            </div>
            <div class="facts-grid facts-grid--compact">
              ${renderFact("File", "nx500-release-1.0.0.spdx.json")}
              ${renderFact("Binding", "NX-500 / 1.0.0")}
              ${renderFact("Normalization", "2 aliases queued")}
              ${renderFact("Last check", "2026-03-10 14:20")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>HBOM intake</strong>
                <p>Hardware BOM uploaded with secure element, modem, and board-level component linkage.</p>
              </div>
              ${renderChip("Requires review", "amber")}
            </div>
            <div class="facts-grid facts-grid--compact">
              ${renderFact("File", "nx500-hbom-reva.xlsx")}
              ${renderFact("Binding", "NX-500 / Rev A")}
              ${renderFact("Supplier links", "1 pending")}
              ${renderFact("Applicability", "Hardware BOM required")}
            </div>
          </article>
        </div>
        ${renderWorkflowCallout("Collapsed by default", "Normalization exceptions stay collapsed until the uploader chooses to expand them. This keeps BOM intake readable during onboarding.", "teal")}
      `;
    case 4:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_reporting_contact", "Reporting contact", "product-security@theone.example", "Enter reporting contact", "email")}
          ${renderTextField("pm_cvd_policy", "CVD policy", "security.theone.example/cvd", "Enter CVD policy URL", "url")}
          ${renderSelectField("pm_user_update_behavior", "User-facing update behavior", "Customer advisory + portal banner", [
            { value: "Customer advisory + portal banner", label: "Customer advisory + portal banner" },
            { value: "Email advisory only", label: "Email advisory only" },
            { value: "Portal notice only", label: "Portal notice only" }
          ])}
          ${renderSelectField("pm_auto_update", "Automatic update behavior", "Disabled by default for critical plants", [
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
              ${renderChip("5 / 6 ready", "amber")}
            </div>
            <ul class="simple-list">
              <li>Product master complete</li>
              <li>Initial release linked</li>
              <li>SBOM uploaded and bound</li>
              <li>HBOM uploaded and pending supplier note</li>
              <li>PSIRT monitoring enabled</li>
              <li>Support-period justification still missing</li>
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
          ${renderTextField("pm_change_owner", "Owner", selectedProduct?.owner ?? "", "Enter owner team")}
          ${renderTextField("pm_change_region", "Region", selectedProduct?.region ?? "", "Enter support region")}
          ${renderTextField("pm_change_release", "Release", selectedProduct?.release ?? "", "Enter current release")}
          ${renderTextAreaField("pm_change_notes", "Change note", "Release metadata updated after scope and region alignment.", "Summarize product information changes")}
        </div>
      `;
    case 2:
      if (!changeBom) {
        return `<div class="empty-card">SBOM/HBOM update is not selected. Continue to the next step.</div>`;
      }

      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_change_sbom_file", "SBOM file", "updated-sbom.spdx.json", "Enter SBOM filename")}
          ${renderTextField("pm_change_hbom_file", "HBOM file", "updated-hbom.xlsx", "Enter HBOM filename")}
          ${renderTextField("pm_change_binding", "Release binding", selectedProduct ? `${selectedProduct.model} / ${selectedProduct.release}` : "", "Enter release binding")}
          ${renderTextAreaField("pm_change_bom_reason", "BOM update reason", "Dependency or hardware bill changed in current release.", "Explain why BOM was updated")}
        </div>
        ${renderWorkflowCallout("Keep it clean", "Upload only the changed BOM artefacts and keep the reason concise for future audit reuse.", "navy")}
      `;
    case 3:
      if (!changeSupport) {
        return `<div class="empty-card">Support-period update is not selected. Continue to review.</div>`;
      }

      return `
        <div class="workflow-form-grid">
          ${renderTextField("pm_change_support_start", "Support start", "2026-01", "YYYY-MM", "month")}
          ${renderTextField("pm_change_support_end", "Support end", "2031-12", "YYYY-MM", "month")}
          ${renderSelectField("pm_change_support_type", "Security support type", "Full maintenance + security updates", [
            { value: "Full maintenance + security updates", label: "Full maintenance + security updates" },
            { value: "Security updates only", label: "Security updates only" },
            { value: "Long-tail support", label: "Long-tail support" }
          ])}
          ${renderTextAreaField("pm_change_support_basis", "Expected use basis", "Updated based on deployment lifecycle extension.", "Record support-period basis")}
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

function renderPsirtTriageStep(stepIndex: number) {
  const caseRecord = CASE_RECORDS.find((item) => item.id === "CASE-009") ?? CASE_RECORDS[0];
  const product = PRODUCT_RECORDS.find((item) => item.id === "PROD-003") ?? PRODUCT_RECORDS[0];
  const siblingProducts = PRODUCT_RECORDS.filter((item) => item.family === product.family);
  const baseline = BASELINE_RECORDS.find((item) => item.id === "BASE-003") ?? BASELINE_RECORDS[0];
  const relatedBaselines = BASELINE_RECORDS.filter((item) => caseRecord.affectedBaselineIds.includes(item.id) || item.family === product.family);

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("psirt_source_type", "Source type", caseRecord.discoverySource, [
            { value: "Daily SBOM scan correlation", label: "Daily SBOM scan correlation" },
            { value: "Daily HBOM scan correlation", label: "Daily HBOM scan correlation" },
            { value: "Shared SBOM + HBOM correlation", label: "Shared SBOM + HBOM correlation" },
            { value: "Customer report", label: "Customer report" },
            { value: "Historical SBOM archive review", label: "Historical SBOM archive review" }
          ])}
          ${renderTextField("psirt_source_time", "Alert received at", caseRecord.awarenessDate.replace(" ", "T"), "Select alert time", "datetime-local")}
          ${renderTextField("psirt_reference_id", "Scanner or CVE reference", caseRecord.references.join(" / "), "Enter scanner or CVE reference")}
          ${renderTextField("psirt_owner", "Assigned analyst", caseRecord.owner, "Enter analyst owner")}
        </div>
        ${renderWorkflowCallout("Start from the pushed alert", "The scanner can open the alert automatically, but CRA timing does not start from raw scanner time alone. PSIRT still has to validate awareness, affected scope, and the reporting trigger.", "navy")}
      `;
    case 1:
      return `
        <div class="workflow-split">
          <article class="workflow-surface">
            <p class="eyebrow">Daily scan coverage</p>
            <div class="workflow-form-grid">
              ${renderTextField("psirt_scan_cycle", "Latest scan cycle", baseline.lastScan.replace(" ", "T"), "Select scan cycle", "datetime-local")}
              ${renderSelectField("psirt_correlation_status", "Correlation status", "Matched SBOM / HBOM gap", [
                { value: "Matched SBOM / HBOM gap", label: "Matched SBOM / HBOM gap" },
                { value: "Matched SBOM and HBOM", label: "Matched SBOM and HBOM" },
                { value: "SBOM-only match", label: "SBOM-only match" },
                { value: "Needs manual analyst mapping", label: "Needs manual analyst mapping" }
              ])}
            </div>
            <div class="compact-list">
              ${relatedBaselines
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
                .join("")}
            </div>
          </article>
          <article class="workflow-surface">
            <p class="eyebrow">Affected products and release matches</p>
            <div class="compact-list">
              ${siblingProducts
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
                .join("")}
            </div>
            <div class="key-value-list">
              ${renderKeyValueRow("Mapped release", `${product.model} / ${product.release}`)}
              ${renderKeyValueRow("SBOM correlation", baseline.name)}
              ${renderKeyValueRow("HBOM correlation", "No HBOM attached to the affected release")}
              ${renderKeyValueRow("Component match", "session-manager 1.3.4")}
              ${renderKeyValueRow("Mapping exceptions", baseline.mappingQuality)}
            </div>
          </article>
        </div>
      `;
    case 2:
      return `
        <div class="workflow-form-grid">
          ${renderTextAreaField("psirt_exploit_path", "Exploit path", caseRecord.exploitability, "Describe exploit path")}
          ${renderTextAreaField("psirt_lab_evidence", "Validation evidence", "Screen capture + session log", "Describe lab evidence")}
          ${renderSelectField("psirt_false_positive_test", "False-positive test", "Likely real finding", [
            { value: "Likely real finding", label: "Likely real finding" },
            { value: "Needs more reproduction", label: "Needs more reproduction" },
            { value: "Likely false positive", label: "Likely false positive" }
          ])}
          ${renderTextAreaField("psirt_customer_effect", "Customer effect", caseRecord.customerImpact, "Describe deployment or operational impact")}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Exploit path</strong>
                <p>${escapeHtml(caseRecord.exploitability)}</p>
              </div>
              ${renderChip("Lab reproduced", "amber")}
            </div>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Affected function</strong>
                <p>Web console session persistence and forced-logout handling.</p>
              </div>
              ${renderChip("Customer-safe wording pending", "navy")}
            </div>
          </article>
        </div>
        <div class="facts-grid">
          ${renderFact("Confidentiality impact", "Low")}
          ${renderFact("Integrity impact", "Medium")}
          ${renderFact("Availability impact", "Low")}
          ${renderFact("Lab evidence", "Screen capture + session log")}
        </div>
      `;
    case 3:
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("psirt_severity", "Severity", caseRecord.severity, [
            { value: "Critical", label: "Critical" },
            { value: "High", label: "High" },
            { value: "Medium", label: "Medium" }
          ])}
          ${renderSelectField("psirt_alert_outcome", "Routing outcome", "Needs CRA trigger review", [
            { value: "Needs CRA trigger review", label: "Needs CRA trigger review" },
            { value: "Keep under technical assessment", label: "Keep under technical assessment" },
            { value: "Monitor only", label: "Monitor only" },
            { value: "False positive candidate", label: "False positive candidate" }
          ])}
          ${renderSelectField("psirt_actively_exploited", "Actively exploited", "No confirmed evidence", [
            { value: "No confirmed evidence", label: "No confirmed evidence" },
            { value: "Likely", label: "Likely" },
            { value: "Confirmed", label: "Confirmed" }
          ])}
          ${renderSelectField("psirt_severe_incident", "Severe incident", "Not currently met", [
            { value: "Not currently met", label: "Not currently met" },
            { value: "Under review", label: "Under review" },
            { value: "Confirmed", label: "Confirmed" }
          ])}
          ${renderSelectField("psirt_confidence", "Confidence level", "Medium", [
            { value: "Low", label: "Low" },
            { value: "Medium", label: "Medium" },
            { value: "High", label: "High" }
          ])}
        </div>
        ${renderWorkflowCallout("Separate scan risk from CRA trigger", "The scanner can prove there is something worth attention, but PSIRT still has to separate technical severity from CRA reportability and decide whether the case should move into formal reporting.", "amber")}
      `;
    case 4:
      return `
        <div class="lane-grid">
          <article class="lane-card lane-card--navy">
            <strong>False positive or watchlist</strong>
            <p>Keep the alert archived with retained evidence and no CRA path opened.</p>
            ${renderChip("Not selected", "navy")}
          </article>
          <article class="lane-card lane-card--teal">
            <strong>Technical assessment</strong>
            <p>Keep scan correlation, customer wording, and evidence gathering active.</p>
            ${renderChip("Current outcome", "amber")}
          </article>
          <article class="lane-card lane-card--navy">
            <strong>CRA trigger review</strong>
            <p>Move directly into awareness, trigger, and filing preparation.</p>
            ${renderChip("Next likely step", "rose")}
          </article>
          <article class="lane-card lane-card--navy">
            <strong>Immediate reporting</strong>
            <p>Open CRA tracks now because exploitation or severe incident is already defensible.</p>
            ${renderChip("Not justified yet", "navy")}
          </article>
        </div>
        <article class="stack-card">
          <strong>Next action</strong>
          <p>${escapeHtml(caseRecord.nextAction)}</p>
        </article>
      `;
    default:
      return "";
  }
}

function renderPsirtReportabilityStep(stepIndex: number, obligations: ReportingObligation[]) {
  const caseRecord = CASE_RECORDS.find((item) => item.id === "CASE-009") ?? CASE_RECORDS[0];
  const stagedReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "72h Notification");
  const product = PRODUCT_RECORDS.find((item) => item.id === "PROD-003") ?? PRODUCT_RECORDS[0];
  const tracks = [
    ...caseRecord.legalClocks.map((clock) => ({
      id: clock.id,
      label: clock.label,
      state: clock.state,
      owner: clock.owner,
      detail: clock.detail,
      due: clock.dueAt,
      evidence: ""
    })),
    {
      id: "user-notice",
      label: "Affected User Notice",
      state: caseRecord.userNotification.state,
      owner: caseRecord.userNotification.owner,
      detail: caseRecord.userNotification.detail,
      due: caseRecord.userNotification.dueAt,
      evidence: ""
    }
  ] satisfies CaseWorkflowStage[];

  switch (stepIndex) {
    case 0:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("psirt_awareness_signal", "Scan-derived awareness signal", caseRecord.awarenessDate, "Enter initial signal time")}
          ${renderSelectField("psirt_awareness_lock", "Awareness lock", caseRecord.awarenessLockedAt, [
            { value: "Pending CRA awareness lock", label: "Pending CRA awareness lock" },
            { value: "2026-03-09 07:25", label: "Locked at 2026-03-09 07:25" }
          ])}
          ${renderTextField("psirt_decision_owner", "Decision owner", caseRecord.craDecision.approvedBy, "Enter decision owner")}
          ${renderTextAreaField("psirt_timing_basis", "Timing basis", "Scanner detected the issue on 2026-03-09 06:30, but CRA awareness is only locked after analyst review confirms the affected shipped release and the reportability path needs evaluation.", "Record timing basis")}
        </div>
        ${renderWorkflowCallout("CRA timing rule", "Do not treat raw scanner time as the automatic legal start. Once awareness is defensibly locked for a reportable case, the 24h and 72h obligations become operationally binding.", "rose")}
      `;
    case 1:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("psirt_customer_scope", "Affected scope", caseRecord.customerImpact, "Describe affected products and deployments")}
          ${renderSelectField("psirt_trigger_test", "Current CRA trigger view", "Still under assessment", [
            { value: "Still under assessment", label: "Still under assessment" },
            { value: "Actively exploited vulnerability", label: "Actively exploited vulnerability" },
            { value: "Severe incident", label: "Severe incident" },
            { value: "Not reportable vulnerability", label: "Not reportable vulnerability" }
          ])}
          ${renderTextAreaField("psirt_user_harm", "User or operator impact", caseRecord.workaround, "Describe operator guidance or likely user harm")}
          ${renderTextAreaField("psirt_scan_evidence_summary", "Scan evidence summary", "Matched session-manager 1.3.4 on the shipped release baseline. Manual alias closure is still needed for one package reference.", "Summarize the scan evidence that supports the trigger review")}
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
                <p>${escapeHtml(product.model)} / ${escapeHtml(product.release)} · ${escapeHtml(caseRecord.customerImpact)}</p>
              </div>
              ${renderChip("Monitor wording", "teal")}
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
          ${renderTextField("psirt_24h_owner", "24h owner", tracks.find((item) => item.label === "24h Early Warning")?.owner ?? "Regulatory Response Desk", "Enter 24h owner")}
          ${renderTextField("psirt_72h_owner", "72h owner", tracks.find((item) => item.label === "72h Notification")?.owner ?? "Regulatory Response Desk", "Enter 72h owner")}
          ${renderTextField("psirt_notice_owner", "Affected-user owner", tracks.find((item) => item.label === "Affected User Notice")?.owner ?? caseRecord.userNotification.owner, "Enter notice owner")}
          ${renderSelectField("psirt_track_state", "Reporting posture", caseRecord.reportability, [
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
      return `
        <div class="workflow-form-grid">
          ${renderSelectField("psirt_packet_state", "Handoff packet state", "Ready for legal review", [
            { value: "Ready for legal review", label: "Ready for legal review" },
            { value: "Missing technical evidence", label: "Missing technical evidence" },
            { value: "Waiting for product wording", label: "Waiting for product wording" }
          ])}
          ${renderTextAreaField("psirt_legal_handoff_note", "Legal handoff note", "Include the awareness decision, scan evidence summary, affected scope, and current wording blockers in one packet.", "Record the legal handoff note")}
        </div>
        <div class="signal-grid">
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Legal packet</strong>
                <p>Route timing basis, scan evidence, trigger test, and wording gaps together.</p>
              </div>
              ${renderChip("Ready to package", "amber")}
            </div>
            <ul class="simple-list">
              <li>Awareness decision note</li>
              <li>Daily scan alert summary</li>
              <li>Trigger rationale</li>
              <li>Affected release linkage</li>
              <li>Current user-notice draft status</li>
            </ul>
          </article>
          <article class="signal-card">
            <div class="signal-top">
              <div>
                <strong>Open blockers</strong>
                <p>These still hold the case below a final CRA decision.</p>
              </div>
              ${renderChip(`${obligations.filter((item) => item.caseId === caseRecord.id && item.isOpen).length} open rails`, "navy")}
            </div>
            <ul class="simple-list">
              <li>Awareness lock still pending</li>
              <li>Mapping exceptions not closed</li>
              <li>Customer-safe workaround wording not approved</li>
            </ul>
          </article>
        </div>
      `;
    default:
      return "";
  }
}

function renderLegalFilingStep(stepIndex: number, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const caseRecord = CASE_RECORDS.find((item) => item.id === "CASE-014") ?? CASE_RECORDS[0];
  const report = REPORT_RECORDS.find((item) => item.id === "RPT-202") ?? REPORT_RECORDS[0];
  const receipt = SUBMISSION_LOGS.find((item) => item.reportId === report.id);
  const affectedRows = portfolio.filter((item) => caseRecord.affectedProductIds.includes(item.product.id));
  const userNotice = REPORT_RECORDS.find((item) => item.id === "RPT-204");
  const nextObligation = obligations.find((item) => item.caseId === caseRecord.id && item.type === "72h Notification");

  switch (stepIndex) {
    case 0:
      return `
        <div class="document-meta-grid">
          ${renderDocumentFact("Filing type", report.type)}
          ${renderDocumentFact("Route", "SRP -> coordinating CSIRT + ENISA")}
          ${renderDocumentFact("Deadline", report.deadline)}
          ${renderDocumentFact("Receipt status", receipt?.status ?? "Pending")}
        </div>
        <div class="workflow-form-grid">
          ${renderSelectField("legal_route_confirmed", "Route confirmed", "Yes", [
            { value: "Yes", label: "Yes" },
            { value: "Needs escalation", label: "Needs escalation" }
          ])}
          ${renderTextField("legal_deadline_owner", "Deadline owner", report.owner, "Enter deadline owner")}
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
          ${renderTextAreaField("legal_review_note", "Legal wording note", report.summary, "Record wording risks and missing items")}
        </div>
        <div class="template-section-list">
          <article class="template-section">
            <div class="template-section-head">
              <strong>Required fields</strong>
              <p>Use the review step to inspect missing fields before legal sign-off.</p>
            </div>
            <div class="field-list">
              ${report.requiredFields.map((item) => renderTemplateField(item, true, "Required before the 72h package can be released.")).join("")}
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
          ${renderSelectField("legal_approval_decision", "Approval decision", "Approve with edits", [
            { value: "Approve with edits", label: "Approve with edits" },
            { value: "Approve", label: "Approve" },
            { value: "Return for redraft", label: "Return for redraft" }
          ])}
          ${renderTextAreaField("legal_release_note", "Release note", nextObligation?.blocker ?? report.summary, "Record approval and release note")}
        </div>
        <div class="facts-grid">
          ${renderFact("Review state", nextObligation?.status ?? report.status)}
          ${renderFact("Current blocker", nextObligation?.blocker ?? report.summary)}
          ${renderFact("User notice dependency", userNotice?.status ?? "No linked draft")}
          ${renderFact("Release gate", "Hold until mitigation wording is final")}
        </div>
        <article class="stack-card">
          <strong>Approval note</strong>
          <p>Approve the filing only if the mitigation wording, affected scope, and receipt handling plan are consistent across the authority filing and the user-facing notice.</p>
        </article>
      `;
    case 4:
      return `
        <div class="workflow-form-grid">
          ${renderTextField("legal_retention_location", "Retention location", "Evidence vault / retained receipts", "Enter retention location")}
          ${renderTextAreaField("legal_receipt_note", "Receipt note", receipt?.notes ?? "Receipt pending", "Record receipt and retention note")}
        </div>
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
  const caseRecord = CASE_RECORDS.find((item) => item.id === "CASE-009") ?? CASE_RECORDS[0];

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

function getWorkflowFieldValue(key: string, fallback: string) {
  return state.workflowFormValues[key] ?? fallback;
}

function renderTextField(key: string, label: string, fallback: string, placeholder: string, type = "text") {
  return `
    <label class="workflow-field">
      <span>${escapeHtml(label)}</span>
      <input
        type="${escapeHtml(type)}"
        value="${escapeHtml(getWorkflowFieldValue(key, fallback))}"
        data-field-key="${escapeHtml(key)}"
        placeholder="${escapeHtml(placeholder)}"
      />
    </label>
  `;
}

function renderTextAreaField(key: string, label: string, fallback: string, placeholder: string) {
  return `
    <label class="workflow-field workflow-field--textarea">
      <span>${escapeHtml(label)}</span>
      <textarea data-field-key="${escapeHtml(key)}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(getWorkflowFieldValue(key, fallback))}</textarea>
    </label>
  `;
}

function renderSelectField(key: string, label: string, fallback: string, options: Array<{ value: string; label: string }>) {
  const current = getWorkflowFieldValue(key, fallback);

  return `
    <label class="workflow-field">
      <span>${escapeHtml(label)}</span>
      <select data-field-key="${escapeHtml(key)}">
        ${options
          .map(
            (item) => `
              <option value="${escapeHtml(item.value)}"${item.value === current ? " selected" : ""}>${escapeHtml(item.label)}</option>
            `
          )
          .join("")}
      </select>
    </label>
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

function buildProductPortfolio(products: ProductRecord[] = PRODUCT_RECORDS): ProductPortfolioRecord[] {
  return products.map((product) => {
    const linkedBaselines = BASELINE_RECORDS.filter((item) => product.linkedBaselineIds.includes(item.id));
    const linkedCases = CASE_RECORDS.filter((item) => product.linkedCaseIds.includes(item.id));
    const linkedEvidence = EVIDENCE_RECORDS.filter((item) => item.linkedProductId === product.id);
    const sbomBaseline = linkedBaselines.find((item) => item.type === "SBOM");
    const hbomBaseline = linkedBaselines.find((item) => item.type === "HBOM");
    const highestSeverity = linkedCases.some((item) => item.severity === "Critical")
      ? "Critical"
      : linkedCases.some((item) => item.severity === "High")
        ? "High"
        : linkedCases[0]?.severity ?? null;
    const evidenceScore = parseReadinessPercent(product.evidenceReadiness);
    const hasMappingIssue =
      linkedBaselines.some((item) => !item.mappingQuality.toLowerCase().includes("fully normalized")) ||
      linkedCases.some((item) => item.evidenceStatus.toLowerCase().includes("mapping"));
    const hasReportableCase = linkedCases.some((item) => item.craDecision.reportable);
    const openObligationCount = linkedCases.reduce((count, item) => {
      const legalOpen = item.legalClocks.filter((clock) => clock.state === "active" || clock.state === "pending").length;
      const noticeOpen = item.userNotification.state === "active" || item.userNotification.state === "pending" ? 1 : 0;
      return count + legalOpen + noticeOpen;
    }, 0);

    return {
      product,
      sbomStatus: sbomBaseline ? sbomBaseline.status : "Missing SBOM",
      hbomStatus: hbomBaseline ? hbomBaseline.status : "Missing HBOM",
      bomFreshness: !sbomBaseline || !hbomBaseline ? "Coverage incomplete" : hasMappingIssue ? "Normalization exceptions open" : `Updated ${linkedBaselines
          .map((item) => item.lastUpload)
          .sort((left, right) => right.localeCompare(left))[0]
          .slice(0, 10)}`,
      risk:
        highestSeverity === "Critical"
          ? "Critical exposure"
          : highestSeverity === "High"
            ? "High-risk review"
            : linkedCases.length
              ? "Watchlist case open"
              : "No open case",
      riskTone: highestSeverity === "Critical" ? "rose" : highestSeverity === "High" ? "amber" : linkedCases.length ? "navy" : "green",
      reportingState: hasReportableCase
        ? `Open CRA obligations (${openObligationCount})`
        : linkedCases.some((item) => item.reportability === "Assessment in progress")
          ? "CRA assessment in progress"
          : linkedCases.length
            ? "No CRA reporting required"
            : "No linked case",
      evidenceState:
        evidenceScore >= 85 && !hasMappingIssue
          ? "Audit-ready"
          : evidenceScore >= 75 || linkedEvidence.length
            ? "Needs evidence closure"
            : "Evidence gaps open",
      openCriticalCount: linkedCases.filter((item) => item.severity === "Critical").length,
      openHighCount: linkedCases.filter((item) => item.severity === "High").length,
      nextAction:
        linkedCases.find((item) => item.craDecision.reportable || item.reportability === "Assessment in progress")?.nextAction ??
        (!sbomBaseline || !hbomBaseline ? "Upload missing BOM coverage for this release." : product.notes),
      lifecycleReviewDue: getLifecycleReviewDue(product.supportStatus)
    };
  }).sort((left, right) => comparePortfolioRows(left, right));
}

function comparePortfolioRows(left: ProductPortfolioRecord, right: ProductPortfolioRecord) {
  const leftRank = left.openCriticalCount ? 0 : left.openHighCount ? 1 : left.product.supportStatus.includes("Legacy") ? 2 : 3;
  const rightRank = right.openCriticalCount ? 0 : right.openHighCount ? 1 : right.product.supportStatus.includes("Legacy") ? 2 : 3;

  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }

  return left.product.model.localeCompare(right.product.model);
}

function buildReportingObligations(caseRecords: CaseRecord[] = CASE_RECORDS): ReportingObligation[] {
  const obligations = caseRecords.flatMap((caseRecord) => {
    const legalObligations = caseRecord.legalClocks.map((clock) => {
      const linkedReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === clock.label);
      const dueAt = linkedReport?.deadline ?? clock.dueAt;

      return {
        id: `${caseRecord.id}-${clock.id}`,
        caseId: caseRecord.id,
        linkedReportId: linkedReport?.id ?? null,
        type: clock.label as ReportingObligation["type"],
        owner: linkedReport?.owner ?? clock.owner,
        dueAt,
        destination: formatObligationDestination(linkedReport?.authorityScope ?? "CRA SRP -> designated CSIRT"),
        status: linkedReport?.status ?? humanizeWorkflowState(clock.state),
        readiness: linkedReport?.packageReadiness ?? humanizeWorkflowState(clock.state),
        blocker: getObligationBlocker(caseRecord, clock.label as ReportingObligation["type"], clock.state, linkedReport),
        affectedProductIds: caseRecord.affectedProductIds,
        isOpen: clock.state === "active" || clock.state === "pending",
        dueTime: parseDueTime(dueAt)
      } satisfies ReportingObligation;
    });

    const linkedNoticeReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "User Notification Draft");
    const notice = caseRecord.userNotification;

    const noticeObligation: ReportingObligation = {
      id: `${caseRecord.id}-user-notice`,
      caseId: caseRecord.id,
      linkedReportId: linkedNoticeReport?.id ?? null,
      type: "Affected User Notice",
      owner: linkedNoticeReport?.owner ?? notice.owner,
      dueAt: linkedNoticeReport?.deadline ?? notice.dueAt,
      destination: "Affected users via customer advisory / direct outreach",
      status: linkedNoticeReport?.status ?? humanizeWorkflowState(notice.state),
      readiness: linkedNoticeReport?.packageReadiness ?? humanizeWorkflowState(notice.state),
      blocker: getObligationBlocker(caseRecord, "Affected User Notice", notice.state, linkedNoticeReport),
      affectedProductIds: caseRecord.affectedProductIds,
      isOpen: notice.state === "active" || notice.state === "pending",
      dueTime: parseDueTime(linkedNoticeReport?.deadline ?? notice.dueAt)
    };

    return [...legalObligations, noticeObligation];
  });

  return obligations.sort(compareObligations);
}

function buildPsirtScanCoverage(): PsirtScanCoverageRecord[] {
  return BASELINE_RECORDS.map((baseline) => {
    const latestScan = [...baseline.scanLogs].sort((left, right) => right.at.localeCompare(left.at))[0] ?? null;
    const linkedProducts = PRODUCT_RECORDS.filter((item) => item.linkedBaselineIds.includes(baseline.id));
    const normalizedStatus = `${baseline.status} ${baseline.mappingQuality} ${baseline.exceptions.join(" ")}`.toLowerCase();
    const needsAttention =
      !baseline.status.toLowerCase().includes("active baseline") ||
      normalizedStatus.includes("under review") ||
      normalizedStatus.includes("awaiting") ||
      normalizedStatus.includes("manual") ||
      normalizedStatus.includes("exception") ||
      normalizedStatus.includes("pending");

    let attentionReason = "Daily scan coverage is healthy.";
    if (!baseline.status.toLowerCase().includes("active baseline")) {
      attentionReason = "This baseline is not yet in clean active rotation for the daily scan cycle.";
    } else if (normalizedStatus.includes("manual") || normalizedStatus.includes("exception")) {
      attentionReason = "Normalization or mapping work is still required before the scan result is clean.";
    } else if (normalizedStatus.includes("pending")) {
      attentionReason = "A supplier note or publication dependency is still open on this baseline.";
    } else if (!latestScan) {
      attentionReason = "No recent scan evidence is visible for this baseline.";
    }

    return {
      baseline,
      latestScan,
      linkedProducts,
      needsAttention,
      attentionReason
    } satisfies PsirtScanCoverageRecord;
  });
}

function isScanDrivenCase(caseRecord: CaseRecord) {
  const source = caseRecord.discoverySource.toLowerCase();
  return source.includes("scan") || source.includes("sbom") || source.includes("hbom") || source.includes("correlation") || source.includes("archive review");
}

function buildPsirtAlertQueue(): PsirtAlertRecord[] {
  const severityOrder: Record<CaseRecord["severity"], number> = {
    Critical: 0,
    High: 1,
    Medium: 2
  };

  return CASE_RECORDS.filter(isScanDrivenCase)
    .map((caseRecord) => {
      const baselines = BASELINE_RECORDS.filter((item) => caseRecord.affectedBaselineIds.includes(item.id));
      const products = PRODUCT_RECORDS.filter((item) => caseRecord.affectedProductIds.includes(item.id));
      const latestScan = baselines
        .flatMap((item) => item.scanLogs.map((log) => ({ baseline: item, log })))
        .sort((left, right) => right.log.at.localeCompare(left.log.at))[0];

      return {
        caseRecord,
        baselines,
        products,
        latestScanAt: latestScan?.log.at ?? "No scan evidence",
        latestScanStatus: latestScan ? `${latestScan.baseline.type}: ${latestScan.log.status}` : "Scan history missing"
      } satisfies PsirtAlertRecord;
    })
    .sort((left, right) => {
      const leftReportable = left.caseRecord.craDecision.reportable || left.caseRecord.reportability === "Assessment in progress" ? 0 : 1;
      const rightReportable = right.caseRecord.craDecision.reportable || right.caseRecord.reportability === "Assessment in progress" ? 0 : 1;

      if (leftReportable !== rightReportable) {
        return leftReportable - rightReportable;
      }

      const leftSeverity = severityOrder[left.caseRecord.severity];
      const rightSeverity = severityOrder[right.caseRecord.severity];
      if (leftSeverity !== rightSeverity) {
        return leftSeverity - rightSeverity;
      }

      const leftDue = parseDueTime(left.caseRecord.nextDue);
      const rightDue = parseDueTime(right.caseRecord.nextDue);
      if (leftDue !== null && rightDue !== null && leftDue !== rightDue) {
        return leftDue - rightDue;
      }

      if (leftDue !== null && rightDue === null) {
        return -1;
      }

      if (leftDue === null && rightDue !== null) {
        return 1;
      }

      return left.caseRecord.id.localeCompare(right.caseRecord.id);
    });
}

function compareObligations(left: ReportingObligation, right: ReportingObligation) {
  if (left.isOpen !== right.isOpen) {
    return left.isOpen ? -1 : 1;
  }

  if (left.dueTime !== null && right.dueTime !== null && left.dueTime !== right.dueTime) {
    return left.dueTime - right.dueTime;
  }

  if (left.dueTime !== null && right.dueTime === null) {
    return -1;
  }

  if (left.dueTime === null && right.dueTime !== null) {
    return 1;
  }

  const typeOrder: Record<ReportingObligation["type"], number> = {
    "24h Early Warning": 0,
    "72h Notification": 1,
    "Affected User Notice": 2,
    "Final Report": 3
  };

  const severityOrder: Record<CaseRecord["severity"], number> = {
    Critical: 0,
    High: 1,
    Medium: 2
  };

  const leftCase = CASE_RECORDS.find((item) => item.id === left.caseId);
  const rightCase = CASE_RECORDS.find((item) => item.id === right.caseId);
  const leftSeverity = leftCase ? severityOrder[leftCase.severity] : 99;
  const rightSeverity = rightCase ? severityOrder[rightCase.severity] : 99;

  if (leftSeverity !== rightSeverity) {
    return leftSeverity - rightSeverity;
  }

  return typeOrder[left.type] - typeOrder[right.type] || left.caseId.localeCompare(right.caseId);
}

function getSummaryCards(view: ViewKey, role: RoleKey, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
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
          return [
            {
              label: "Daily scan coverage",
              value: `${psirtScanCoverage.filter((item) => item.latestScan).length}/${psirtScanCoverage.length}`,
              detail: "SBOM and HBOM baselines with a visible scan result in the latest cycle.",
              tone: psirtScanCoverage.every((item) => item.latestScan) ? "green" : "amber"
            },
            {
              label: "Scan blockers",
              value: `${psirtScanBlockers.length}`,
              detail: "Baselines with publication, normalization, or exception work still blocking clean scan hygiene.",
              tone: psirtScanBlockers.length ? "amber" : "green"
            },
            {
              label: "Risk alerts",
              value: `${psirtActiveAlerts.length}`,
              detail: "Scan-driven alerts currently in active technical review or CRA assessment.",
              tone: psirtActiveAlerts.length ? "rose" : "green"
            },
            {
              label: "CRA prep queue",
              value: `${psirtActiveAlerts.length}`,
              detail: "Validated scan alerts that now require awareness, trigger, or filing preparation work.",
              tone: dueWithin24h || psirtActiveAlerts.some((item) => item.caseRecord.craDecision.reportable) ? "rose" : "amber"
            }
          ];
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
      return [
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

function renderToday(role: RoleKey, portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  switch (role) {
    case "product_manager":
      return renderProductManagerDashboard(portfolio, obligations);
    case "psirt":
      return renderPsirtDashboard(portfolio, obligations);
    case "legal":
      return renderLegalDashboard(obligations);
    default:
      return "";
  }
}

function renderProductManagerDashboard(portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const bomQueue = portfolio
    .filter((item) => item.sbomStatus.startsWith("Missing") || item.hbomStatus.startsWith("Missing") || item.product.supportStatus !== "Active support")
    .slice(0, 6);
  const lifecycleWatch = portfolio.filter((item) => item.product.supportStatus !== "Active support").slice(0, 4);
  const impactRequests = portfolio.filter((item) => item.reportingState.startsWith("Open CRA") || item.reportingState.includes("assessment")).slice(0, 4);

  const openObligations = obligations.filter((item) => item.isOpen).sort(compareObligations);
  const dueSoonCount = openObligations.filter((item) => isDueWithinHours(item.dueTime, 24)).length;

  return `
    <article class="feature-banner banner-navy">
      <div>
        <p class="eyebrow">Role focus</p>
        <strong>Keep product truth current</strong>
        <span>Manage product master data, refresh SBOM and HBOM after every release change, and keep support-period records trustworthy for CRA and audit use.</span>
      </div>
      <div class="banner-meta">
        ${renderChip(`${bomQueue.length} product actions`, bomQueue.length ? "amber" : "green")}
        <small>${dueSoonCount} open CRA obligations may require product confirmation</small>
      </div>
    </article>

    ${renderRoleActionStrip([
      { icon: "NEW", title: "Onboard new product", detail: "Create product, release, SBOM/HBOM, and support record.", workflow: "pm_onboard" },
      { icon: "CHG", title: "Register change", detail: "Select product and change scope, then update product info, BOM, and support in one slim flow.", workflow: "pm_change" },
      { icon: "PRD", title: "Open products", detail: "Review product portfolio details and current readiness.", view: "products" },
      { icon: "BOM", title: "Open BOM operations", detail: "Inspect baseline status and upload backlog.", view: "bom" }
    ])}

    <section class="content-grid">
      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Product operations",
            "What needs product-owner action",
            "Queue of product changes, BOM upkeep, and support-period updates."
          )}
          <div class="chip-row">
            ${renderChip(`${bomQueue.length} open`, "navy")}
            ${renderChip(`${impactRequests.length} from PSIRT`, impactRequests.length ? "amber" : "green")}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Release</th>
                <th>SBOM</th>
                <th>HBOM</th>
                <th>Support</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              ${
                bomQueue.length
                  ? bomQueue
                      .map((item) => `
                        <tr class="table-row" data-product="${item.product.id}" data-target-view="products" ${renderTitleAttr("Open this product in the portfolio workspace.")}>
                          <td><strong>${escapeHtml(item.product.model)}</strong><span>${escapeHtml(item.product.family)}</span></td>
                          <td>${escapeHtml(item.product.release)}</td>
                          <td>${escapeHtml(item.sbomStatus)}</td>
                          <td>${escapeHtml(item.hbomStatus)}</td>
                          <td>${escapeHtml(item.product.supportStatus)}</td>
                          <td>${escapeHtml(item.nextAction)}</td>
                        </tr>
                      `)
                      .join("")
                  : `<tr><td colspan="6">No product maintenance task is waiting right now.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Support and impact watch",
            "Lifecycle and PSIRT requests",
            "Compact product-management context."
          )}
        </div>
        <div class="compact-stack">
          <section class="compact-section">
            <p class="eyebrow">Support review</p>
            <div class="compact-list">
              ${lifecycleWatch
                .map(
                  (item) => `
                    <button class="compact-row" data-product="${item.product.id}" data-target-view="lifecycle" ${renderTitleAttr("Open this product in lifecycle view.")}>
                      <div>
                        <strong>${escapeHtml(item.product.model)} / ${escapeHtml(item.product.release)}</strong>
                        <small>${escapeHtml(item.lifecycleReviewDue)}</small>
                      </div>
                      ${renderChip(item.product.supportStatus, "amber")}
                    </button>
                  `
                )
                .join("")}
            </div>
          </section>

          <section class="compact-section">
            <p class="eyebrow">PSIRT requests</p>
            <div class="compact-list">
              ${impactRequests
                .map(
                  (item) => `
                    <button class="compact-row" data-product="${item.product.id}" data-target-view="products" ${renderTitleAttr("Open this product and review the linked PSIRT scope.")}>
                      <div>
                        <strong>${escapeHtml(item.product.model)} / ${escapeHtml(item.product.release)}</strong>
                        <small>${escapeHtml(item.reportingState)}</small>
                      </div>
                      ${renderChip(item.evidenceState, statusTone(item.evidenceState))}
                    </button>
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
            "CRA and support-period watch",
            "What product owners must keep visible",
            "Compact view of support, disclosure, and coordination state."
          )}
        </div>
        <div class="key-value-grid">
          ${renderKeyValueRow("Products with BOM gaps", `${portfolio.filter((item) => item.sbomStatus.startsWith("Missing") || item.hbomStatus.startsWith("Missing")).length}`)}
          ${renderKeyValueRow("Support reviews due", `${lifecycleWatch.length}`)}
          ${renderKeyValueRow("Security-update linked cases", `${impactRequests.length}`)}
          ${renderKeyValueRow("Open authority obligations", `${openObligations.length}`)}
        </div>
        <div class="caption-row">
          <span>Product view must keep support period, update policy, and BOM version linkage visible.</span>
          <button class="ghost-btn" data-view="products" ${renderTitleAttr("Open the product portfolio.")}>Open product portfolio</button>
        </div>
      </article>
    </section>
  `;
}

function renderPsirtDashboard(portfolio: ProductPortfolioRecord[], obligations: ReportingObligation[]) {
  const scanCoverage = buildPsirtScanCoverage();
  const scanBlockers = scanCoverage.filter((item) => item.needsAttention);
  const alertQueue = buildPsirtAlertQueue();
  const activeAlerts = alertQueue.filter(
    (item) => item.caseRecord.craDecision.reportable || item.caseRecord.reportability === "Assessment in progress"
  );
  const craPrepQueue = activeAlerts.filter((item) => {
    const caseObligations = obligations.filter((obligation) => obligation.caseId === item.caseRecord.id && obligation.isOpen);
    return item.caseRecord.craDecision.reportable || item.caseRecord.reportability === "Assessment in progress" || caseObligations.length > 0;
  });
  const nextOpenObligation = obligations.filter((item) => item.isOpen).sort(compareObligations)[0] ?? null;
  const nextAlert = activeAlerts[0] ?? alertQueue[0] ?? null;

  return `
    <article class="feature-banner banner-rose">
      <div>
        <p class="eyebrow">Role focus</p>
        <strong>${escapeHtml(nextAlert ? `${activeAlerts.length} active scan alerts need analyst action` : "Daily scan watch stable")}</strong>
        <span>${escapeHtml(
          nextAlert
            ? `${scanCoverage.filter((item) => item.latestScan).length}/${scanCoverage.length} baselines show a completed scan result. ${scanBlockers.length} baselines still need scan-hygiene work and ${craPrepQueue.length} alert-driven cases are in CRA preparation.`
            : "All monitored BOM baselines show a recent scan result and no scan-driven risk alert is waiting right now."
        )}</span>
      </div>
      <div class="banner-meta">
        ${renderChip(scanBlockers.length ? `${scanBlockers.length} scan blockers` : "Scan cycle stable", scanBlockers.length ? "amber" : "green")}
        <small>${escapeHtml(nextOpenObligation ? `${nextOpenObligation.type} · ${nextOpenObligation.dueAt}` : "No urgent CRA clock open")}</small>
      </div>
    </article>

    ${renderRoleActionStrip([
      { icon: "ALT", title: "Review scan alert", detail: "Start from the automated risk hit and confirm whether it becomes a managed case.", workflow: "psirt_triage" },
      { icon: "CRA", title: "Prepare CRA reporting", detail: "Lock awareness, test the trigger, and assemble the filing handoff.", workflow: "psirt_reportability" },
      { icon: "SCN", title: "Check scan coverage", detail: "Review baselines, exceptions, and daily scan hygiene.", view: "bom" },
      { icon: "FIX", title: "Validate fix and restore clean scan", detail: "Confirm the patched baseline scans clean and close the case.", view: "audit" }
    ])}

    <section class="content-grid">
      <article class="panel span-8">
        <div class="panel-head">
          ${renderSectionHeading(
            "System alert queue",
            "Risk alerts pushed from BOM scans",
            "This queue starts from daily SBOM and HBOM scan hits, not from manually opened cases."
          )}
          <div class="chip-row">
            ${renderChip(`${activeAlerts.length} active alerts`, "rose")}
            ${renderChip(`${craPrepQueue.length} CRA prep`, craPrepQueue.length ? "amber" : "green")}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Alert</th>
                <th>Last scan</th>
                <th>Scope</th>
                <th>Scan result</th>
                <th>CRA state</th>
                <th>Severity</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              ${alertQueue
                .map((item) => {
                  const caseObligations = obligations.filter((obligation) => obligation.caseId === item.caseRecord.id && obligation.isOpen);
                  return `
                    <tr class="table-row" data-case="${item.caseRecord.id}" data-target-view="reporting" ${renderTitleAttr("Open this scan-driven case in the reporting workspace.")}>
                      <td><strong>${escapeHtml(item.caseRecord.vulnerability)}</strong><span>${escapeHtml(item.caseRecord.discoverySource)}</span></td>
                      <td>${escapeHtml(item.latestScanAt)}</td>
                      <td>${escapeHtml(item.products.length)} products / ${escapeHtml(item.baselines.length)} BOMs</td>
                      <td>${escapeHtml(item.latestScanStatus)}</td>
                      <td>${escapeHtml(caseObligations[0]?.type ? `${item.caseRecord.reportability} · ${caseObligations[0].type}` : item.caseRecord.reportability)}</td>
                      <td>${renderChip(item.caseRecord.severity, severityTone(item.caseRecord.severity))}</td>
                      <td>${escapeHtml(item.caseRecord.nextAction)}</td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-4">
        <div class="panel-head">
          ${renderSectionHeading(
            "Daily scan watch",
            "Coverage and hygiene checks",
            "PSIRT should first confirm that all monitored BOM baselines scanned and that exception-heavy baselines are being cleared."
          )}
        </div>
        <div class="compact-stack">
          <section class="compact-section">
            <p class="eyebrow">Coverage</p>
            <div class="key-value-list">
              ${renderKeyValueRow("Monitored BOMs", `${scanCoverage.length}`)}
              ${renderKeyValueRow("Scanned in latest cycle", `${scanCoverage.filter((item) => item.latestScan).length}`)}
              ${renderKeyValueRow("Scan blockers", `${scanBlockers.length}`)}
              ${renderKeyValueRow("Alerts pushed", `${activeAlerts.length}`)}
            </div>
          </section>
          <section class="compact-section">
            <p class="eyebrow">Baselines needing attention</p>
            <div class="compact-list">
              ${scanBlockers
                .map(
                  (item) => `
                    <button class="compact-row" data-baseline="${item.baseline.id}" data-target-view="bom" ${renderTitleAttr("Open this baseline in BOM operations and review scan hygiene blockers.")}>
                      <div>
                        <strong>${escapeHtml(item.baseline.name)}</strong>
                        <small>${escapeHtml(item.attentionReason)}</small>
                      </div>
                      ${renderChip(item.baseline.mappingQuality, item.latestScan?.tone ?? "amber")}
                    </button>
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
            "CRA filing prep from scan alerts",
            "Validated alerts that are moving into reporting",
            "Once the scan hit is technically real, PSIRT needs a direct path from BOM correlation to reportability, filing, and affected-user handling."
          )}
        </div>
        <div class="compact-list">
          ${craPrepQueue
            .map((item) => {
              const openClocks = obligations.filter((obligation) => obligation.caseId === item.caseRecord.id && obligation.isOpen);
              return `
                <button class="compact-row" data-case="${item.caseRecord.id}" data-target-view="reporting" ${renderTitleAttr("Open this scan-driven case in reporting obligations.")}>
                  <div>
                    <strong>${escapeHtml(item.caseRecord.id)} · ${escapeHtml(item.caseRecord.vulnerability)}</strong>
                    <small>${escapeHtml(`${item.caseRecord.reportability} · ${item.caseRecord.customerImpact}`)}</small>
                  </div>
                  <div class="chip-row">
                    ${renderChip(`${item.products.length} products`, "navy")}
                    ${renderChip(openClocks.length ? `${openClocks.length} open rails` : "Awaiting trigger decision", openClocks.length ? "rose" : "amber")}
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
        <div class="caption-row">
          <span>CRA reporting should only start after PSIRT can defend awareness, affected scope, and the trigger decision from the scan evidence.</span>
          <button class="ghost-btn" data-workflow-open="psirt_reportability" ${renderTitleAttr("Open the guided CRA reporting path for the next validated alert.")}>Open CRA prep flow</button>
        </div>
      </article>
    </section>
  `;
}

function renderLegalDashboard(obligations: ReportingObligation[]) {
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
            ? `${nextLegalItem.caseId} · ${nextLegalItem.dueAt} · ${nextLegalItem.blocker}`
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
      { icon: "FIL", title: "Approve filing", detail: "Review 24h, 72h, or final package and track receipt.", workflow: "legal_filing" },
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
                            <td>${escapeHtml(item.caseId)}</td>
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
                            <td>${escapeHtml(item.product.owner)}</td>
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

function renderReportingWorkspace(activeObligation: ReportingObligation | null, obligations: ReportingObligation[]) {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  const scopedProductIds = new Set(scopedProducts.map((item) => item.id));
  const filteredObligations = obligations.filter((item) => matchesReportingFilter(item, state.reportingFilter));
  const selectedObligation = filteredObligations.find((item) => item.id === activeObligation?.id) ?? filteredObligations[0] ?? null;
  const selectedCase = CASE_RECORDS.find((item) => item.id === selectedObligation?.caseId) ?? null;
  const selectedReport = REPORT_RECORDS.find((item) => item.id === selectedObligation?.linkedReportId) ?? null;
  const selectedProducts = scopedProducts.filter((item) => selectedObligation?.affectedProductIds.includes(item.id) && scopedProductIds.has(item.id));
  const selectedSubmission =
    (selectedReport && SUBMISSION_LOGS.find((item) => item.reportId === selectedReport.id)) ??
    (selectedObligation && SUBMISSION_LOGS.find((item) => item.caseId === selectedObligation.caseId && item.artefactType === mapObligationToReportType(selectedObligation.type))) ??
    null;
  const reportingFilters: Array<{ key: ReportingFilterKey; label: string; count: number }> = [
    { key: "all", label: "All open", count: obligations.filter((item) => item.isOpen).length },
    { key: "blocked", label: "Blocked", count: obligations.filter((item) => item.isOpen && isObligationBlocked(item)).length },
    { key: "due_24h", label: "Due within 24h", count: obligations.filter((item) => item.isOpen && isDueWithinHours(item.dueTime, 24)).length },
    { key: "due_72h", label: "72h notifications", count: obligations.filter((item) => item.isOpen && item.type === "72h Notification").length },
    { key: "user_notice", label: "Affected-user notices", count: obligations.filter((item) => item.isOpen && item.type === "Affected User Notice").length }
  ];
  const detailTimeline = selectedCase
    ? [...selectedCase.timeline, ...(selectedReport?.timeline ?? [])].sort((left, right) => right.at.localeCompare(left.at))
    : [];

  return `
    <section class="content-grid">
      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Obligation controls",
            "Filter the reporting board",
            "The reporting workspace is obligation-centric. Filters narrow the queue by blocker, legal timing, or affected-user work instead of forcing a case-by-case drilldown first."
          )}
        </div>
        <div class="filter-group">
          ${reportingFilters
            .map(
              (item) => `
                <button
                  class="ghost-btn${state.reportingFilter === item.key ? " is-active" : ""}"
                  data-reporting-filter="${item.key}"
                  ${renderTitleAttr("Apply this reporting obligation filter.")}
                >
                  ${escapeHtml(item.label)} (${item.count})
                </button>
              `
            )
            .join("")}
        </div>
      </article>

      <article class="panel span-8">
        <div class="panel-head">
          ${renderSectionHeading(
            "Obligation board",
            "Due time, owner, blocker, submission state",
            "Each row represents one manufacturer obligation. The board keeps statutory clocks and affected-user communication visible in the same operating view."
          )}
          ${renderChip(`${filteredObligations.length} visible`, "teal")}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Case</th>
                <th>Products</th>
                <th>Due</th>
                <th>Owner</th>
                <th>Readiness</th>
                <th>Blocker</th>
                <th>Submission state</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredObligations.length
                  ? filteredObligations
                      .map(
                        (item) => `
                          <tr class="table-row${selectedObligation?.id === item.id ? " is-active" : ""}" data-obligation="${item.id}" ${renderTitleAttr("Open this reporting obligation.")}>
                            <td><strong>${escapeHtml(item.type)}</strong><span>${escapeHtml(item.destination)}</span></td>
                            <td>${escapeHtml(item.caseId)}</td>
                            <td>${escapeHtml(item.affectedProductIds.join(", "))}</td>
                            <td>${escapeHtml(item.dueAt)}</td>
                            <td>${escapeHtml(item.owner)}</td>
                            <td>${escapeHtml(item.readiness)}</td>
                            <td>${escapeHtml(item.blocker)}</td>
                            <td>${escapeHtml(item.status)}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `<tr><td colspan="8">No reporting obligation matches the current filter.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="panel span-4">
        <div class="panel-head">
          ${renderSectionHeading(
            "Selected obligation",
            selectedObligation ? selectedObligation.type : "No visible obligation",
            "This summary gives the manager the current clock, destination, owner, and main blocker before they inspect the full package."
          )}
          ${selectedObligation ? renderChip(selectedObligation.status, statusTone(selectedObligation.status)) : ""}
        </div>
        ${
          selectedObligation
            ? `
              <div class="facts-grid">
                ${renderFact("Case", selectedObligation.caseId)}
                ${renderFact("Due", selectedObligation.dueAt)}
                ${renderFact("Owner", selectedObligation.owner)}
                ${renderFact("Destination", selectedObligation.destination)}
                ${renderFact("Readiness", selectedObligation.readiness)}
                ${renderFact("State", selectedObligation.status)}
              </div>
              <div class="stack-card">
                <strong>Current blocker</strong>
                <p>${escapeHtml(selectedObligation.blocker)}</p>
              </div>
              <div class="stack-card">
                <strong>CRA note</strong>
                <p>For manufacturer reporting, keep the route visible as single reporting platform, coordinating CSIRT, and ENISA rather than “ENISA only”.</p>
              </div>
            `
            : `<div class="empty-card">No obligation is visible in the current filter.</div>`
        }
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Parallel tracks for this case",
            "24h, 72h, final, and affected-user lanes",
            "Even when one obligation is selected, the manager still needs the full Article 14 timeline visible for the same case."
          )}
        </div>
        ${
          selectedCase
            ? `
              <div class="signal-grid reporting-lane-grid">
                ${renderReportingLaneCard(
                  selectedCase.legalClocks.find((item) => item.id === "clk-24h") ?? selectedCase.legalClocks[0],
                  REPORT_RECORDS.find((item) => item.caseId === selectedCase.id && item.type === "24h Early Warning"),
                  "24h early warning"
                )}
                ${renderReportingLaneCard(
                  selectedCase.legalClocks.find((item) => item.id === "clk-72h") ?? selectedCase.legalClocks[0],
                  REPORT_RECORDS.find((item) => item.caseId === selectedCase.id && item.type === "72h Notification"),
                  "72h notification"
                )}
                ${renderReportingLaneCard(
                  selectedCase.legalClocks.find((item) => item.id === "clk-final") ?? selectedCase.legalClocks[0],
                  REPORT_RECORDS.find((item) => item.caseId === selectedCase.id && item.type === "Final Report"),
                  "final report"
                )}
                ${renderUserNotificationLane(selectedCase, REPORT_RECORDS.find((item) => item.caseId === selectedCase.id && item.type === "User Notification Draft"))}
              </div>
            `
            : `<div class="empty-card">Open an obligation to review the full reporting timeline for its case.</div>`
        }
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Affected products",
            "Release scope carried by this obligation",
            "This keeps the release scope visible so the reporting owner does not lose product context while drafting a submission."
          )}
        </div>
        ${
          selectedProducts.length
            ? `
              <ul class="simple-list simple-list--boxed">
                ${selectedProducts
                  .map(
                    (item) => `
                      <li>
                        <strong>${escapeHtml(item.model)} / ${escapeHtml(item.release)}</strong><br />
                        ${escapeHtml(item.family)} · ${escapeHtml(item.customerDeployments)}
                      </li>
                    `
                  )
                  .join("")}
              </ul>
            `
            : `<div class="empty-card">No product linkage is visible for the selected obligation.</div>`
        }
        ${
          selectedCase
            ? `
              <div class="stack-card">
                <strong>Public advisory posture</strong>
                <p>${escapeHtml(selectedCase.publicAdvisory.detail)}</p>
              </div>
            `
            : ""
        }
      </article>

      <article class="panel span-7">
        <div class="panel-head">
          ${renderSectionHeading(
            "Selected package",
            "Draft detail and required fields",
            "This section should answer whether the selected obligation has enough material to submit or notify without leaving the board."
          )}
        </div>
        ${
          selectedReport
            ? `
              <div class="facts-grid">
                ${renderFact("Artefact", selectedReport.type)}
                ${renderFact("Owner", selectedReport.owner)}
                ${renderFact("Deadline", selectedReport.deadline)}
                ${renderFact("Readiness", selectedReport.packageReadiness)}
                ${renderFact("Submitted at", selectedReport.submittedAt)}
                ${renderFact("Authority scope", formatObligationDestination(selectedReport.authorityScope))}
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
              <div class="stack-card">
                <strong>Narrative blocks</strong>
                <ul class="simple-list">
                  ${selectedReport.narrativeBlocks.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
            `
            : selectedCase
              ? `
                <div class="facts-grid">
                  ${renderFact("Case type", selectedCase.caseType)}
                  ${renderFact("Authority status", selectedCase.authorityStatus)}
                  ${renderFact("Customer comms", selectedCase.communicationStatus)}
                  ${renderFact("Next deadline", selectedCase.nextStatutoryDeadline)}
                </div>
                <div class="stack-card">
                  <strong>Current obligation context</strong>
                  <p>${escapeHtml(selectedCase.nextAction)}</p>
                </div>
              `
              : `<div class="empty-card">Select an obligation to inspect its package detail.</div>`
        }
      </article>

      <article class="panel span-5">
        <div class="panel-head">
          ${renderSectionHeading(
            "Receipts and destination",
            "Retained proof for what was sent",
            "Submission receipts and destination history should be visible on the same page as the obligation itself."
          )}
        </div>
        ${
          selectedSubmission
            ? renderSubmissionLogCard(selectedSubmission)
            : `<div class="empty-card">No retained submission or delivery record is linked to the selected obligation yet.</div>`
        }
      </article>

      <article class="panel span-12">
        <div class="panel-head">
          ${renderSectionHeading(
            "Obligation timeline",
            "Case and reporting story combined",
            "The manager should be able to explain why the obligation exists, what has already been sent, and what is still blocking closure."
          )}
        </div>
        <div class="timeline-list">
          ${detailTimeline.length ? renderTimelineCards(detailTimeline) : `<div class="empty-card">No obligation timeline is visible for the current selection.</div>`}
        </div>
      </article>
    </section>
  `;
}

function renderBomOperations(activeBaseline: BaselineRecord) {
  const portfolio = buildProductPortfolio(getRoleScopedProducts(state.role, state.productLine));
  const bomGapRows = portfolio.filter(
    (item) => item.sbomStatus.startsWith("Missing") || item.hbomStatus.startsWith("Missing") || !item.bomFreshness.startsWith("Updated ")
  );
  const activeUploadList = UPLOAD_PRODUCT_LISTS.find((item) => item.id === state.activeUploadListId) ?? UPLOAD_PRODUCT_LISTS[0];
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
            activeBaseline.id,
            "Keep one baseline summary visible without forcing the page into many equal-weight cards."
          )}
          ${renderChip(activeBaseline.type, activeBaseline.type === "SBOM" ? "navy" : "teal")}
        </div>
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
        <div class="stack-card">
          <strong>Current blockers</strong>
          <ul class="simple-list">
            ${SCAN_EXCEPTIONS.slice(0, 3).map((item) => `<li>${escapeHtml(item.title)}: ${escapeHtml(item.nextAction)}</li>`).join("")}
          </ul>
        </div>
        <div class="stack-card">
          <strong>Upload scope</strong>
          <p>${escapeHtml(activeUploadList.label)} · ${activeUploadList.productIds.length} products · ${activeUploadList.groupingIds.length} groupings</p>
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
        ${renderChip(activeUploadList.label, "navy")}
        <small>${escapeHtml(activeBaseline.name)} · ${escapeHtml(activeBaseline.status)}</small>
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

function renderAuditReadiness(activeCase: CaseRecord) {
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

    ${renderEvidence(activeCase)}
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
                      detail: `${item.detail} Owner: ${item.owner}.`,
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
                detail: `${item.detail} Owner: ${item.owner}.`,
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
                <small>${escapeHtml(item.owner)}</small>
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

function renderBaselines(activeBaseline: BaselineRecord) {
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
            <small>${escapeHtml(activeCase.family)} · ${escapeHtml(activeCase.owner)}</small>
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
      <small>${escapeHtml(item.owner)}${linkedProduct ? ` · ${escapeHtml(linkedProduct.model)}` : ""}</small>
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
        <span>${escapeHtml(clock.owner)}</span>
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
        <span>${escapeHtml(notice.owner)}</span>
        <span>${escapeHtml(notice.dueAt)}</span>
      </div>
      <small>${escapeHtml(notice.target)} · ${escapeHtml(notice.channel)}</small>
    </article>
  `;
}

function renderReportingLaneCard(clock: LegalClock, report: ReportRecord | undefined, label: string) {
  return `
    <article class="lane-status-card lane-status-card--${clock.state}">
      <div class="signal-top">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <p>${escapeHtml(clock.detail)}</p>
        </div>
        ${renderChip(clock.state === "not_needed" ? "Not needed" : clock.state, statusTone(clock.state))}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Owner", clock.owner)}
        ${renderFact("Deadline", clock.dueAt)}
        ${renderFact("Completed", clock.completedAt)}
        ${renderFact("Artefact", report ? report.id : "No artefact")}
      </div>
      ${
        report
          ? `
            <div class="stack-card">
              <strong>${escapeHtml(report.type)}</strong>
              <p>${escapeHtml(report.summary)}</p>
            </div>
          `
          : `<div class="stack-card"><strong>No linked artefact</strong><p>Create or attach the report record when work starts on this lane.</p></div>`
      }
    </article>
  `;
}

function renderUserNotificationLane(activeCase: CaseRecord, report: ReportRecord | undefined) {
  const notice = activeCase.userNotification;

  return `
    <article class="lane-status-card lane-status-card--${notice.state}">
      <div class="signal-top">
        <div>
          <strong>User notification</strong>
          <p>${escapeHtml(notice.detail)}</p>
        </div>
        ${renderChip(notice.state === "not_needed" ? "Not needed" : notice.state, statusTone(notice.state))}
      </div>
      <div class="facts-grid facts-grid--compact">
        ${renderFact("Owner", notice.owner)}
        ${renderFact("Target", notice.target)}
        ${renderFact("Due", notice.dueAt)}
        ${renderFact("Approved by", notice.approvedBy)}
      </div>
      <div class="stack-card">
        <strong>${report ? escapeHtml(report.type) : "Channel and status"}</strong>
        <p>${report ? escapeHtml(report.summary) : `${escapeHtml(notice.channel)} · ${escapeHtml(notice.completedAt)}`}</p>
      </div>
    </article>
  `;
}

function renderUploadLaneCard(item: UploadLane, uploadList: UploadProductList, scopedProducts: ProductRecord[]) {
  return `
    <article class="signal-card">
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
    </article>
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
      <td><strong>${escapeHtml(productList?.label ?? item.productListId)}</strong><span>${escapeHtml(productList?.owner ?? "Upload list")}</span></td>
      <td><strong>${escapeHtml(grouping?.family ?? item.groupingId)}</strong><span>${escapeHtml(grouping?.category ?? "Grouped upload")}</span></td>
      <td>${escapeHtml(grouping ? `${grouping.models.join(", ")} · ${grouping.releases.join(", ")}` : "Pending grouping")}</td>
      <td>${escapeHtml(item.owner)}</td>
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
        <small>${escapeHtml(item.owner)} · ${escapeHtml(item.due)}</small>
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
        <small>${escapeHtml(item.owner)} · ${escapeHtml(item.due)} · ${escapeHtml(item.evidence)}</small>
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

// ── Admin Panel ──────────────────────────────────────────────

type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  activatedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt?: string;
};

let adminUsers: AdminUser[] = [];
let adminLoading = false;
let adminError = "";

async function loadAdminUsers() {
  adminLoading = true;
  adminError = "";
  render();
  try {
    const res = await fetchApiJson<{ success: boolean; data: AdminUser[] }>("/api/admin/users");
    adminUsers = res.data || [];
  } catch (err: unknown) {
    adminError = err instanceof Error ? err.message : "Failed to load users";
  }
  adminLoading = false;
  render();
}

function renderAdminPanel() {
  const rows = adminUsers.map((u) => {
    const now = new Date();
    const expired = u.expiresAt && new Date(u.expiresAt) < now;
    const statusLabel = !u.isActive
      ? "Inactive"
      : expired
        ? "Expired"
        : "Active";
    const statusTone = !u.isActive
      ? "navy"
      : expired
        ? "rose"
        : "green";
    const expiresLabel = u.expiresAt
      ? new Date(u.expiresAt).toLocaleDateString("zh-Hant", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      : "—";

    return `
      <tr>
        <td>${escapeHtml(u.email)}</td>
        <td>${escapeHtml(u.displayName || "—")}</td>
        <td>${escapeHtml(u.role)}</td>
        <td><span class="chip chip--${statusTone}">${statusLabel}</span></td>
        <td>${expiresLabel}</td>
        <td class="admin-actions-cell">
          ${!u.isActive || expired ? `<button class="ghost-btn ghost-btn--sm" data-activate-user="${u.id}">Activate (7 days)</button>` : ""}
          <button class="ghost-btn ghost-btn--sm ghost-btn--danger" data-delete-user="${u.id}">Delete</button>
        </td>
      </tr>
    `;
  }).join("");

  return `
    <section class="panel admin-panel">
      <div class="admin-header">
        <div>
          <p class="eyebrow">Administration</p>
          <h3>User Management</h3>
          <p class="topbar-copy">Create users and activate them. Each activation grants 7 days of access.</p>
        </div>
        <div class="toolbar">
          <button class="ghost-btn" data-view="today">← Back to workspace</button>
          <button class="ghost-btn" data-admin-refresh="true">Refresh</button>
        </div>
      </div>

      <div class="admin-create-form-wrap">
        <form id="adminCreateUserForm" class="admin-create-form">
          <input type="email" name="email" placeholder="Email" required />
          <input type="text" name="displayName" placeholder="Display Name" />
          <input type="password" name="password" placeholder="Password (min 8)" required minlength="8" />
          <select name="role">
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <button class="primary-btn" type="submit">Create User</button>
        </form>
        <p id="adminCreateError" class="login-error" style="display:none;"></p>
      </div>

      ${adminLoading ? `<p class="admin-loading">Loading users...</p>` : ""}
      ${adminError ? `<p class="login-error">${escapeHtml(adminError)}</p>` : ""}

      ${!adminLoading && adminUsers.length > 0 ? `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Expires</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      ` : ""}

      ${!adminLoading && adminUsers.length === 0 && !adminError ? `<p class="admin-empty">No users yet. Create one above.</p>` : ""}
    </section>
  `;
}

function bindAdminEvents() {
  const createForm = document.getElementById("adminCreateUserForm") as HTMLFormElement | null;
  if (createForm) {
    createForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const formData = new FormData(createForm);
      const errorEl = document.getElementById("adminCreateError");
      try {
        if (errorEl) errorEl.style.display = "none";
        await fetchApiJson("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.get("email"),
            password: formData.get("password"),
            displayName: formData.get("displayName") || "",
            role: formData.get("role") || "user"
          })
        });
        await loadAdminUsers();
      } catch (err: unknown) {
        if (errorEl) {
          errorEl.textContent = err instanceof Error ? err.message : "Failed to create user";
          errorEl.style.display = "block";
        }
      }
    });
  }

  document.querySelectorAll<HTMLElement>("[data-activate-user]").forEach((el) => {
    el.addEventListener("click", async () => {
      const userId = el.dataset.activateUser;
      if (!userId) return;
      try {
        await fetchApiJson(`/api/admin/users/${userId}/activate`, { method: "POST" });
        await loadAdminUsers();
      } catch (err: unknown) {
        adminError = err instanceof Error ? err.message : "Activation failed";
        render();
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-delete-user]").forEach((el) => {
    el.addEventListener("click", async () => {
      const userId = el.dataset.deleteUser;
      if (!userId) return;
      if (!confirm("Confirm delete this user?")) return;
      try {
        await fetchApiJson(`/api/admin/users/${userId}`, { method: "DELETE" });
        await loadAdminUsers();
      } catch (err: unknown) {
        adminError = err instanceof Error ? err.message : "Delete failed";
        render();
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-admin-refresh]").forEach((el) => {
    el.addEventListener("click", () => { void loadAdminUsers(); });
  });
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
            ${renderRoleSwitcher()}
            <div class="toolbar">
              <button class="ghost-btn" data-view="today">Return to Today</button>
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

function normalizeRoleKey(value: string | undefined): RoleKey | undefined {
  switch (value) {
    case "product_manager":
    case "psirt":
    case "legal":
      return value;
    default:
      return undefined;
  }
}

function normalizeProductLineKey(value: string | undefined): ProductLineKey | undefined {
  switch (value) {
    case "secure_edge_gateway":
    case "medical_sensor_hub":
    case "factory_vision_controller":
      return value;
    default:
      return undefined;
  }
}

function normalizeManagerRoleKey(value: string | undefined): ManagerRoleKey | undefined {
  switch (value) {
    case "gateway_manager":
    case "sensor_manager":
    case "vision_manager":
      return value;
    default:
      return undefined;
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

  const lineMeta = PRODUCT_LINE_META[productLine];
  return PRODUCT_RECORDS.filter((item) => item.family === lineMeta.family);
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

function alignSelectionToRoleScope() {
  const scopedProducts = getRoleScopedProducts(state.role, state.productLine);
  if (scopedProducts.length && !scopedProducts.some((item) => item.id === state.activeProductId)) {
    state.activeProductId = scopedProducts[0].id;
  }

  const scopedCases = getRoleScopedCases(state.role, scopedProducts);
  if (scopedCases.length && !scopedCases.some((item) => item.id === state.activeCaseId)) {
    state.activeCaseId = scopedCases[0].id;
  }

  const scopedReports = getRoleScopedReports(state.role, scopedCases);
  if (scopedReports.length && !scopedReports.some((item) => item.id === state.activeReportId)) {
    state.activeReportId = scopedReports[0].id;
  }

  const scopedObligations = buildReportingObligations(scopedCases);
  if (scopedObligations.length && !scopedObligations.some((item) => item.id === state.activeObligationId)) {
    state.activeObligationId = scopedObligations[0].id;
  }

  const scopedBaselines = getRoleScopedBaselines(state.role, scopedProducts);
  if (scopedBaselines.length && !scopedBaselines.some((item) => item.id === state.activeBaselineId)) {
    state.activeBaselineId = scopedBaselines[0].id;
  }
}

function normalizeWorkflowKey(value: string | undefined): WorkflowKey | undefined {
  switch (value) {
    case "pm_onboard":
    case "pm_change":
    case "psirt_triage":
    case "psirt_reportability":
    case "legal_filing":
      return value;
    default:
      return undefined;
  }
}

function openWorkflow(workflow: WorkflowKey) {
  state.activeWorkflowId = workflow;
  state.workflowStepIndex = 0;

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

  if (workflow === "psirt_triage" || workflow === "psirt_reportability") {
    state.activeCaseId = "CASE-009";
    state.activeReportId = REPORT_RECORDS.find((item) => item.caseId === "CASE-009")?.id ?? state.activeReportId;
    state.activeObligationId = "";
  }

  if (workflow === "legal_filing") {
    state.activeCaseId = "CASE-014";
    state.activeReportId = "RPT-202";
    state.activeObligationId = "CASE-014-clk-72h";
  }
}

function closeWorkflow() {
  state.activeWorkflowId = "";
  state.workflowStepIndex = 0;
}

function completeWorkflow(workflow: WorkflowKey) {
  state.view = WORKFLOW_META[workflow].finalView;
  closeWorkflow();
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
      if (nextView === "admin") {
        void loadAdminUsers();
        return;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-open]").forEach((element) => {
    element.addEventListener("click", () => {
      const workflow = normalizeWorkflowKey(element.dataset.workflowOpen);
      if (!workflow) {
        return;
      }

      openWorkflow(workflow);
      render();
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
      state.workflowStepIndex = Math.max(0, Math.min(index, maxIndex));
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-prev]").forEach((element) => {
    element.addEventListener("click", () => {
      if (!state.activeWorkflowId) {
        return;
      }

      state.workflowStepIndex = Math.max(0, state.workflowStepIndex - 1);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-next]").forEach((element) => {
    element.addEventListener("click", () => {
      if (!state.activeWorkflowId) {
        return;
      }

      const maxIndex = WORKFLOW_META[state.activeWorkflowId].steps.length - 1;
      state.workflowStepIndex = Math.min(maxIndex, state.workflowStepIndex + 1);
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-workflow-complete]").forEach((element) => {
    element.addEventListener("click", () => {
      const workflow = normalizeWorkflowKey(element.dataset.workflowComplete);
      if (!workflow) {
        return;
      }

      completeWorkflow(workflow);
      render();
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
          return;
        }

        state.workflowFormValues[fieldKey] = element.value;
      }
    };

    element.addEventListener("input", persistValue);
    element.addEventListener("change", persistValue);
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

      state.activeCaseId = caseId;
      const linkedReport = REPORT_RECORDS.find((item) => item.caseId === caseId);
      if (linkedReport) {
        state.activeReportId = linkedReport.id;
      }
      const scopedObligations = getCurrentScopedObligations();
      const linkedObligation = scopedObligations.find((item) => item.caseId === caseId && item.isOpen) ??
        scopedObligations.find((item) => item.caseId === caseId);
      if (linkedObligation) {
        state.activeObligationId = linkedObligation.id;
      }
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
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

      state.activeObligationId = obligation.id;
      state.activeCaseId = obligation.caseId;
      if (obligation.linkedReportId) {
        state.activeReportId = obligation.linkedReportId;
      }
      state.view = "reporting";
      render();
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

      state.activeReportId = report.id;
      state.activeCaseId = report.caseId;
      const linkedObligation = getCurrentScopedObligations().find((item) => item.linkedReportId === report.id);
      if (linkedObligation) {
        state.activeObligationId = linkedObligation.id;
      }
      const targetView = normalizeTargetView(element.dataset.targetView);
      if (targetView) {
        state.view = targetView;
      }
      render();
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
      const filtered = getCurrentScopedObligations().filter((item) => matchesReportingFilter(item, filter));
      if (filtered.length) {
        state.activeObligationId = filtered[0].id;
        state.activeCaseId = filtered[0].caseId;
        if (filtered[0].linkedReportId) {
          state.activeReportId = filtered[0].linkedReportId;
        }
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

  // Logout button
  document.querySelectorAll<HTMLElement>("[data-logout]").forEach((el) => {
    el.addEventListener("click", () => { void localLogout(); });
  });

  // Admin panel events
  if (state.view === "admin") {
    bindAdminEvents();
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
    case "admin":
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
  const latestDate = sorted[0]?.at.slice(0, 10) ?? "2026-03-09";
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
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
