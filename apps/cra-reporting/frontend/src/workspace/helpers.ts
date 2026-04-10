import {
  PRODUCT_RECORDS,
  UPLOAD_GROUPINGS,
  UPLOAD_PRODUCT_LISTS,
} from "../data";
import type {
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
} from "../types";
import type { CollapsiblePanelKey, LauncherAction } from "./types";
import {
  escapeHtml,
  formatDisplayValueByLabel,
  formatOwnerDisplay,
  statusTone,
} from "./utils";

export function renderAccordionSection(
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

export function renderRoleActionStrip(actions: LauncherAction[]) {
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

export function renderKeyValueRow(label: string, value: string) {
  return `
    <div class="key-value-row">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(formatDisplayValueByLabel(label, value))}</strong>
    </div>
  `;
}

export function renderEvidenceCard(item: EvidenceRecord) {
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

export function renderSubmissionLogCard(item: SubmissionLog) {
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

export function renderPublicAdvisoryCard(activeCase: CaseRecord) {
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

export function renderLegalClockCard(clock: LegalClock) {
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

export function renderUserNotificationCard(activeCase: CaseRecord) {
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

export function renderReportingLaneCard(clock: LegalClock, report: ReportRecord | undefined, label: string) {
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

export function renderUserNotificationLane(activeCase: CaseRecord, report: ReportRecord | undefined) {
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

export function renderUploadLaneCard(item: UploadLane, uploadList: UploadProductList, scopedProducts: ProductRecord[]) {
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

export function renderUploadGroupingCard(item: UploadGrouping) {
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

export function renderUploadJobRow(item: UploadJob) {
  const grouping = UPLOAD_GROUPINGS.find((group) => group.id === item.groupingId);
  const productList = UPLOAD_PRODUCT_LISTS.find((list) => list.id === item.productListId);

  return `
    <tr>
      <td><strong>${escapeHtml(item.fileName)}</strong><span>${escapeHtml(item.id)}</span></td>
      <td>${renderChip(item.type, item.type === "SBOM" ? "navy" : "teal")}</td>
      <td><strong>${escapeHtml(productList?.label ?? item.productListId)}</strong><span>${escapeHtml(productList?.owner ?? "Upload list")}</span></td>
      <td><strong>${escapeHtml(grouping?.family ?? item.groupingId)}</strong><span>${escapeHtml(grouping?.category ?? "Grouped upload")}</span></td>
      <td>${escapeHtml(grouping ? `${grouping.models.join(", ")} · ${grouping.releases.join(", ")}` : "Pending grouping")}</td>
      <td>${escapeHtml(formatOwnerDisplay(item.owner))}</td>
      <td>${escapeHtml(item.status)}</td>
      <td>${escapeHtml(item.uploadedAt)}</td>
    </tr>
  `;
}

export function renderProgressStage(item: CaseWorkflowStage, index: number, total: number) {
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

export function renderMaintenanceTimelineCard(item: TimelineEvent) {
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

export function renderSectionHeading(eyebrow: string, title: string, helpText: string) {
  return `
    <div>
      <p class="eyebrow">${escapeHtml(eyebrow)}</p>
      <div class="heading-row">
        <h3 title="${escapeHtml(helpText)}">${escapeHtml(title)}</h3>
      </div>
    </div>
  `;
}

export function renderHelpDot(text: string) {
  return `<span class="help-dot" tabindex="0" data-tip="${escapeHtml(text)}" aria-label="${escapeHtml(text)}">?</span>`;
}

export function renderTitleAttr(text: string) {
  return `title="${escapeHtml(text)}"`;
}

export function renderChecklistItem(item: CaseWorkflowStage, index: number) {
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

export function renderTemplateField(label: string, required: boolean, guidance: string) {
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

export function renderDocumentFact(label: string, value: string) {
  return `
    <article class="document-meta-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </article>
  `;
}

export function renderTemplatePanel(template: ReportTemplate) {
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

export function renderTimelineCards(items: TimelineEvent[]) {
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

export function renderFact(label: string, value: string) {
  return `
    <article class="fact-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(formatDisplayValueByLabel(label, value))}</strong>
    </article>
  `;
}

export function renderChip(label: string, tone: Tone) {
  return `<span class="chip chip--${tone}">${escapeHtml(label)}</span>`;
}
