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
const targetTenant = CRA_TENANTS.find((item) => item.companyCode === "ONE") || CRA_TENANTS[0];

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
      size: buffer.length,
      disposition: response.headers.get("content-disposition") || "",
    };
  }

  const payload = await response.json();
  requireSuccess(response, payload, `service request ${path}`);
  return payload.data;
}

function cleanupTenantArtifacts(companyCode, caseId, familyCode) {
  const tenantConnection = tenantConnections.get(companyCode);
  if (!tenantConnection) {
    throw new Error(`missing tenant connection for cleanup ${companyCode}`);
  }

  runPsql(
    tenantConnection.connectionString,
    `
      DELETE FROM security_case WHERE id = ${sqlLiteral(caseId)};
      DELETE FROM product_family WHERE code = ${sqlLiteral(familyCode)};
    `,
  );
}

async function main() {
  if (!targetTenant) {
    throw new Error("No tenant configured for case-centric UAT");
  }

  const identities = Object.fromEntries(
    CRA_ROLE_DEFINITIONS.map((roleDefinition) => [
      roleDefinition.key,
      buildCraIdentity(targetTenant, roleDefinition),
    ]),
  );

  const plmCookie = await exchangeTicket(
    await issueTicket(await login(targetTenant.companyCode, identities.plm.email)),
  );
  const psirtCookie = await exchangeTicket(
    await issueTicket(await login(targetTenant.companyCode, identities.psirt.email)),
  );
  const complianceCookie = await exchangeTicket(
    await issueTicket(await login(targetTenant.companyCode, identities.compliance.email)),
  );

  const uatStamp = `${targetTenant.companyCode}-${Date.now()}`;
  const familyCode = `UAT-${targetTenant.companyCode}-${uatStamp}`.slice(0, 50);
  const releaseVersion = `0.86.0-uat-${String(Date.now()).slice(-6)}`;
  let createdCaseId = "";

  try {
    const product = await serviceRequest(plmCookie, "/api/products", {
      method: "POST",
      body: JSON.stringify({
        familyName: `${targetTenant.companyCode} UAT Gateway`,
        familyCode,
        category: "Secure Edge Gateway",
        model: `UAT-${targetTenant.companyCode}`,
        variant: "base",
        releaseVersion,
        supportStatus: "Active",
        region: "EU",
        ownerTeam: identities.plm.email,
        supportStartMonth: "2026-04",
        supportEndMonth: "2028-04",
        intendedUse: "Case-centric UAT validation",
        customerSegment: "Critical infrastructure operators",
        expectedUseBasis: "Operational security controls",
        securitySupportType: "Full security updates",
        reportingContactEmail: identities.compliance.email,
        cvdPolicyUrl: "https://example.invalid/cvd",
        userUpdateBehavior: "Manual update",
        autoUpdateBehavior: "No auto-update",
      }),
    });

    const nowIso = new Date().toISOString();
    const intake = await serviceRequest(psirtCookie, "/api/cases", {
      method: "POST",
      body: JSON.stringify({
        intakeSourceType: "customer_email_report",
        intakeReceivedAt: nowIso,
        intakeReferenceId: `UAT-REF-${uatStamp}`,
        sourceContact: "customer@example.invalid",
        sourceSummary: "Case-centric UAT intake path test",
        awarenessAt: nowIso,
        awarenessBasis: "PSIRT validated awareness from customer incident report.",
        evidenceConfidence: "HIGH",
        productReleaseIds: [product.id],
        psirtOwnerUserId: identities.psirt.email,
        productOwnerUserId: identities.plm.email,
        complianceOwnerUserId: identities.compliance.email,
      }),
    });
    createdCaseId = intake.case.caseId;

    await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/qualification`, {
      method: "PATCH",
      body: JSON.stringify({
        qualificationState: "REPORTABLE",
        reportingPathType: "AEV",
        rationale: "Case-centric UAT path: reportable actively exploited vulnerability.",
        evidenceBasis: "Confirmed exploitability and customer impact basis.",
        awarenessLockedAt: nowIso,
        psirtOwnerUserId: identities.psirt.email,
        productOwnerUserId: identities.plm.email,
        complianceOwnerUserId: identities.compliance.email,
      }),
    });

    const fixAvailableAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    await serviceRequest(plmCookie, `/api/security-cases/${encodeURIComponent(createdCaseId)}/fix-availability`, {
      method: "PATCH",
      body: JSON.stringify({
        fixAvailableAt,
      }),
    });

    await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT/draft`, {
      method: "PATCH",
      body: JSON.stringify({
        fields: {
          ownerUserId: identities.psirt.email,
          fixAvailableAt,
          awarenessBasis: "Final vulnerability description for case-centric UAT.",
          customerImpactSummary: "Potential impact is limited to exposed management endpoints.",
          mitigationPlan: "Security update is now available and deployment guidance is ready.",
          workaroundOrPatchInformation: "Patch immediately; use temporary network restrictions if patch cannot be applied yet.",
          authorityStatus: "Ready for compliance filing after PSIRT approval.",
        },
      }),
    });

    const generated = await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT/generate`, {
      method: "POST",
      body: JSON.stringify({}),
    });

    if (!generated.packageId) {
      throw new Error("Case-centric UAT did not return packageId for final lane generation");
    }

    const regenerated = await serviceRequest(
      psirtCookie,
      `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT/generate`,
      {
        method: "POST",
        body: JSON.stringify({
          forceNewRevision: true,
        }),
      },
    );
    if (!regenerated.packageId) {
      throw new Error("Case-centric UAT did not return packageId for forced regenerate");
    }
    if (
      Number(regenerated.packageRevision || 0) <= Number(generated.packageRevision || 0)
    ) {
      throw new Error(
        `Forced regenerate did not increase package revision (${generated.packageRevision} -> ${regenerated.packageRevision})`,
      );
    }
    if (generated.packageId === regenerated.packageId) {
      throw new Error("Forced regenerate returned the same packageId");
    }

    const card = await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/card`);
    const laneDetail = await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT`);
    const expectedDueAt = new Date(new Date(fixAvailableAt).getTime() + 14 * 24 * 60 * 60 * 1000).getTime();
    const actualDueAt = laneDetail?.lane?.dueAt ? new Date(laneDetail.lane.dueAt).getTime() : NaN;
    if (!Number.isFinite(actualDueAt)) {
      throw new Error("Final lane dueAt is missing after fix-availability trigger.");
    }
    if (Math.abs(actualDueAt - expectedDueAt) > 5 * 60 * 1000) {
      throw new Error(
        `Final lane dueAt did not match AEV 14-day rule (expected ${new Date(expectedDueAt).toISOString()}, got ${laneDetail.lane.dueAt}).`,
      );
    }

    const packageId = laneDetail.package?.packageId || regenerated.packageId;
    const revisionFromGenerate = Number(regenerated.packageRevision || 0);
    const revisionFromCard = Number(card.packagePanel?.packageRevision || 0);
    if (!packageId) {
      throw new Error("Case-centric UAT cannot resolve final lane packageId");
    }
    if (revisionFromGenerate > 0 && revisionFromCard > 0 && revisionFromGenerate !== revisionFromCard) {
      throw new Error(`Package revision mismatch generate=${revisionFromGenerate} card=${revisionFromCard}`);
    }

    const jsonExport = await serviceRequest(
      complianceCookie,
      `/api/report-artifacts/${encodeURIComponent(packageId)}/export?format=json`,
    );
    const docxExport = await serviceRequest(
      complianceCookie,
      `/api/report-artifacts/${encodeURIComponent(packageId)}/export?format=docx`,
    );
    if (jsonExport.size <= 0 || docxExport.size <= 0) {
      throw new Error("Case-centric UAT exports were empty");
    }

    await serviceRequest(psirtCookie, `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT/approve`, {
      method: "POST",
      body: JSON.stringify({
        packageId,
        ownerUserId: identities.psirt.email,
        approvalNote: "Case-centric UAT approval",
      }),
    });

    await serviceRequest(
      complianceCookie,
      `/api/cases/${encodeURIComponent(createdCaseId)}/lanes/FINAL_REPORT/submit`,
      {
        method: "POST",
        body: JSON.stringify({
          packageId,
          destination: "CRA SRP -> coordinating CSIRT + ENISA",
          submissionMode: "MANUAL_SRP",
          ownerUserId: identities.compliance.email,
          submittedText: "Case-centric UAT submission completed.",
          receiptId: `UAT-RECEIPT-${uatStamp}`,
          platformReference: `UAT-SRP-${uatStamp}`,
          receiptUrl: "https://example.invalid/receipt",
          responseSummary: "Case-centric UAT submit recorded successfully.",
          notes: "Case-centric UAT run.",
        }),
      },
    );

    const queue = await serviceRequest(psirtCookie, "/api/cases/queue");
    if (!Array.isArray(queue.rows)) {
      throw new Error("Case-centric UAT queue response malformed");
    }

    console.log("PASS case-centric UAT flow (ONE tenant)");
    console.log(
      `Package ${packageId} exported docx/json with matching revision ${revisionFromCard || revisionFromGenerate || "n/a"}.`,
    );
  } finally {
    if (createdCaseId) {
      cleanupTenantArtifacts(targetTenant.companyCode, createdCaseId, familyCode);
    } else {
      cleanupTenantArtifacts(targetTenant.companyCode, "missing-case-id", familyCode);
    }
  }
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
