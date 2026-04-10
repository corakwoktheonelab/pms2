#!/usr/bin/env node

const {
  DEFAULT_CENTRAL_DATABASE_URL,
  loadTenantRegistry,
  resolveTenantConnectionMap,
  runPsql,
  scalar,
  sqlLiteral,
} = require("./lib/cra-db-tools");
const { CRA_ROLE_DEFINITIONS, CRA_TENANTS, buildCraIdentity } = require("./cra-tenant-config");

const centralConnection = process.env.CENTRAL_DATABASE_URL || DEFAULT_CENTRAL_DATABASE_URL;
const bootstrapPassword = process.env.CRA_BOOTSTRAP_PASSWORD || "CraV085!Temp";

function upsertCentralLogin(identity) {
  return scalar(
    centralConnection,
    `
      INSERT INTO login (
        company_code,
        account_type,
        email,
        password_hash,
        status,
        mfa_skip,
        mfa_skip_reason,
        mfa_method,
        failed_attempts,
        locked_at
      )
      VALUES (
        ${sqlLiteral(identity.companyCode)},
        'tenant_user',
        ${sqlLiteral(identity.email)},
        crypt(${sqlLiteral(bootstrapPassword)}, gen_salt('bf')),
        'active',
        TRUE,
        'CRA bootstrap account',
        'email',
        0,
        NULL
      )
      ON CONFLICT (email) DO UPDATE
      SET
        company_code = EXCLUDED.company_code,
        account_type = EXCLUDED.account_type,
        password_hash = EXCLUDED.password_hash,
        status = 'active',
        mfa_skip = TRUE,
        mfa_skip_reason = EXCLUDED.mfa_skip_reason,
        mfa_method = EXCLUDED.mfa_method,
        failed_attempts = 0,
        locked_at = NULL
      RETURNING id;
    `,
  );
}

function upsertCentralUser(identity, loginId) {
  return scalar(
    centralConnection,
    `
      INSERT INTO central_user (
        login_id,
        username,
        email,
        display_name,
        role,
        status,
        is_deleted
      )
      VALUES (
        ${sqlLiteral(loginId)},
        ${sqlLiteral(identity.username)},
        ${sqlLiteral(identity.email)},
        ${sqlLiteral(identity.displayLabel)},
        'tenant_user',
        'active',
        FALSE
      )
      ON CONFLICT (email) DO UPDATE
      SET
        login_id = EXCLUDED.login_id,
        username = EXCLUDED.username,
        display_name = EXCLUDED.display_name,
        role = 'tenant_user',
        status = 'active',
        is_deleted = FALSE,
        deleted_at = NULL,
        deleted_by = NULL,
        updated_at = now()
      RETURNING id;
    `,
  );
}

function ensureTenantRow(connectionString, companyCode, companyName) {
  let tenantId = scalar(
    connectionString,
    `SELECT COALESCE((SELECT id FROM tenant WHERE company_code = ${sqlLiteral(companyCode)} LIMIT 1), '');`,
  );
  if (tenantId) {
    runPsql(
      connectionString,
      `
        UPDATE tenant
        SET
          name = ${sqlLiteral(companyName)},
          status = 'active',
          updated_at = now()
        WHERE id = ${sqlLiteral(tenantId)};
      `,
    );
    return tenantId;
  }

  tenantId = scalar(
    connectionString,
    `
      INSERT INTO tenant (id, company_code, name, status, created_at, updated_at)
      VALUES (
        gen_random_uuid()::text,
        ${sqlLiteral(companyCode)},
        ${sqlLiteral(companyName)},
        'active',
        now(),
        now()
      )
      RETURNING id;
    `,
  );

  return tenantId;
}

function ensureTenantRole(connectionString, tenantRoleName) {
  let roleId = scalar(
    connectionString,
    `
      SELECT COALESCE((
        SELECT id
        FROM role
        WHERE role_name = ${sqlLiteral(tenantRoleName)}
          AND (is_deleted = FALSE OR is_deleted IS NULL)
        ORDER BY created_at ASC NULLS LAST, id ASC
        LIMIT 1
      ), '');
    `,
  );

  if (roleId) {
    runPsql(
      connectionString,
      `
        UPDATE role
        SET
          role_type = 'custom',
          status = 'active',
          deleted_at = NULL,
          deleted_by = NULL,
          is_deleted = FALSE,
          updated_at = now()
        WHERE id = ${sqlLiteral(roleId)};
      `,
    );
    return roleId;
  }

  roleId = scalar(
    connectionString,
    `
      INSERT INTO role (id, role_name, role_type, status, created_by)
      VALUES (
        gen_nano_id('role'),
        ${sqlLiteral(tenantRoleName)},
        'custom',
        'active',
        'cra-bootstrap'
      )
      RETURNING id;
    `,
  );

  return roleId;
}

function ensureTenantUser(connectionString, loginId, email) {
  let tenantUserId = scalar(
    connectionString,
    `
      SELECT COALESCE((
        SELECT id
        FROM tenant_user
        WHERE central_user_id = ${sqlLiteral(loginId)}
        LIMIT 1
      ), '');
    `,
  );

  if (tenantUserId) {
    runPsql(
      connectionString,
      `
        UPDATE tenant_user
        SET
          central_user_email = ${sqlLiteral(email)},
          role = 'custom',
          status = 'ACTIVE',
          updated_at = now()
        WHERE id = ${sqlLiteral(tenantUserId)};
      `,
    );
    return tenantUserId;
  }

  tenantUserId = scalar(
    connectionString,
    `
      INSERT INTO tenant_user (
        id,
        central_user_id,
        central_user_email,
        role,
        status
      )
      VALUES (
        gen_nano_id('tenant_user'),
        ${sqlLiteral(loginId)},
        ${sqlLiteral(email)},
        'custom',
        'ACTIVE'
      )
      RETURNING id;
    `,
  );

  return tenantUserId;
}

function ensurePersonal(connectionString, tenantUserId, identity) {
  let personalId = scalar(
    connectionString,
    `
      SELECT COALESCE((
        SELECT id
        FROM personal
        WHERE tenant_user_id = ${sqlLiteral(tenantUserId)}
        LIMIT 1
      ), '');
    `,
  );

  const [firstName, ...restParts] = identity.displayLabel.split(" ");
  const lastName = restParts.join(" ");

  if (personalId) {
    runPsql(
      connectionString,
      `
        UPDATE personal
        SET
          first_name = ${sqlLiteral(firstName || identity.companyCode)},
          last_name = ${sqlLiteral(lastName || identity.craRole)},
          display_name = ${sqlLiteral(identity.displayLabel)},
          status = 'active',
          deleted_at = NULL,
          deleted_by = NULL,
          is_deleted = FALSE,
          updated_at = now()
        WHERE id = ${sqlLiteral(personalId)};
      `,
    );
    return personalId;
  }

  personalId = scalar(
    connectionString,
    `
      INSERT INTO personal (
        id,
        first_name,
        last_name,
        display_name,
        status,
        tenant_user_id,
        created_by
      )
      VALUES (
        gen_nano_id('personal'),
        ${sqlLiteral(firstName || identity.companyCode)},
        ${sqlLiteral(lastName || identity.craRole)},
        ${sqlLiteral(identity.displayLabel)},
        'active',
        ${sqlLiteral(tenantUserId)},
        'cra-bootstrap'
      )
      RETURNING id;
    `,
  );

  return personalId;
}

function ensureUserRole(connectionString, personalId, roleId) {
  runPsql(
    connectionString,
    `
      INSERT INTO user_role (id, personal_id, role_id, created_by)
      VALUES (
        gen_nano_id('user_role'),
        ${sqlLiteral(personalId)},
        ${sqlLiteral(roleId)},
        'cra-bootstrap'
      )
      ON CONFLICT (personal_id, role_id) DO NOTHING;
    `,
  );
}

function ensureCraTeamMember(connectionString, tenantId, loginId, identity) {
  runPsql(
    connectionString,
    `
      INSERT INTO cra_team_member (
        id,
        tenant_id,
        login_id,
        user_email,
        display_name,
        cra_role,
        status,
        notes
      )
      VALUES (
        md5(${sqlLiteral(`${identity.email}-cra-team`)})::text,
        ${sqlLiteral(tenantId)},
        ${sqlLiteral(loginId)},
        ${sqlLiteral(identity.email)},
        ${sqlLiteral(identity.displayLabel)},
        ${sqlLiteral(identity.craRole)},
        'active',
        'CRA bootstrap account'
      )
      ON CONFLICT (tenant_id, user_email) DO UPDATE
      SET
        login_id = EXCLUDED.login_id,
        display_name = EXCLUDED.display_name,
        cra_role = EXCLUDED.cra_role,
        status = 'active',
        notes = EXCLUDED.notes,
        updated_at = now();
    `,
  );
}

function main() {
  const registry = new Map(
    loadTenantRegistry(centralConnection).map((entry) => [entry.companyCode, entry]),
  );
  const tenantConnections = resolveTenantConnectionMap(centralConnection, CRA_TENANTS);

  for (const tenant of CRA_TENANTS) {
    const companyCode = tenant.companyCode;
    const tenantConnection = tenantConnections.get(companyCode);
    if (!tenantConnection) {
      throw new Error(`No tenant DB connection resolved for ${companyCode}`);
    }

    const companyName = registry.get(companyCode)?.companyName || tenant.fallbackName;
    const tenantId = ensureTenantRow(tenantConnection.connectionString, companyCode, companyName);
    console.log(`\n[${companyCode}] tenant row ready (${tenantId})`);

    for (const roleDefinition of CRA_ROLE_DEFINITIONS) {
      const identity = buildCraIdentity(
        {
          ...tenant,
          companyName,
        },
        roleDefinition,
      );
      const loginId = upsertCentralLogin(identity);
      upsertCentralUser(identity, loginId);
      const roleId = ensureTenantRole(tenantConnection.connectionString, identity.tenantRoleName);
      const tenantUserId = ensureTenantUser(tenantConnection.connectionString, loginId, identity.email);
      const personalId = ensurePersonal(tenantConnection.connectionString, tenantUserId, identity);
      ensureUserRole(tenantConnection.connectionString, personalId, roleId);
      ensureCraTeamMember(tenantConnection.connectionString, tenantId, loginId, identity);
      console.log(`seeded ${identity.email} (${identity.craRole})`);
    }
  }

  console.log(`\nCRA tenant bootstrap complete. Temporary password: ${bootstrapPassword}`);
}

main();
