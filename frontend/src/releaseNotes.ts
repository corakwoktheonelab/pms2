export type ReleaseNoteSection = {
  items: string[];
  title: string;
};

export type ReleaseNoteEntry = {
  releasedOn: string;
  sections: ReleaseNoteSection[];
  summary: string;
  title: string;
  version: string;
};

export const RELEASE_NOTES: ReleaseNoteEntry[] = [
  {
    version: "0.86.2",
    releasedOn: "2026-04-07",
    title: "Collapsed-sidebar interaction hardening and GUI UAT verification",
    summary:
      "CRA Reporting 0.86.2 stabilizes collapsed sidebar flyout behavior in constrained iframe windows, so navigation no longer drops during hover movement, while preserving the case-centric 0.86.x role flows for PLM, PSIRT, and Compliance.",
    sections: [
      {
        title: "Interaction fixes",
        items: [
          "Collapsed sidebar flyout now keeps visibility and pointer-events in sync, reducing ghost-hit areas where hidden nav layers could intercept clicks.",
          "Hover activation now also follows sidebar hover, not only brand-panel hover, so cursor travel between trigger and flyout is less fragile.",
          "The hover bridge between sidebar and flyout is wider, which prevents accidental flyout collapse while moving toward navigation actions.",
        ],
      },
      {
        title: "UAT validation",
        items: [
          "Role-based browser UAT was re-run in THE ONE OS iframe with ONE tenant PLM, PSIRT, and Compliance accounts.",
          "PSIRT case follow-up still opens case queue -> case card -> report export controls, and compliance role navigation remains reachable under collapsed mode.",
        ],
      },
      {
        title: "Pending session (carry over)",
        items: [
          "Session status: OPEN. Next start point: BOM Operations upload wizard scaffold and release linkage.",
          "Build SBOM / HBOM upload and management UI (wizard, linkage, history).",
          "Build immediate SBOM / HBOM scan-now mechanism with queue/status and intake handoff integration.",
        ],
      },
    ],
  },
  {
    version: "0.86.0",
    releasedOn: "2026-04-07",
    title: "Article 14 case-centered foundation and reporting board phase 2",
    summary:
      "CRA Reporting 0.86.0 now combines the Article 14 backend foundation with the first live Reporting Obligations cutover, including case queue loading, case-card rendering, rail-driven lane focus, and new case/lane API routing for approve, submit, and export.",
    sections: [
      {
        title: "Backend spine",
        items: [
          "Added new case-centered queue, case-card, qualification, lane-draft, lane-generate, lane-approve, and lane-submit routes alongside the legacy APIs.",
          "The BFF now exposes the new `/api/cases` contract while still keeping the older `security-cases` and `report-artifacts` routes alive for compatibility.",
        ],
      },
      {
        title: "Frontend reporting board",
        items: [
          "The live Reporting Obligations page now starts loading the new backend-driven case queue and case card instead of relying only on the old obligation-row projection.",
          "Lane selection, package download, PSIRT approval, compliance submission, and intake qualification now route through `/api/cases` and `/api/packages` in the live flow.",
        ],
      },
      {
        title: "Tenant schema groundwork",
        items: [
          "Tenant case data now has additive fields for qualification state, reporting path type, current lane, owner slots, deadline rule, and reclassification history.",
          "Lane draft state, decision history, and user-notice delivery logging are now part of the tenant Article 14 foundation.",
        ],
      },
      {
        title: "Package model",
        items: [
          "Report packages now carry lane binding, package revision metadata, current-revision tracking, approval metadata, and submitted snapshot locking.",
          "Affected-user notices now sit on the same package/export backbone, so the service can generate both Word and JSON outputs for customer-facing communication too.",
        ],
      },
    ],
  },
  {
    version: "0.85.8",
    releasedOn: "2026-04-02",
    title: "PSIRT task counters and cleaner action layout",
    summary:
      "The PSIRT task board now surfaces immediate pending-load cues with red/green count badges and tighter action alignment, so teams can see urgent workload faster without opening extra panels.",
    sections: [
      {
        title: "Task visibility",
        items: [
          "Select-a-task cards now show count badges that are green when zero and red when action is pending.",
          "Follow-up workload and intake pressure can now be scanned at a glance from the PSIRT dashboard.",
        ],
      },
      {
        title: "Layout cleanup",
        items: [
          "Primary dashboard action areas were tightened and aligned to reduce visual scattering.",
          "No reporting payload format change in this slice; case and lane workflow logic stays compatible with the prior release.",
        ],
      },
    ],
  },
  {
    version: "0.85.7",
    releasedOn: "2026-04-02",
    title: "Sequential lane control and reduced duplicate reporting panels",
    summary:
      "Case-card reporting now enforces lane order (24h -> 72h -> final -> user notice), locks unfinished future lanes, auto-advances after approval, and keeps completed lanes read-only to prevent out-of-order edits.",
    sections: [
      {
        title: "Sequential control",
        items: [
          "Reporting lanes are no longer free-click navigation. The next editable lane is always the first pending lane in sequence.",
          "Completed lanes stay clickable for review, but they are read-only and no longer open editable workflow fields.",
          "Future lanes remain locked and disabled until the prior lane is approved, which prevents final-report approval before 72h is done.",
          "After PSIRT approves the current lane, the case auto-focuses to the next lane in sequence.",
        ],
      },
      {
        title: "Case-card cleanup",
        items: [
          "The case context panel in the lower-left area is now collapsible and defaults to collapsed to reduce visual noise.",
          "The step-by-step area now shows explicit read-only guidance when a lane is completed instead of presenting editable controls.",
          "Redundant explanatory cards in PSIRT approval step 5 were removed to avoid repeated messaging and reduce decision clutter.",
        ],
      },
    ],
  },
  {
    version: "0.85.6",
    releasedOn: "2026-04-02",
    title: "PSIRT home simplification and clickable case-card follow-up flow",
    summary:
      "CRA Reporting now gives PSIRT a much simpler Today page, an explicit case-follow-up table, a clearer open-case action, and one case card with a visible reporting rail plus a single step-by-step work area.",
    sections: [
      {
        title: "PSIRT Today flow",
        items: [
          "The PSIRT Today page now starts with four large actions only: Case Intake, Follow Up Current Cases, Review SBOM / HBOM Scan History, and Change Scan Settings.",
          "Case intake keeps the original guided wizard instead of forcing PSIRT through the reporting board first.",
          "Follow-up work now routes users directly to the reporting case table instead of scattering them across mixed dashboard panels and duplicated prep boxes.",
        ],
      },
      {
        title: "Reporting case table and case card",
        items: [
          "The reporting board now starts from a clickable case table with Case ID, Name, Description, affected model, linked SBOM / HBOM, current status, target date, and person in charge.",
          "Each row now includes a clear Open case action so users do not have to guess whether the row is clickable.",
          "Opening a case now reveals one case card below with case facts on top, a visible reporting rail in the middle, and the step-by-step work area in the lower half.",
        ],
      },
      {
        title: "Interaction fixes",
        items: [
          "PSIRT home tiles now use explicit button semantics so the major actions open reliably.",
          "Reporting-lane buttons also use explicit button semantics, which keeps 24h / 72h / final lane clicks stable inside the same case card.",
          "The reporting board now repeats a short instruction above the table so users know they should open one case first and then stay inside that case while editing.",
        ],
      },
    ],
  },
  {
    version: "0.85.5",
    releasedOn: "2026-04-02",
    title: "Case-centric reporting board and lane-bound approval flow",
    summary:
      "CRA Reporting now keeps one case together across 24h, 72h, final, and affected-user work, and PSIRT / compliance workflows now stay bound to the lane the user opened instead of drifting back to a different report.",
    sections: [
      {
        title: "Case-centric reporting board",
        items: [
          "The reporting board now treats one CRA case as the primary queue item, with a single case detail area and a visible reporting rail for 24h, 72h, final, and affected-user work.",
          "Selecting a case now explicitly opens the case workspace below instead of pre-opening the first case silently, which makes the click interaction much clearer.",
          "Selecting a case now preserves one active lane inside that case instead of flattening the work into three separate event-like cards that look unrelated.",
          "The selected-case panel now explains the next step first, while the actual lane actions stay in the lane work area so the user does not have to hunt between duplicated action boxes.",
        ],
      },
      {
        title: "Lane-bound PSIRT and compliance flow",
        items: [
          "Opening PSIRT review or compliance filing now stays bound to the currently selected case lane, so a user who entered from 72h remains on 72h instead of silently drifting to 24h.",
          "The PSIRT workflow now shows the current case and current reporting lane as read-only context, which reduces ambiguity and makes the approval scope explicit.",
          "Legal review now reads the current lane state and next open lane from the same case instead of assuming every filing review should pivot around the 72h record.",
        ],
      },
      {
        title: "UX cleanup",
        items: [
          "Lane cards now click into the current case context directly, with clearer selected-state styling and wording centered on 'case lane' instead of generic obligation language.",
          "Opening a lane from the progress rail no longer breaks the page because the inline workflow renderer now receives the scoped-obligation helpers it depends on.",
          "Case filters, queue cards, and helper messages now talk about case lanes and reporting board flow, which reduces the old obligation-row vocabulary that caused confusion.",
          "The selected lane remains aligned with its linked report package and submission state, so download and approval actions now describe the exact rail being handled.",
        ],
      },
    ],
  },
  {
    version: "0.85.4",
    releasedOn: "2026-04-02",
    title: "Obligation-bound approval flow and clearer CRA report templates",
    summary:
      "CRA Reporting now binds PSIRT and compliance actions to the selected 24h, 72h, or final obligation automatically, and the three Article 14 report packages now carry clearer, legally distinct content and template structure.",
    sections: [
      {
        title: "Workflow changes",
        items: [
          "PSIRT review no longer asks the user to pick a report package manually. Opening the 24h obligation now reviews the 24h package, 72h reviews the 72h package, and final reviews the final package.",
          "The PSIRT approval wizard now lets the user select the tenant case inside the flow and keeps the currently bound obligation visible during approval.",
          "Cases without linked product releases no longer look like missing cases; the workflow now keeps the case visible and shows product linkage as a follow-up warning instead.",
        ],
      },
      {
        title: "CRA reporting alignment",
        items: [
          "24h early warning, 72h notification, and final report templates now carry different summaries, required-field sets, and narrative blocks based on CRA Article 14.",
          "Actively exploited vulnerability packages and severe-incident packages are now differentiated so the reporting language and legal expectations are not mixed together.",
          "Generated JSON and DOCX exports now surface report-type-specific labels and section structure instead of looking like one generic template reused three times.",
        ],
      },
    ],
  },
  {
    version: "0.85.3",
    releasedOn: "2026-04-02",
    title: "UAT-safe CRA database rollout and tenant alignment baseline",
    summary:
      "CRA Reporting now includes a repeatable database deployment baseline for UAT, with central and tenant schema ledgers, tenant account bootstrap helpers, preflight checks, and a full smoke-test path across all supported tenant databases.",
    sections: [
      {
        title: "What changed",
        items: [
          "Added a dedicated central schema deploy runner and a tenant schema deploy runner, so CRA database changes can be rolled out in a controlled order instead of relying on ad hoc manual SQL.",
          "Each central and tenant database now records CRA schema progress in a service-specific schema-version ledger, which makes future rollout checks and partial-environment diagnosis much easier.",
          "Added a bootstrap script that aligns all three supported tenant databases with the CRA service baseline and provisions three CRA accounts per tenant: Product Line Manager, PSIRT Manager, and Compliance Manager.",
          "Added a UAT preflight script plus a full smoke-test runner that exercises login, product creation, case creation, report approval, export, and filing submission for every CRA-enabled tenant.",
        ],
      },
      {
        title: "Deployment intent",
        items: [
          "UAT deployment now has a clearer forward path: deploy central schema, deploy tenant schemas, bootstrap tenant CRA accounts, run preflight, then run the end-to-end smoke test.",
          "Tenant CRA business tables remain tenant-scoped, while central CRA state stays limited to access mapping and routing support.",
          "Migration replay safety has been improved for tenant rollout files so environments that were partially aligned manually are less likely to fail on rerun.",
        ],
      },
    ],
  },
  {
    version: "0.85.2",
    releasedOn: "2026-04-01",
    title: "Role-bound CRA access and correct post-login workspace routing",
    summary:
      "CRA Reporting now opens the workspace only for active tenant CRA team members and derives the visible role directly from the logged-in user's CRA assignment instead of loose upstream role fallbacks.",
    sections: [
      {
        title: "What changed",
        items: [
          "Live CRA access is now blocked for tenant users who are not assigned as an active Product Line Manager, PSIRT Manager, or Compliance Manager in the tenant CRA team.",
          "The visible workspace role is now derived from the current login email's CRA team membership first, with the explicit CRA permission tag as a secondary fallback.",
          "Users who do not have an assigned CRA role now see a clear access message instead of landing in the wrong role dashboard.",
          "The THE ONE desktop shell now re-pushes fresh auth context to already-open CRA windows, so reopening or refocusing CRA should no longer leave an older PSIRT session stuck inside the iframe.",
        ],
      },
      {
        title: "UX intent",
        items: [
          "A Product Line Manager should no longer land in a PSIRT or Compliance dashboard just because the upstream OS role context carried unrelated display-role metadata.",
          "CRA Reporting now behaves more predictably after login because workspace routing follows the tenant CRA assignment, not leftover UI state or broad account-type fallbacks.",
        ],
      },
    ],
  },
  {
    version: "0.85.1",
    releasedOn: "2026-04-01",
    title: "Cleaner defaults and system-assigned review timing",
    summary:
      "CRA Reporting now stops pre-writing demo narrative into workflow forms, auto-assigns the PSIRT next-review due time, and keeps onboarding and filing fields closer to real operator input.",
    sections: [
      {
        title: "What changed",
        items: [
          "PSIRT intake no longer seeds long demo paragraphs into source summary, exploit path, validation evidence, mitigation, workaround, awareness basis, or next action fields.",
          "Product onboarding and product-change forms now open with blank narrative fields plus example placeholders instead of fake tenant data.",
          "Compliance and PSIRT handoff notes now start blank, so teams only save their own wording instead of editing hidden demo text.",
        ],
      },
      {
        title: "System defaults",
        items: [
          "Next review due is now system-assigned from intake time, severity, and case classification instead of being a manual PSIRT field.",
          "Manual security intake no longer auto-links the first product or an unrelated existing case by default.",
          "Tenant-backed security cases now fall back to concise system statuses such as communication review pending or no submission recorded, instead of demo-style narrative sentences.",
        ],
      },
      {
        title: "UX intent",
        items: [
          "Users should now see examples as prompts rather than finding whole answers prewritten for them.",
          "The forms are now less likely to create accidental wrong records because hidden defaults and reused case context no longer quietly fill the workflow.",
        ],
      },
    ],
  },
  {
    version: "0.85",
    releasedOn: "2026-04-01",
    title: "Tracked vulnerability IDs and clearer owner identity",
    summary:
      "CRA Reporting now generates stable tenant-scoped vulnerability tracking IDs and shows CRA owners as readable tenant member labels instead of raw free text or mixed email strings.",
    sections: [
      {
        title: "What changed",
        items: [
          "New tenant security cases now receive an internal vulnerability tracking ID in the format COMPANY-CATEGORY-YYYYMMDD-SEQ, for example ONE-AEV-20260401-001.",
          "User-entered intake references are now stored separately as supporting case references instead of being mistaken for the internal CRA tracking ID.",
          "Case creation success messages, case detail views, and exported reporting payloads now stay aligned on the same internal vulnerability tracking ID.",
        ],
      },
      {
        title: "Owner clarity",
        items: [
          "Workflow selectors already restrict owners to tenant CRA members, and the visible UI now also renders those owners as display name plus CRA role wherever possible.",
          "Reporting queues, selected-obligation detail panels, upload rows, evidence cards, progress rails, and maintenance history now avoid mixing raw emails, free text, and role aliases in the same view.",
        ],
      },
      {
        title: "UX intent",
        items: [
          "Users can now tell the difference between the internal CRA case-tracking ID and any external source reference from a customer, supplier, public advisory, or authority notice.",
          "The same person should now appear consistently across the workspace, which makes later notification routing and ownership review less error-prone.",
        ],
      },
    ],
  },
  {
    version: "0.84",
    releasedOn: "2026-04-01",
    title: "PSIRT approval and simplified role flow",
    summary:
      "CRA Reporting now uses a clearer role-based flow: PSIRT reviews and approves the generated package first, then Compliance downloads, submits, and retains the receipt.",
    sections: [
      {
        title: "What changed",
        items: [
          "Report packages now move through a real PSIRT approval step before Compliance can file them.",
          "The reporting board now shows clearer readiness states: Needs PSIRT review, Ready for compliance filing, and Submitted.",
          "The selected package panel now shows the PSIRT review state directly.",
          "The legal workflow now blocks filing until PSIRT approval exists.",
        ],
      },
      {
        title: "Role-specific flow",
        items: [
          "PSIRT now gets a direct 'Review and approve report' action instead of a vague CRA-prep handoff flow.",
          "Compliance now gets a direct 'Download and submit' action only after the package is approved.",
          "Product Line Managers continue to support affected-release facts and fix timing without being forced through filing actions.",
        ],
      },
      {
        title: "UX intent",
        items: [
          "The system now makes it clearer that report generation is automatic after case creation; users no longer need to guess where the package comes from.",
          "Empty states now explain the missing prerequisite in plain language, especially when Compliance is waiting on PSIRT approval.",
          "Workflow steps now block forward navigation when required fields are missing, with red field highlighting and a clear checklist of what still needs to be filled in.",
          "The PSIRT approval step now keeps one explicit 'Report package to approve' selector visible and uses the same selected package for validation and submission.",
          "The workflow footer now repeats the exact missing fields when approval is blocked, so users can still see what is missing even after scrolling to the bottom of the wizard.",
          "The PSIRT approval step now shows an approval-readiness checklist that calls out package selection, decision lock, and compliance handoff note before approval.",
          "The reporting workspace now uses a queue-plus-detail layout, so selecting an obligation on the left immediately updates the next action on the right instead of forcing users to scroll back to the top.",
          "Report lane items such as 24h, 72h, final report, and affected-user notice are now directly clickable, and selecting them focuses the related actions in the same reporting view.",
          "All workflow owner fields now use tenant CRA member selectors instead of unrestricted free-text input, so downstream notification routing and responsibility tracking stay tied to real tenant users.",
          "Owner defaults and saved drafts are now normalized to the canonical tenant member email behind the scenes, while the workflow still shows a readable member label in the UI.",
        ],
      },
    ],
  },
  {
    version: "0.83",
    releasedOn: "2026-04-01",
    title: "Role-guided CRA filing flow",
    summary:
      "CRA Reporting now guides PSIRT, product managers, and compliance through clearer Article 14 timing, report export, and submission actions.",
    sections: [
      {
        title: "What changed",
        items: [
          "Reporting now shows a role-guided 'What you need to do now' briefing for the selected obligation, with the current deadline, package, and next step kept in one place.",
          "Report artefacts now surface their human-readable report ID directly in the reporting board, filing wizard, and reporting lanes.",
          "PSIRT can now download the current Word or JSON report package directly from the CRA preparation flow.",
          "Compliance can now download the official Word or JSON package inside the filing workflow and record a manual CRA SRP submission back into the tenant submission log.",
        ],
      },
      {
        title: "Role-specific clarity",
        items: [
          "PSIRT views now keep the next legal deadline visible in the scan-driven alert queue.",
          "Compliance views now focus on official package download, submission, and retained receipt handling instead of generic filing review language.",
          "Product managers now get a clearer product-side action reminder when a selected reportable case needs release facts, fix timing, or customer wording support.",
        ],
      },
      {
        title: "UX intent",
        items: [
          "The reporting workspace now reduces guesswork by centering one selected obligation, one selected package, and one role-specific next step at a time.",
          "The legal filing flow now uses a simple submission sequence: download package, submit externally, then record the submission in CRA Reporting.",
        ],
      },
    ],
  },
  {
    version: "0.82",
    releasedOn: "2026-04-01",
    title: "Article 14 reporting backbone",
    summary:
      "CRA Reporting now has the first tenant-backed Article 14 case, report, submission, and export backend slice.",
    sections: [
      {
        title: "What changed",
        items: [
          "Tenant-backed security-case APIs now create reportable CRA cases with 24h, 72h, and final reporting rails.",
          "Each report artifact now has its own stable report ID and canonical JSON payload.",
          "Report artifacts can now be exported as JSON or DOCX for management review and manual CRA SRP upload.",
          "Submission logs now persist the filing history for each report artifact.",
        ],
      },
      {
        title: "Regulatory alignment",
        items: [
          "Final-report timing now follows CRA Article 14: 14 days after corrective or mitigating measure availability for actively exploited vulnerabilities.",
          "For severe incidents, the final-report timing now follows the one-month rule after the 72-hour incident notification.",
        ],
      },
      {
        title: "Workspace stability fixes",
        items: [
          "Live PSIRT and legal workflows now hydrate from tenant security-case and report-artifact APIs instead of assuming demo case IDs exist.",
          "If a tenant has no security cases yet, the PSIRT and legal flows now show a clear empty state instead of crashing the whole view.",
          "PSIRT intake now supports manual sources such as customer email, public incident reporting, and competent-authority notices instead of assuming scan-only intake.",
          "Completing the PSIRT intake wizard in live mode now creates a real tenant-backed security case through the CRA backend.",
          "Automated SBOM and HBOM intake options are now disabled when no live scan alert exists for that baseline type, so PSIRT cannot accidentally start a scan-driven intake without evidence.",
          "When an automated scan alert is selected, the intake wizard now shows the linked alert content, affected product scope, and baseline evidence directly inside the form and side rail.",
        ],
      },
      {
        title: "Known next steps",
        items: [
          "Internal email reminders and in-app notification scheduling remain in the next V0.82 iteration.",
          "Direct SRP API integration remains out of scope for this slice.",
        ],
      },
    ],
  },
  {
    version: "0.81",
    releasedOn: "2026-03-31",
    title: "Tenant-backed product onboarding rollout",
    summary:
      "CRA Reporting now runs the original product-manager workspace design on live tenant-backed data instead of the old demo-only path.",
    sections: [
      {
        title: "What changed",
        items: [
          "Product onboarding now creates real tenant-backed product records through the CRA backend and tenant DB.",
          "ONE tenant CRA roles are active for Product Line Manager, PSIRT Manager, and Compliance Manager.",
          "Live product lists now map tenant products into the correct product line scope instead of relying on demo family-name matching.",
        ],
      },
      {
        title: "Stability fixes",
        items: [
          "Onboarding draft fields now auto-save in the browser and restore when the wizard is reopened on the same device.",
          "The right-side draft snapshot now reflects the current form values instead of static demo text.",
          "Chinese product names and other non-ASCII tenant fields now save correctly because family-code derivation has a safe backend fallback.",
          "Product-master detail cards now keep a proper two-column layout instead of collapsing into ultra-narrow columns.",
          "The left-side version badge now uses a higher-contrast treatment so the active CRA build is readable inside the dark brand panel.",
          "The left-side version indicator now appears as a plain clickable text link instead of a framed chip, while still opening release notes.",
        ],
      },
      {
        title: "Known next steps",
        items: [
          "SBOM and HBOM file-server upload remains scheduled for V0.9.",
          "SBOM verification and deeper scan-driven CRA handling remain part of the V1.0 track.",
        ],
      },
    ],
  },
];

export function findReleaseNoteByVersion(version: string) {
  const normalized = String(version || "").trim();
  return RELEASE_NOTES.find((entry) => entry.version === normalized) || null;
}
