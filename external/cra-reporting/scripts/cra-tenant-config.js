const CRA_ROLE_DEFINITIONS = [
  {
    key: "plm",
    craRole: "PRODUCT_LINE_MANAGER",
    tenantRoleName: "CRA Product Line Manager",
    displayLabel: "Product Line Manager",
    emailSuffix: "cra.plm",
  },
  {
    key: "psirt",
    craRole: "PSIRT_MANAGER",
    tenantRoleName: "CRA PSIRT Manager",
    displayLabel: "PSIRT Manager",
    emailSuffix: "cra.psirt",
  },
  {
    key: "compliance",
    craRole: "COMPLIANCE_MANAGER",
    tenantRoleName: "CRA Compliance Manager",
    displayLabel: "Compliance Manager",
    emailSuffix: "cra.compliance",
  },
];

const CRA_TENANTS = [
  {
    companyCode: "ECTEST",
    emailPrefix: "ectest",
    tenantDbEnvKey: "TENANT_A_DATABASE_URL",
    fallbackName: "EC Test Company Limited",
  },
  {
    companyCode: "ONE",
    emailPrefix: "one",
    tenantDbEnvKey: "TENANT_B_DATABASE_URL",
    fallbackName: "TheOne Lab Limited",
  },
  {
    companyCode: "GDC",
    emailPrefix: "gdc",
    tenantDbEnvKey: "TENANT_C_DATABASE_URL",
    fallbackName: "GDC Global Inc.",
  },
];

function normalizeCompanyCode(value) {
  return String(value || "").trim().toUpperCase();
}

function buildCraIdentity(tenant, roleDefinition) {
  const companyCode = normalizeCompanyCode(tenant.companyCode);
  const companyLabel = String(tenant.companyName || tenant.fallbackName || companyCode).trim();
  const email = `${tenant.emailPrefix}.${roleDefinition.emailSuffix}@theonelab.co`.toLowerCase();

  return {
    companyCode,
    companyLabel,
    craRole: roleDefinition.craRole,
    displayLabel: `${companyCode} ${roleDefinition.displayLabel}`,
    email,
    roleKey: roleDefinition.key,
    tenantRoleName: roleDefinition.tenantRoleName,
    username: `${tenant.emailPrefix}_${roleDefinition.emailSuffix.replace(/\./g, "_")}`.toLowerCase(),
  };
}

module.exports = {
  CRA_ROLE_DEFINITIONS,
  CRA_TENANTS,
  buildCraIdentity,
  normalizeCompanyCode,
  serviceKey: "cra-reporting",
};
