import type { ProductRecord, Tone, ViewKey } from "../types";
import type {
  ManagerRoleKey,
  ProductLineKey,
  RoleKey,
  WorkflowKey,
} from "./types";

export const VIEW_META: Record<ViewKey, { title: string; summary: string }> = {
  today: {
    title: "Today",
    summary: "Urgent reporting, product risk, BOM gaps, and lifecycle reviews.",
  },
  products: {
    title: "Products",
    summary:
      "Portfolio view for BOM health, reporting exposure, evidence, and lifecycle.",
  },
  reporting: {
    title: "Reporting Obligations",
    summary: "Role-guided 24h, 72h, final, export, and submission controls.",
  },
  bom: {
    title: "BOM Operations",
    summary: "Upload, normalize, publish, and monitor SBOM/HBOM coverage.",
  },
  audit: {
    title: "Audit Readiness",
    summary: "Evidence, receipts, maintenance proof, and export posture.",
  },
  lifecycle: {
    title: "Lifecycle",
    summary: "Support state, long-tail upkeep, retirement review, and retained proof.",
  },
};

export const ROLE_META: Record<
  RoleKey,
  { label: string; dashboardTitle: string; dashboardSummary: string }
> = {
  product_manager: {
    label: "Product Line Manager",
    dashboardTitle: "Product Line Manager Dashboard",
    dashboardSummary:
      "Keep product master, BOM coverage, and support-period data current for the assigned product line.",
  },
  psirt: {
    label: "PSIRT",
    dashboardTitle: "PSIRT Dashboard",
    dashboardSummary:
      "Keep daily BOM scans healthy, review system-pushed risk alerts, and drive validated cases into CRA reporting.",
  },
  legal: {
    label: "Legal and Compliance",
    dashboardTitle: "Legal and Compliance Dashboard",
    dashboardSummary:
      "Download official packages, submit through SRP, and keep receipts defensible.",
  },
};

export const PRODUCT_LINE_META: Record<
  ProductLineKey,
  { label: string; family: ProductRecord["family"]; managerLabel: string }
> = {
  secure_edge_gateway: {
    label: "Secure Edge Gateway",
    family: "Secure Edge Gateway",
    managerLabel: "Gateway Product Line Manager",
  },
  medical_sensor_hub: {
    label: "Medical Sensor Hub",
    family: "Medical Sensor Hub",
    managerLabel: "Sensor Hub Product Line Manager",
  },
  factory_vision_controller: {
    label: "Factory Vision Controller",
    family: "Factory Vision Controller",
    managerLabel: "Vision Controller Product Line Manager",
  },
};

export const MANAGER_ROLE_META: Record<
  ManagerRoleKey,
  { label: string; productLine: ProductLineKey }
> = {
  gateway_manager: {
    label: "Gateway Manager",
    productLine: "secure_edge_gateway",
  },
  sensor_manager: {
    label: "Sensor Hub Manager",
    productLine: "medical_sensor_hub",
  },
  vision_manager: {
    label: "Vision Controller Manager",
    productLine: "factory_vision_controller",
  },
};

export const WORKFLOW_META: Record<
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
    summary:
      "Choose the tenant upload scope, attach one SBOM or HBOM file, then push it through the shared SSO file gateway into the CRA BOM library.",
    accent: "teal",
    finalView: "bom",
    completionLabel: "Upload BOM",
    steps: [
      {
        id: "scope",
        label: "Choose scope",
        summary:
          "Select the product list, exact product release, and whether this file is SBOM or HBOM coverage.",
      },
      {
        id: "file",
        label: "Attach file",
        summary:
          "Choose the file, confirm format, and let the browser compute size and SHA-256 before upload.",
      },
      {
        id: "review",
        label: "Review and upload",
        summary:
          "Confirm tenant scope, file facts, and upload path before the file is sent through SSO and linked to the tenant DB.",
      },
    ],
  },
  pm_onboard: {
    role: "product_manager",
    title: "Onboard New Product",
    summary:
      "Create the product master, bind the first release, define the support period, and attach SBOM/HBOM coverage before publishing.",
    accent: "navy",
    finalView: "products",
    completionLabel: "Publish product",
    steps: [
      {
        id: "identity",
        label: "Product identity",
        summary: "Capture family, model, owner, intended use, and region.",
      },
      {
        id: "structure",
        label: "Release structure",
        summary:
          "Bind the first release, hardware revision, and critical components.",
      },
      {
        id: "support",
        label: "Support period",
        summary:
          "Define support start, end, expected use basis, and security support type.",
      },
      {
        id: "bom",
        label: "SBOM and HBOM intake",
        summary:
          "Upload both BOMs, validate formats, and bind them to the release.",
      },
      {
        id: "disclosure",
        label: "Security support",
        summary:
          "Set the reporting contact, disclosure path, and update behavior.",
      },
      {
        id: "publish",
        label: "Publish and handoff",
        summary:
          "Check CRA guardrails, enable monitoring, and retain onboarding evidence.",
      },
    ],
  },
  pm_change: {
    role: "product_manager",
    title: "Register Product Change",
    summary:
      "Pick one product, choose what changed, and follow a slim guided flow for product data, BOM, and support updates.",
    accent: "teal",
    finalView: "products",
    completionLabel: "Save product change",
    steps: [
      {
        id: "scope",
        label: "What changed",
        summary: "Select the product and change types for this update.",
      },
      {
        id: "product",
        label: "Product information",
        summary: "Update owner, region, release notes, or lifecycle metadata.",
      },
      {
        id: "bom",
        label: "SBOM and HBOM",
        summary: "Attach or replace BOM files and binding details.",
      },
      {
        id: "support",
        label: "Support period",
        summary: "Review support dates, expected use, and update behavior.",
      },
      {
        id: "review",
        label: "Review and submit",
        summary: "Confirm the selected updates and save the change package.",
      },
    ],
  },
  pm_followup: {
    role: "product_manager",
    title: "Follow Up Current Products",
    summary:
      "Select one product that needs action, update owner and BOM follow-up notes, and record the next product-owner step.",
    accent: "teal",
    finalView: "products",
    completionLabel: "Save follow-up",
    steps: [
      {
        id: "pick",
        label: "Pick product",
        summary:
          "Choose the product release and capture the current follow-up context.",
      },
      {
        id: "owner",
        label: "Owner and product note",
        summary:
          "Confirm owner assignment and record what changed in product context.",
      },
      {
        id: "bom",
        label: "BOM follow-up",
        summary:
          "Record SBOM/HBOM state and the exact action needed for BOM upkeep.",
      },
      {
        id: "next",
        label: "Next step",
        summary:
          "Confirm the next step and handoff note for the product queue.",
      },
    ],
  },
  pm_scan_review: {
    role: "product_manager",
    title: "Review SBOM / HBOM Scan History",
    summary:
      "Review one monitored baseline, record scan findings, and assign the next owner plus due time for remediation follow-up.",
    accent: "amber",
    finalView: "bom",
    completionLabel: "Save scan review",
    steps: [
      {
        id: "scope",
        label: "Select scope",
        summary:
          "Choose product release, linked baseline, and current scan cycle context.",
      },
      {
        id: "finding",
        label: "Record finding",
        summary:
          "Capture scan result, reference, and concise finding summary.",
      },
      {
        id: "owner",
        label: "Assign action",
        summary:
          "Set action owner, due time, and remediation direction.",
      },
      {
        id: "review",
        label: "Review and save",
        summary:
          "Confirm the scan-review package and keep the next action explicit.",
      },
    ],
  },
  pm_support_update: {
    role: "product_manager",
    title: "Change Lifecycle Settings",
    summary:
      "Update support window, disclosure contact, and update behavior for one product release, then record lifecycle handoff.",
    accent: "navy",
    finalView: "lifecycle",
    completionLabel: "Save lifecycle update",
    steps: [
      {
        id: "product",
        label: "Select product",
        summary:
          "Pick the product release and confirm the current support posture.",
      },
      {
        id: "window",
        label: "Support window",
        summary:
          "Update support start/end and security-support profile.",
      },
      {
        id: "disclosure",
        label: "Disclosure and updates",
        summary:
          "Update reporting contact, CVD policy, and user update behavior.",
      },
      {
        id: "handoff",
        label: "Handoff note",
        summary:
          "Set lifecycle owner and handoff note for retained proof.",
      },
    ],
  },
  psirt_triage: {
    role: "psirt",
    title: "Open Security Intake",
    summary:
      "Start from scan alerts, customer email reports, public incident news, or competent-authority notices, then open a managed security case in the tenant workspace.",
    accent: "rose",
    finalView: "reporting",
    completionLabel: "Create intake case",
    steps: [
      {
        id: "alert",
        label: "Security intake",
        summary:
          "Record the intake source, received time, reference, and assigned analyst.",
      },
      {
        id: "coverage",
        label: "Affected scope",
        summary:
          "Link the affected product or release and keep the current evidence path visible.",
      },
      {
        id: "technical",
        label: "Technical validation",
        summary:
          "Capture exploitability, customer impact, and whether the intake is technically real or still needs validation.",
      },
      {
        id: "routing",
        label: "Severity and routing",
        summary:
          "Score the case and decide whether it is a non-reportable vulnerability, an actively exploited vulnerability, or a severe incident.",
      },
      {
        id: "handoff",
        label: "Queue next action",
        summary:
          "Create the tenant security case and queue the next PSIRT or CRA action.",
      },
    ],
  },
  psirt_reportability: {
    role: "psirt",
    title: "PSIRT Review and Approve",
    summary:
      "Review the generated CRA report package, confirm the legal trigger, then approve and hand it to compliance for filing.",
    accent: "amber",
    finalView: "reporting",
    completionLabel: "Approve and hand off",
    steps: [
      {
        id: "awareness",
        label: "Awareness and scan evidence",
        summary:
          "Lock the CRA awareness point and keep the scan-origin evidence defensible.",
      },
      {
        id: "trigger",
        label: "Impact and trigger test",
        summary:
          "Check customer impact and whether actively exploited or severe-incident conditions are met.",
      },
      {
        id: "rationale",
        label: "Record CRA rationale",
        summary:
          "Capture the decision text, supporting evidence, and open uncertainty.",
      },
      {
        id: "tracks",
        label: "Assign filing ownership",
        summary:
          "Assign the next owner for 24h, 72h, final, and affected-user work.",
      },
      {
        id: "legal",
        label: "Approve and hand off",
        summary:
          "Approve the selected package and hand the filing task to compliance.",
      },
    ],
  },
  legal_filing: {
    role: "legal",
    title: "Submit Approved Filing",
    summary:
      "Download the PSIRT-approved package, submit it through SRP, then retain the receipt and reference.",
    accent: "teal",
    finalView: "reporting",
    completionLabel: "Record submission",
    steps: [
      {
        id: "route",
        label: "Submission route and deadline",
        summary:
          "Keep the SRP route, coordinating CSIRT path, ENISA visibility, and deadline visible.",
      },
      {
        id: "draft",
        label: "Approved package review",
        summary:
          "Check the approved filing summary, required fields, and current narrative blocks.",
      },
      {
        id: "scope",
        label: "Scope and evidence check",
        summary:
          "Confirm product scope, evidence completeness, and customer-facing dependencies.",
      },
      {
        id: "approval",
        label: "Submission check",
        summary:
          "Confirm the package is ready to submit and that user-facing wording is aligned.",
      },
      {
        id: "receipt",
        label: "Receipt and retention",
        summary:
          "Keep submission receipts and retained evidence defensible for audit.",
      },
    ],
  },
};
