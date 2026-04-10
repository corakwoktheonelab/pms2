const express = require('express');
const cors = require('cors');
const { Client } = require('pg');

const app = express();
const PORT = Number(process.env.PORT || 21001);
const TENANT_A_DATABASE_URL = process.env.TENANT_A_DATABASE_URL || 'postgresql://postgres:postgres@host.docker.internal:5434/tenant_a_db?sslmode=disable';
const TENANT_B_DATABASE_URL = process.env.TENANT_B_DATABASE_URL || 'postgresql://postgres:postgres@host.docker.internal:5435/tenant_b_db?sslmode=disable';
const TENANT_C_DATABASE_URL = process.env.TENANT_C_DATABASE_URL || 'postgresql://postgres:password@host.docker.internal:5436/tenant_c_db?sslmode=disable';

const DB_BY_COMPANY = {
  ECTEST: TENANT_A_DATABASE_URL,
  ONE: TENANT_B_DATABASE_URL,
  TENANTA: TENANT_A_DATABASE_URL,
  TENANTB: TENANT_B_DATABASE_URL,
  TENANTC: TENANT_C_DATABASE_URL,
};

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

async function pingDb(connectionString) {
  const client = new Client({ connectionString });
  const startedAt = Date.now();
  await client.connect();
  try {
    await client.query('select 1');
    return { ok: true, latencyMs: Date.now() - startedAt };
  } finally {
    await client.end().catch(() => undefined);
  }
}

function getCompanyCode(req) {
  return String(req.headers['x-company-code'] || req.query.companyCode || 'ONE').toUpperCase();
}

function getTenantDbUrl(companyCode) {
  return DB_BY_COMPANY[companyCode] || TENANT_B_DATABASE_URL;
}

async function withTenantDb(companyCode, fn) {
  const dbUrl = getTenantDbUrl(companyCode);
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

app.get('/health', async (req, res) => {
  try {
    const result = await Promise.allSettled([
      pingDb(TENANT_A_DATABASE_URL),
      pingDb(TENANT_B_DATABASE_URL),
      pingDb(TENANT_C_DATABASE_URL),
    ]);

    const details = {
      tenantA: result[0].status === 'fulfilled' ? result[0].value : { ok: false, message: result[0].reason?.message || 'error' },
      tenantB: result[1].status === 'fulfilled' ? result[1].value : { ok: false, message: result[1].reason?.message || 'error' },
      tenantC: result[2].status === 'fulfilled' ? result[2].value : { ok: false, message: result[2].reason?.message || 'error' },
    };

    const allOk = details.tenantA.ok && details.tenantB.ok && details.tenantC.ok;
    return res.status(allOk ? 200 : 503).json({
      status: allOk ? 'ok' : 'degraded',
      service: 'l1-tenant-backend',
      details,
    });
  } catch (error) {
    return res.status(503).json({
      status: 'error',
      service: 'l1-tenant-backend',
      message: error.message || 'Tenant DB check failed',
    });
  }
});

app.get('/api-docs', (req, res) => {
  return res.json({
    openapi: '3.0.3',
    info: {
      title: 'L1 Tenant Backend API',
      version: '1.0.0',
      description: 'L1 tenant CRUD gateway (development baseline)',
    },
    servers: [{ url: `http://${req.hostname}:${PORT}` }],
    paths: {
      '/health': { get: { summary: 'Service health check' } },
      '/api/tenant/users': { get: { summary: 'List tenant users (minimal)' } },
      '/api/tenant/admins': { get: { summary: 'List tenant admins' }, post: { summary: 'Create tenant admin' } },
      '/api/tenant/admins/{centralUserId}': { put: { summary: 'Update tenant admin' }, delete: { summary: 'Disable tenant admin' } },
    },
  });
});

app.get('/api/tenant/users', async (req, res) => {
  const companyCode = getCompanyCode(req);
  const dbUrl = getTenantDbUrl(companyCode);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  try {
    const result = await client.query(
      `select id, email, first_name as "firstName", last_name as "lastName", status
       from tenant_user
       where is_deleted = false
       order by updated_at desc
       limit $1`,
      [limit],
    );
    return res.json({ companyCode, total: result.rowCount, items: result.rows });
  } catch (error) {
    return res.status(500).json({ companyCode, message: error.message || 'Query failed' });
  } finally {
    await client.end().catch(() => undefined);
  }
});

app.get('/api/tenant/admins', async (req, res) => {
  const companyCode = getCompanyCode(req);
  try {
    const data = await withTenantDb(companyCode, async (client) => {
      const result = await client.query(
        `select tu.central_user_id as "centralUserId",
                p.first_name as "firstName",
                p.last_name as "lastName",
                p.display_name as "displayName",
                p.status,
                p.created_at as "createdAt",
                p.updated_at as "updatedAt"
         from tenant_user tu
         join personal p on p.tenant_user_id = tu.id
         join user_role ur on ur.personal_id = p.id
         join role r on r.id = ur.role_id
         where p.is_deleted = false
           and (r.role_name ilike 'administrator' or r.role_name ilike 'admin')
         order by p.created_at desc`,
      );
      return result.rows;
    });
    return res.json({ companyCode, total: data.length, items: data });
  } catch (error) {
    return res.status(500).json({ companyCode, message: error.message || 'Query failed' });
  }
});

app.post('/api/tenant/admins', async (req, res) => {
  const companyCode = getCompanyCode(req);
  const payload = req.body || {};
  const centralUserId = String(payload.centralUserId || '').trim();
  if (!centralUserId) {
    return res.status(400).json({ message: 'centralUserId is required' });
  }

  const firstName = String(payload.firstName || '').trim() || 'Admin';
  const lastName = String(payload.lastName || '').trim() || '';
  const displayName = String(payload.displayName || '').trim() || `${companyCode} Admin`;

  try {
    const data = await withTenantDb(companyCode, async (client) => {
      const tu = await client.query(
        `insert into tenant_user (id, central_user_id, role, status, created_at)
         values (gen_nano_id('tenant_user'), $1, 'custom', 'active', now())
         returning id`,
        [centralUserId],
      );
      const tenantUserId = tu.rows[0].id;
      const personal = await client.query(
        `insert into personal (id, first_name, last_name, display_name, status, tenant_user_id, created_at, is_deleted)
         values (gen_nano_id('personal'), $1, $2, $3, 'active', $4, now(), false)
         returning id, first_name as "firstName", last_name as "lastName", display_name as "displayName", status`,
        [firstName, lastName, displayName, tenantUserId],
      );
      const role = await client.query(
        `select id
         from role
         where role_name ilike 'administrator'
            or role_name ilike 'admin'
         order by created_at asc nulls last, id asc
         limit 1`,
      );
      if (role.rows[0]?.id) {
        await client.query(
          `insert into user_role (id, personal_id, role_id, created_at)
           values (gen_nano_id('user_role'), $1, $2, now())`,
          [personal.rows[0].id, role.rows[0].id],
        );
      }
      return { tenantUserId, personal: personal.rows[0] };
    });
    return res.status(201).json({ companyCode, ...data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Create failed' });
  }
});

app.put('/api/tenant/admins/:centralUserId', async (req, res) => {
  const companyCode = getCompanyCode(req);
  const centralUserId = String(req.params.centralUserId || '').trim();
  const payload = req.body || {};

  try {
    const data = await withTenantDb(companyCode, async (client) => {
      const updates = [];
      const values = [];
      if (payload.firstName) {
        values.push(String(payload.firstName));
        updates.push(`first_name = $${values.length}`);
      }
      if (payload.lastName) {
        values.push(String(payload.lastName));
        updates.push(`last_name = $${values.length}`);
      }
      if (payload.displayName) {
        values.push(String(payload.displayName));
        updates.push(`display_name = $${values.length}`);
      }
      if (payload.status) {
        values.push(String(payload.status));
        updates.push(`status = $${values.length}`);
      }
      if (updates.length === 0) return null;

      values.push(centralUserId);
      const result = await client.query(
        `update personal p
         set ${updates.join(', ')}, updated_at = now()
         from tenant_user tu
         where p.tenant_user_id = tu.id
           and tu.central_user_id = $${values.length}
         returning p.id, p.first_name as "firstName", p.last_name as "lastName", p.display_name as "displayName", p.status`,
        values,
      );
      return result.rows[0];
    });
    return res.json({ companyCode, item: data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Update failed' });
  }
});

app.delete('/api/tenant/admins/:centralUserId', async (req, res) => {
  const companyCode = getCompanyCode(req);
  const centralUserId = String(req.params.centralUserId || '').trim();
  try {
    await withTenantDb(companyCode, async (client) => {
      await client.query(
        `update personal p
         set is_deleted = true, deleted_at = now()
         from tenant_user tu
         where p.tenant_user_id = tu.id
           and tu.central_user_id = $1`,
        [centralUserId],
      );
    });
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Delete failed' });
  }
});

app.listen(PORT, () => {
  console.log(`[l1-tenant-backend] listening on ${PORT}`);
});
