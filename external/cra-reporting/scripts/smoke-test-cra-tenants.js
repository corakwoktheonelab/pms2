#!/usr/bin/env node

const {
  DEFAULT_CENTRAL_DATABASE_URL,
  resolveTenantConnectionMap,
  runPsql,
  sqlLiteral,
} = require("./lib/cra-db-tools");
const { CRA_ROLE_DEFINITIONS, CRA_TENANTS, buildCraIdentity } = require("./cra-tenant-config");

const centralConnection = process.env.CENTRAL_DATABASE_URL || DEFAULT_CENTRAL_DATABASE_URL;
const loginBaseUrl = process.env.LOGIN_BACKEND_BASE_URL || "http://127.0.0.1:39999";
const craBaseUrl = process.env.CRA_BACKEND_BASE_URL || "http://127.0.0.1:31005";
const bootstrapPassword = process.env.CRA_BOOTSTRAP_PASSWORD || "CraV085!Temp";
const tenantConnections = resolveTenantConnectionMap(centralConnection, CRA_TENANTS);

function requireSuccess(response, payload, context) {
  if (!response.ok || !payload?.success) {
    throw new Error(`${context} failed: ${response.status} ${JSON.stringify(payload)}`);
  }
}

async function login(companyCode, email) {
  const response = await fetch(`${loginBaseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      companyCode,
      account: email,
      password: bootstrapPassword,
    }),
  });
  const payload = await response.json();
  requireSuccess(response, payload, `login ${email}`);
  return payload.token;
}

async function issueTicket(token) {
  const response = await fetch(`${loginBaseUrl}/api/auth/session-ticket`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ serviceKey: "cra-reporting" }),
  });
  const payload = await response.json();
  requireSuccess(response, payload, "issue session ticket");
  return payload.ticket;
}

async function exchangeTicket(ticket) {
  const response = await fetch(`${craBaseUrl}/api/auth/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticket }),
  });
  const payload = await response.json();
  requireSuccess(response, payload, "exchange CRA ticket");
  const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  const cookie = cookies.find((entry) => entry.startsWith("svc_sid_cra_reporting="));
  if (!cookie) {
    throw new Error("CRA session cookie was not returned");
  }
  return cookie.split(";")[0];
}

async function serviceRequest(cookie, path, init = {}) {
  const response = await fetch(`${craBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Cookie: cookie,
      "Content-Type": init.body ? "application/json" : undefined,
    },
  });
  if (path.includes("/export")) {
    if (!response.ok) {
      throw new Error(`export ${path} failed with ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    return {
      ok: response.ok,
      status: response.status,
      fileName: response.headers.get("content-disposition") || "",
      size: buffer.length,
    };
  }

  const payload = await response.json();
  requireSuccess(response, payload, `service request ${path}`);
  return payload.data;
}

function cleanupTenantArtifacts(companyCode, caseKey, familyCode) {
  const tenantConnection = tenantConnections.get(companyCode);
  if (!tenantConnection) {
    throw new Error(`missing tenant connection for cleanup ${companyCode}`);
  }

  runPsql(
    tenantConnection.connectionString,
    `
      DELETE FROM security_case
      WHERE case_key = ${sqlLiteral(caseKey)};

      DELETE FROM product_family
      WHERE code = ${sqlLiteral(familyCode)};
    `,
  );
}

async function runTenantSmoke(tenant) {
  const identities = Object.fromEntries(
    CRA_ROLE_DEFINITIONS.map((roleDefinition) => [
      roleDefinition.key,
      buildCraIdentity(tenant, roleDefinition),
    ]),
  );

  const plmCookie = await exchangeTicket(await issueTicket(await login(tenant.companyCode, identities.plm.email)));
  const psirtCookie = await exchangeTicket(await issueTicket(await login(tenant.companyCode, identities.psirt.email)));
  const complianceCookie = await exchangeTicket(
    await issueTicket(await login(tenant.companyCode, identities.compliance.email)),
  );

  const plmContext = await serviceRequest(plmCookie, "/api/session/context");
  const psirtContext = await serviceRequest(psirtCookie, "/api/session/context");
  const complianceContext = await serviceRequest(complianceCookie, "/api/session/context");

  if (plmContext.role.displayRoleKey !== "product_line_manager") {
    throw new Error(`${tenant.companyCode} PLM context did not resolve to product_line_manager`);
  }
  if (psirtContext.role.displayRoleKey !== "psirt_manager") {
    throw new Error(`${tenant.companyCode} PSIRT context did not resolve to psirt_manager`);
  }
  if (complianceContext.role.displayRoleKey !== "compliance_manager") {
    throw new Error(`${tenant.companyCode} compliance context did not resolve to compliance_manager`);
  }

  const smokeStamp = `${tenant.companyCode}-${Date.now()}`;
  const familyCode = `SMOKE-${tenant.companyCode}-${smokeStamp}`.slice(0, 50);
  const caseKey = `SMOKE-${tenant.companyCode}-${smokeStamp}`;
  const releaseVersion = `0.86.0-smoke-${String(Date.now()).slice(-6)}`;

  try {
    const product = await serviceRequest(plmCookie, "/api/products", {
      method: "POST",
      body: JSON.stringify({
        familyName: `${tenant.companyCode} Smoke Gateway`,
        familyCode,
        category: "Secure Edge Gateway",
        model: `SMK-${tenant.companyCode}`,
        variant: "base",
        releaseVersion,
        supportStatus: "Active",
        region: "EU",
        ownerTeam: identities.plm.email,
        supportStartMonth: "2026-04",
        supportEndMonth: "2028-04",
        intendedUse: "Smoke validation",
        customerSegment: "Critical infrastructure operators",
        expectedUseBasis: "Controlled validation scenario",
        securitySupportType: "Full security updates",
        reportingContactEmail: identities.compliance.email,
        cvdPolicyUrl: "https://example.invalid/cvd",
        userUpdateBehavior: "Manual update",
        autoUpdateBehavior: "No auto-update",
      }),
    });

    const securityCase = await serviceRequest(psirtCookie, "/api/security-cases", {
      method: "POST",
      body: JSON.stringify({
        caseKey,
        severity: "HIGH",
        caseType: "ACTIVELY_EXPLOITED_VULNERABILITY",
        references: [`urn:smoke:${tenant.companyCode.toLowerCase()}:${smokeStamp}`],
        awarenessAt: new Date().toISOString(),
        awarenessBasis: "Smoke validation awareness",
        ownerTeam: identities.psirt.email,
        discoverySource: "customer_email_report",
        exploitabilitySummary: "Validated during automated smoke test.",
        customerImpactSummary: "Smoke impact summary.",
        mitigationPlan: "Follow smoke mitigation checklist.",
        workaround: "Temporary workaround in smoke path.",
        communicationStatus: "Draft",
        authorityStatus: "Assessment",
        evidenceStatus: "Collecting",
        nextAction: "Generate 24h report package.",
        productReleaseIds: [product.id],
      }),
    });

    await serviceRequest(plmCookie, `/api/security-cases/${securityCase.id}/fix-availability`, {
      method: "PATCH",
      body: JSON.stringify({
        fixAvailableAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }),
    });

    const artifacts = await serviceRequest(
      psirtCookie,
      `/api/report-artifacts?caseId=${encodeURIComponent(securityCase.id)}`,
    );
    const targetArtifact =
      artifacts.find((artifact) => artifact.reportType === "NOTIFICATION_72H") ||
      artifacts.find((artifact) => artifact.reportType === "EARLY_WARNING_24H");

    if (!targetArtifact) {
      throw new Error(`${tenant.companyCode} smoke case did not generate report artifacts`);
    }

    await serviceRequest(psirtCookie, `/api/report-artifacts/${targetArtifact.id}/approve`, {
      method: "POST",
      body: JSON.stringify({
        owner: identities.psirt.email,
        approvalNote: "Smoke approval completed.",
        handoffNote: "Handing off smoke filing to compliance.",
      }),
    });

    const jsonExport = await serviceRequest(
      complianceCookie,
      `/api/report-artifacts/${targetArtifact.id}/export?format=json`,
    );
    const docxExport = await serviceRequest(
      complianceCookie,
      `/api/report-artifacts/${targetArtifact.id}/export?format=docx`,
    );

    if (jsonExport.size <= 0 || docxExport.size <= 0) {
      throw new Error(`${tenant.companyCode} export sizes were empty`);
    }

    await serviceRequest(complianceCookie, `/api/report-artifacts/${targetArtifact.id}/submit`, {
      method: "POST",
      body: JSON.stringify({
        destination: "CRA SRP -> coordinating CSIRT + ENISA",
        submissionMode: "MANUAL_SRP",
        submittedText: "Smoke submission completed.",
        receiptId: `SMOKE-RECEIPT-${tenant.companyCode}-${smokeStamp}`,
        platformReference: `SMOKE-SRP-${tenant.companyCode}-${smokeStamp}`,
        receiptUrl: "https://example.invalid/receipt",
        owner: identities.compliance.email,
        responseSummary: "Smoke submit recorded successfully.",
        notes: "Smoke validation run.",
      }),
    });

    console.log(`PASS ${tenant.companyCode} full CRA smoke flow`);
  } finally {
    cleanupTenantArtifacts(tenant.companyCode, caseKey, familyCode);
  }
}

async function main() {
  for (const tenant of CRA_TENANTS) {
    console.log(`\n== Smoke ${tenant.companyCode} ==`);
    await runTenantSmoke(tenant);
  }

  console.log("\nCRA multi-tenant smoke test passed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
