import type {
  BaselineRecord,
  CaseRecord,
  DeadlineItem,
  EvidenceRecord,
  NavItem,
  ProductRecord,
  ReadinessSignal,
  ReportRecord,
  ReportTemplate,
  ScanException,
  SubmissionLog,
  SummaryCard,
  UploadGrouping,
  UploadJob,
  UploadLane,
  UploadProductList,
  WorkspaceNote
} from "./types";

export const NAV_ITEMS: NavItem[] = [
  {
    key: "today",
    label: "Today",
    summary: "See reporting obligations, critical products, BOM gaps, and lifecycle items that need action now."
  },
  {
    key: "products",
    label: "Products",
    summary: "Manage the full product portfolio with filters for lifecycle, BOM health, reporting, and evidence readiness."
  },
  {
    key: "reporting",
    label: "Reporting Obligations",
    summary: "Track 24h, 72h, final, and affected-user obligations by due time, owner, blocker, and submission state."
  },
  {
    key: "bom",
    label: "BOM Operations",
    summary: "Upload, replace, normalize, publish, and monitor SBOM/HBOM coverage across active and long-tail products."
  },
  {
    key: "audit",
    label: "Audit Readiness",
    summary: "Review evidence gaps, retained receipts, maintenance proof, and exportable packs before assessment."
  },
  {
    key: "lifecycle",
    label: "Lifecycle",
    summary: "Track support state, long-tail maintenance, retirement review, and BOM obligations by lifecycle stage."
  }
];

export const SUMMARY_CARDS: SummaryCard[] = [
  {
    label: "Open cases",
    value: "3",
    detail: "Customer-visible vulnerability records currently under management.",
    tone: "rose"
  },
  {
    label: "Draft reports",
    value: "4",
    detail: "Initial or follow-up reports with active preparation work.",
    tone: "amber"
  },
  {
    label: "Covered releases",
    value: "11",
    detail: "Product releases currently backed by an active shared baseline.",
    tone: "teal"
  },
  {
    label: "Evidence ready",
    value: "82%",
    detail: "Average completeness of the records needed for inspection or customer response.",
    tone: "navy"
  }
];

export const DEADLINE_ITEMS: DeadlineItem[] = [
  {
    id: "DL-201",
    title: "Authority draft for CVE-2026-19441",
    summary: "Draft package needs final exploitability wording and owner sign-off.",
    dueAt: "2026-03-10 12:00",
    owner: "Regulatory Response Desk",
    scope: "Secure Edge Gateway family",
    status: "Due in 20h",
    tone: "rose"
  },
  {
    id: "DL-202",
    title: "Customer advisory review for CVE-2026-17102",
    summary: "Medical wording and workaround language are waiting for product sign-off.",
    dueAt: "2026-03-10 16:00",
    owner: "Clinical Platform Team",
    scope: "MSH-220 / 2.8.0",
    status: "Waiting for review",
    tone: "amber"
  },
  {
    id: "DL-203",
    title: "Follow-up evidence pack refresh",
    summary: "Need updated validation logs after hotfix smoke test.",
    dueAt: "2026-03-11 09:00",
    owner: "Product Security Team",
    scope: "EG-410 + EG-420",
    status: "Planned",
    tone: "navy"
  }
];

export const READINESS_SIGNALS: ReadinessSignal[] = [
  {
    label: "Reportability assessed",
    value: "2 / 3 cases",
    detail: "One case still needs final confirmation before it can be promoted to report drafting.",
    tone: "navy"
  },
  {
    label: "Product linkage complete",
    value: "11 / 11 releases",
    detail: "Every active report candidate is linked to the exact release baseline and model number.",
    tone: "green"
  },
  {
    label: "Evidence gaps",
    value: "5 open items",
    detail: "Most gaps are missing mitigation validation screenshots and approval notes.",
    tone: "amber"
  },
  {
    label: "Customer comms drafted",
    value: "1 / 3 cases",
    detail: "Only the gateway critical case has a customer-ready communication draft.",
    tone: "rose"
  }
];

export const SCAN_EXCEPTIONS: ScanException[] = [
  {
    title: "Sensor hub SPDX mapping exception",
    summary: "Two package identifiers still need manual normalization before the case can close.",
    owner: "Clinical Platform Team",
    nextAction: "Resolve package alias mapping and attach analyst note.",
    tone: "amber"
  },
  {
    title: "Controller HBOM publish hold",
    summary: "HBOM is uploaded but still waiting for compliance sign-off before promotion to active baseline.",
    owner: "Edge Compute Office",
    nextAction: "Approve baseline publication for FVC-320 and FVC-350.",
    tone: "navy"
  },
  {
    title: "Gateway hotfix validation pending",
    summary: "Critical case has mitigation defined, but evidence pack is missing final regression summary.",
    owner: "Network Product Security Team",
    nextAction: "Attach smoke test result and signed approval note.",
    tone: "rose"
  }
];

export const PRODUCT_RECORDS: ProductRecord[] = [
  {
    id: "PROD-001",
    family: "Secure Edge Gateway",
    category: "Industrial Connectivity",
    model: "EG-410",
    variant: "Rev B",
    release: "3.2.1",
    supportStatus: "Active support",
    region: "EU / APAC",
    owner: "Network Product Security Team",
    customerDeployments: "14 enterprise deployments",
    exposure: "Critical case open with mitigation in progress",
    evidenceReadiness: "86% ready",
    linkedBaselineIds: ["BASE-001", "BASE-002"],
    linkedCaseIds: ["CASE-014"],
    notes: "Gateway model with the highest operational pressure because it is tied to the critical edge boot-chain case.",
    maintenanceLogs: [
      {
        at: "2026-03-09 07:00",
        title: "Daily scan matched critical path",
        detail: "The product scan correlated the shared SBOM and HBOM baselines and opened the active gateway case.",
        owner: "Product Security Team",
        logType: "Scan",
        tone: "rose"
      },
      {
        at: "2026-03-09 08:20",
        title: "CRA decision approved",
        detail: "The issue was promoted into the CRA reporting path as an actively exploited vulnerability.",
        owner: "Head of Product Security",
        logType: "Triage",
        tone: "amber"
      },
      {
        at: "2026-03-09 08:05",
        title: "24h warning sent",
        detail: "The early warning artefact was submitted and the receipt was retained for the product record.",
        owner: "Regulatory Response Desk",
        logType: "Submission",
        tone: "green"
      },
      {
        at: "2026-03-09 10:40",
        title: "Mitigation validation requested",
        detail: "Hotfix proof is still being gathered before the 72h package can close.",
        owner: "Product Security Team",
        logType: "Mitigation",
        tone: "amber"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 08:10",
        title: "Critical case refreshed",
        detail: "Analyst confirmed the vulnerable update path still applies to release 3.2.1.",
        tone: "rose"
      },
      {
        at: "2026-03-09 09:25",
        title: "Customer impact reviewed",
        detail: "Deployment list and affected tenant footprint were attached to the product dossier.",
        tone: "navy"
      },
      {
        at: "2026-03-09 10:40",
        title: "Mitigation validation requested",
        detail: "Regression proof is still required before the evidence pack can be marked complete.",
        tone: "amber"
      }
    ]
  },
  {
    id: "PROD-002",
    family: "Secure Edge Gateway",
    category: "Industrial Connectivity",
    model: "EG-420",
    variant: "Rev A",
    release: "3.4.0",
    supportStatus: "Active support",
    region: "EU / APAC",
    owner: "Network Product Security Team",
    customerDeployments: "9 enterprise deployments",
    exposure: "Same critical gateway case reused through shared baseline",
    evidenceReadiness: "79% ready",
    linkedBaselineIds: ["BASE-001", "BASE-002"],
    linkedCaseIds: ["CASE-014"],
    notes: "This release shares the same software and hardware baseline, so one case fan-outs to multiple gateway models.",
    maintenanceLogs: [
      {
        at: "2026-03-09 07:00",
        title: "Shared baseline scan reused",
        detail: "The same gateway baseline applied to EG-420 and linked it into the active case.",
        owner: "Product Security Team",
        logType: "Scan",
        tone: "rose"
      },
      {
        at: "2026-03-09 09:05",
        title: "Customer scope added",
        detail: "Enterprise deployment scope for EG-420 was linked into the reporting set.",
        owner: "Customer Success Operations",
        logType: "Triage",
        tone: "navy"
      },
      {
        at: "2026-03-09 11:15",
        title: "Workaround note attached",
        detail: "Temporary guidance was added for this model while the hotfix package remains under validation.",
        owner: "Customer Success Operations",
        logType: "Customer notice",
        tone: "amber"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 08:10",
        title: "Shared case link confirmed",
        detail: "The gateway report package now includes EG-420 customer deployment scope.",
        tone: "navy"
      },
      {
        at: "2026-03-09 11:15",
        title: "Workaround note published",
        detail: "Temporary operating guidance was attached while the hotfix package is being validated.",
        tone: "amber"
      }
    ]
  },
  {
    id: "PROD-003",
    family: "Medical Sensor Hub",
    category: "Clinical Device Platform",
    model: "MSH-220",
    variant: "Rev C",
    release: "2.8.0",
    supportStatus: "Controlled rollout",
    region: "EU / US",
    owner: "Clinical Platform Team",
    customerDeployments: "12 clinical deployments",
    exposure: "High severity case under workaround review",
    evidenceReadiness: "91% ready with mapping exceptions",
    linkedBaselineIds: ["BASE-003"],
    linkedCaseIds: ["CASE-009"],
    notes: "Good demonstration case for a likely reportable issue that still needs final technical confirmation and customer-safe wording.",
    maintenanceLogs: [
      {
        at: "2026-03-09 06:30",
        title: "Daily scan raised high-severity case",
        detail: "The sensor-hub product scan created the current case with mapping exceptions.",
        owner: "Clinical Platform Team",
        logType: "Scan",
        tone: "amber"
      },
      {
        at: "2026-03-09 07:40",
        title: "Workaround wording drafted",
        detail: "Temporary operator guidance was prepared but not yet approved for external use.",
        owner: "Clinical Platform Team",
        logType: "Customer notice",
        tone: "navy"
      },
      {
        at: "2026-03-09 10:10",
        title: "Release plan opened",
        detail: "Release 2.8.1 planning started while the CRA decision remains under assessment.",
        owner: "Release Management",
        logType: "Mitigation",
        tone: "amber"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 06:30",
        title: "Likely impact reconfirmed",
        detail: "Session handling issue remains reproducible on the 2.8.0 release candidate.",
        tone: "amber"
      },
      {
        at: "2026-03-09 07:40",
        title: "Mitigation draft reviewed",
        detail: "Temporary logout guidance was added to the case notes for regulatory and customer use.",
        tone: "navy"
      }
    ]
  },
  {
    id: "PROD-004",
    family: "Factory Vision Controller",
    category: "Automation Compute",
    model: "FVC-320",
    variant: "Rev D",
    release: "5.1.3",
    supportStatus: "Legacy + long tail support",
    region: "APAC / EU",
    owner: "Edge Compute Platform Office",
    customerDeployments: "7 industrial deployments",
    exposure: "No confirmed reportable case, baseline publication pending",
    evidenceReadiness: "72% ready",
    linkedBaselineIds: ["BASE-004"],
    linkedCaseIds: ["CASE-005"],
    notes: "Useful for showing the difference between a case under review and a non-reportable or false-positive outcome.",
    maintenanceLogs: [
      {
        at: "2026-03-09 05:45",
        title: "Historical scan rechecked",
        detail: "A scan review reconfirmed that the parser is not present in the shipped product image.",
        owner: "Edge Compute Platform Office",
        logType: "Scan",
        tone: "green"
      },
      {
        at: "2026-03-09 08:55",
        title: "False-positive decision retained",
        detail: "The team stored the decision record and kept the product dossier audit-safe.",
        owner: "Security Review Board",
        logType: "Triage",
        tone: "navy"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 05:45",
        title: "Historical match rechecked",
        detail: "The parser component is still absent from the shipped firmware image.",
        tone: "green"
      },
      {
        at: "2026-03-09 08:55",
        title: "Archive evidence retained",
        detail: "Decision rationale was preserved even though the case is not expected to be reported.",
        tone: "navy"
      }
    ]
  }
];

export const BASELINE_RECORDS: BaselineRecord[] = [
  {
    id: "BASE-001",
    name: "Secure Edge Gateway Shared Software Baseline",
    type: "SBOM",
    family: "Secure Edge Gateway",
    linkedModels: ["EG-410", "EG-420"],
    linkedReleases: ["3.2.1", "3.4.0"],
    status: "Active baseline",
    mappingQuality: "Fully normalized",
    coverage: "2 models / 2 releases",
    lastUpload: "2026-03-08 15:30",
    lastScan: "2026-03-09 07:00",
    owner: "Product Security Team",
    components: ["update-agent 4.2.x", "openssl 3.0.11", "busybox 1.36.1"],
    exceptions: ["No open mapping exceptions"],
    notes: "Primary software baseline reused across the gateway family and linked directly into the report drafting flow.",
    scanLogs: [
      {
        at: "2026-03-09 07:00",
        status: "2 confirmed matches",
        summary: "Critical gateway case refreshed with the latest normalized package references.",
        tone: "rose"
      },
      {
        at: "2026-03-08 07:00",
        status: "Healthy scan",
        summary: "No new exceptions after package normalization refresh.",
        tone: "green"
      }
    ]
  },
  {
    id: "BASE-002",
    name: "Secure Edge Gateway Shared Hardware Security Baseline",
    type: "HBOM",
    family: "Secure Edge Gateway",
    linkedModels: ["EG-410", "EG-420"],
    linkedReleases: ["3.2.1", "3.4.0"],
    status: "Active baseline",
    mappingQuality: "Supplier-linked",
    coverage: "2 models / 2 releases",
    lastUpload: "2026-03-08 16:05",
    lastScan: "2026-03-09 07:02",
    owner: "Embedded Compliance Team",
    components: ["Secure element SE-12", "MCU STM32H7", "Cellular module RM500Q"],
    exceptions: ["Supplier validation note pending upload"],
    notes: "Critical hardware baseline used to support the chain-of-impact story for the gateway case.",
    scanLogs: [
      {
        at: "2026-03-09 07:02",
        status: "1 supplier advisory linked",
        summary: "Hardware linkage strengthened the case severity assessment for the gateway line.",
        tone: "amber"
      },
      {
        at: "2026-03-08 16:15",
        status: "Published",
        summary: "HBOM promoted into daily scans and evidence packages.",
        tone: "green"
      }
    ]
  },
  {
    id: "BASE-003",
    name: "Medical Sensor Hub Shared Software Baseline",
    type: "SBOM",
    family: "Medical Sensor Hub",
    linkedModels: ["MSH-220", "MSH-230"],
    linkedReleases: ["2.8.0", "1.7.0"],
    status: "Under review",
    mappingQuality: "2 manual aliases open",
    coverage: "2 models / 2 releases",
    lastUpload: "2026-03-07 10:12",
    lastScan: "2026-03-09 06:30",
    owner: "Clinical Platform Team",
    components: ["web-console 2.8.0", "session-manager 1.3.4", "nginx 1.25.3"],
    exceptions: [
      "Package alias for session-manager still mapped manually",
      "Vendor fix metadata not yet attached"
    ],
    notes: "Good example of a case that is close to report-ready but still needs clear exception handling in the baseline record.",
    scanLogs: [
      {
        at: "2026-03-09 06:30",
        status: "1 match / 2 exceptions",
        summary: "High-severity session case stays open until manual mapping is resolved.",
        tone: "amber"
      },
      {
        at: "2026-03-07 10:30",
        status: "Initial publish",
        summary: "Baseline published with documented analyst exceptions.",
        tone: "navy"
      }
    ]
  },
  {
    id: "BASE-004",
    name: "Factory Vision Controller Hardware Baseline",
    type: "HBOM",
    family: "Factory Vision Controller",
    linkedModels: ["FVC-320", "FVC-350"],
    linkedReleases: ["5.1.3", "1.4.2"],
    status: "Awaiting approval",
    mappingQuality: "Ready to publish",
    coverage: "2 models / 2 releases",
    lastUpload: "2026-03-06 13:45",
    lastScan: "2026-03-09 05:45",
    owner: "Edge Compute Office",
    components: ["TPM 2.0 module", "Industrial Ethernet chipset", "BIOS flash Winbond 64MB"],
    exceptions: ["Final publication approval pending"],
    notes: "This baseline is uploaded and linked but intentionally held outside the active coverage set until sign-off completes.",
    scanLogs: [
      {
        at: "2026-03-09 05:45",
        status: "No confirmed matches",
        summary: "Latest review supports the non-reportable outcome for the historical controller case.",
        tone: "green"
      },
      {
        at: "2026-03-06 13:45",
        status: "Approval hold",
        summary: "Baseline waiting for compliance approval before publication.",
        tone: "navy"
      }
    ]
  }
];

export const CASE_RECORDS: CaseRecord[] = [
  {
    id: "CASE-014",
    vulnerability: "CVE-2026-19441",
    severity: "Critical",
    status: "Action required",
    reportability: "CRA reporting required",
    awarenessDate: "2026-03-09 07:12",
    awarenessLockedAt: "2026-03-09 07:25",
    triageDate: "2026-03-09 08:20",
    nextStatutoryDeadline: "72h notification due 2026-03-12 07:25",
    owner: "Regulatory Response Desk",
    family: "Secure Edge Gateway",
    caseType: "Actively exploited vulnerability",
    discoverySource: "Shared SBOM + HBOM correlation",
    exploitability: "Confirmed on deployed gateway chain with shared software and secure-element path.",
    customerImpact: "23 deployments linked across two active gateway releases.",
    mitigationPlan: "Ship hotfix baseline, rotate affected update path, and attach regression proof before external close-out.",
    workaround: "Disable remote update staging for exposed tenants until the patched baseline is promoted.",
    communicationStatus: "Affected user notice in legal review",
    authorityStatus: "24h sent / 72h in progress",
    evidenceStatus: "Awaiting final regression proof",
    nextAction: "Complete hotfix validation and finalize the 72h notification package.",
    nextDue: "2026-03-10 10:00",
    affectedProductIds: ["PROD-001", "PROD-002"],
    affectedBaselineIds: ["BASE-001", "BASE-002"],
    references: ["Master service CVE reference", "Supplier field advisory 2026-19"],
    craDecision: {
      classification: "Actively exploited vulnerability",
      reportable: true,
      rationale: "The vulnerable update path affects shipped releases and the team has credible evidence of active exploitation against affected deployments.",
      evidence: "Correlated baseline evidence, incident telemetry, and lab confirmation were reviewed before the decision was locked.",
      approvedBy: "Head of Product Security",
      decidedAt: "2026-03-09 08:20",
      awarenessLockedAt: "2026-03-09 07:25"
    },
    legalClocks: [
      {
        id: "clk-24h",
        label: "24h Early Warning",
        state: "done",
        owner: "Regulatory Response Desk",
        dueAt: "2026-03-10 07:25",
        completedAt: "2026-03-09 08:05",
        detail: "Initial early warning sent after awareness was locked and the CRA gate was approved."
      },
      {
        id: "clk-72h",
        label: "72h Notification",
        state: "active",
        owner: "Regulatory Response Desk",
        dueAt: "2026-03-12 07:25",
        completedAt: "Not submitted",
        detail: "The main notification draft is open and still needs final mitigation validation wording."
      },
      {
        id: "clk-final",
        label: "Final Report",
        state: "pending",
        owner: "Product Security Team",
        dueAt: "Starts when corrective or mitigating measure is available",
        completedAt: "Not started",
        detail: "The final report clock will start once the hotfix baseline or validated mitigation is available."
      }
    ],
    userNotification: {
      state: "active",
      owner: "Customer Success Operations",
      target: "Affected gateway customers",
      channel: "Customer advisory + account outreach",
      dueAt: "2026-03-10 09:00",
      completedAt: "Draft not yet sent",
      approvedBy: "Legal and Product Security",
      detail: "The notice is drafted but not yet released because the workaround wording still needs final approval."
    },
    publicAdvisory: {
      state: "pending",
      owner: "Product Security Team",
      audience: "All gateway customers and partners",
      channel: "Security advisory portal",
      targetRelease: "Gateway hotfix baseline 3.2.2 / 3.4.1",
      publishedAt: "Not published",
      rolloutStatus: "Waiting for validated fix package",
      detail: "The public advisory will be published once the corrected baseline is released and user-facing mitigation text is approved."
    },
    workflowStages: [
      {
        id: "aware-lock",
        label: "Awareness locked",
        state: "done",
        owner: "Product Security Team",
        detail: "Formal CRA awareness time was locked once the issue was confirmed on shipped gateway releases.",
        due: "Completed 2026-03-09 07:25",
        completedAt: "2026-03-09 07:25",
        evidence: "Awareness decision note"
      },
      {
        id: "decision-gate",
        label: "CRA decision approved",
        state: "done",
        owner: "Head of Product Security",
        detail: "The case was classified as an actively exploited vulnerability that must enter CRA reporting.",
        due: "Completed 2026-03-09 08:20",
        completedAt: "2026-03-09 08:20",
        evidence: "Reportability approval record"
      },
      {
        id: "early-warning",
        label: "24h early warning sent",
        state: "done",
        owner: "Regulatory Response Desk",
        detail: "The early warning payload was sent after the reportability gate was approved.",
        due: "Completed 2026-03-09 08:05",
        completedAt: "2026-03-09 08:05",
        evidence: "Submission receipt"
      },
      {
        id: "notify-72h",
        label: "72h notification prepared",
        state: "active",
        owner: "Regulatory Response Desk",
        detail: "The 72h notification is being assembled and still needs final mitigation validation text.",
        due: "Due 2026-03-12 07:25",
        evidence: "72h draft package"
      },
      {
        id: "user-notice",
        label: "Affected users informed",
        state: "active",
        owner: "Customer Success Operations",
        detail: "Customer-safe wording is drafted but waiting for final legal approval before sending.",
        due: "Due 2026-03-10 09:00",
        evidence: "Customer advisory draft"
      },
      {
        id: "fix-available",
        label: "Mitigating measure available",
        state: "pending",
        owner: "Product Security Team",
        detail: "The hotfix baseline is still under validation and has not yet become available.",
        due: "Target 2026-03-11 15:00",
        evidence: "Regression validation log"
      },
      {
        id: "final-report",
        label: "Final report submitted",
        state: "pending",
        owner: "Regulatory Response Desk",
        detail: "This stage starts after the mitigating measure is available and the final-report clock begins.",
        due: "14 days after fix availability",
        evidence: "Final report package"
      },
      {
        id: "advisory",
        label: "Public advisory published",
        state: "pending",
        owner: "Product Security Team",
        detail: "The fixed-vulnerability disclosure will be published after the release package is approved.",
        due: "After fix release approval",
        evidence: "Security advisory notice"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 07:12",
        title: "Case opened from correlated baseline scan",
        detail: "Software and hardware baseline evidence were merged into one case record.",
        tone: "rose"
      },
      {
        at: "2026-03-09 08:20",
        title: "CRA decision approved",
        detail: "The gateway case was classified as an actively exploited vulnerability that requires reporting.",
        tone: "amber"
      },
      {
        at: "2026-03-09 11:05",
        title: "72h package expanded",
        detail: "Submission narrative, affected releases, and customer scope were attached to the 72h draft.",
        tone: "navy"
      }
    ]
  },
  {
    id: "CASE-009",
    vulnerability: "CVE-2026-17102",
    severity: "High",
    status: "Review mitigation",
    reportability: "Assessment in progress",
    awarenessDate: "2026-03-09 06:30",
    awarenessLockedAt: "Pending CRA awareness lock",
    triageDate: "2026-03-09 07:05",
    nextStatutoryDeadline: "No statutory clock until CRA decision is approved",
    owner: "Clinical Platform Team",
    family: "Medical Sensor Hub",
    caseType: "Other vulnerability",
    discoverySource: "Shared SBOM scan exception",
    exploitability: "Reproduced in lab on the web console session path; customer exploitability statement still being narrowed.",
    customerImpact: "12 clinical deployments linked to release 2.8.0.",
    mitigationPlan: "Confirm the logout workaround, cut release 2.8.1, and document any residual operator guidance.",
    workaround: "Enforce session reset after forced logout and disable persistent console access for exposed sites.",
    communicationStatus: "Customer wording not approved",
    authorityStatus: "No CRA report track active",
    evidenceStatus: "Technically strong, mapping exceptions still open",
    nextAction: "Close alias mapping exceptions and complete customer-safe workaround wording.",
    nextDue: "2026-03-10 14:00",
    affectedProductIds: ["PROD-003"],
    affectedBaselineIds: ["BASE-003"],
    references: ["NVD entry", "Vendor advisory MED-2026-04"],
    craDecision: {
      classification: "Not reportable vulnerability",
      reportable: false,
      rationale: "The issue is technically real, but active exploitation and a severe-incident threshold have not been confirmed.",
      evidence: "Lab reproduction exists, but there is no approved evidence yet that the CRA mandatory reporting trigger is met.",
      approvedBy: "Clinical Security Lead",
      decidedAt: "2026-03-09 07:50",
      awarenessLockedAt: "Pending CRA awareness lock"
    },
    legalClocks: [
      {
        id: "clk-24h",
        label: "24h Early Warning",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        dueAt: "Not started",
        completedAt: "Not applicable",
        detail: "No 24h reporting clock is active while the case remains below the CRA reportability threshold."
      },
      {
        id: "clk-72h",
        label: "72h Notification",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        dueAt: "Not started",
        completedAt: "Not applicable",
        detail: "No 72h notification is active until the case enters the mandatory reporting path."
      },
      {
        id: "clk-final",
        label: "Final Report",
        state: "not_needed",
        owner: "Clinical Platform Team",
        dueAt: "Not started",
        completedAt: "Not applicable",
        detail: "A final report is not relevant unless the case becomes reportable."
      }
    ],
    userNotification: {
      state: "pending",
      owner: "Clinical Platform Team",
      target: "Affected clinical customers if required",
      channel: "Customer notice under preparation",
      dueAt: "After workaround approval",
      completedAt: "Not started",
      approvedBy: "Product and Legal review pending",
      detail: "No external wording is ready yet because the workaround and reportability decision are still unsettled."
    },
    publicAdvisory: {
      state: "pending",
      owner: "Clinical Platform Team",
      audience: "Clinical customers if case becomes reportable",
      channel: "Medical advisory bulletin",
      targetRelease: "Sensor hub release 2.8.1",
      publishedAt: "Not published",
      rolloutStatus: "Blocked by reportability and workaround approval",
      detail: "A public advisory will only move forward if the issue remains customer-relevant after final assessment."
    },
    workflowStages: [
      {
        id: "aware-lock",
        label: "Awareness locked",
        state: "active",
        owner: "Clinical Security Lead",
        detail: "The team is still deciding whether the technical signal is strong enough to lock CRA awareness.",
        due: "Due 2026-03-10 10:00",
        evidence: "Assessment note"
      },
      {
        id: "decision-gate",
        label: "CRA decision approved",
        state: "active",
        owner: "Clinical Security Lead",
        detail: "The case remains under assessment because active exploitation and reporting threshold are not yet confirmed.",
        due: "Due 2026-03-10 12:00",
        evidence: "Decision rationale"
      },
      {
        id: "early-warning",
        label: "24h early warning sent",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "No early warning is being sent while the case remains below the reportability gate.",
        due: "Blocked by CRA decision",
        evidence: "N/A"
      },
      {
        id: "notify-72h",
        label: "72h notification prepared",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "No main notification is active until the case enters the mandatory reporting path.",
        due: "Blocked by CRA decision",
        evidence: "N/A"
      },
      {
        id: "user-notice",
        label: "Affected users informed",
        state: "pending",
        owner: "Clinical Platform Team",
        detail: "The team is preparing customer-safe wording in case external communication becomes necessary.",
        due: "Target 2026-03-10 14:00",
        evidence: "Customer wording draft"
      },
      {
        id: "fix-available",
        label: "Mitigating measure available",
        state: "active",
        owner: "Release Management",
        detail: "Release 2.8.1 planning is in progress while the workaround is being validated.",
        due: "Target 2026-03-11 11:00",
        evidence: "Release plan"
      },
      {
        id: "final-report",
        label: "Final report submitted",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "This remains inactive unless the case becomes reportable.",
        due: "Blocked by CRA decision",
        evidence: "N/A"
      },
      {
        id: "advisory",
        label: "Public advisory published",
        state: "pending",
        owner: "Clinical Platform Team",
        detail: "A public advisory is planned only if the issue survives final assessment and remediation is confirmed.",
        due: "After release 2.8.1 is confirmed",
        evidence: "Advisory draft"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 06:30",
        title: "Case opened",
        detail: "Sensor hub baseline scan created a high-severity case with two mapping exceptions.",
        tone: "amber"
      },
      {
        at: "2026-03-09 07:40",
        title: "Mitigation note drafted",
        detail: "Temporary operator guidance was written for internal review.",
        tone: "navy"
      }
    ]
  },
  {
    id: "CASE-005",
    vulnerability: "CVE-2026-10218",
    severity: "Medium",
    status: "False positive review",
    reportability: "Not currently reportable",
    awarenessDate: "2026-03-08 17:20",
    awarenessLockedAt: "2026-03-09 05:55",
    triageDate: "2026-03-09 05:55",
    nextStatutoryDeadline: "No statutory deadline",
    owner: "Edge Compute Platform Office",
    family: "Factory Vision Controller",
    caseType: "Other vulnerability",
    discoverySource: "Historical SBOM archive review",
    exploitability: "Package name matched, but the vulnerable parser is absent from the shipped firmware image.",
    customerImpact: "No customer action currently expected.",
    mitigationPlan: "Retain decision evidence and rescan after the next archive refresh.",
    workaround: "No workaround required while the case remains a false positive candidate.",
    communicationStatus: "No customer communication required",
    authorityStatus: "No report track required",
    evidenceStatus: "Decision evidence retained",
    nextAction: "Keep archival proof and verify after the next historical rescan.",
    nextDue: "2026-03-11 11:00",
    affectedProductIds: ["PROD-004"],
    affectedBaselineIds: ["BASE-004"],
    references: ["NVD entry"],
    craDecision: {
      classification: "Not reportable vulnerability",
      reportable: false,
      rationale: "The matched package is not present in the shipped firmware image, so the case does not meet the CRA mandatory reporting trigger.",
      evidence: "Binary inspection and archive review both support the false-positive conclusion.",
      approvedBy: "Security Review Board",
      decidedAt: "2026-03-09 08:55",
      awarenessLockedAt: "2026-03-09 05:55"
    },
    legalClocks: [
      {
        id: "clk-24h",
        label: "24h Early Warning",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        dueAt: "Not applicable",
        completedAt: "Not applicable",
        detail: "No early warning is required because the vulnerability is not present in the shipped product."
      },
      {
        id: "clk-72h",
        label: "72h Notification",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        dueAt: "Not applicable",
        completedAt: "Not applicable",
        detail: "No 72h notification is required for a non-reportable false-positive case."
      },
      {
        id: "clk-final",
        label: "Final Report",
        state: "not_needed",
        owner: "Edge Compute Platform Office",
        dueAt: "Not applicable",
        completedAt: "Not applicable",
        detail: "No final report is expected because there is no reportable vulnerability to close out."
      }
    ],
    userNotification: {
      state: "not_needed",
      owner: "Customer Success Operations",
      target: "No notification target",
      channel: "N/A",
      dueAt: "Not applicable",
      completedAt: "Not applicable",
      approvedBy: "Security Review Board",
      detail: "No user communication is required because the case is classified as non-reportable."
    },
    publicAdvisory: {
      state: "not_needed",
      owner: "Product Security Team",
      audience: "No advisory audience",
      channel: "N/A",
      targetRelease: "None",
      publishedAt: "Not applicable",
      rolloutStatus: "No advisory planned",
      detail: "No public advisory is required because the product was confirmed not to ship the vulnerable component."
    },
    workflowStages: [
      {
        id: "aware-lock",
        label: "Awareness locked",
        state: "done",
        owner: "Edge Compute Platform Office",
        detail: "The team locked awareness after confirming the archive hit required review.",
        due: "Completed 2026-03-09 05:55",
        completedAt: "2026-03-09 05:55",
        evidence: "Awareness note"
      },
      {
        id: "decision-gate",
        label: "CRA decision approved",
        state: "done",
        owner: "Security Review Board",
        detail: "The case was formally classified as non-reportable because the vulnerable parser is absent from the shipped firmware.",
        due: "Completed 2026-03-09 08:55",
        completedAt: "2026-03-09 08:55",
        evidence: "Decision record"
      },
      {
        id: "early-warning",
        label: "24h early warning sent",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "No early warning is needed for a false-positive outcome.",
        due: "Not applicable",
        evidence: "N/A"
      },
      {
        id: "notify-72h",
        label: "72h notification prepared",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "No 72h notification is needed for a false-positive outcome.",
        due: "Not applicable",
        evidence: "N/A"
      },
      {
        id: "user-notice",
        label: "Affected users informed",
        state: "not_needed",
        owner: "Customer Success Operations",
        detail: "There is no external communication because no customer-facing risk was confirmed.",
        due: "Not applicable",
        evidence: "N/A"
      },
      {
        id: "fix-available",
        label: "Mitigating measure available",
        state: "not_needed",
        owner: "Release Management",
        detail: "No mitigating measure is needed because there is no shipped vulnerability to fix.",
        due: "Not applicable",
        evidence: "N/A"
      },
      {
        id: "final-report",
        label: "Final report submitted",
        state: "not_needed",
        owner: "Regulatory Response Desk",
        detail: "No final report is required for a false-positive case.",
        due: "Not applicable",
        evidence: "N/A"
      },
      {
        id: "advisory",
        label: "Public advisory published",
        state: "not_needed",
        owner: "Product Security Team",
        detail: "No public advisory is required because no shipped vulnerability exists.",
        due: "Not applicable",
        evidence: "N/A"
      }
    ],
    timeline: [
      {
        at: "2026-03-09 05:55",
        title: "False-positive path identified",
        detail: "Firmware composition was rechecked against the archive and the parser was not present.",
        tone: "green"
      },
      {
        at: "2026-03-09 08:55",
        title: "Evidence retained",
        detail: "Decision note preserved for future audit or challenge.",
        tone: "navy"
      }
    ]
  }
];

export const REPORT_RECORDS: ReportRecord[] = [
  {
    id: "RPT-201",
    caseId: "CASE-014",
    type: "24h Early Warning",
    status: "Submitted",
    deadline: "2026-03-10 07:25",
    authorityScope: "CRA SRP -> designated CSIRT",
    owner: "Regulatory Response Desk",
    packageReadiness: "Sent with receipt",
    summary: "Initial warning was sent after the awareness lock and CRA decision were completed.",
    submittedAt: "2026-03-09 08:05",
    requiredFields: [
      "Vulnerability identifier",
      "Awareness timestamp",
      "Affected product family",
      "Short exploitation statement",
      "Initial contact details"
    ],
    narrativeBlocks: [
      "Short issue summary",
      "Why the issue is reportable now"
    ],
    timeline: [
      {
        at: "2026-03-09 07:50",
        title: "Early warning package opened",
        detail: "Minimal mandatory information was collected immediately after the CRA decision gate.",
        tone: "navy"
      },
      {
        at: "2026-03-09 08:05",
        title: "Early warning submitted",
        detail: "Submission receipt was stored after the warning was sent through the reporting route.",
        tone: "green"
      }
    ]
  },
  {
    id: "RPT-202",
    caseId: "CASE-014",
    type: "72h Notification",
    status: "Drafting",
    deadline: "2026-03-12 07:25",
    authorityScope: "CRA SRP -> designated CSIRT",
    owner: "Regulatory Response Desk",
    packageReadiness: "5 / 8 fields ready",
    summary: "Main notification is active and blocked mainly on final mitigation validation wording.",
    submittedAt: "Not submitted",
    requiredFields: [
      "Mitigation validation",
      "Affected models and releases",
      "Exploitability statement",
      "Customer deployment scope",
      "Interim mitigation status",
      "Supporting references"
    ],
    narrativeBlocks: [
      "Affected scope summary",
      "Technical assessment",
      "Current workaround and mitigation posture"
    ],
    timeline: [
      {
        at: "2026-03-09 09:15",
        title: "72h draft created",
        detail: "Affected releases, product scope, and initial technical analysis were pulled into the draft.",
        tone: "navy"
      },
      {
        at: "2026-03-09 11:05",
        title: "72h narrative expanded",
        detail: "Customer scope and exploitability wording were added for review.",
        tone: "amber"
      }
    ]
  },
  {
    id: "RPT-203",
    caseId: "CASE-014",
    type: "Final Report",
    status: "Waiting for fix availability",
    deadline: "14 days after corrective or mitigating measure is available",
    authorityScope: "CRA SRP -> designated CSIRT",
    owner: "Product Security Team",
    packageReadiness: "Clock not started",
    summary: "Final report package is prepared as a placeholder and will activate after the hotfix baseline is available.",
    submittedAt: "Not submitted",
    requiredFields: [
      "Severity and impact summary",
      "Mitigating or corrective measures available",
      "Security update availability",
      "Residual exposure",
      "Relevant indicators if available"
    ],
    narrativeBlocks: [
      "Post-mitigation validation",
      "Update rollout status",
      "Residual risk and customer posture"
    ],
    timeline: [
      {
        at: "2026-03-09 11:20",
        title: "Final report placeholder created",
        detail: "The team reserved the final report structure so evidence can be attached as mitigation progresses.",
        tone: "navy"
      }
    ]
  },
  {
    id: "RPT-204",
    caseId: "CASE-014",
    type: "User Notification Draft",
    status: "In review",
    deadline: "2026-03-10 09:00",
    authorityScope: "Affected users only",
    owner: "Customer Success Operations",
    packageReadiness: "Draft complete, approval pending",
    summary: "Customer notice exists and is waiting for final legal and product-security approval.",
    submittedAt: "Not submitted",
    requiredFields: [
      "Affected releases",
      "Customer-facing impact summary",
      "Workaround or mitigation advice",
      "Support contact"
    ],
    narrativeBlocks: [
      "What happened",
      "What the customer should do now"
    ],
    timeline: [
      {
        at: "2026-03-09 10:20",
        title: "Customer draft reviewed",
        detail: "The advisory text was revised to align with the current workaround posture.",
        tone: "amber"
      }
    ]
  },
  {
    id: "RPT-205",
    caseId: "CASE-009",
    type: "72h Notification",
    status: "Blocked by CRA decision",
    deadline: "No 72h clock until reportability is approved",
    authorityScope: "Not yet routed",
    owner: "Regulatory Response Desk",
    packageReadiness: "Template staged only",
    summary: "A placeholder exists, but the case is not in the CRA reporting track yet.",
    submittedAt: "Not submitted",
    requiredFields: [
      "Approved CRA decision",
      "Affected release linkage",
      "Exploitability statement",
      "Customer impact statement"
    ],
    narrativeBlocks: [
      "Why the issue may become reportable",
      "Current technical uncertainty"
    ],
    timeline: [
      {
        at: "2026-03-09 07:45",
        title: "Template staged",
        detail: "A skeleton draft was prepared in case the assessment moves into CRA reporting.",
        tone: "amber"
      }
    ]
  }
];

export const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    type: "24h Early Warning",
    deadlineRule: "Submit within 24 hours after awareness is locked for an actively exploited vulnerability or severe incident.",
    summary: "Use this compact template for the first statutory warning. Keep it short, factual, and fast.",
    sections: [
      {
        title: "Basic identifiers",
        summary: "Capture the minimum information needed to identify the case.",
        fields: [
          { label: "Vulnerability ID or internal case ID", required: true, guidance: "Use the CVE if available. If not, use the internal case reference." },
          { label: "Awareness locked timestamp", required: true, guidance: "This is the timestamp that starts the statutory reporting clock." },
          { label: "Reporting contact", required: true, guidance: "Identify the person or team that can answer follow-up questions." }
        ]
      },
      {
        title: "Initial problem statement",
        summary: "Provide the shortest useful description of the issue.",
        fields: [
          { label: "Affected product family", required: true, guidance: "Identify the product family and any known affected model numbers." },
          { label: "Initial exploitation or incident statement", required: true, guidance: "State why the case entered the mandatory reporting path." },
          { label: "Immediate containment status", required: false, guidance: "Mention any immediate action already taken." }
        ]
      }
    ],
    preview: [
      {
        title: "Early warning summary",
        body: "This early warning concerns CVE-2026-19441 affecting the Secure Edge Gateway family. Awareness was locked on 2026-03-09 07:25 after the team confirmed active exploitation indicators and shipped-release impact."
      },
      {
        title: "Immediate posture",
        body: "Initial containment guidance is in progress. A fuller 72h notification will follow with exact release scope, exploitability detail, and mitigation posture."
      }
    ]
  },
  {
    type: "72h Notification",
    deadlineRule: "Submit within 72 hours after awareness is locked.",
    summary: "Use this as the main mandatory notification with a fuller technical and product-impact picture.",
    sections: [
      {
        title: "Affected scope",
        summary: "Describe the exact products and releases that are impacted.",
        fields: [
          { label: "Affected products and model numbers", required: true, guidance: "List all known impacted models." },
          { label: "Affected releases or baselines", required: true, guidance: "Be exact about version numbers and shared SBOM/HBOM linkage." },
          { label: "Customer deployment scope", required: false, guidance: "Add known customer exposure information if available." }
        ]
      },
      {
        title: "Technical assessment",
        summary: "Explain what is known about exploitability, impact, and evidence.",
        fields: [
          { label: "Exploitability statement", required: true, guidance: "Summarize whether and how the shipped product can be exploited." },
          { label: "Impact summary", required: true, guidance: "Describe operational or security impact in concrete terms." },
          { label: "Supporting references", required: true, guidance: "Include source records, supplier advisories, and internal proof items." }
        ]
      },
      {
        title: "Current response",
        summary: "Describe what the manufacturer is doing now.",
        fields: [
          { label: "Mitigation plan", required: true, guidance: "Explain the current remediation path." },
          { label: "Temporary workaround", required: false, guidance: "Describe any interim customer guidance if it exists." },
          { label: "User-notification status", required: true, guidance: "State whether affected users have been or will be informed." }
        ]
      }
    ],
    preview: [
      {
        title: "Affected products and releases",
        body: "Affected products include EG-410 and EG-420. The issue is supported by shared baseline records BASE-001 and BASE-002, which map the vulnerable software and hardware chain."
      },
      {
        title: "Technical assessment",
        body: "The issue can bypass the expected boot verification path when paired with the affected update agent and secure element chain. The team has reproduced the condition in lab and linked the result to shipped releases."
      },
      {
        title: "Current mitigation posture",
        body: "A hotfix baseline is in validation. Until publication, affected users are being prepared for temporary guidance to disable remote update staging on exposed tenants."
      }
    ]
  },
  {
    type: "Final Report",
    deadlineRule: "Submit within 14 days after the corrective or mitigating measure becomes available.",
    summary: "Use this template to close the statutory reporting track once a fix or validated mitigation exists.",
    sections: [
      {
        title: "Outcome and severity",
        summary: "Describe the final understanding of the issue.",
        fields: [
          { label: "Final severity and impact", required: true, guidance: "State the final assessed impact on affected users and products." },
          { label: "Residual exposure", required: true, guidance: "Explain what risk remains after the mitigation or fix." }
        ]
      },
      {
        title: "Corrective or mitigating measures",
        summary: "Explain what is now available to reduce or remove the risk.",
        fields: [
          { label: "Available fix or mitigation", required: true, guidance: "Describe the corrective measure now available." },
          { label: "Security update availability", required: true, guidance: "State whether a security update is released and how it is distributed." },
          { label: "Deployment or adoption status", required: false, guidance: "Include rollout uptake if available." }
        ]
      },
      {
        title: "Evidence and closure",
        summary: "Capture the proof that supports closure of the report track.",
        fields: [
          { label: "Validation evidence", required: true, guidance: "List the proof items showing the fix or mitigation works." },
          { label: "Public advisory status", required: true, guidance: "State whether the fixed-vulnerability information has been disclosed." },
          { label: "Relevant indicators or attribution info", required: false, guidance: "Include if available and appropriate." }
        ]
      }
    ],
    preview: [
      {
        title: "Corrective measure available",
        body: "A corrected gateway baseline is available and has passed regression validation. Distribution is underway through the standard security-update channel."
      },
      {
        title: "Remaining exposure",
        body: "Residual exposure remains only where customers have not yet deployed the update or applied the approved workaround."
      },
      {
        title: "Closure evidence",
        body: "Supporting materials include validation logs, deployment guidance, the updated customer advisory, and the retained submission record for the earlier CRA notifications."
      }
    ]
  }
];

export const SUBMISSION_LOGS: SubmissionLog[] = [
  {
    id: "SUB-401",
    caseId: "CASE-014",
    reportId: "RPT-201",
    artefactType: "24h Early Warning",
    destination: "CRA SRP -> Designated CSIRT",
    submittedAt: "2026-03-09 08:05",
    acknowledgedAt: "2026-03-09 08:09",
    receiptId: "SRP-20260309-0812-014",
    status: "Acknowledged",
    owner: "Regulatory Response Desk",
    notes: "Receipt retained in evidence pack and linked to the gateway case."
  },
  {
    id: "SUB-402",
    caseId: "CASE-014",
    reportId: "RPT-202",
    artefactType: "72h Notification",
    destination: "CRA SRP -> Designated CSIRT",
    submittedAt: "Not submitted",
    acknowledgedAt: "Pending",
    receiptId: "Pending",
    status: "Draft only",
    owner: "Regulatory Response Desk",
    notes: "Blocked on final mitigation validation wording."
  },
  {
    id: "SUB-403",
    caseId: "CASE-014",
    reportId: "RPT-204",
    artefactType: "User Notification Draft",
    destination: "Affected gateway customers",
    submittedAt: "Not sent",
    acknowledgedAt: "Not applicable",
    receiptId: "Draft",
    status: "In approval",
    owner: "Customer Success Operations",
    notes: "Legal approval still required before release."
  }
];

export const UPLOAD_LANES: UploadLane[] = [
  {
    type: "SBOM",
    title: "Upload software BOM",
    summary: "For packages, libraries, firmware modules, and application dependencies.",
    acceptedFormats: ["CycloneDX", "SPDX", "CSV"],
    groupingRule: "Group by product family -> category -> model numbers -> releases",
    checklist: ["Choose grouped product family", "Map affected models", "Attach releases", "Validate package normalization"]
  },
  {
    type: "HBOM",
    title: "Upload hardware BOM",
    summary: "For MCU, modules, secure elements, chipsets, programmable logic, and critical hardware references.",
    acceptedFormats: ["Excel", "CSV", "Structured template"],
    groupingRule: "Group by hardware family -> product category -> linked models -> releases",
    checklist: ["Choose grouped product family", "Map hardware models", "Attach releases", "Link supplier references"]
  }
];

export const UPLOAD_GROUPINGS: UploadGrouping[] = [
  {
    id: "GRP-101",
    family: "Secure Edge Gateway",
    category: "Industrial Connectivity",
    models: ["EG-410", "EG-420"],
    releases: ["3.2.1", "3.4.0"],
    owner: "Product Security Team",
    note: "Shared gateway grouping used by both SBOM and HBOM uploads."
  },
  {
    id: "GRP-102",
    family: "Medical Sensor Hub",
    category: "Clinical Device Platform",
    models: ["MSH-220", "MSH-230"],
    releases: ["2.8.0", "1.7.0"],
    owner: "Clinical Platform Team",
    note: "Sensor hub grouping keeps the two shared software releases aligned."
  },
  {
    id: "GRP-103",
    family: "Factory Vision Controller",
    category: "Automation Compute",
    models: ["FVC-320", "FVC-350"],
    releases: ["5.1.3", "1.4.2"],
    owner: "Edge Compute Office",
    note: "Controller grouping is staged for HBOM publication."
  }
];

export const UPLOAD_PRODUCT_LISTS: UploadProductList[] = [
  {
    id: "UPL-201",
    label: "Gateway shared release set",
    owner: "Product Security Team",
    productIds: ["PROD-001", "PROD-002"],
    groupingIds: ["GRP-101"],
    summary: "Shared gateway BOM uploads applied to both actively supported gateway releases."
  },
  {
    id: "UPL-202",
    label: "Gateway hotfix pilot list",
    owner: "Network Product Security Team",
    productIds: ["PROD-001"],
    groupingIds: ["GRP-101"],
    summary: "Use this list when an upload should only target the pilot gateway release before broader publication."
  },
  {
    id: "UPL-203",
    label: "Clinical sensor hub list",
    owner: "Clinical Platform Team",
    productIds: ["PROD-003"],
    groupingIds: ["GRP-102"],
    summary: "Clinical platform BOM intake scoped to the active sensor hub release set."
  },
  {
    id: "UPL-204",
    label: "Controller legacy fleet",
    owner: "Edge Compute Office",
    productIds: ["PROD-004"],
    groupingIds: ["GRP-103"],
    summary: "Legacy controller BOM uploads held in a separate list for long-tail support and controlled publication."
  }
];

export const UPLOAD_JOBS: UploadJob[] = [
  {
    id: "UP-501",
    fileName: "gateway_shared_sbom_3.4.0.json",
    type: "SBOM",
    productListId: "UPL-201",
    groupingId: "GRP-101",
    status: "Normalized and linked",
    uploadedAt: "2026-03-09 06:50",
    owner: "Product Security Team",
    summary: "Gateway software BOM linked to grouped gateway models and active releases."
  },
  {
    id: "UP-502",
    fileName: "gateway_shared_hbom_revB.xlsx",
    type: "HBOM",
    productListId: "UPL-201",
    groupingId: "GRP-101",
    status: "Published",
    uploadedAt: "2026-03-09 07:05",
    owner: "Embedded Compliance Team",
    summary: "Gateway hardware BOM published for the shared family grouping."
  },
  {
    id: "UP-503",
    fileName: "sensorhub_spdx_candidate.xml",
    type: "SBOM",
    productListId: "UPL-203",
    groupingId: "GRP-102",
    status: "Needs manual alias mapping",
    uploadedAt: "2026-03-09 06:20",
    owner: "Clinical Platform Team",
    summary: "Sensor hub software BOM imported but still blocked on package alias cleanup."
  },
  {
    id: "UP-504",
    fileName: "gateway_hotfix_pilot_sbom_3.2.1.json",
    type: "SBOM",
    productListId: "UPL-202",
    groupingId: "GRP-101",
    status: "Queued for publication",
    uploadedAt: "2026-03-08 14:15",
    owner: "Network Product Security Team",
    summary: "Pilot gateway upload scoped only to the hotfix target release before broader gateway rollout."
  },
  {
    id: "UP-505",
    fileName: "controller_legacy_hbom_5.1.3.xlsx",
    type: "HBOM",
    productListId: "UPL-204",
    groupingId: "GRP-103",
    status: "Needs compliance review",
    uploadedAt: "2026-03-07 11:05",
    owner: "Edge Compute Office",
    summary: "Legacy controller HBOM uploaded against the long-tail product list and held for publication review."
  }
];

export const EVIDENCE_RECORDS: EvidenceRecord[] = [
  {
    id: "EVD-301",
    title: "Gateway affected release matrix",
    type: "Release linkage",
    linkedCaseId: "CASE-014",
    linkedProductId: "PROD-001",
    status: "Ready",
    owner: "Regulatory Response Desk",
    updatedAt: "2026-03-09 09:05",
    source: "Product registry linkage",
    summary: "Shows the exact gateway models, releases, and shared baselines tied to the critical case."
  },
  {
    id: "EVD-302",
    title: "Gateway mitigation validation log",
    type: "Validation proof",
    linkedCaseId: "CASE-014",
    linkedProductId: "PROD-002",
    status: "Pending final attachment",
    owner: "Product Security Team",
    updatedAt: "2026-03-09 10:40",
    source: "Regression test run",
    summary: "Evidence pack is waiting for the final smoke-test output and signed approval note."
  },
  {
    id: "EVD-306",
    title: "Gateway early warning receipt",
    type: "Submission receipt",
    linkedCaseId: "CASE-014",
    linkedProductId: "PROD-001",
    status: "Ready",
    owner: "Regulatory Response Desk",
    updatedAt: "2026-03-09 08:09",
    source: "CRA SRP acknowledgment",
    summary: "Submission receipt for the 24h early warning is attached and referenceable."
  },
  {
    id: "EVD-307",
    title: "Gateway customer notice draft",
    type: "Customer communication",
    linkedCaseId: "CASE-014",
    linkedProductId: "PROD-002",
    status: "In review",
    owner: "Customer Success Operations",
    updatedAt: "2026-03-09 10:20",
    source: "Customer advisory workspace",
    summary: "Draft customer notice is attached but still pending final legal approval."
  },
  {
    id: "EVD-303",
    title: "Sensor hub workaround wording",
    type: "Customer communication",
    linkedCaseId: "CASE-009",
    linkedProductId: "PROD-003",
    status: "In review",
    owner: "Clinical Platform Team",
    updatedAt: "2026-03-09 07:40",
    source: "Case communication draft",
    summary: "Internal wording for operator guidance is drafted but not yet approved for external use."
  },
  {
    id: "EVD-304",
    title: "Sensor hub package alias note",
    type: "Normalization exception",
    linkedCaseId: "CASE-009",
    linkedProductId: "PROD-003",
    status: "Open",
    owner: "Clinical Platform Team",
    updatedAt: "2026-03-09 06:45",
    source: "SBOM normalization review",
    summary: "Manual alias mapping note remains open and is the main blocker for full evidence completeness."
  },
  {
    id: "EVD-305",
    title: "Controller false-positive rationale",
    type: "Decision record",
    linkedCaseId: "CASE-005",
    linkedProductId: "PROD-004",
    status: "Ready",
    owner: "Edge Compute Platform Office",
    updatedAt: "2026-03-09 08:55",
    source: "Binary inspection result",
    summary: "Signed rationale explains why the vulnerable parser is absent from the shipped firmware."
  }
];

export const WORKSPACE_NOTES: WorkspaceNote[] = [
  {
    title: "Start with action",
    detail: "The first screen should tell a manufacturer what needs action today, not teach the internal object model."
  },
  {
    title: "Manage by portfolio",
    detail: "With hundreds of products, the default view must be a filterable management table, not a search-first or card-first view."
  },
  {
    title: "Keep CRA timing visible",
    detail: "Reporting clocks, affected-user notice, support period, and evidence blockers should stay visible in the main workflow."
  }
];
