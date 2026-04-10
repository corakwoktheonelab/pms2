const express = require('express');
const cors = require('cors');
const { Client } = require('pg');

const app = express();
const PORT = Number(process.env.PORT || 20001);
const CENTRAL_DATABASE_URL = process.env.CENTRAL_DATABASE_URL || 'postgresql://postgres:postgres@host.docker.internal:5433/central_db?sslmode=disable';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

async function pingCentralDb() {
  const client = new Client({ connectionString: CENTRAL_DATABASE_URL });
  const startedAt = Date.now();
  await client.connect();
  try {
    await client.query('select 1');
    return { ok: true, latencyMs: Date.now() - startedAt };
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function withCentralDb(fn) {
  const client = new Client({ connectionString: CENTRAL_DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

function normalizeStatus(status, fallback = 'active') {
  const val = String(status || '').toLowerCase();
  if (['active', 'inactive', 'locked'].includes(val)) return val;
  return fallback;
}

function normalizeCompanyCode(code) {
  return String(code || '').trim().toUpperCase();
}

let centralRoleEnumCache = {
  values: null,
  fetchedAtMs: 0,
};

async function getCentralRoleEnumValues(client) {
  const now = Date.now();
  if (Array.isArray(centralRoleEnumCache.values) && now - centralRoleEnumCache.fetchedAtMs < 60_000) {
    return centralRoleEnumCache.values;
  }

  const result = await client.query(
    `select e.enumlabel
     from pg_enum e
     join pg_type t on t.oid = e.enumtypid
     where t.typname = 'central_user_role_enum'
     order by e.enumsortorder`,
  );
  const values = result.rows.map((row) => String(row.enumlabel || '').trim()).filter(Boolean);
  if (!values.length) {
    throw new Error('central_user_role_enum has no values');
  }

  centralRoleEnumCache = { values, fetchedAtMs: now };
  return values;
}

function resolveCentralUserRole(input, allowedRoles, fallbackRole) {
  const raw = String(input || '').trim().toLowerCase();
  const fallback = String(fallbackRole || '').trim().toLowerCase();
  const allowed = (Array.isArray(allowedRoles) ? allowedRoles : [])
    .map((v) => String(v || '').trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.length) return null;

  const aliases = {
    central_admin: ['central_admin', 'admin'],
    admin: ['admin', 'central_admin'],
    superadmin: ['superadmin'],
    tenant_admin: ['tenant_admin'],
    tenant_user: ['tenant_user'],
    auditor: ['auditor', 'tenant_user'],
    developer: ['developer', 'tenant_user'],
    operator: ['operator', 'tenant_user'],
  };

  const candidates = [];
  if (raw) {
    if (aliases[raw]) candidates.push(...aliases[raw]);
    candidates.push(raw);
  } else if (fallback) {
    if (aliases[fallback]) candidates.push(...aliases[fallback]);
    candidates.push(fallback);
  }

  for (const candidate of candidates) {
    if (allowed.includes(candidate)) return candidate;
  }
  return null;
}

app.get('/health', async (req, res) => {
  try {
    const db = await pingCentralDb();
    return res.json({ status: 'ok', service: 'l1-central-backend', db });
  } catch (error) {
    return res.status(503).json({
      status: 'error',
      service: 'l1-central-backend',
      message: error.message || 'DB connection failed',
    });
  }
});

app.get('/api-docs', (req, res) => {
  return res.json({
    openapi: '3.0.3',
    info: {
      title: 'L1 Central Backend API',
      version: '1.0.0',
      description: 'L1 central CRUD gateway (development baseline)',
    },
    servers: [{ url: `http://${req.hostname}:${PORT}` }],
    paths: {
      '/health': { get: { summary: 'Service health check' } },
      '/api/central/users': { get: { summary: 'List central users (minimal)' } },
      '/api/central/system-admins': { get: { summary: 'List system admins' }, post: { summary: 'Create system admin' } },
      '/api/central/system-admins/{loginId}': { put: { summary: 'Update system admin' }, delete: { summary: 'Disable system admin' } },
      '/api/central/tenant-admins': { get: { summary: 'List tenant admins' }, post: { summary: 'Create tenant admin' } },
      '/api/central/tenant-admins/{loginId}': { put: { summary: 'Update tenant admin' }, delete: { summary: 'Disable tenant admin' } },
    },
  });
});

app.get('/api/central/users', async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const client = new Client({ connectionString: CENTRAL_DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query(
      `select id, email, company_code as "companyCode", account_type as "accountType", status
       from login
       where is_deleted = false
       order by updated_at desc
       limit $1`,
      [limit],
    );
    return res.json({ total: result.rowCount, items: result.rows });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Query failed' });
  } finally {
    await client.end().catch(() => undefined);
  }
});

app.get('/api/central/system-admins', async (req, res) => {
  try {
    const data = await withCentralDb(async (client) => {
      const result = await client.query(
        `select l.id,
                l.email,
                l.status,
                l.last_login_at as "lastLoginAt",
                c.username,
                c.display_name as "displayName",
                c.role
         from login l
         left join central_user c on c.login_id = l.id and c.is_deleted = false
         where l.company_code = 'ADMIN'
           and l.account_type = 'central_admin'
         order by l.created_at desc`,
      );
      return result.rows;
    });
    return res.json({ total: data.length, items: data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Query failed' });
  }
});

app.get('/api/central/tenant-admins', async (req, res) => {
  const companyCode = normalizeCompanyCode(req.query.companyCode || '');
  try {
    const data = await withCentralDb(async (client) => {
      const params = [];
      let where = `where account_type = 'tenant_admin'`;
      if (companyCode) {
        params.push(companyCode);
        where += ` and company_code = $${params.length}`;
      }
      const result = await client.query(
        `select id,
                email,
                status,
                company_code as "companyCode",
                account_type as "accountType",
                last_login_at as "lastLoginAt"
         from login
         ${where}
         order by created_at desc`,
        params,
      );
      return result.rows;
    });
    return res.json({ total: data.length, items: data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Query failed' });
  }
});

app.post('/api/central/system-admins', async (req, res) => {
  const payload = req.body || {};
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '');
  const username = String(payload.username || email.split('@')[0] || 'admin');
  const displayName = String(payload.displayName || '').trim() || null;
  const requestedRole = String(payload.role || '').trim();
  const status = normalizeStatus(payload.status, 'active');

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  try {
    const data = await withCentralDb(async (client) => {
      await client.query('begin');
      try {
        const allowedRoles = await getCentralRoleEnumValues(client);
        const defaultRole = allowedRoles.includes('central_admin')
          ? 'central_admin'
          : (allowedRoles.includes('admin') ? 'admin' : allowedRoles[0]);
        const role = resolveCentralUserRole(requestedRole, allowedRoles, defaultRole);
        if (!role) {
          const err = new Error(`Unsupported role "${requestedRole}". Allowed: ${allowedRoles.join(', ')}`);
          err.statusCode = 400;
          throw err;
        }

        const loginRes = await client.query(
          `insert into login (company_code, account_type, email, password_hash, status)
           values ('ADMIN', 'central_admin', $1, crypt($2, gen_salt('bf')), $3)
           returning id, email, status, company_code as "companyCode", account_type as "accountType"`,
          [email, password, status],
        );

        const loginId = loginRes.rows[0].id;
        const centralRes = await client.query(
          `insert into central_user (login_id, username, email, display_name, role, status)
           values ($1, $2, $3, $4, $5, $6)
           returning id as "centralUserId", login_id as "loginId", username, email, display_name as "displayName", role, status`,
          [loginId, username, email, displayName, role, status],
        );

        await client.query('commit');
        return { login: loginRes.rows[0], centralUser: centralRes.rows[0] };
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    });
    return res.status(201).json(data);
  } catch (error) {
    const statusCode = Number(error.statusCode || 500);
    return res.status(statusCode).json({ message: error.message || 'Create failed' });
  }
});

app.post('/api/central/tenant-admins', async (req, res) => {
  const payload = req.body || {};
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '');
  const companyCode = normalizeCompanyCode(payload.companyCode);
  const status = normalizeStatus(payload.status, 'active');

  if (!email || !password || !companyCode) {
    return res.status(400).json({ message: 'email, password and companyCode are required' });
  }

  try {
    const data = await withCentralDb(async (client) => {
      const result = await client.query(
        `insert into login (company_code, account_type, email, password_hash, status)
         values ($1, 'tenant_admin', $2, crypt($3, gen_salt('bf')), $4)
         returning id, email, status, company_code as "companyCode", account_type as "accountType"`,
        [companyCode, email, password, status],
      );
      return result.rows[0];
    });
    return res.status(201).json({ login: data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Create failed' });
  }
});

app.put('/api/central/system-admins/:loginId', async (req, res) => {
  const loginId = req.params.loginId;
  const payload = req.body || {};
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '');
  const username = String(payload.username || '').trim();
  const displayName = String(payload.displayName || '').trim();
  const requestedRole = String(payload.role || '').trim();
  const status = normalizeStatus(payload.status || '', 'active');

  try {
    const data = await withCentralDb(async (client) => {
      await client.query('begin');
      try {
        const loginCurrentResult = await client.query(
          `select id, email, status
           from login
           where id = $1`,
          [loginId],
        );
        const loginCurrent = loginCurrentResult.rows[0];
        if (!loginCurrent) {
          const err = new Error(`login ${loginId} not found`);
          err.statusCode = 404;
          throw err;
        }

        let resolvedRole = '';
        let allowedRoles = null;
        if (requestedRole) {
          allowedRoles = await getCentralRoleEnumValues(client);
          resolvedRole = resolveCentralUserRole(requestedRole, allowedRoles, '');
          if (!resolvedRole) {
            const err = new Error(`Unsupported role "${requestedRole}". Allowed: ${allowedRoles.join(', ')}`);
            err.statusCode = 400;
            throw err;
          }
        }

        const updates = [];
        const values = [];

        if (email) {
          values.push(email);
          updates.push(`email = $${values.length}`);
        }
        if (status) {
          values.push(status);
          updates.push(`status = $${values.length}`);
        }
        if (password) {
          values.push(password);
          updates.push(`password_hash = crypt($${values.length}, gen_salt('bf'))`);
        }
        if (updates.length) {
          values.push(loginId);
          await client.query(`update login set ${updates.join(', ')} where id = $${values.length}`, values);
        }

        const centralUpdates = [];
        const centralValues = [];
        if (username) {
          centralValues.push(username);
          centralUpdates.push(`username = $${centralValues.length}`);
        }
        if (displayName) {
          centralValues.push(displayName);
          centralUpdates.push(`display_name = $${centralValues.length}`);
        }
        if (resolvedRole) {
          centralValues.push(resolvedRole);
          centralUpdates.push(`role = $${centralValues.length}`);
        }
        if (status) {
          centralValues.push(status);
          centralUpdates.push(`status = $${centralValues.length}`);
        }
        if (email) {
          centralValues.push(email);
          centralUpdates.push(`email = $${centralValues.length}`);
        }
        if (centralUpdates.length) {
          const centralExistsResult = await client.query(
            `select id
             from central_user
             where login_id = $1
               and is_deleted = false
             limit 1`,
            [loginId],
          );
          const centralExists = !!centralExistsResult.rows[0];

          if (centralExists) {
            centralValues.push(loginId);
            await client.query(
              `update central_user set ${centralUpdates.join(', ')}, updated_at = now() where login_id = $${centralValues.length}`,
              centralValues,
            );
          } else {
            if (!allowedRoles) {
              allowedRoles = await getCentralRoleEnumValues(client);
            }
            const defaultRole = allowedRoles.includes('central_admin')
              ? 'central_admin'
              : (allowedRoles.includes('admin') ? 'admin' : allowedRoles[0]);
            const insertRole = resolvedRole || resolveCentralUserRole('', allowedRoles, defaultRole);
            if (!insertRole) {
              const err = new Error(`Unable to resolve role for login ${loginId}`);
              err.statusCode = 400;
              throw err;
            }

            const insertEmail = email || String(loginCurrent.email || '').trim();
            const insertUsername = username || insertEmail.split('@')[0] || `admin_${String(loginId).slice(-8)}`;
            const insertDisplayName = displayName || null;
            const insertStatus = status || normalizeStatus(loginCurrent.status, 'active');
            await client.query(
              `insert into central_user (login_id, username, email, display_name, role, status)
               values ($1, $2, $3, $4, $5, $6)`,
              [loginId, insertUsername, insertEmail, insertDisplayName, insertRole, insertStatus],
            );
          }
        }

        const result = await client.query(
          `select l.id,
                  l.email,
                  l.status,
                  c.username,
                  c.display_name as "displayName",
                  c.role
           from login l
           left join central_user c on c.login_id = l.id
           where l.id = $1`,
          [loginId],
        );
        await client.query('commit');
        return result.rows[0];
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    });

    return res.json({ item: data });
  } catch (error) {
    const statusCode = Number(error.statusCode || 500);
    return res.status(statusCode).json({ message: error.message || 'Update failed' });
  }
});

app.put('/api/central/tenant-admins/:loginId', async (req, res) => {
  const loginId = req.params.loginId;
  const payload = req.body || {};
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '');
  const status = normalizeStatus(payload.status || '', 'active');
  const companyCode = normalizeCompanyCode(payload.companyCode || '');

  try {
    const data = await withCentralDb(async (client) => {
      const updates = [];
      const values = [];

      if (email) {
        values.push(email);
        updates.push(`email = $${values.length}`);
      }
      if (status) {
        values.push(status);
        updates.push(`status = $${values.length}`);
      }
      if (companyCode) {
        values.push(companyCode);
        updates.push(`company_code = $${values.length}`);
      }
      if (password) {
        values.push(password);
        updates.push(`password_hash = crypt($${values.length}, gen_salt('bf'))`);
      }
      if (updates.length) {
        values.push(loginId);
        await client.query(`update login set ${updates.join(', ')} where id = $${values.length}`, values);
      }

      const result = await client.query(
        `select id,
                email,
                status,
                company_code as "companyCode",
                account_type as "accountType"
         from login
         where id = $1`,
        [loginId],
      );
      return result.rows[0];
    });
    return res.json({ item: data });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Update failed' });
  }
});

app.delete('/api/central/system-admins/:loginId', async (req, res) => {
  const loginId = req.params.loginId;
  try {
    await withCentralDb(async (client) => {
      await client.query('begin');
      try {
        await client.query(`update login set status = 'inactive' where id = $1`, [loginId]);
        await client.query(
          `update central_user
           set status = 'inactive', is_deleted = true, deleted_at = now(), updated_at = now()
           where login_id = $1`,
          [loginId],
        );
        await client.query('commit');
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    });
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Delete failed' });
  }
});

app.delete('/api/central/tenant-admins/:loginId', async (req, res) => {
  const loginId = req.params.loginId;
  try {
    await withCentralDb(async (client) => {
      await client.query(`update login set status = 'inactive' where id = $1`, [loginId]);
    });
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Delete failed' });
  }
});

app.listen(PORT, () => {
  console.log(`[l1-central-backend] listening on ${PORT}`);
});
