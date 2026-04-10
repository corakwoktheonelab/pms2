const crypto = require('crypto');
const { resolveTenantPool } = require('./db-router');

function newId(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

function checksum(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value || {})).digest('hex');
}

function stableStringify(value) {
  return JSON.stringify(value === undefined ? null : value);
}

function buildFieldChanges(beforePayload, afterPayload) {
  const before = beforePayload && typeof beforePayload === 'object' ? beforePayload : {};
  const after = afterPayload && typeof afterPayload === 'object' ? afterPayload : {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changes = [];

  for (const key of keys) {
    const prev = before[key];
    const next = after[key];
    if (stableStringify(prev) === stableStringify(next)) {
      continue;
    }
    changes.push({
      field: key,
      before: prev === undefined ? null : prev,
      after: next === undefined ? null : next,
    });
  }

  return changes;
}

function actorFromAuth(auth) {
  return String(auth?.email || auth?.sub || 'unknown');
}

function normalizeDocCode(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) throw new Error('docCode is required');
  const normalized = raw.replace(/[^a-z0-9._-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!normalized) throw new Error('docCode is invalid');
  return normalized;
}

const DEFAULT_WORKSPACE_ID = 'cpw_consultancy_default';

const STATUS_NOT_STARTED = 'Not Started';
const STATUS_IN_PROGRESS = 'In Progress';
const STATUS_COMPLETED = 'Completed';
const KNOWN_STATUSES = new Set([STATUS_NOT_STARTED, STATUS_IN_PROGRESS, STATUS_COMPLETED]);

const DELIVERABLE_BLUEPRINT = [
  { id: 'P0-D1', name: 'Project Charter', phase: 'P0', week: 'W1' },
  { id: 'P0-D2', name: 'RACI Matrix', phase: 'P0', week: 'W1' },
  { id: 'P0-D3', name: 'Product Applicability Report', phase: 'P0', week: 'W1' },
  { id: 'P0-D4', name: 'Timeline Confirmation', phase: 'P0', week: 'W1' },
  { id: 'P1-D1', name: 'Gap Analysis Report', phase: 'P1', week: 'W2' },
  { id: 'P1-D2', name: 'Improvement Recommendations', phase: 'P1', week: 'W2' },
  { id: 'P1-D3', name: 'Maturity Scorecard', phase: 'P1', week: 'W2' },
  { id: 'P2-D1', name: 'PSIRT Operating Procedure', phase: 'P2', week: 'W3-W6' },
  { id: 'P2-D2', name: 'Vulnerability Triage SOP', phase: 'P2', week: 'W3-W6' },
  { id: 'P2-D3', name: 'CVD Policy', phase: 'P2', week: 'W3-W6' },
  { id: 'P2-D4', name: 'Art.14 Notification Templates', phase: 'P2', week: 'W3-W6' },
  { id: 'P2-D5', name: 'Supplier Security Assessment', phase: 'P2', week: 'W3-W6' },
  { id: 'P3-D1', name: 'Secure SDLC', phase: 'P3', week: 'W7-W12' },
  { id: 'P3-D2', name: 'Risk Assessment Methodology', phase: 'P3', week: 'W7-W12' },
  { id: 'P3-D3', name: 'Product Risk Register', phase: 'P3', week: 'W7-W12' },
  { id: 'P3-D4', name: 'SBOM/HBOM Procedure', phase: 'P3', week: 'W7-W12' },
  { id: 'P3-D5', name: 'Release Security Signoff', phase: 'P3', week: 'W7-W12' },
  { id: 'P3-D6', name: 'CRA Compliance Checklist', phase: 'P3', week: 'W7-W12' },
  { id: 'P4-D1', name: 'Training Materials', phase: 'P4', week: 'W13' },
  { id: 'P4-D2', name: 'Attendance Records', phase: 'P4', week: 'W13' },
  { id: 'P4-D3', name: 'Drill Verification', phase: 'P4', week: 'W13' },
  { id: 'P4-D4', name: 'Compliance Confirmation', phase: 'P4', week: 'W13' },
];

const PROJECT_PROFILE_ID = 'default';
const DEFAULT_PROJECT_NAME = 'Consultancy CRA Program';
const DEFAULT_TIMEZONE = 'Asia/Hong_Kong';

function weekEndNumber(weekLabel) {
  const text = String(weekLabel || '').trim().toUpperCase();
  const nums = text.match(/\d+/g);
  if (!nums || !nums.length) return null;
  return Number(nums[nums.length - 1] || 0) || null;
}

function estimateCompletionDateFromWeek(weekLabel, projectStartDate) {
  if (!projectStartDate) return null;

  const start = new Date(projectStartDate);
  if (Number.isNaN(start.getTime())) return null;

  const endWeekNo = weekEndNumber(weekLabel);
  if (!endWeekNo) return null;

  const end = new Date(start);
  end.setDate(end.getDate() + (endWeekNo * 7) - 1);
  return end.toISOString().slice(0, 10);
}

function normalizeDateInput(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new Error('Date must use YYYY-MM-DD format');
  }
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) {
    throw new Error('Invalid date value');
  }
  return raw;
}

function toDateString(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  const raw = String(value).trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

function extractDeliverableStatuses(payload) {
  const p = payload && typeof payload === 'object' ? payload : {};
  const keyed = [];

  for (const [key, value] of Object.entries(p)) {
    const v = value && typeof value === 'object' ? value.v : null;
    if (!KNOWN_STATUSES.has(v)) continue;
    const m = String(key).match(/^select:(\d+)$/);
    if (!m) continue;
    keyed.push({ idx: Number(m[1]), status: v });
  }

  keyed.sort((a, b) => a.idx - b.idx);
  const statuses = keyed.slice(-DELIVERABLE_BLUEPRINT.length).map((x) => x.status);

  if (statuses.length !== DELIVERABLE_BLUEPRINT.length) {
    return DELIVERABLE_BLUEPRINT.map(() => STATUS_NOT_STARTED);
  }

  return statuses;
}

function summarizeProgress(deliverables) {
  const total = deliverables.length;
  const completed = deliverables.filter((x) => x.status === STATUS_COMPLETED).length;
  const inProgress = deliverables.filter((x) => x.status === STATUS_IN_PROGRESS).length;
  const notStarted = deliverables.filter((x) => x.status === STATUS_NOT_STARTED).length;
  const completionPercent = total ? Math.round((completed / total) * 100) : 0;

  return { total, completed, inProgress, notStarted, completionPercent };
}

function summarizeByPhase(deliverables) {
  const phaseMap = new Map();
  for (const item of deliverables) {
    const key = item.phase;
    if (!phaseMap.has(key)) {
      phaseMap.set(key, []);
    }
    phaseMap.get(key).push(item);
  }

  return Array.from(phaseMap.entries()).map(([phase, items]) => ({
    phase,
    ...summarizeProgress(items),
  }));
}

async function ensureDefaultWorkspace(pool, actor) {
  await pool.query(
    `INSERT INTO cp_workspace (id, workspace_name, status, created_by, updated_by)
     VALUES ($1, 'Consultancy Portal Workspace', 'active', $2, $2)
     ON CONFLICT (id) DO NOTHING`,
    [DEFAULT_WORKSPACE_ID, actor]
  );
  return DEFAULT_WORKSPACE_ID;
}

async function ensurePlanningSeed(pool, actor) {
  await pool.query(
    `INSERT INTO cp_project_profile (
      id, project_name, timezone, updated_by
    ) VALUES ($1, $2, $3, $4)
    ON CONFLICT (id) DO NOTHING`,
    [PROJECT_PROFILE_ID, DEFAULT_PROJECT_NAME, DEFAULT_TIMEZONE, actor || 'system']
  );

  for (const item of DELIVERABLE_BLUEPRINT) {
    await pool.query(
      `INSERT INTO cp_deliverable_plan (
        deliverable_code, planned_week, updated_by
      ) VALUES ($1, $2, $3)
      ON CONFLICT (deliverable_code) DO NOTHING`,
      [item.id, item.week, actor || 'system']
    );
  }
}

async function listWorkspaces(companyCode) {
  const pool = await resolveTenantPool(companyCode);
  const result = await pool.query(
    `SELECT id, workspace_name, status, created_by, updated_by, created_at, updated_at
     FROM cp_workspace
     ORDER BY created_at DESC`
  );
  return result.rows;
}

async function createWorkspace(companyCode, auth, input) {
  const pool = await resolveTenantPool(companyCode);
  const id = newId('cpw');
  const actor = actorFromAuth(auth);
  const name = String(input?.workspaceName || '').trim();
  if (!name) throw new Error('workspaceName is required');

  const result = await pool.query(
    `INSERT INTO cp_workspace (id, workspace_name, status, created_by, updated_by)
     VALUES ($1, $2, 'active', $3, $3)
     RETURNING id, workspace_name, status, created_by, updated_by, created_at, updated_at`,
    [id, name, actor]
  );

  return result.rows[0];
}

async function updateWorkspace(companyCode, auth, workspaceId, input) {
  const pool = await resolveTenantPool(companyCode);
  const actor = actorFromAuth(auth);

  const fields = [];
  const values = [];
  let idx = 1;

  if (typeof input?.workspaceName === 'string' && input.workspaceName.trim()) {
    fields.push(`workspace_name = $${idx++}`);
    values.push(input.workspaceName.trim());
  }

  if (typeof input?.status === 'string' && input.status.trim()) {
    fields.push(`status = $${idx++}`);
    values.push(input.status.trim());
  }

  if (!fields.length) {
    throw new Error('No updatable fields provided');
  }

  fields.push(`updated_by = $${idx++}`);
  values.push(actor);
  fields.push(`updated_at = now()`);

  values.push(workspaceId);

  const result = await pool.query(
    `UPDATE cp_workspace
     SET ${fields.join(', ')}
     WHERE id = $${idx}
     RETURNING id, workspace_name, status, created_by, updated_by, created_at, updated_at`,
    values
  );

  if (!result.rows[0]) {
    throw new Error('Workspace not found');
  }

  return result.rows[0];
}

async function listDocumentsByWorkspace(companyCode, workspaceId) {
  const pool = await resolveTenantPool(companyCode);
  const result = await pool.query(
    `SELECT id, workspace_id, doc_code, doc_title, current_version_no, published_version_no, is_archived, updated_at
     FROM cp_document
     WHERE workspace_id = $1
     ORDER BY doc_code ASC`,
    [workspaceId]
  );
  return result.rows;
}

async function getDocument(companyCode, documentId) {
  const pool = await resolveTenantPool(companyCode);

  const docResult = await pool.query(
    `SELECT id, workspace_id, doc_code, doc_title, current_version_no, published_version_no, is_archived, created_at, updated_at
     FROM cp_document
     WHERE id = $1`,
    [documentId]
  );

  const doc = docResult.rows[0];
  if (!doc) throw new Error('Document not found');

  const versionResult = await pool.query(
    `SELECT version_no, schema_version, payload, checksum, created_by, created_at
     FROM cp_document_version
     WHERE document_id = $1 AND version_no = $2
     LIMIT 1`,
    [documentId, doc.current_version_no]
  );

  return {
    ...doc,
    currentVersion: versionResult.rows[0] || null,
  };
}

async function putDocumentContent(companyCode, auth, documentId, input) {
  const pool = await resolveTenantPool(companyCode);
  const actor = actorFromAuth(auth);

  const payload = input?.payload && typeof input.payload === 'object' ? input.payload : {};
  const schemaVersion = Number(input?.schemaVersion || 1);
  const docTitle = String(input?.docTitle || '').trim();
  const docCode = String(input?.docCode || '').trim();
  const workspaceId = String(input?.workspaceId || '').trim();

  return pool.query('BEGIN').then(async () => {
    try {
      let docResult = await pool.query(
        `SELECT id, workspace_id, doc_code, doc_title, current_version_no
         FROM cp_document
         WHERE id = $1
         FOR UPDATE`,
        [documentId]
      );

      let doc = docResult.rows[0];

      if (!doc) {
        if (!workspaceId || !docCode || !docTitle) {
          throw new Error('workspaceId, docCode, docTitle are required for new document');
        }

        await pool.query(
          `INSERT INTO cp_document (
            id, workspace_id, doc_code, doc_title, current_version_no, published_version_no,
            is_archived, created_by, updated_by
          ) VALUES ($1, $2, $3, $4, 0, 0, false, $5, $5)`,
          [documentId, workspaceId, docCode, docTitle, actor]
        );

        doc = {
          id: documentId,
          workspace_id: workspaceId,
          doc_code: docCode,
          doc_title: docTitle,
          current_version_no: 0,
        };
      }

      let previousPayload = {};
      if (Number(doc.current_version_no || 0) > 0) {
        const previousVersionResult = await pool.query(
          `SELECT payload
           FROM cp_document_version
           WHERE document_id = $1 AND version_no = $2
           LIMIT 1`,
          [documentId, doc.current_version_no]
        );
        previousPayload = previousVersionResult.rows[0]?.payload || {};
      }

      const nextVersion = Number(doc.current_version_no || 0) + 1;
      const digest = checksum(payload);
      const fieldChanges = buildFieldChanges(previousPayload, payload);

      await pool.query(
        `INSERT INTO cp_document_version (id, document_id, version_no, schema_version, payload, checksum, created_by)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
        [newId('cpv'), documentId, nextVersion, schemaVersion, JSON.stringify(payload), digest, actor]
      );

      await pool.query(
        `UPDATE cp_document
         SET current_version_no = $2,
             doc_title = COALESCE(NULLIF($3, ''), doc_title),
             updated_by = $4,
             updated_at = now()
         WHERE id = $1`,
        [documentId, nextVersion, docTitle, actor]
      );

      await pool.query(
        `INSERT INTO cp_audit_log (id, entity_type, entity_id, action, before_data, after_data, actor)
         VALUES ($1, 'document', $2, 'content_saved', $3::jsonb, $4::jsonb, $5)`,
        [
          newId('cpa'),
          documentId,
          JSON.stringify({
            versionNo: Number(doc.current_version_no || 0),
            docCode: doc.doc_code,
            docTitle: doc.doc_title,
            payload: previousPayload,
          }),
          JSON.stringify({
            versionNo: nextVersion,
            checksum: digest,
            docCode: doc.doc_code,
            docTitle: docTitle || doc.doc_title,
            payload,
            changedFieldCount: fieldChanges.length,
            changedFields: fieldChanges,
          }),
          actor,
        ]
      );

      await pool.query('COMMIT');
      return getDocument(companyCode, documentId);
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  });
}

async function publishDocument(companyCode, auth, documentId) {
  const pool = await resolveTenantPool(companyCode);
  const actor = actorFromAuth(auth);

  const result = await pool.query(
    `UPDATE cp_document
     SET published_version_no = current_version_no,
         updated_by = $2,
         updated_at = now()
     WHERE id = $1
     RETURNING id, current_version_no, published_version_no`,
    [documentId, actor]
  );

  const row = result.rows[0];
  if (!row) throw new Error('Document not found');

  await pool.query(
    `INSERT INTO cp_audit_log (id, entity_type, entity_id, action, after_data, actor)
     VALUES ($1, 'document', $2, 'published', $3::jsonb, $4)`,
    [newId('cpa'), documentId, JSON.stringify({ publishedVersionNo: row.published_version_no }), actor]
  );

  return row;
}

async function listDocumentVersions(companyCode, documentId) {
  const pool = await resolveTenantPool(companyCode);
  const result = await pool.query(
    `SELECT version_no, schema_version, checksum, created_by, created_at
     FROM cp_document_version
     WHERE document_id = $1
     ORDER BY version_no DESC`,
    [documentId]
  );
  return result.rows;
}

async function getPageState(companyCode, docCodeInput) {
  const pool = await resolveTenantPool(companyCode);
  const docCode = normalizeDocCode(docCodeInput);

  const docResult = await pool.query(
    `SELECT id, workspace_id, doc_code, doc_title, current_version_no, published_version_no, is_archived, created_at, updated_at
     FROM cp_document
     WHERE doc_code = $1
     ORDER BY updated_at DESC
     LIMIT 1`,
    [docCode]
  );

  const doc = docResult.rows[0];
  if (!doc) {
    return {
      documentId: null,
      docCode,
      currentVersionNo: 0,
      payload: {},
      updatedAt: null,
    };
  }

  const versionResult = await pool.query(
    `SELECT version_no, schema_version, payload, checksum, created_by, created_at
     FROM cp_document_version
     WHERE document_id = $1 AND version_no = $2
     LIMIT 1`,
    [doc.id, doc.current_version_no]
  );

  const version = versionResult.rows[0] || null;
  return {
    documentId: doc.id,
    docCode: doc.doc_code,
    docTitle: doc.doc_title,
    currentVersionNo: doc.current_version_no,
    publishedVersionNo: doc.published_version_no,
    payload: version?.payload || {},
    schemaVersion: version?.schema_version || 1,
    updatedAt: doc.updated_at,
  };
}

async function savePageState(companyCode, auth, docCodeInput, input) {
  const docCode = normalizeDocCode(docCodeInput);
  const actor = actorFromAuth(auth);
  const documentId = `cpd_${docCode.replace(/[^a-z0-9]/g, '_')}`;
  const workspaceId = DEFAULT_WORKSPACE_ID;

  const pool = await resolveTenantPool(companyCode);
  await ensureDefaultWorkspace(pool, actor);

  const docTitle = String(input?.docTitle || docCode).trim() || docCode;
  return putDocumentContent(companyCode, auth, documentId, {
    workspaceId,
    docCode,
    docTitle,
    schemaVersion: Number(input?.schemaVersion || 1),
    payload: input?.payload && typeof input.payload === 'object' ? input.payload : {},
  });
}

async function listAuditLogs(companyCode, input) {
  const pool = await resolveTenantPool(companyCode);
  const page = Math.max(1, Number(input?.page || 1));
  const pageSize = Math.min(200, Math.max(1, Number(input?.pageSize || 50)));
  const docCode = normalizeDocCode(String(input?.docCode || '').trim() || 'index').replace(/^index$/, '');
  const actor = String(input?.actor || '').trim();
  const action = String(input?.action || '').trim();

  const where = [];
  const values = [];
  let idx = 1;

  if (docCode) {
    where.push(`(
      d.doc_code = $${idx}
      OR l.after_data->>'docCode' = $${idx}
      OR l.before_data->>'docCode' = $${idx}
    )`);
    values.push(docCode);
    idx += 1;
  }

  if (actor) {
    where.push(`l.actor ILIKE $${idx}`);
    values.push(`%${actor}%`);
    idx += 1;
  }

  if (action) {
    where.push(`l.action = $${idx}`);
    values.push(action);
    idx += 1;
  }

  const whereSql = where.length ? `AND ${where.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*)::bigint AS total
    FROM cp_audit_log l
    LEFT JOIN cp_document d ON d.id = l.entity_id AND l.entity_type = 'document'
    WHERE 1=1 ${whereSql}
  `;

  const dataSql = `
    SELECT
      l.id,
      l.entity_type,
      l.entity_id,
      l.action,
      l.before_data,
      l.after_data,
      l.actor,
      l.created_at,
      COALESCE(d.doc_code, l.after_data->>'docCode', l.before_data->>'docCode') AS doc_code,
      COALESCE(d.doc_title, l.after_data->>'docTitle', l.before_data->>'docTitle') AS doc_title
    FROM cp_audit_log l
    LEFT JOIN cp_document d ON d.id = l.entity_id AND l.entity_type = 'document'
    WHERE 1=1 ${whereSql}
    ORDER BY l.created_at DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `;

  const countResult = await pool.query(countSql, values);
  const total = Number(countResult.rows[0]?.total || 0);

  const dataValues = [...values, pageSize, (page - 1) * pageSize];
  const dataResult = await pool.query(dataSql, dataValues);

  return {
    page,
    pageSize,
    total,
    items: dataResult.rows,
  };
}

async function getProjectProfile(companyCode) {
  const pool = await resolveTenantPool(companyCode);
  await ensurePlanningSeed(pool, 'system');

  const result = await pool.query(
    `SELECT id, project_name, project_start_date, planned_end_date, timezone, updated_by, created_at, updated_at
     FROM cp_project_profile
     WHERE id = $1
     LIMIT 1`,
    [PROJECT_PROFILE_ID]
  );

  return result.rows[0] || null;
}

async function updateProjectProfile(companyCode, auth, input) {
  const pool = await resolveTenantPool(companyCode);
  const actor = actorFromAuth(auth);
  await ensurePlanningSeed(pool, actor);

  const projectName = String(input?.projectName || '').trim() || DEFAULT_PROJECT_NAME;
  const timezone = String(input?.timezone || '').trim() || DEFAULT_TIMEZONE;
  const projectStartDate = normalizeDateInput(input?.projectStartDate);
  const plannedEndDate = normalizeDateInput(input?.plannedEndDate);

  const result = await pool.query(
    `UPDATE cp_project_profile
     SET project_name = $2,
         project_start_date = $3,
         planned_end_date = $4,
         timezone = $5,
         updated_by = $6,
         updated_at = now()
     WHERE id = $1
     RETURNING id, project_name, project_start_date, planned_end_date, timezone, updated_by, created_at, updated_at`,
    [PROJECT_PROFILE_ID, projectName, projectStartDate, plannedEndDate, timezone, actor]
  );

  return result.rows[0] || null;
}

async function listDeliverablePlans(companyCode) {
  const pool = await resolveTenantPool(companyCode);
  await ensurePlanningSeed(pool, 'system');

  const result = await pool.query(
    `SELECT deliverable_code, planned_week, planned_due_date, owner_display, notes, updated_by, created_at, updated_at
     FROM cp_deliverable_plan
     ORDER BY deliverable_code ASC`
  );

  return result.rows;
}

async function updateDeliverablePlans(companyCode, auth, itemsInput) {
  const pool = await resolveTenantPool(companyCode);
  const actor = actorFromAuth(auth);
  await ensurePlanningSeed(pool, actor);

  const items = Array.isArray(itemsInput) ? itemsInput : [];
  if (!items.length) {
    throw new Error('items is required');
  }

  await pool.query('BEGIN');
  try {
    for (const row of items) {
      const code = String(row?.deliverableCode || '').trim().toUpperCase();
      if (!code) continue;
      const plannedWeek = String(row?.plannedWeek || '').trim() || null;
      const plannedDueDate = normalizeDateInput(row?.plannedDueDate);
      const ownerDisplay = String(row?.ownerDisplay || '').trim() || null;
      const notes = String(row?.notes || '').trim() || null;

      await pool.query(
        `INSERT INTO cp_deliverable_plan (
          deliverable_code, planned_week, planned_due_date, owner_display, notes, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (deliverable_code)
        DO UPDATE SET
          planned_week = EXCLUDED.planned_week,
          planned_due_date = EXCLUDED.planned_due_date,
          owner_display = EXCLUDED.owner_display,
          notes = EXCLUDED.notes,
          updated_by = EXCLUDED.updated_by,
          updated_at = now()`,
        [code, plannedWeek, plannedDueDate, ownerDisplay, notes, actor]
      );
    }

    await pool.query('COMMIT');
  } catch (error) {
    await pool.query('ROLLBACK');
    throw error;
  }

  return listDeliverablePlans(companyCode);
}

async function getClientProgressView(companyCode) {
  const page = await getPageState(companyCode, 'index');
  const statuses = extractDeliverableStatuses(page?.payload || {});
  const profile = await getProjectProfile(companyCode);
  const plans = await listDeliverablePlans(companyCode);
  const planMap = new Map(plans.map((p) => [String(p.deliverable_code || '').toUpperCase(), p]));

  const profileStartDate = profile?.project_start_date
    ? toDateString(profile.project_start_date)
    : (String(process.env.CONSULTANCY_PROJECT_START_DATE || '').trim() || null);

  const deliverables = DELIVERABLE_BLUEPRINT.map((base, idx) => {
    const plan = planMap.get(base.id.toUpperCase()) || {};
    const plannedWeek = String(plan.planned_week || base.week || '').trim();
    const plannedDueDate = toDateString(plan.planned_due_date);

    return {
      ...base,
      status: statuses[idx] || STATUS_NOT_STARTED,
      week: plannedWeek || base.week,
      plannedDueDate,
      estimatedCompletionDate: plannedDueDate || estimateCompletionDateFromWeek(plannedWeek || base.week, profileStartDate),
      ownerDisplay: plan.owner_display || null,
      notes: plan.notes || null,
    };
  });

  return {
    asOf: new Date().toISOString(),
    sourceUpdatedAt: page?.updatedAt || null,
    overall: summarizeProgress(deliverables),
    byPhase: summarizeByPhase(deliverables),
    deliverables,
    etaBasis: {
      projectStartDate: profileStartDate,
      plannedEndDate: toDateString(profile?.planned_end_date),
      timezone: profile?.timezone || DEFAULT_TIMEZONE,
      note: 'Estimated completion prefers deliverable planned_due_date, otherwise derives from planned_week and project_start_date.',
    },
  };
}

module.exports = {
  listWorkspaces,
  createWorkspace,
  updateWorkspace,
  listDocumentsByWorkspace,
  getDocument,
  putDocumentContent,
  publishDocument,
  listDocumentVersions,
  getPageState,
  savePageState,
  listAuditLogs,
  getProjectProfile,
  updateProjectProfile,
  listDeliverablePlans,
  updateDeliverablePlans,
  getClientProgressView,
};
