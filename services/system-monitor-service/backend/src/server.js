/*
    server.js
    system-monitor-service/backend/ 
    System Monitor Backend Service - Express server providing APIs for system topology and activity logs, with JWT auth and dynamic tenant DB discovery
*/
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
const net = require('net');
const swaggerUi = require('swagger-ui-express');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { Client } = require('pg');
const { RabbitMqConsumer, buildRabbitMqUrl } = require('./mq/rabbitmq');

const app = express();
const PORT = Number(process.env.PORT || 31003);
const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_strong_secret';
const LOGIN_HISTORY_URL = process.env.LOGIN_HISTORY_URL || 'http://10.14.1.21:39999/api/services/login-history?page=1&limit=50';
const MONITOR_PROFILE = String(process.env.MONITOR_PROFILE || 'development').toLowerCase();
const VM_STORAGE_TARGETS = String(process.env.VM_STORAGE_TARGETS || '').trim();
const VM_STORAGE_LOCAL_PATH = String(process.env.VM_STORAGE_LOCAL_PATH || '/').trim() || '/';
const VM_STORAGE_CRITICAL_FREE_PERCENT = Number(process.env.VM_STORAGE_CRITICAL_FREE_PERCENT || 10);
const VM_STORAGE_SSH_USER = String(process.env.VM_STORAGE_SSH_USER || '').trim();
const VM_STORAGE_SSH_KEY_PATH = String(process.env.VM_STORAGE_SSH_KEY_PATH || '').trim();
const VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC = Number(process.env.VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC || 4);
const VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING = String(process.env.VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING || 'false').toLowerCase() === 'true';
const VM_STORAGE_ALERT_COOLDOWN_MINUTES = Number(process.env.VM_STORAGE_ALERT_COOLDOWN_MINUTES || 30);
const RABBITMQ_ENABLED = String(process.env.RABBITMQ_ENABLED || 'false').toLowerCase() === 'true';
const RABBITMQ_AUDIT_EXCHANGE = String(process.env.RABBITMQ_AUDIT_EXCHANGE || 'lims.topic').trim() || 'lims.topic';
const RABBITMQ_AUDIT_EXCHANGE_TYPE = String(process.env.RABBITMQ_AUDIT_EXCHANGE_TYPE || 'topic').trim() || 'topic';
const RABBITMQ_AUDIT_LOGIN_QUEUE = String(process.env.RABBITMQ_AUDIT_LOGIN_QUEUE || 'q.audit.login').trim() || 'q.audit.login';
const RABBITMQ_AUDIT_LOGIN_ROUTING_KEY = String(process.env.RABBITMQ_AUDIT_LOGIN_ROUTING_KEY || 'auth.login.*').trim() || 'auth.login.*';
const RABBITMQ_AUDIT_LOGIN_DLQ = String(process.env.RABBITMQ_AUDIT_LOGIN_DLQ || 'q.audit.login.dlq').trim() || 'q.audit.login.dlq';
const RABBITMQ_AUDIT_LOGIN_DLQ_ROUTING_KEY = String(process.env.RABBITMQ_AUDIT_LOGIN_DLQ_ROUTING_KEY || 'auth.login.dlq').trim() || 'auth.login.dlq';
const RABBITMQ_MAX_RETRIES = Number(process.env.RABBITMQ_MAX_RETRIES || 3);
const RABBITMQ_PREFETCH = Number(process.env.RABBITMQ_PREFETCH || 10);
const RABBITMQ_RECONNECT_MS = Number(process.env.RABBITMQ_RECONNECT_MS || 5000);
const CENTRAL_AUDIT_CREATED_BY = 'system-monitor-backend';
const MQ_CONSUMER_SERVICE = String(process.env.RABBITMQ_AUDIT_LOGIN_CONSUMER_SERVICE || 'system-monitor-service').trim() || 'system-monitor-service';
const MQ_CONSUMER_INSTANCE = String(process.env.HOSTNAME || '').trim() || `system-monitor-backend-${process.pid}`;
const execFileAsync = promisify(execFile);

function readRequiredEnv(name) {
  const value = String(process.env[name] || '').trim();
  if (!value) {
    throw new Error(`${name} is required. Set it via .env.local or .env.uat.`);
  }
  return value;
}

function readDatabaseNameFromUrl(connectionString) {
  try {
    const parsed = new URL(connectionString);
    return parsed.pathname.replace(/^\/+/, '') || 'postgres';
  } catch {
    return 'central_database';
  }
}

const CENTRAL_DATABASE_URL = readRequiredEnv('CENTRAL_DATABASE_URL');
const CENTRAL_DATABASE_NAME = readDatabaseNameFromUrl(CENTRAL_DATABASE_URL);

app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: true,
  credentials: true,
}));

function buildSwaggerDocument() {
  const routingNodeExample = {
    id: 'login-backend',
    layer: 'backend',
    group: 'auth',
    label: 'Login Service Backend',
    type: 'http',
    endpoint: 'http://localhost:39999/health',
  };

  const routingEdgeExample = {
    id: 'edge-001',
    source: 'login-backend',
    target: 'tenant-management-backend',
    kind: 'flow',
    lineStyle: 'solid',
  };

  return {
    openapi: '3.0.3',
    info: {
      title: '系統監控服務 API',
      version: '1.0',
      description: '提供系統拓樸、路由、VM 儲存、警示、登入紀錄與活動紀錄等監控 API。',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
      },
    ],
    tags: [
      { name: '系統' },
      { name: '監控路由' },
      { name: '監控拓樸' },
      { name: '監控儲存' },
      { name: '監控稽核' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        RoutingNode: {
          type: 'object',
          properties: {
            id: { type: 'string', example: routingNodeExample.id },
            layer: { type: 'string', example: routingNodeExample.layer },
            group: { type: 'string', example: routingNodeExample.group },
            label: { type: 'string', example: routingNodeExample.label },
            type: { type: 'string', example: routingNodeExample.type },
            endpoint: { type: 'string', example: routingNodeExample.endpoint },
          },
        },
        RoutingEdge: {
          type: 'object',
          properties: {
            id: { type: 'string', example: routingEdgeExample.id },
            source: { type: 'string', example: routingEdgeExample.source },
            target: { type: 'string', example: routingEdgeExample.target },
            kind: { type: 'string', example: routingEdgeExample.kind },
            lineStyle: { type: 'string', example: routingEdgeExample.lineStyle },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['系統'],
          summary: '取得 system-monitor-backend 健康狀態',
          responses: {
            200: {
              description: '已回傳服務健康狀態',
              content: {
                'application/json': {
                  example: {
                    status: 'ok',
                    service: 'system-monitor-backend',
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/routing': {
        get: {
          tags: ['監控路由'],
          summary: '取得指定設定檔的路由節點與連線',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'query', schema: { type: 'string' }, example: 'development' },
            { name: 'hostname', in: 'query', schema: { type: 'string' }, example: 'localhost' },
          ],
          responses: {
            200: {
              description: '已回傳路由圖資料',
              content: {
                'application/json': {
                  example: {
                    profile: 'development',
                    source: CENTRAL_DATABASE_NAME,
                    nodes: [routingNodeExample],
                    edges: [routingEdgeExample],
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/vm-storage-targets': {
        get: {
          tags: ['監控儲存'],
          summary: '取得 VM 儲存監控目標',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'query', schema: { type: 'string' }, example: 'development' },
            { name: 'hostname', in: 'query', schema: { type: 'string' }, example: 'localhost' },
          ],
          responses: {
            200: {
              description: '已回傳 VM 儲存監控目標',
              content: {
                'application/json': {
                  example: {
                    profile: 'development',
                    source: CENTRAL_DATABASE_NAME,
                    targets: [
                      {
                        id: 'dev-vm',
                        label: '開發環境 VM',
                        mode: 'local',
                        host: 'localhost',
                        path: '/',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/routing/sync': {
        post: {
          tags: ['監控路由'],
          summary: '同步路由設定檔的節點與連線',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                example: {
                  profile: 'development',
                  prune: true,
                  nodes: [routingNodeExample],
                  edges: [routingEdgeExample],
                },
              },
            },
          },
          responses: {
            200: {
              description: '路由設定檔已同步',
              content: {
                'application/json': {
                  example: {
                    ok: true,
                    profile: 'development',
                    nodes: 1,
                    edges: 1,
                    prune: true,
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/routing/{profile}/nodes/{nodeId}': {
        delete: {
          tags: ['監控路由'],
          summary: '刪除單一路由節點',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'path', required: true, schema: { type: 'string' }, example: 'development' },
            { name: 'nodeId', in: 'path', required: true, schema: { type: 'string' }, example: 'login-backend' },
          ],
          responses: {
            200: {
              description: '路由節點已刪除',
              content: {
                'application/json': {
                  example: { ok: true, profile: 'development', nodeId: 'login-backend', deleted: true },
                },
              },
            },
          },
        },
      },
      '/api/monitor/routing/{profile}/edges/{edgeId}': {
        delete: {
          tags: ['監控路由'],
          summary: '刪除單一路由連線',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'path', required: true, schema: { type: 'string' }, example: 'development' },
            { name: 'edgeId', in: 'path', required: true, schema: { type: 'string' }, example: 'edge-001' },
          ],
          responses: {
            200: {
              description: '路由連線已刪除',
              content: {
                'application/json': {
                  example: { ok: true, profile: 'development', edgeId: 'edge-001', deleted: true },
                },
              },
            },
          },
        },
      },
      '/api/monitor/topology': {
        get: {
          tags: ['監控拓樸'],
          summary: '執行拓樸健康檢查',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'query', schema: { type: 'string' }, example: 'development' },
            { name: 'hostname', in: 'query', schema: { type: 'string' }, example: 'localhost' },
          ],
          responses: {
            200: {
              description: '已回傳拓樸健康檢查結果',
              content: {
                'application/json': {
                  example: {
                    checkedAt: '2026-03-26T10:00:00.000Z',
                    profile: 'development',
                    source: CENTRAL_DATABASE_NAME,
                    summary: { total: 1, healthy: 1, unhealthy: 0 },
                    nodes: [{ ...routingNodeExample, status: 'healthy', latencyMs: 12, message: 'HTTP 200 正常' }],
                    edges: [routingEdgeExample],
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/vm-storage': {
        get: {
          tags: ['監控儲存'],
          summary: '檢查 VM 儲存健康狀態',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'query', schema: { type: 'string' }, example: 'development' },
            { name: 'hostname', in: 'query', schema: { type: 'string' }, example: 'localhost' },
          ],
          responses: {
            200: {
              description: '已回傳 VM 儲存健康狀態',
              content: {
                'application/json': {
                  example: {
                    checkedAt: '2026-03-26T10:00:00.000Z',
                    profile: 'development',
                    source: CENTRAL_DATABASE_NAME,
                    thresholdRemainingPercent: 10,
                    summary: { total: 1, healthy: 1, critical: 0, unknown: 0 },
                    alerts: { persisted: true, logged: 0 },
                    vms: [
                      {
                        id: 'dev-vm',
                        label: '開發環境 VM',
                        host: 'localhost',
                        path: '/',
                        status: 'healthy',
                        message: '磁碟使用量正常',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/alerts': {
        get: {
          tags: ['監控稽核'],
          summary: '列出已保存的監控警示',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'profile', in: 'query', schema: { type: 'string' }, example: 'development' },
            { name: 'limit', in: 'query', schema: { type: 'integer' }, example: 50 },
          ],
          responses: {
            200: {
              description: '已回傳監控警示',
              content: {
                'application/json': {
                  example: {
                    profile: 'development',
                    count: 1,
                    data: [
                      {
                        id: 'alert-001',
                        severity: 'critical',
                        event_type: 'VM_STORAGE_LOW',
                        message: '剩餘空間低於門檻',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/login-logs': {
        get: {
          tags: ['監控稽核'],
          summary: '取得 login-service-backend 的登入紀錄',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: '已回傳登入紀錄',
              content: {
                'application/json': {
                  example: {
                    source: LOGIN_HISTORY_URL,
                    data: {
                      success: true,
                      data: [
                        {
                          id: 'login-history-001',
                          loginEmail: 'tenant.admin@gdc.example',
                          companyCode: 'GDC',
                          loginSuccess: true,
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/monitor/activity-logs': {
        get: {
          tags: ['監控稽核'],
          summary: '列出記憶體中的 system-monitor 活動紀錄',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: '已回傳活動紀錄',
              content: {
                'application/json': {
                  example: {
                    count: 1,
                    data: [
                      {
                        ts: '2026-03-26T10:00:00.000Z',
                        type: 'system',
                        message: '系統監控後端已啟動',
                        detail: { port: PORT },
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

const swaggerDocument = buildSwaggerDocument();
app.get('/api/docs-json', (req, res) => res.json(swaggerDocument));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, { explorer: true }));

const activityLogs = [];
const MAX_ACTIVITY = 1000;
let centralAuditColumnsCache = null;
const tenantIdCache = new Map();
const mqTableCache = new Map();

function addActivity(type, message, detail = null) {
  activityLogs.unshift({
    ts: new Date().toISOString(),
    type,
    message,
    detail,
  });
  if (activityLogs.length > MAX_ACTIVITY) activityLogs.length = MAX_ACTIVITY;
}

function unwrapRabbitMqEnvelope(message) {
  const envelope = message && typeof message === 'object' ? message : {};
  const payload = envelope.payload && typeof envelope.payload === 'object' ? envelope.payload : envelope;
  return { envelope, payload };
}

function normalizeAuthRoutingKey(routingKey, message) {
  const normalized = String(routingKey || '').trim();
  if (normalized) return normalized;

  const { payload } = unwrapRabbitMqEnvelope(message);
  const eventName = String(payload?.event || payload?.type || '').trim().toUpperCase();
  if (eventName === 'LOGIN_SUCCESS') return 'auth.login.success';
  if (eventName === 'LOGIN_FAILED') return 'auth.login.failed';
  return 'auth.login.unknown';
}

function extractAuthUserId(payload) {
  return String(payload?.user?.id || payload?.userId || '').trim() || null;
}

function extractAuthAccount(payload) {
  return String(payload?.user?.email || payload?.email || payload?.account || payload?.user || '').trim() || null;
}

function extractAuthCompanyCode(payload) {
  const companyCode = String(payload?.user?.companyCode || payload?.companyCode || payload?.company_code || '').trim();
  return companyCode ? companyCode.toUpperCase() : null;
}

function extractEventTimestamp(envelope, payload) {
  const candidates = [
    payload?.metadata?.timestamp,
    payload?.timestamp,
    envelope?.timestamp,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return new Date();
}

function mapAuditAction(payload, routingKey) {
  const normalizedRoutingKey = String(routingKey || '').trim().toLowerCase();
  const eventName = String(payload?.event || payload?.type || '').trim().toUpperCase();

  if (normalizedRoutingKey.endsWith('.success') || eventName === 'LOGIN_SUCCESS') return 'LOGIN_SUCCESS';
  if (normalizedRoutingKey.endsWith('.failed') || eventName === 'LOGIN_FAILED') return 'LOGIN_FAILED';
  return 'LOGIN_EVENT';
}

function summarizeAuditLoginEvent(message, routingKey = '') {
  const { payload } = unwrapRabbitMqEnvelope(message);
  const eventName = String(payload?.event || payload?.type || 'auth.login').trim() || 'auth.login';
  const account = extractAuthAccount(payload);
  const companyCode = extractAuthCompanyCode(payload);
  const status = String(payload?.status || payload?.result || payload?.reason || 'received').trim();
  const fragments = [`RabbitMQ event ${eventName}`];

  if (routingKey) fragments.push(`routingKey=${routingKey}`);
  if (status) fragments.push(`status=${status}`);
  if (companyCode) fragments.push(`company=${companyCode}`);
  if (account) fragments.push(`account=${account}`);

  return {
    eventName,
    message: fragments.join(' | '),
  };
}

async function loadCentralAuditColumns(client) {
  if (centralAuditColumnsCache) return centralAuditColumnsCache;

  const result = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'central_audit_logs'
  `);

  centralAuditColumnsCache = new Set(result.rows.map((row) => String(row.column_name || '').trim()));
  return centralAuditColumnsCache;
}

async function resolveTenantIdByCompanyCode(client, companyCode) {
  const normalized = String(companyCode || '').trim().toUpperCase();
  if (!normalized) return null;
  if (tenantIdCache.has(normalized)) return tenantIdCache.get(normalized);

  const result = await client.query(`
    SELECT id
    FROM tenant_registry
    WHERE upper(company_code) = upper($1)
      AND is_deleted = FALSE
    ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, id DESC
    LIMIT 1
  `, [normalized]);

  const tenantId = result.rows[0]?.id || null;
  tenantIdCache.set(normalized, tenantId);
  return tenantId;
}

function buildCentralAuditEntry(message, msg, routingKey) {
  const { envelope, payload } = unwrapRabbitMqEnvelope(message);
  const action = mapAuditAction(payload, routingKey);
  const companyCode = extractAuthCompanyCode(payload);
  const account = extractAuthAccount(payload);
  const userId = extractAuthUserId(payload);
  const performedAt = extractEventTimestamp(envelope, payload);
  const retryCount = Number(msg?.properties?.headers?.['x-retry-count'] || 0);
  const reason = String(payload?.reason || payload?.status || payload?.result || '').trim() || null;
  const summaryParts = [action];

  if (companyCode) summaryParts.push(`company=${companyCode}`);
  if (account) summaryParts.push(`account=${account}`);
  if (reason) summaryParts.push(`reason=${reason}`);

  return {
    companyCode,
    userId,
    action,
    entityType: 'auth_login',
    entityId: userId || account,
    workflowType: 'authentication',
    tableName: 'login',
    recordId: userId,
    summary: summaryParts.join(' | '),
    details: {
      envelope,
      payload,
      mq: {
        exchange: RABBITMQ_AUDIT_EXCHANGE,
        queue: RABBITMQ_AUDIT_LOGIN_QUEUE,
        routingKey,
        dlqQueue: RABBITMQ_AUDIT_LOGIN_DLQ,
        deliveryTag: msg?.fields?.deliveryTag ?? null,
        retryCount,
      },
    },
    createdBy: CENTRAL_AUDIT_CREATED_BY,
    performedBy: account,
    performedAt,
    ipAddress: payload?.context?.ipAddress || null,
    userAgent: payload?.context?.userAgent || null,
    sessionId: payload?.context?.sid || payload?.context?.sessionId || payload?.sessionId || null,
  };
}

async function writeCentralAuditLogCompatWithClient(client, input) {
  const columns = await loadCentralAuditColumns(client);
  if (!columns.size) return;

  const tenantId = await resolveTenantIdByCompanyCode(client, input.companyCode);
  const values = [];
  const insertColumns = [];
  const placeholders = [];

  const push = (column, value, cast = '') => {
    if (!columns.has(column)) return;
    values.push(value);
    insertColumns.push(column);
    placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
  };

  const metadata = {
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId || null,
    workflowType: input.workflowType,
    tableName: input.tableName,
    recordId: input.recordId || null,
    details: input.details || null,
  };

  push('tenant_id', tenantId);
  push('user_id', input.userId || null);
  push('action', input.action);
  push('entity_type', input.entityType);
  push('entity_id', input.entityId || null);
  push('workflow_type', input.workflowType || 'authentication');
  push('table_name', input.tableName || 'login');
  push('record_id', input.recordId || null);
  push('summary', input.summary || input.action);
  push('event_type', input.action);
  push('event_time', input.performedAt || new Date());
  push('metadata', JSON.stringify(metadata), 'jsonb');
  push('details', JSON.stringify(input.details || metadata), 'jsonb');
  push('description', input.summary || input.action);
  push('performed_by', input.performedBy || null);
  push('performed_at', input.performedAt || new Date());
  push('ip_address', input.ipAddress || null);
  push('user_agent', input.userAgent || null);
  push('session_id', input.sessionId || null);
  push('created_by', input.createdBy || CENTRAL_AUDIT_CREATED_BY);
  push('created_at', new Date());
  push('is_deleted', false);

  if (!insertColumns.length) return;

  await client.query(`
    INSERT INTO central_audit_logs (${insertColumns.join(', ')})
    VALUES (${placeholders.join(', ')})
  `, values);
}

async function writeCentralAuditLogCompat(input) {
  await withCentralDb(async (client) => {
    await writeCentralAuditLogCompatWithClient(client, input);
  });
}

function quoteIdentifier(value) {
  return `"${String(value || '').replace(/"/g, '""')}"`;
}

async function resolveMqTable(client, tableName) {
  if (mqTableCache.has(tableName)) return mqTableCache.get(tableName);

  const result = await client.query(`
    SELECT table_schema
    FROM information_schema.tables
    WHERE table_name = $1
      AND table_schema IN ('mq', 'public')
    ORDER BY CASE table_schema WHEN 'mq' THEN 0 ELSE 1 END
    LIMIT 1
  `, [tableName]);

  const schemaName = result.rows[0]?.table_schema || null;
  const qualified = schemaName ? `${quoteIdentifier(schemaName)}.${quoteIdentifier(tableName)}` : null;
  mqTableCache.set(tableName, qualified);
  return qualified;
}

async function resolveMqLedgerTables(client) {
  const [messageLog, inbox, deliveryAttempt, processedMessage] = await Promise.all([
    resolveMqTable(client, 'mq_message_log'),
    resolveMqTable(client, 'mq_inbox'),
    resolveMqTable(client, 'mq_delivery_attempt'),
    resolveMqTable(client, 'mq_processed_message'),
  ]);

  if (!messageLog || !inbox || !deliveryAttempt || !processedMessage) {
    return null;
  }

  return { messageLog, inbox, deliveryAttempt, processedMessage };
}

function extractMqRequestId(message, msg, routingKey) {
  const { envelope, payload } = unwrapRabbitMqEnvelope(message);
  const candidates = [
    payload?.requestId,
    payload?.request_id,
    envelope?.requestId,
    envelope?.request_id,
    msg?.properties?.messageId,
    msg?.properties?.headers?.['x-request-id'],
    msg?.properties?.correlationId,
    payload?.correlationId,
  ];

  for (const candidate of candidates) {
    const normalized = String(candidate || '').trim();
    if (normalized) return normalized;
  }

  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ routingKey, envelope, payload }))
    .digest('hex')
    .slice(0, 24);
  return `mq_recv_${hash}`;
}

function extractMqCorrelationId(message, msg, requestId) {
  const { envelope, payload } = unwrapRabbitMqEnvelope(message);
  const candidates = [
    payload?.correlationId,
    payload?.correlation_id,
    envelope?.correlationId,
    envelope?.correlation_id,
    msg?.properties?.correlationId,
    msg?.properties?.headers?.['x-correlation-id'],
    requestId,
  ];

  for (const candidate of candidates) {
    const normalized = String(candidate || '').trim();
    if (normalized) return normalized;
  }

  return requestId;
}

function extractMqSourceService(message, msg) {
  const { payload } = unwrapRabbitMqEnvelope(message);
  const candidates = [
    payload?.metadata?.service,
    msg?.properties?.headers?.['x-event-source'],
  ];

  for (const candidate of candidates) {
    const normalized = String(candidate || '').trim();
    if (normalized) return normalized;
  }

  return 'unknown';
}

function readMqRetryCount(msg) {
  const retryCount = Number(msg?.properties?.headers?.['x-retry-count'] || 0);
  return Number.isFinite(retryCount) && retryCount >= 0 ? retryCount : 0;
}

function buildMqEnvelopeHeaders(message, msg, routingKey) {
  const { envelope } = unwrapRabbitMqEnvelope(message);
  return {
    envelope: {
      timestamp: envelope?.timestamp || null,
      exchange: envelope?.exchange || null,
      routingKey: envelope?.routingKey || null,
      resolvedRoutingKey: routingKey,
    },
    amqp: {
      messageId: msg?.properties?.messageId || null,
      correlationId: msg?.properties?.correlationId || null,
      type: msg?.properties?.type || null,
      contentType: msg?.properties?.contentType || null,
      headers: msg?.properties?.headers || {},
      deliveryTag: msg?.fields?.deliveryTag ?? null,
      redelivered: Boolean(msg?.fields?.redelivered),
    },
  };
}

function buildMqConsumerResultHash(message, routingKey) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ routingKey, message }))
    .digest('hex');
}

async function ensureMqMessageLogRecord(client, tables, context) {
  const existing = await client.query(`
    SELECT id
    FROM ${tables.messageLog}
    WHERE request_id = $1
    LIMIT 1
  `, [context.requestId]);

  if (existing.rows[0]?.id) {
    await client.query(`
      UPDATE ${tables.messageLog}
      SET
        consumer_instance = $2,
        target_service = COALESCE(target_service, $3),
        process_status = CASE
          WHEN process_status IN ('pending', 'published', 'failed', 'dead_letter') THEN 'consumed'
          ELSE process_status
        END,
        first_consumed_at = COALESCE(first_consumed_at, $4),
        last_consumed_at = $4,
        updated_at = $4
      WHERE request_id = $1
    `, [
      context.requestId,
      MQ_CONSUMER_INSTANCE,
      MQ_CONSUMER_SERVICE,
      context.occurredAt,
    ]);

    return existing.rows[0].id;
  }

  const inserted = await client.query(`
    INSERT INTO ${tables.messageLog} (
      id,
      request_id,
      correlation_id,
      event_name,
      event_version,
      message_type,
      exchange_name,
      routing_key,
      queue_name,
      source_service,
      target_service,
      consumer_instance,
      tenant_id,
      tenant_code,
      user_id,
      business_object_id,
      request_payload,
      headers,
      publish_status,
      process_status,
      ack_status,
      first_consumed_at,
      last_consumed_at,
      created_by,
      updated_by,
      is_deleted
    )
    VALUES (
      gen_nano_id('mq_msg'),
      $1,
      $2,
      $3,
      '1',
      'event',
      $4,
      $5,
      $6,
      $7,
      $8,
      $9,
      $10,
      $11,
      $12,
      $13,
      $14::jsonb,
      $15::jsonb,
      'published',
      'consumed',
      'pending',
      $16,
      $16,
      $17,
      $17,
      FALSE
    )
    RETURNING id
  `, [
    context.requestId,
    context.correlationId,
    context.eventName,
    context.exchangeName,
    context.routingKey,
    context.queueName,
    context.sourceService,
    MQ_CONSUMER_SERVICE,
    MQ_CONSUMER_INSTANCE,
    context.tenantId,
    context.companyCode,
    context.userId,
    context.businessObjectId,
    JSON.stringify(context.requestPayload),
    JSON.stringify(context.headers),
    context.occurredAt,
    CENTRAL_AUDIT_CREATED_BY,
  ]);

  return inserted.rows[0]?.id || null;
}

async function upsertMqInboxOnReceive(client, tables, context) {
  const result = await client.query(`
    INSERT INTO ${tables.inbox} (
      id,
      consumer_service,
      consumer_instance,
      request_id,
      correlation_id,
      event_name,
      event_version,
      message_type,
      exchange_name,
      routing_key,
      queue_name,
      source_service,
      target_service,
      tenant_id,
      tenant_code,
      user_id,
      business_object_id,
      headers,
      request_payload,
      process_status,
      ack_status,
      retry_count,
      first_received_at,
      last_received_at,
      error_code,
      error_message,
      error_detail,
      last_error_at,
      completed_at,
      updated_by,
      is_deleted
    )
    VALUES (
      gen_nano_id('mq_inbox'),
      $1,
      $2,
      $3,
      $4,
      $5,
      '1',
      'event',
      $6,
      $7,
      $8,
      $9,
      $10,
      $11,
      $12,
      $13,
      $14,
      $15::jsonb,
      $16::jsonb,
      'processing',
      'pending',
      $17,
      $18,
      $18,
      NULL,
      NULL,
      NULL,
      NULL,
      NULL,
      $19,
      FALSE
    )
    ON CONFLICT (consumer_service, request_id)
    DO UPDATE SET
      consumer_instance = EXCLUDED.consumer_instance,
      correlation_id = EXCLUDED.correlation_id,
      event_name = EXCLUDED.event_name,
      exchange_name = EXCLUDED.exchange_name,
      routing_key = EXCLUDED.routing_key,
      queue_name = EXCLUDED.queue_name,
      source_service = EXCLUDED.source_service,
      target_service = EXCLUDED.target_service,
      tenant_id = EXCLUDED.tenant_id,
      tenant_code = EXCLUDED.tenant_code,
      user_id = EXCLUDED.user_id,
      business_object_id = EXCLUDED.business_object_id,
      headers = EXCLUDED.headers,
      request_payload = EXCLUDED.request_payload,
      process_status = 'processing',
      ack_status = 'pending',
      retry_count = EXCLUDED.retry_count,
      last_received_at = EXCLUDED.last_received_at,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL,
      last_error_at = NULL,
      completed_at = NULL,
      updated_by = EXCLUDED.updated_by,
      updated_at = NOW()
    RETURNING id
  `, [
    MQ_CONSUMER_SERVICE,
    MQ_CONSUMER_INSTANCE,
    context.requestId,
    context.correlationId,
    context.eventName,
    context.exchangeName,
    context.routingKey,
    context.queueName,
    context.sourceService,
    MQ_CONSUMER_SERVICE,
    context.tenantId,
    context.companyCode,
    context.userId,
    context.businessObjectId,
    JSON.stringify(context.headers),
    JSON.stringify(context.requestPayload),
    context.retryCount,
    context.occurredAt,
    CENTRAL_AUDIT_CREATED_BY,
  ]);

  return result.rows[0]?.id || null;
}

async function insertMqDeliveryAttempt(client, tables, messageLogId, context) {
  const nextAttempt = await client.query(`
    SELECT COALESCE(MAX(attempt_no), 0) + 1 AS attempt_no
    FROM ${tables.deliveryAttempt}
    WHERE message_log_id = $1
  `, [messageLogId]);

  const attemptNo = Number(nextAttempt.rows[0]?.attempt_no || 1);
  const inserted = await client.query(`
    INSERT INTO ${tables.deliveryAttempt} (
      id,
      message_log_id,
      attempt_no,
      queue_name,
      consumer_service,
      consumer_instance,
      delivery_tag,
      redelivered,
      started_at,
      result_status,
      ack_status
    )
    VALUES (
      gen_nano_id('mq_attempt'),
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      $7,
      $8,
      'processing',
      'pending'
    )
    RETURNING id, attempt_no
  `, [
    messageLogId,
    attemptNo,
    context.queueName,
    MQ_CONSUMER_SERVICE,
    MQ_CONSUMER_INSTANCE,
    context.deliveryTag,
    context.redelivered,
    context.occurredAt,
  ]);

  return {
    id: inserted.rows[0]?.id || null,
    attemptNo: Number(inserted.rows[0]?.attempt_no || attemptNo),
  };
}

async function insertMqProcessedMessage(client, tables, context) {
  const inserted = await client.query(`
    INSERT INTO ${tables.processedMessage} (
      id,
      consumer_service,
      request_id,
      correlation_id,
      processed_at,
      result_hash,
      status,
      created_at
    )
    VALUES (
      gen_nano_id('mq_processed'),
      $1,
      $2,
      $3,
      $4,
      $5,
      'processed',
      $4
    )
    ON CONFLICT (consumer_service, request_id) DO NOTHING
    RETURNING id
  `, [
    MQ_CONSUMER_SERVICE,
    context.requestId,
    context.correlationId,
    context.occurredAt,
    context.resultHash,
  ]);

  return Boolean(inserted.rows[0]?.id);
}

async function markMqSuccess(client, tables, context) {
  const responsePayload = JSON.stringify({
    consumerService: MQ_CONSUMER_SERVICE,
    duplicate: false,
    auditAction: context.auditEntry.action,
    processedAt: context.occurredAt.toISOString(),
  });

  await client.query(`
    UPDATE ${tables.inbox}
    SET
      process_status = 'succeeded',
      ack_status = 'acked',
      response_payload = $3::jsonb,
      completed_at = $4,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL,
      last_error_at = NULL,
      updated_by = $5,
      updated_at = $4
    WHERE consumer_service = $1
      AND request_id = $2
  `, [
    MQ_CONSUMER_SERVICE,
    context.requestId,
    responsePayload,
    context.occurredAt,
    CENTRAL_AUDIT_CREATED_BY,
  ]);

  await client.query(`
    UPDATE ${tables.deliveryAttempt}
    SET
      result_status = 'succeeded',
      ack_status = 'acked',
      finished_at = $2,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL
    WHERE id = $1
  `, [context.deliveryAttemptId, context.occurredAt]);

  await client.query(`
    UPDATE ${tables.messageLog}
    SET
      consumer_instance = $2,
      process_status = 'processed',
      ack_status = 'acked',
      response_payload = $3::jsonb,
      first_consumed_at = COALESCE(first_consumed_at, $4),
      last_consumed_at = $4,
      completed_at = $4,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL,
      last_error_at = NULL,
      updated_at = $4
    WHERE request_id = $1
  `, [
    context.requestId,
    MQ_CONSUMER_INSTANCE,
    responsePayload,
    context.occurredAt,
  ]);
}

async function markMqDuplicate(client, tables, context) {
  const responsePayload = JSON.stringify({
    consumerService: MQ_CONSUMER_SERVICE,
    duplicate: true,
    auditAction: context.auditEntry.action,
    processedAt: context.occurredAt.toISOString(),
  });

  await client.query(`
    UPDATE ${tables.inbox}
    SET
      process_status = 'ignored',
      ack_status = 'acked',
      response_payload = $3::jsonb,
      completed_at = $4,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL,
      last_error_at = NULL,
      updated_by = $5,
      updated_at = $4
    WHERE consumer_service = $1
      AND request_id = $2
  `, [
    MQ_CONSUMER_SERVICE,
    context.requestId,
    responsePayload,
    context.occurredAt,
    CENTRAL_AUDIT_CREATED_BY,
  ]);

  await client.query(`
    UPDATE ${tables.deliveryAttempt}
    SET
      result_status = 'succeeded',
      ack_status = 'acked',
      finished_at = $2,
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL
    WHERE id = $1
  `, [context.deliveryAttemptId, context.occurredAt]);

  await client.query(`
    UPDATE ${tables.messageLog}
    SET
      consumer_instance = $2,
      process_status = 'processed',
      ack_status = 'acked',
      response_payload = $3::jsonb,
      last_consumed_at = $4,
      completed_at = COALESCE(completed_at, $4),
      error_code = NULL,
      error_message = NULL,
      error_detail = NULL,
      last_error_at = NULL,
      updated_at = $4
    WHERE request_id = $1
  `, [
    context.requestId,
    MQ_CONSUMER_INSTANCE,
    responsePayload,
    context.occurredAt,
  ]);
}

async function markMqFailure(client, tables, context, error) {
  const currentRetryCount = context.retryCount;
  const nextRetryCount = currentRetryCount + 1;
  const exhausted = currentRetryCount >= RABBITMQ_MAX_RETRIES;
  const inboxAckStatus = exhausted ? 'nacked' : 'requeued';
  const attemptResultStatus = exhausted ? 'dead_lettered' : 'requeued';
  const messageLogProcessStatus = exhausted ? 'dead_letter' : 'failed';
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorDetail = JSON.stringify({
    message: errorMessage,
    retryCount: nextRetryCount,
    deadLettered: exhausted,
    at: context.occurredAt.toISOString(),
  });

  await client.query(`
    UPDATE ${tables.inbox}
    SET
      process_status = 'failed',
      ack_status = $3,
      retry_count = $4,
      error_code = 'CONSUMER_FAILED',
      error_message = $5,
      error_detail = $6::jsonb,
      last_error_at = $7,
      updated_by = $8,
      updated_at = $7
    WHERE consumer_service = $1
      AND request_id = $2
  `, [
    MQ_CONSUMER_SERVICE,
    context.requestId,
    inboxAckStatus,
    nextRetryCount,
    errorMessage,
    errorDetail,
    context.occurredAt,
    CENTRAL_AUDIT_CREATED_BY,
  ]);

  await client.query(`
    UPDATE ${tables.deliveryAttempt}
    SET
      result_status = $2,
      ack_status = 'acked',
      finished_at = $3,
      error_code = 'CONSUMER_FAILED',
      error_message = $4,
      error_detail = $5::jsonb
    WHERE id = $1
  `, [
    context.deliveryAttemptId,
    attemptResultStatus,
    context.occurredAt,
    errorMessage,
    errorDetail,
  ]);

  await client.query(`
    UPDATE ${tables.messageLog}
    SET
      consumer_instance = $2,
      process_status = $3,
      ack_status = $4,
      retry_count = GREATEST(retry_count, $5),
      error_code = 'CONSUMER_FAILED',
      error_message = $6,
      error_detail = $7::jsonb,
      last_error_at = $8,
      last_consumed_at = $8,
      updated_at = $8
    WHERE request_id = $1
  `, [
    context.requestId,
    MQ_CONSUMER_INSTANCE,
    messageLogProcessStatus,
    inboxAckStatus,
    nextRetryCount,
    errorMessage,
    errorDetail,
    context.occurredAt,
  ]);
}

async function consumeRabbitMqAuditLoginEvent(event, msg) {
  const routingKey = normalizeAuthRoutingKey(msg?.fields?.routingKey, event);
  const summary = summarizeAuditLoginEvent(event, routingKey);
  const auditEntry = buildCentralAuditEntry(event, msg, routingKey);
  const { envelope, payload } = unwrapRabbitMqEnvelope(event);
  const requestId = extractMqRequestId(event, msg, routingKey);
  const correlationId = extractMqCorrelationId(event, msg, requestId);
  const companyCode = extractAuthCompanyCode(payload);
  const userId = extractAuthUserId(payload);
  const account = extractAuthAccount(payload);
  const occurredAt = new Date();
  const sourceService = extractMqSourceService(event, msg);
  const headers = buildMqEnvelopeHeaders(event, msg, routingKey);
  const requestPayload = event;
  const businessObjectId = userId || account;
  const retryCount = readMqRetryCount(msg);
  const deliveryTag = String(msg?.fields?.deliveryTag ?? '');
  const redelivered = Boolean(msg?.fields?.redelivered);

  const result = await withCentralDb(async (client) => {
    const tables = await resolveMqLedgerTables(client);
    if (!tables) {
      await writeCentralAuditLogCompatWithClient(client, auditEntry);
      return {
        requestId,
        duplicate: false,
        mqLedgerEnabled: false,
        summary,
        auditEntry,
        routingKey,
      };
    }

    const tenantId = await resolveTenantIdByCompanyCode(client, companyCode);
    const context = {
      requestId,
      correlationId,
      eventName: routingKey,
      exchangeName: envelope?.exchange || RABBITMQ_AUDIT_EXCHANGE,
      routingKey,
      queueName: RABBITMQ_AUDIT_LOGIN_QUEUE,
      sourceService,
      tenantId,
      companyCode,
      userId,
      businessObjectId,
      requestPayload,
      headers,
      occurredAt,
      retryCount,
      deliveryTag,
      redelivered,
      auditEntry,
      resultHash: buildMqConsumerResultHash(event, routingKey),
    };

    let messageLogId = null;
    let deliveryAttempt = { id: null, attemptNo: 0 };

    await client.query('BEGIN');
    try {
      messageLogId = await ensureMqMessageLogRecord(client, tables, context);
      deliveryAttempt = await insertMqDeliveryAttempt(client, tables, messageLogId, context);
      await upsertMqInboxOnReceive(client, tables, context);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    }

    context.deliveryAttemptId = deliveryAttempt.id;
    context.deliveryAttemptNo = deliveryAttempt.attemptNo;

    await client.query('BEGIN');
    try {
      const insertedProcessed = await insertMqProcessedMessage(client, tables, context);
      if (!insertedProcessed) {
        await markMqDuplicate(client, tables, context);
        await client.query('COMMIT');
        return {
          requestId,
          duplicate: true,
          mqLedgerEnabled: true,
          summary,
          auditEntry,
          routingKey,
        };
      }

      await writeCentralAuditLogCompatWithClient(client, auditEntry);
      await markMqSuccess(client, tables, context);
      await client.query('COMMIT');

      return {
        requestId,
        duplicate: false,
        mqLedgerEnabled: true,
        summary,
        auditEntry,
        routingKey,
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);

      try {
        await client.query('BEGIN');
        await markMqFailure(client, tables, context, error);
        await client.query('COMMIT');
      } catch (markError) {
        await client.query('ROLLBACK').catch(() => undefined);
        console.warn('[system-monitor] mark MQ failure failed:', markError.message || markError);
      }

      throw error;
    }
  });

  addActivity('mq', result.summary.message, {
    exchange: RABBITMQ_AUDIT_EXCHANGE,
    queue: RABBITMQ_AUDIT_LOGIN_QUEUE,
    routingKey: result.routingKey,
    dlqQueue: RABBITMQ_AUDIT_LOGIN_DLQ,
    auditAction: result.auditEntry.action,
    requestId: result.requestId,
    duplicate: result.duplicate,
    mqLedgerEnabled: result.mqLedgerEnabled,
    event,
  });
}

const rabbitMqAuditLoginConsumer = new RabbitMqConsumer({
  enabled: RABBITMQ_ENABLED,
  url: buildRabbitMqUrl(process.env),
  exchange: RABBITMQ_AUDIT_EXCHANGE,
  exchangeType: RABBITMQ_AUDIT_EXCHANGE_TYPE,
  queue: RABBITMQ_AUDIT_LOGIN_QUEUE,
  routingKey: RABBITMQ_AUDIT_LOGIN_ROUTING_KEY,
  dlqQueue: RABBITMQ_AUDIT_LOGIN_DLQ,
  dlqRoutingKey: RABBITMQ_AUDIT_LOGIN_DLQ_ROUTING_KEY,
  maxRetries: RABBITMQ_MAX_RETRIES,
  prefetch: RABBITMQ_PREFETCH,
  reconnectMs: RABBITMQ_RECONNECT_MS,
  onMessage: async (event, msg) => {
    try {
      await consumeRabbitMqAuditLoginEvent(event, msg);
    } catch (error) {
      addActivity('error', 'RabbitMQ auth login consumer failed', {
        queue: RABBITMQ_AUDIT_LOGIN_QUEUE,
        dlqQueue: RABBITMQ_AUDIT_LOGIN_DLQ,
        error: error.message || String(error),
        event,
      });
      throw error;
    }
  },
  onStatus: (status, message, detail) => {
    const type = status === 'error' ? 'error' : 'mq';
    addActivity(type, message, detail);
    if (status === 'error') {
      console.error('[RabbitMQ]', message, detail || '');
      return;
    }
    console.log('[RabbitMQ]', message, detail || '');
  },
});

function base64UrlDecode(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function verifyJwtHs256(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Invalid JWT format');

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = JSON.parse(base64UrlDecode(encodedHeader));
  if (header.alg !== 'HS256') throw new Error('Unsupported JWT algorithm');

  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const sigBuf = Buffer.from(encodedSignature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid JWT signature');
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  if (typeof payload.exp === 'number' && payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error('JWT expired');
  }
  return payload;
}

function centralAdminOnly(req, res, next) {
  const authHeader = String(req.headers.authorization || '').trim();
  let token = '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  } else {
    const cookieHeader = String(req.headers.cookie || '').trim();
    if (cookieHeader) {
      const cookieName = String(process.env.SSO_AUTH_COOKIE_NAME || 'sso_at').trim() || 'sso_at';
      const parts = cookieHeader.split(';').map((part) => part.trim()).filter(Boolean);
      for (const part of parts) {
        const idx = part.indexOf('=');
        if (idx <= 0) continue;
        const key = decodeURIComponent(part.slice(0, idx).trim());
        if (key !== cookieName) continue;
        token = decodeURIComponent(part.slice(idx + 1).trim());
        break;
      }
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Authorization header or session cookie is required' });
  }

  try {
    const payload = verifyJwtHs256(token);

    const companyCode = String(payload.companyCode || '').toUpperCase();
    const accountType = String(payload.accountType || '').toLowerCase();
    const displayRoleKey = String(payload.displayRoleKey || '').toLowerCase();
    const systemRole = String(payload.systemRole || '').toLowerCase();
    const isCentralAdmin =
      companyCode === 'ADMIN' &&
      (
        !accountType ||
        accountType === 'central_admin' ||
        displayRoleKey === 'system_admin' ||
        systemRole === 'system_admin'
      );

    if (!isCentralAdmin) {
      return res.status(403).json({ message: 'ADMIN + central_admin/system_admin required' });
    }

    req.user = payload;
    req.token = token;
    return next();
  } catch (error) {
    return res.status(401).json({ message: error.message || 'Invalid token' });
  }
}

function readEnvText(name, fallback = '') {
  const value = process.env[name];
  if (value == null) return fallback;
  const normalized = String(value).trim();
  return normalized || fallback;
}

function readEnvPort(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function buildHttpDisplayUrl(hostname, port, path = '/') {
  const resolvedHost = String(hostname || 'localhost').trim() || 'localhost';
  const resolvedPath = String(path || '/').trim() || '/';
  const normalizedPath = resolvedPath.startsWith('/') ? resolvedPath : `/${resolvedPath}`;
  if (!Number.isFinite(port) || port <= 0) return '';
  return `http://${resolvedHost}:${port}${normalizedPath}`;
}

function buildTcpDisplayTarget(hostname, port) {
  const resolvedHost = String(hostname || 'localhost').trim() || 'localhost';
  if (!Number.isFinite(port) || port <= 0) return { displayHost: null, displayPort: null };
  return { displayHost: resolvedHost, displayPort: port };
}

function buildEdgeId(source, target, kind = 'flow') {
  return `e-${String(source || '').trim()}-${String(target || '').trim()}-${String(kind || 'flow').trim()}`;
}

function parsePositiveInt(value, fallback = null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback;
}

function slugifySegment(value, fallback = 'node') {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || fallback;
}

function extractTenantSeq(value, dbName = '') {
  const direct = parsePositiveInt(value, null);
  if (direct) return direct;

  const match = String(dbName || '').match(/tenant_(\d+)/i);
  if (!match) return null;
  return parsePositiveInt(match[1], null);
}

function formatTenantDbLabel({ tenantSeq, companyCode, dbName }) {
  if (tenantSeq) return `Tenant ${String(tenantSeq).padStart(5, '0')} DB`;
  if (companyCode) return `Tenant ${String(companyCode).trim().toUpperCase()} DB`;
  if (dbName) return `${dbName} DB`;
  return 'Tenant DB';
}

function buildTenantDbNodeId({ tenantSeq, companyCode, dbName }) {
  if (tenantSeq) return `l4-tenant-${String(tenantSeq).padStart(5, '0')}-db`;
  return `l4-${slugifySegment(dbName || companyCode || 'tenant-db')}`;
}

function buildLegacyDevelopmentTenantDbTargets(hostname, runtime, displayPorts) {
  return {
    nodes: [
      { id: 'l4-tenant-00001-db', layer: 'L4', group: 'Database', label: 'Tenant 00001 DB', type: 'tcp', host: runtime.tenant00001DbHost, port: runtime.tenant00001DbPort, ...buildTcpDisplayTarget(hostname, displayPorts.tenant00001), sortOrder: 100 },
      { id: 'l4-tenant-00002-db', layer: 'L4', group: 'Database', label: 'Tenant 00002 DB', type: 'tcp', host: runtime.tenant00002DbHost, port: runtime.tenant00002DbPort, ...buildTcpDisplayTarget(hostname, displayPorts.tenant00002), sortOrder: 110 },
      { id: 'l4-tenant-00003-db', layer: 'L4', group: 'Database', label: 'Tenant 00003 DB', type: 'tcp', host: runtime.tenant00003DbHost, port: runtime.tenant00003DbPort, ...buildTcpDisplayTarget(hostname, displayPorts.tenant00003), sortOrder: 120 },
    ],
    edges: [
      { id: 'e-l1-tenant-mgmt-l4-tenant-00001-db-flow', source: 'l1-tenant-mgmt-be', target: 'l4-tenant-00001-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 80, isActive: true },
      { id: 'e-l1-tenant-mgmt-l4-tenant-00002-db-flow', source: 'l1-tenant-mgmt-be', target: 'l4-tenant-00002-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 90, isActive: true },
      { id: 'e-l1-tenant-mgmt-l4-tenant-00003-db-flow', source: 'l1-tenant-mgmt-be', target: 'l4-tenant-00003-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 100, isActive: true },
    ],
  };
}

function buildDynamicTenantDbTargets(rows, hostname, displayBasePort) {
  const nodes = [];
  const edges = [];

  rows.forEach((row, index) => {
    const tenantSeq = extractTenantSeq(row.tenant_seq, row.db_name);
    const host = String(row.db_host || '').trim();
    if (!host) return;
    const nodeId = buildTenantDbNodeId({
      tenantSeq,
      companyCode: row.company_code,
      dbName: row.db_name,
    });
    const displayPort = tenantSeq && Number.isFinite(displayBasePort) && displayBasePort > 0
      ? displayBasePort + tenantSeq
      : null;
    const port = parsePositiveInt(row.db_port, 5432);

    nodes.push({
      id: nodeId,
      layer: 'L4',
      group: 'Database',
      label: formatTenantDbLabel({
        tenantSeq,
        companyCode: row.company_code,
        dbName: row.db_name,
      }),
      type: 'tcp',
      host,
      port,
      ...buildTcpDisplayTarget(hostname, displayPort),
      sortOrder: 100 + (index * 10),
    });

    edges.push({
      id: buildEdgeId('l1-tenant-mgmt-be', nodeId, 'flow'),
      source: 'l1-tenant-mgmt-be',
      target: nodeId,
      kind: 'flow',
      label: 'Tenant Data',
      lineStyle: 'solid',
      sortOrder: 80 + (index * 10),
      isActive: true,
    });
  });

  return { nodes, edges };
}

async function getCentralEndpointSchemaSupport(client) {
  const result = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_endpoint'
  `);

  const columns = new Set(
    (result.rows || [])
      .map((row) => String(row.column_name || '').trim())
      .filter(Boolean),
  );

  return {
    endpointVariant: columns.has('tenant_id')
      ? 'tenant_id'
      : columns.has('tenant_code')
        ? 'tenant_code'
        : 'absent',
  };
}

async function loadDynamicDevelopmentTenantDbTargets(hostname, displayBasePort) {
  try {
    return await withCentralDb(async (client) => {
      const schemaSupport = await getCentralEndpointSchemaSupport(client);
      if (schemaSupport.endpointVariant === 'absent') {
        return null;
      }

      const result = schemaSupport.endpointVariant === 'tenant_id'
        ? await client.query(`
            SELECT
              tr.company_code,
              tr.tenant_seq,
              tde.db_host,
              tde.db_port,
              tde.db_name
            FROM tenant_db_endpoint tde
            JOIN tenant_registry tr ON tr.id = tde.tenant_id
            WHERE tde.status = 'active'
              AND tde.is_deleted = FALSE
              AND tr.status = 'active'
              AND tr.is_deleted = FALSE
            ORDER BY COALESCE(tr.tenant_seq, 9223372036854775807), tr.company_code
          `)
        : await client.query(`
            SELECT
              COALESCE(tr.company_code, tde.tenant_code) AS company_code,
              tr.tenant_seq,
              tde.db_host,
              tde.db_port,
              tde.db_name
            FROM tenant_db_endpoint tde
            LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
            WHERE tde.status = 'active'
              AND tde.is_deleted = FALSE
              AND (tr.id IS NULL OR (tr.status = 'active' AND tr.is_deleted = FALSE))
            ORDER BY COALESCE(tr.tenant_seq, 9223372036854775807), COALESCE(tr.company_code, tde.tenant_code)
          `);

      if (!result.rowCount) return null;
      const targets = buildDynamicTenantDbTargets(result.rows, hostname, displayBasePort);
      return targets.nodes.length > 0 ? targets : null;
    });
  } catch (error) {
    console.warn('[system-monitor] load dynamic tenant db targets failed, use legacy tenant list:', error.message || error);
    return null;
  }
}

function buildDevelopmentDockerTargets(hostname = 'localhost', tenantDbTargets = null) {
  const loginFrontendPort = readEnvPort('LOGIN_FRONTEND_PORT', 49999);
  const loginBackendDisplayPort = readEnvPort('LOGIN_BACKEND_PORT', 39999);
  const osFrontendPort = readEnvPort('OS_FRONTEND_PORT', 40000);
  const tenantMgmtBackendDisplayPort = readEnvPort('TENANT_MGMT_BACKEND_PORT', 31001);
  const tenantMgmtFrontendDisplayPort = readEnvPort('TENANT_MGMT_FRONTEND_PORT', 41002);
  const systemMonitorBackendDisplayPort = readEnvPort('SYSTEM_MONITOR_BACKEND_PORT', 31003);
  const systemMonitorFrontendPort = readEnvPort('SYSTEM_MONITOR_FRONTEND_PORT', 41003);
  const centralDbDisplayPort = readEnvPort('MONITOR_CENTRAL_DB_DISPLAY_PORT', readEnvPort('CENTRAL_DB_DISPLAY_PORT', 5443));
  const tenant00001DbDisplayPort = readEnvPort('MONITOR_TENANT_00001_DB_DISPLAY_PORT', readEnvPort('TENANT_00001_DB_DISPLAY_PORT', 5444));
  const tenant00002DbDisplayPort = readEnvPort('MONITOR_TENANT_00002_DB_DISPLAY_PORT', readEnvPort('TENANT_00002_DB_DISPLAY_PORT', 5445));
  const tenant00003DbDisplayPort = readEnvPort('MONITOR_TENANT_00003_DB_DISPLAY_PORT', readEnvPort('TENANT_00003_DB_DISPLAY_PORT', 5446));
  const runtime = {
    loginFrontendUrl: readEnvText('MONITOR_LOGIN_FRONTEND_URL', 'http://login-service-frontend:3100/auth/login'),
    osFrontendUrl: readEnvText('MONITOR_OS_FRONTEND_URL', 'http://os-frontend-app/'),
    tenantMgmtFrontendUrl: readEnvText('MONITOR_TENANT_MGMT_FRONTEND_URL', 'http://tenant-management-frontend:41001/'),
    systemMonitorFrontendUrl: readEnvText('MONITOR_SYSTEM_MONITOR_FRONTEND_URL', `http://system-monitor-frontend:${systemMonitorFrontendPort}/`),
    loginBackendHost: readEnvText('MONITOR_LOGIN_BACKEND_HOST', 'login-service-backend'),
    loginBackendPort: readEnvPort('MONITOR_LOGIN_BACKEND_PORT', 5002),
    tenantMgmtBackendUrl: readEnvText('MONITOR_TENANT_MGMT_BACKEND_URL', 'http://tenant-management-backend:31001/health'),
    systemMonitorBackendUrl: readEnvText('MONITOR_SYSTEM_MONITOR_BACKEND_URL', 'http://system-monitor-backend:31003/health'),
    redisHost: readEnvText('MONITOR_REDIS_HOST', 'redis'),
    redisPort: readEnvPort('MONITOR_REDIS_PORT', 6379),
    centralDbHost: readEnvText('MONITOR_CENTRAL_DB_HOST', 'central_db'),
    centralDbPort: readEnvPort('MONITOR_CENTRAL_DB_PORT', 5432),
    tenant00001DbHost: readEnvText('MONITOR_TENANT_00001_DB_HOST', 'tenant_00001_db'),
    tenant00001DbPort: readEnvPort('MONITOR_TENANT_00001_DB_PORT', 5432),
    tenant00002DbHost: readEnvText('MONITOR_TENANT_00002_DB_HOST', 'tenant_00002_db'),
    tenant00002DbPort: readEnvPort('MONITOR_TENANT_00002_DB_PORT', 5432),
    tenant00003DbHost: readEnvText('MONITOR_TENANT_00003_DB_HOST', 'tenant_00003_db'),
    tenant00003DbPort: readEnvPort('MONITOR_TENANT_00003_DB_PORT', 5432),
  };
  const resolvedTenantDbTargets = tenantDbTargets ?? buildLegacyDevelopmentTenantDbTargets(hostname, runtime, {
    tenant00001: tenant00001DbDisplayPort,
    tenant00002: tenant00002DbDisplayPort,
    tenant00003: tenant00003DbDisplayPort,
  });
  const monitorMetadataSortOrder = 80 + (resolvedTenantDbTargets.edges.length * 10) + 10;
  const authSortStart = monitorMetadataSortOrder + 10;

  return {
    nodes: [
      {
        id: 'l0-sso-fe',
        layer: 'L0',
        group: 'Frontend',
        label: 'SSO Login FE',
        type: 'http',
        endpoint: runtime.loginFrontendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, loginFrontendPort, '/auth/login'),
        sortOrder: 10,
      },
      {
        id: 'l0-os-fe',
        layer: 'L0',
        group: 'Frontend',
        label: 'OS FE',
        type: 'http',
        endpoint: runtime.osFrontendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, osFrontendPort, '/'),
        sortOrder: 20,
      },
      {
        id: 'l0-tenant-mgmt-fe',
        layer: 'L0',
        group: 'Frontend',
        label: 'Tenant Mgmt FE',
        type: 'http',
        endpoint: runtime.tenantMgmtFrontendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, tenantMgmtFrontendDisplayPort, '/'),
        sortOrder: 30,
      },
      {
        id: 'l0-monitor-fe',
        layer: 'L0',
        group: 'Frontend',
        label: 'System Monitor FE',
        type: 'http',
        endpoint: runtime.systemMonitorFrontendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, systemMonitorFrontendPort, '/'),
        sortOrder: 40,
      },
      {
        id: 'l1-sso-be',
        layer: 'L1',
        group: 'Service BE',
        label: 'SSO BE',
        type: 'tcp',
        host: runtime.loginBackendHost,
        port: runtime.loginBackendPort,
        ...buildTcpDisplayTarget(hostname, loginBackendDisplayPort),
        sortOrder: 50,
      },
      {
        id: 'l1-tenant-mgmt-be',
        layer: 'L1',
        group: 'Service BE',
        label: 'Tenant Mgmt BE',
        type: 'http',
        endpoint: runtime.tenantMgmtBackendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, tenantMgmtBackendDisplayPort, '/health'),
        sortOrder: 60,
      },
      {
        id: 'l1-monitor-be',
        layer: 'L1',
        group: 'Service BE',
        label: 'System Monitor BE',
        type: 'http',
        endpoint: runtime.systemMonitorBackendUrl,
        displayEndpoint: buildHttpDisplayUrl(hostname, systemMonitorBackendDisplayPort, '/health'),
        sortOrder: 70,
      },
      { id: 'l2-redis', layer: 'L2', group: 'Infrastructure', label: 'Redis', type: 'tcp', host: runtime.redisHost, port: runtime.redisPort, sortOrder: 80 },
      { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: runtime.centralDbHost, port: runtime.centralDbPort, ...buildTcpDisplayTarget(hostname, centralDbDisplayPort), sortOrder: 90 },
      ...resolvedTenantDbTargets.nodes,
    ],
    edges: [
      { id: 'e-l0-sso-l1-sso', source: 'l0-sso-fe', target: 'l1-sso-be', kind: 'flow', label: 'Login / Validate', lineStyle: 'solid', sortOrder: 10, isActive: true },
      { id: 'e-l0-os-l1-sso', source: 'l0-os-fe', target: 'l1-sso-be', kind: 'flow', label: 'Validate Session', lineStyle: 'solid', sortOrder: 20, isActive: true },
      { id: 'e-l0-tenant-mgmt-l1-tenant-mgmt', source: 'l0-tenant-mgmt-fe', target: 'l1-tenant-mgmt-be', kind: 'flow', label: 'Business API', lineStyle: 'solid', sortOrder: 30, isActive: true },
      { id: 'e-l0-monitor-l1-monitor', source: 'l0-monitor-fe', target: 'l1-monitor-be', kind: 'flow', label: 'Monitoring API', lineStyle: 'solid', sortOrder: 40, isActive: true },
      { id: 'e-l1-sso-l2-redis', source: 'l1-sso-be', target: 'l2-redis', kind: 'flow', label: 'Session Store', lineStyle: 'solid', sortOrder: 50, isActive: true },
      { id: 'e-l1-sso-l3-central', source: 'l1-sso-be', target: 'l3-central-db', kind: 'flow', label: 'Identity / MFA', lineStyle: 'solid', sortOrder: 60, isActive: true },
      { id: 'e-l1-tenant-mgmt-l3-central', source: 'l1-tenant-mgmt-be', target: 'l3-central-db', kind: 'flow', label: 'Registry / Control Plane', lineStyle: 'solid', sortOrder: 70, isActive: true },
      ...resolvedTenantDbTargets.edges,
      { id: 'e-l1-monitor-l3-central', source: 'l1-monitor-be', target: 'l3-central-db', kind: 'flow', label: 'Topology / Registry Metadata', lineStyle: 'solid', sortOrder: monitorMetadataSortOrder, isActive: true },
      { id: 'e-l1-tenant-mgmt-auth-l1-sso', source: 'l1-tenant-mgmt-be', target: 'l1-sso-be', kind: 'auth', label: 'Auth (JWT)', lineStyle: 'dashed', sortOrder: authSortStart, isActive: true },
      { id: 'e-l1-tenant-mgmt-session-l2-redis', source: 'l1-tenant-mgmt-be', target: 'l2-redis', kind: 'session', label: 'Session (sid)', lineStyle: 'dashed', sortOrder: authSortStart + 10, isActive: true },
      { id: 'e-l1-monitor-auth-l1-sso', source: 'l1-monitor-be', target: 'l1-sso-be', kind: 'auth', label: 'Auth (JWT)', lineStyle: 'dashed', sortOrder: authSortStart + 20, isActive: true },
      { id: 'e-l1-monitor-session-l2-redis', source: 'l1-monitor-be', target: 'l2-redis', kind: 'session', label: 'Session (sid)', lineStyle: 'dashed', sortOrder: authSortStart + 30, isActive: true },
    ],
  };
}

function buildUatTargets() {
  return {
    nodes: [
      { id: 'l0-sso-fe', layer: 'L0', group: 'Frontend', label: 'SSO Login FE', type: 'http', endpoint: 'http://10.14.1.22:49999/auth/login', displayEndpoint: 'http://10.14.1.22:49999/auth/login', sortOrder: 10 },
      { id: 'l0-os-fe', layer: 'L0', group: 'Frontend', label: 'OS FE', type: 'http', endpoint: 'http://10.14.1.22:40000/', displayEndpoint: 'http://10.14.1.22:40000/', sortOrder: 20 },
      { id: 'l0-tenant-mgmt-fe', layer: 'L0', group: 'Frontend', label: 'Tenant Mgmt FE', type: 'http', endpoint: 'http://10.14.1.22:41002/', displayEndpoint: 'http://10.14.1.22:41002/', sortOrder: 30 },
      { id: 'l0-monitor-fe', layer: 'L0', group: 'Frontend', label: 'System Monitor FE', type: 'http', endpoint: 'http://10.14.1.22:41003/', displayEndpoint: 'http://10.14.1.22:41003/', sortOrder: 40 },
      { id: 'l1-sso-be', layer: 'L1', group: 'Service BE', label: 'SSO BE', type: 'http', endpoint: 'http://10.14.1.21:39999/api-docs', displayEndpoint: 'http://10.14.1.21:39999/api-docs', sortOrder: 50 },
      { id: 'l1-monitor-be', layer: 'L1', group: 'Service BE', label: 'System Monitor BE', type: 'http', endpoint: 'http://10.14.1.21:31003/health', displayEndpoint: 'http://10.14.1.21:31003/health', sortOrder: 60 },
      { id: 'l2-central-be', layer: 'L2', group: 'Data BE', label: 'Central L1 BE', type: 'http', endpoint: 'http://10.14.1.20:20001/api-docs', displayEndpoint: 'http://10.14.1.20:20001/api-docs', sortOrder: 70 },
      { id: 'l2-tenant-be', layer: 'L2', group: 'Data BE', label: 'Tenant L1 BE', type: 'http', endpoint: 'http://10.14.1.20:21001/health', displayEndpoint: 'http://10.14.1.20:21001/health', sortOrder: 80 },
      { id: 'l2-service-be', layer: 'L2', group: 'Service BE', label: 'Tenant Mgmt L2 BE', type: 'http', endpoint: 'http://10.14.1.21:31002/health', displayEndpoint: 'http://10.14.1.21:31002/health', sortOrder: 90 },
      { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: '10.14.1.17', port: 10000, displayHost: '10.14.1.17', displayPort: 10000, sortOrder: 100 },
      { id: 'l3-tenant-a-db', layer: 'L4', group: 'Database', label: 'Tenant A DB', type: 'tcp', host: '10.14.1.18', port: 10001, displayHost: '10.14.1.18', displayPort: 10001, sortOrder: 110 },
      { id: 'l3-tenant-b-db', layer: 'L4', group: 'Database', label: 'Tenant B DB', type: 'tcp', host: '10.14.1.19', port: 10002, displayHost: '10.14.1.19', displayPort: 10002, sortOrder: 120 },
      { id: 'l3-tenant-c-db', layer: 'L4', group: 'Database', label: 'Tenant C DB', type: 'tcp', host: '10.14.1.25', port: 10003, displayHost: '10.14.1.25', displayPort: 10003, sortOrder: 130 },
    ],
    edges: [
      { id: 'e-l0-sso-l1-sso', source: 'l0-sso-fe', target: 'l1-sso-be', kind: 'flow', label: 'Login / Validate', lineStyle: 'solid', sortOrder: 10, isActive: true },
      { id: 'e-l0-os-l1-sso', source: 'l0-os-fe', target: 'l1-sso-be', kind: 'flow', label: 'Validate Session', lineStyle: 'solid', sortOrder: 20, isActive: true },
      { id: 'e-l0-tenant-mgmt-l2-service', source: 'l0-tenant-mgmt-fe', target: 'l2-service-be', kind: 'flow', label: 'Business API', lineStyle: 'solid', sortOrder: 30, isActive: true },
      { id: 'e-l0-monitor-l1-monitor', source: 'l0-monitor-fe', target: 'l1-monitor-be', kind: 'flow', label: 'Monitoring API', lineStyle: 'solid', sortOrder: 40, isActive: true },
      { id: 'e-l1-sso-l2-central', source: 'l1-sso-be', target: 'l2-central-be', kind: 'flow', label: 'Identity', lineStyle: 'solid', sortOrder: 50, isActive: true },
      { id: 'e-l1-monitor-l2-central', source: 'l1-monitor-be', target: 'l2-central-be', kind: 'flow', label: 'Control Data', lineStyle: 'solid', sortOrder: 60, isActive: true },
      { id: 'e-l1-monitor-l2-tenant', source: 'l1-monitor-be', target: 'l2-tenant-be', kind: 'flow', label: 'Service Health', lineStyle: 'solid', sortOrder: 70, isActive: true },
      { id: 'e-l1-monitor-l2-service', source: 'l1-monitor-be', target: 'l2-service-be', kind: 'flow', label: 'Service Health', lineStyle: 'solid', sortOrder: 80, isActive: true },
      { id: 'e-l2-central-l3-central', source: 'l2-central-be', target: 'l3-central-db', kind: 'flow', label: 'Data', lineStyle: 'solid', sortOrder: 90, isActive: true },
      { id: 'e-l2-tenant-l3-a', source: 'l2-tenant-be', target: 'l3-tenant-a-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 100, isActive: true },
      { id: 'e-l2-tenant-l3-b', source: 'l2-tenant-be', target: 'l3-tenant-b-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 110, isActive: true },
      { id: 'e-l2-tenant-l3-c', source: 'l2-tenant-be', target: 'l3-tenant-c-db', kind: 'flow', label: 'Tenant Data', lineStyle: 'solid', sortOrder: 120, isActive: true },
    ],
  };
}

function buildTargetsFallback(hostname, profile) {
  return normalizeProfile(profile) === 'uat'
    ? buildUatTargets()
    : buildDevelopmentDockerTargets();
}

function usesRuntimeDevelopmentRouting(profileCode) {
  return normalizeProfile(profileCode) === 'development';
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

async function ensureMonitorRoutingTables() {
  await withCentralDb(async (client) => {
    await client.query(`
      create table if not exists monitor_service_target_profile (
        profile_code text not null,
        node_id text not null,
        layer varchar(8) not null,
        group_name text not null,
        label text not null,
        check_type text not null check (check_type in ('http','tcp')),
        endpoint_url text,
        host text,
        port integer,
        is_active boolean not null default true,
        sort_order integer not null default 100,
        updated_at timestamptz not null default now(),
        updated_by text not null default 'system',
        primary key (profile_code, node_id)
      );
    `);

    await client.query(`
      alter table monitor_service_target_profile
        add column if not exists display_endpoint_url text,
        add column if not exists display_host text,
        add column if not exists display_port integer;
    `);

    await client.query(`
      create table if not exists monitor_service_edge_profile (
        profile_code text not null,
        edge_id text not null,
        source_node_id text not null,
        target_node_id text not null,
        edge_kind text not null default 'flow',
        label text,
        line_style text not null default 'solid',
        is_active boolean not null default true,
        sort_order integer not null default 100,
        updated_at timestamptz not null default now(),
        updated_by text not null default 'system',
        primary key (profile_code, edge_id)
      );
    `);

    await client.query(`
      create table if not exists monitor_vm_storage_target_profile (
        profile_code text not null,
        vm_id text not null,
        label text not null,
        mode text not null check (mode in ('local','ssh')),
        host text not null,
        path text not null default '/',
        ssh_user text,
        ssh_port integer,
        is_active boolean not null default true,
        sort_order integer not null default 100,
        updated_at timestamptz not null default now(),
        updated_by text not null default 'system',
        primary key (profile_code, vm_id)
      );
    `);

    await client.query(`
      create table if not exists monitor_vm_storage_state (
        profile_code text not null,
        vm_id text not null,
        last_status text not null check (last_status in ('healthy','critical','unknown')),
        last_available_percent numeric(6,2),
        last_checked_at timestamptz not null default now(),
        last_alert_at timestamptz,
        primary key (profile_code, vm_id)
      );
    `);

    await client.query(`
      create table if not exists monitor_alert_log (
        id bigserial primary key,
        profile_code text not null,
        vm_id text not null,
        vm_label text not null,
        host text not null,
        severity text not null check (severity in ('info','warning','critical')),
        event_type text not null,
        message text not null,
        available_percent numeric(6,2),
        threshold_percent numeric(6,2),
        created_at timestamptz not null default now(),
        created_by text not null default 'system-monitor'
      );
    `);

    await client.query(`
      create index if not exists idx_monitor_alert_log_profile_created_at
      on monitor_alert_log (profile_code, created_at desc);
    `);

    await client.query(`
      insert into monitor_service_target_profile (profile_code, node_id, layer, group_name, label, check_type, endpoint_url, display_endpoint_url, host, port, display_host, display_port, sort_order, updated_by)
      values
        ('uat', 'l0-sso-fe', 'L0', 'Frontend', 'SSO Login FE', 'http', 'http://10.14.1.22:49999/auth/login', 'http://10.14.1.22:49999/auth/login', null, null, null, null, 10, 'seed'),
        ('uat', 'l0-os-fe', 'L0', 'Frontend', 'OS FE', 'http', 'http://10.14.1.22:40000/', 'http://10.14.1.22:40000/', null, null, null, null, 20, 'seed'),
        ('uat', 'l0-tenant-mgmt-fe', 'L0', 'Frontend', 'Tenant Mgmt FE', 'http', 'http://10.14.1.22:41002/', 'http://10.14.1.22:41002/', null, null, null, null, 30, 'seed'),
        ('uat', 'l0-monitor-fe', 'L0', 'Frontend', 'System Monitor FE', 'http', 'http://10.14.1.22:41003/', 'http://10.14.1.22:41003/', null, null, null, null, 40, 'seed'),
        ('uat', 'l1-sso-be', 'L1', 'Service BE', 'SSO BE', 'http', 'http://10.14.1.21:39999/api-docs', 'http://10.14.1.21:39999/api-docs', null, null, null, null, 50, 'seed'),
        ('uat', 'l1-monitor-be', 'L1', 'Service BE', 'System Monitor BE', 'http', 'http://10.14.1.21:31003/health', 'http://10.14.1.21:31003/health', null, null, null, null, 60, 'seed'),
        ('uat', 'l2-central-be', 'L2', 'Data BE', 'Central L1 BE', 'http', 'http://10.14.1.20:20001/api-docs', 'http://10.14.1.20:20001/api-docs', null, null, null, null, 70, 'seed'),
        ('uat', 'l2-tenant-be', 'L2', 'Data BE', 'Tenant L1 BE', 'http', 'http://10.14.1.20:21001/health', 'http://10.14.1.20:21001/health', null, null, null, null, 80, 'seed'),
        ('uat', 'l2-service-be', 'L2', 'Service BE', 'Tenant Mgmt L2 BE', 'http', 'http://10.14.1.21:31002/health', 'http://10.14.1.21:31002/health', null, null, null, null, 90, 'seed'),
        ('uat', 'l3-central-db', 'L3', 'Database', 'Central DB', 'tcp', null, null, '10.14.1.17', 10000, '10.14.1.17', 10000, 100, 'seed'),
        ('uat', 'l3-tenant-a-db', 'L4', 'Database', 'Tenant A DB', 'tcp', null, null, '10.14.1.18', 10001, '10.14.1.18', 10001, 110, 'seed'),
        ('uat', 'l3-tenant-b-db', 'L4', 'Database', 'Tenant B DB', 'tcp', null, null, '10.14.1.19', 10002, '10.14.1.19', 10002, 120, 'seed'),
        ('uat', 'l3-tenant-c-db', 'L4', 'Database', 'Tenant C DB', 'tcp', null, null, '10.14.1.25', 10003, '10.14.1.25', 10003, 130, 'seed')
      on conflict (profile_code, node_id) do nothing;
    `);

    await client.query(`
      insert into monitor_service_edge_profile (profile_code, edge_id, source_node_id, target_node_id, edge_kind, label, line_style, sort_order, updated_by)
      values
        ('uat', 'e-l0-sso-l1-sso', 'l0-sso-fe', 'l1-sso-be', 'flow', 'Login / Validate', 'solid', 10, 'seed'),
        ('uat', 'e-l0-os-l1-sso', 'l0-os-fe', 'l1-sso-be', 'flow', 'Validate Session', 'solid', 20, 'seed'),
        ('uat', 'e-l0-tenant-mgmt-l2-service', 'l0-tenant-mgmt-fe', 'l2-service-be', 'flow', 'Business API', 'solid', 30, 'seed'),
        ('uat', 'e-l0-monitor-l1-monitor', 'l0-monitor-fe', 'l1-monitor-be', 'flow', 'Monitoring API', 'solid', 40, 'seed'),
        ('uat', 'e-l1-sso-l2-central', 'l1-sso-be', 'l2-central-be', 'flow', 'Identity', 'solid', 50, 'seed'),
        ('uat', 'e-l1-monitor-l2-central', 'l1-monitor-be', 'l2-central-be', 'flow', 'Control Data', 'solid', 60, 'seed'),
        ('uat', 'e-l1-monitor-l2-tenant', 'l1-monitor-be', 'l2-tenant-be', 'flow', 'Service Health', 'solid', 70, 'seed'),
        ('uat', 'e-l1-monitor-l2-service', 'l1-monitor-be', 'l2-service-be', 'flow', 'Service Health', 'solid', 80, 'seed'),
        ('uat', 'e-l2-central-l3-central', 'l2-central-be', 'l3-central-db', 'flow', 'Data', 'solid', 90, 'seed'),
        ('uat', 'e-l2-tenant-l3-a', 'l2-tenant-be', 'l3-tenant-a-db', 'flow', 'Tenant Data', 'solid', 100, 'seed'),
        ('uat', 'e-l2-tenant-l3-b', 'l2-tenant-be', 'l3-tenant-b-db', 'flow', 'Tenant Data', 'solid', 110, 'seed'),
        ('uat', 'e-l2-tenant-l3-c', 'l2-tenant-be', 'l3-tenant-c-db', 'flow', 'Tenant Data', 'solid', 120, 'seed')
      on conflict (profile_code, edge_id) do nothing;
    `);

    await client.query(`
      insert into monitor_vm_storage_target_profile
        (profile_code, vm_id, label, mode, host, path, ssh_user, ssh_port, sort_order, updated_by)
      values
        ('development', 'dev-vm', 'Development VM ({hostname})', 'local', '{hostname}', '/', null, null, 10, 'seed'),
        ('uat', 'vm1-frontend', 'VM1 Frontend (10.14.1.22)', 'ssh', '10.14.1.22', '/', null, 22, 10, 'seed'),
        ('uat', 'vm2-service-be', 'VM2 Service BE (10.14.1.21)', 'ssh', '10.14.1.21', '/', null, 22, 20, 'seed'),
        ('uat', 'vm3-core-be', 'VM3 Core BE (10.14.1.20)', 'ssh', '10.14.1.20', '/', null, 22, 30, 'seed'),
        ('uat', 'vm4-central-db', 'VM4 Central DB (10.14.1.17)', 'ssh', '10.14.1.17', '/', null, 22, 40, 'seed'),
        ('uat', 'vm5-tenant-a-db', 'VM5 Tenant A DB (10.14.1.18)', 'ssh', '10.14.1.18', '/', null, 22, 50, 'seed'),
        ('uat', 'vm6-tenant-b-db', 'VM6 Tenant B DB (10.14.1.19)', 'ssh', '10.14.1.19', '/', null, 22, 60, 'seed'),
        ('uat', 'vm7-tenant-c-db', 'VM7 Tenant C DB (10.14.1.25)', 'ssh', '10.14.1.25', '/', null, 22, 70, 'seed')
      on conflict (profile_code, vm_id) do nothing;
    `);
  });
}

function getAlertCooldownMs() {
  if (Number.isFinite(VM_STORAGE_ALERT_COOLDOWN_MINUTES) && VM_STORAGE_ALERT_COOLDOWN_MINUTES >= 0) {
    return VM_STORAGE_ALERT_COOLDOWN_MINUTES * 60 * 1000;
  }
  return 30 * 60 * 1000;
}

async function recordVmStorageAlerts({ profile, threshold, vms, createdBy }) {
  const cooldownMs = getAlertCooldownMs();
  const now = new Date();
  const vmIds = vms.map((vm) => String(vm.id || '').trim()).filter(Boolean);
  if (vmIds.length === 0) return { logged: 0 };

  return withCentralDb(async (client) => {
    await client.query('begin');
    try {
      const prevRows = await client.query(
        `select vm_id, last_status, last_alert_at
         from monitor_vm_storage_state
         where profile_code = $1
           and vm_id = any($2::text[])`,
        [profile, vmIds],
      );

      const prevState = new Map(prevRows.rows.map((row) => [row.vm_id, row]));
      let logged = 0;

      for (const vm of vms) {
        const vmId = String(vm.id || '').trim();
        if (!vmId) continue;

        const status = String(vm.status || 'unknown');
        const prev = prevState.get(vmId);
        const availablePercent = Number.isFinite(vm.availablePercent) ? Number(vm.availablePercent) : null;
        const lastAlertAtMs = prev?.last_alert_at ? new Date(prev.last_alert_at).getTime() : 0;
        const cooledDown = !lastAlertAtMs || (Date.now() - lastAlertAtMs) >= cooldownMs;

        let severity = '';
        let eventType = '';
        let message = '';
        let shouldLog = false;

        if (status === 'critical') {
          if (!prev || prev.last_status !== 'critical' || cooledDown) {
            severity = 'critical';
            eventType = 'vm_storage_critical';
            message = `${vm.label} remaining free ${availablePercent == null ? 'N/A' : availablePercent.toFixed(2)}% below threshold ${threshold}%`;
            shouldLog = true;
          }
        } else if (status === 'healthy' && prev?.last_status === 'critical') {
          severity = 'info';
          eventType = 'vm_storage_recovered';
          message = `${vm.label} recovered to ${availablePercent == null ? 'N/A' : availablePercent.toFixed(2)}% free (threshold ${threshold}%)`;
          shouldLog = true;
        }

        if (shouldLog) {
          await client.query(
            `insert into monitor_alert_log
              (profile_code, vm_id, vm_label, host, severity, event_type, message, available_percent, threshold_percent, created_by)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [
              profile,
              vmId,
              String(vm.label || vmId),
              String(vm.host || ''),
              severity,
              eventType,
              message,
              availablePercent,
              threshold,
              createdBy,
            ],
          );
          logged += 1;
        }

        await client.query(
          `insert into monitor_vm_storage_state
            (profile_code, vm_id, last_status, last_available_percent, last_checked_at, last_alert_at)
           values ($1,$2,$3,$4,$5,$6)
           on conflict (profile_code, vm_id) do update
             set last_status = excluded.last_status,
                 last_available_percent = excluded.last_available_percent,
                 last_checked_at = excluded.last_checked_at,
                 last_alert_at = coalesce(excluded.last_alert_at, monitor_vm_storage_state.last_alert_at)`,
          [
            profile,
            vmId,
            status === 'healthy' || status === 'critical' ? status : 'unknown',
            availablePercent,
            now,
            shouldLog ? now : null,
          ],
        );
      }

      await client.query('commit');
      return { logged };
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  });
}

function resolveTemplate(value, hostname) {
  if (!value) return value;
  return String(value).replace(/\{hostname\}/g, hostname || '');
}

function normalizeProfile(profile) {
  const normalized = String(profile || MONITOR_PROFILE || 'development').trim().toLowerCase();
  return normalized || 'development';
}

function normalizeNode(input) {
  return {
    id: String(input.id || '').trim(),
    layer: String(input.layer || '').trim(),
    group: String(input.group || '').trim(),
    label: String(input.label || '').trim(),
    type: String(input.type || '').trim().toLowerCase(),
    endpoint: input.endpoint == null ? null : String(input.endpoint),
    displayEndpoint: input.displayEndpoint == null ? null : String(input.displayEndpoint),
    host: input.host == null ? null : String(input.host),
    port: input.port == null ? null : Number(input.port),
    displayHost: input.displayHost == null ? null : String(input.displayHost),
    displayPort: input.displayPort == null ? null : Number(input.displayPort),
    sortOrder: Number(input.sortOrder || input.sort_order || 100),
    isActive: input.isActive == null ? true : Boolean(input.isActive),
  };
}

function normalizeEdge(input) {
  const source = Array.isArray(input) ? String(input[0] || '').trim() : String(input.source || '').trim();
  const target = Array.isArray(input) ? String(input[1] || '').trim() : String(input.target || '').trim();
  const kind = String((Array.isArray(input) ? 'flow' : (input.kind || input.edgeKind || 'flow')) || 'flow').trim().toLowerCase() || 'flow';
  const lineStyle = String((Array.isArray(input) ? '' : (input.lineStyle || input.line_style || '')) || '').trim().toLowerCase()
    || (kind === 'flow' ? 'solid' : 'dashed');
  return {
    id: String((Array.isArray(input) ? '' : input.id) || '').trim() || buildEdgeId(source, target, kind),
    source,
    target,
    kind,
    label: String((Array.isArray(input) ? '' : (input.label || '')) || '').trim(),
    lineStyle,
    sortOrder: Number(input.sortOrder || input.sort_order || 100),
    isActive: input.isActive == null ? true : Boolean(input.isActive),
    detail: Array.isArray(input) || input.detail == null || typeof input.detail !== 'object' ? null : input.detail,
  };
}

function readNodeMeta(node, camelKey, snakeKey = camelKey) {
  if (!node || typeof node !== 'object') return null;
  if (node[camelKey] != null) return node[camelKey];
  if (snakeKey && node[snakeKey] != null) return node[snakeKey];
  return null;
}

function getNodeLabel(node, fallback = '未知節點') {
  const label = readNodeMeta(node, 'label');
  return label == null ? fallback : String(label).trim() || fallback;
}

function getNodeDisplayTarget(node) {
  const displayEndpoint = readNodeMeta(node, 'displayEndpoint', 'display_endpoint_url');
  if (displayEndpoint) return String(displayEndpoint);
  const displayHost = readNodeMeta(node, 'displayHost', 'display_host');
  const displayPort = readNodeMeta(node, 'displayPort', 'display_port');
  if (displayHost && displayPort) return `${displayHost}:${displayPort}`;
  const endpoint = readNodeMeta(node, 'endpoint', 'endpoint_url');
  if (endpoint) return String(endpoint);
  const host = readNodeMeta(node, 'host');
  const port = readNodeMeta(node, 'port');
  if (host && port) return `${host}:${port}`;
  return '-';
}

function getNodeProbeTarget(node) {
  const endpoint = readNodeMeta(node, 'endpoint', 'endpoint_url');
  if (endpoint) return String(endpoint);
  const host = readNodeMeta(node, 'host');
  const port = readNodeMeta(node, 'port');
  if (host && port) return `${host}:${port}`;
  return '-';
}

function getNodeStatusSummary(node) {
  const status = readNodeMeta(node, 'status');
  const message = readNodeMeta(node, 'message');
  const latencyMs = Number(readNodeMeta(node, 'latencyMs', 'latency_ms'));
  const parts = [];
  if (status) parts.push(String(status));
  if (message) parts.push(String(message));
  if (Number.isFinite(latencyMs)) parts.push(`${latencyMs}ms`);
  return parts.length > 0 ? parts.join(' / ') : '無資料';
}

function getEdgeKindLabel(kind) {
  if (kind === 'auth') return '驗證（JWT）';
  if (kind === 'session') return '工作階段（sid）';
  return '業務／資料流';
}

function makeObservabilityItems({ sourceNode, targetNode, successSignal, failureSignal, sourceOfTruth }) {
  const items = [];

  const push = (label, value) => {
    if (value == null) return;
    const normalized = String(value).trim();
    if (!normalized || normalized === '-') return;
    items.push({ label, value: normalized });
  };

  push('來源執行狀態', getNodeStatusSummary(sourceNode));
  push('目標執行狀態', getNodeStatusSummary(targetNode));
  push('顯示目標', getNodeDisplayTarget(targetNode));
  push('探測目標', getNodeProbeTarget(targetNode));
  push('成功訊號', successSignal);
  push('失敗訊號', failureSignal);
  push('資料來源', sourceOfTruth);
  return items;
}

function makeEdgeDetail({ edge, sourceNode, targetNode, title, summary, steps, successSignal, failureSignal, sourceOfTruth }) {
  return {
    flow: {
      kindLabel: getEdgeKindLabel(edge.kind),
      title,
      summary,
      source: getNodeLabel(sourceNode, edge.source),
      target: getNodeLabel(targetNode, edge.target),
    },
    steps: Array.isArray(steps) ? steps : [],
    observability: makeObservabilityItems({
      sourceNode,
      targetNode,
      successSignal,
      failureSignal,
      sourceOfTruth,
    }),
  };
}

function buildEdgeDetail(edge, sourceNode, targetNode) {
  const sourceLabel = getNodeLabel(sourceNode, edge.source);
  const targetLabel = getNodeLabel(targetNode, edge.target);

  if (edge.kind === 'auth') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 經由 ${targetLabel} 進行驗證`,
      summary: `${sourceLabel} 在受保護操作繼續前，會委派 ${targetLabel} 進行 JWT 驗證。`,
      steps: [
        `${sourceLabel} 會從進入請求中取出 bearer token 或轉送的身分資訊。`,
        `${sourceLabel} 會呼叫 ${targetLabel} 提供的共用驗證流程。`,
        `${targetLabel} 會驗證簽章、到期時間、公司代碼與帳號角色 claims。`,
        `${sourceLabel} 僅會在標準化身分內容通過後才繼續處理。`,
      ],
      successSignal: 'JWT 驗證回傳可信任的身分內容後，受保護 API 才會繼續執行。',
      failureSignal: '若發生 401、403、逾時或簽章驗證失敗，受保護請求流程會被阻擋。',
      sourceOfTruth: 'SSO 驗證流程',
    });
  }

  if (edge.kind === 'session') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 在 ${targetLabel} 檢查工作階段狀態`,
      summary: `${sourceLabel} 會先確認 sid 仍然有效，才繼續需要 session 的存取流程。`,
      steps: [
        `${sourceLabel} 會從 cookie 或標準化驗證內容取出 sid。`,
        `${sourceLabel} 會向 ${targetLabel} 查詢 key 是否存在、TTL 與撤銷狀態。`,
        `Session 中繼資料會回映到當前呼叫者的身分與可存取期間。`,
        `${sourceLabel} 會在回傳資料前拒絕已過期、缺失或已撤銷的 session。`,
      ],
      successSignal: 'Redis 以健康延遲回傳有效 sid，請求得以維持授權狀態。',
      failureSignal: '若 key 缺失、TTL 到期、逾時或連線遭拒，session 型存取會被終止。',
      sourceOfTruth: 'Redis session keyspace',
    });
  }

  if (edge.label === 'Login / Validate') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 將登入流程送往 ${targetLabel}`,
      summary: '互動式登入會進入 SSO 控制平面，並在該處處理帳密、MFA 與工作階段簽發。',
      steps: [
        `${sourceLabel} 會送出組織代碼、帳號、密碼以及驗證碼或 MFA 輸入。`,
        `${targetLabel} 會解析公司內容並根據身分資料驗證憑證。`,
        `${targetLabel} 會簽發 JWT 與 sid，並保存 session 狀態供下游驗證使用。`,
        `${sourceLabel} 會保存驗證結果並將使用者導向入口殼層。`,
      ],
      successSignal: '登入成功回應後，使用者會被導向已驗證的入口流程。',
      failureSignal: '若帳密被拒、MFA 失敗、逾時或上游錯誤，使用者會停留在登入步驟。',
      sourceOfTruth: '中央身分資料與 SSO 登入流程',
    });
  }

  if (edge.label === 'Validate Session') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 向 ${targetLabel} 驗證既有工作階段`,
      summary: '入口殼層會檢查目前的 JWT 與 sid 是否仍代表有效的已登入使用者。',
      steps: [
        `${sourceLabel} 會帶著既有 cookie 或 token 內容載入。`,
        `${targetLabel} 會在允許入口存取前驗證 JWT claims 與關聯 session 狀態。`,
        `使用者身分與可用的應用程式內容會回傳給入口殼層。`,
        `${sourceLabel} 會開啟入口畫面，或將瀏覽器導回登入頁。`,
      ],
      successSignal: '入口殼層可維持開啟，並以目前身分正常顯示應用程式入口。',
      failureSignal: '若 token 過期、sid 已撤銷、逾時或服務中斷，使用者會被導回登入。',
      sourceOfTruth: 'SSO 驗證流程與 Redis session 狀態',
    });
  }

  if (edge.label === 'Business API') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 呼叫 ${targetLabel} 的業務 API`,
      summary: '租戶管理前端流量會進入受保護的服務路由，在該處協調驗證、路由與租戶操作。',
      steps: [
        `${sourceLabel} 會呼叫 ${targetLabel} 對外提供的受保護租戶管理路由。`,
        `${targetLabel} 會先驗證驗證狀態與 session 依賴，再繼續業務流程。`,
        `${targetLabel} 會讀取請求所需的中央路由或租戶資料。`,
        `結構化的業務結果會回傳給前端顯示與操作使用。`,
      ],
      successSignal: '前端操作能以健康延遲取得預期資料或異動結果。',
      failureSignal: '若驗證被拒、控制平面查詢失敗、租戶 DB 錯誤或逾時，業務流程會中斷。',
      sourceOfTruth: '租戶管理 API 契約',
    });
  }

  if (edge.label === 'Monitoring API') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 向 ${targetLabel} 取得即時監控資料`,
      summary: 'System Monitor 前端會向監控後端取得拓樸、儲存與活動視圖。',
      steps: [
        `${sourceLabel} 會請求目前的拓樸、VM 儲存、登入紀錄與活動資料流。`,
        `${targetLabel} 會對所選設定檔展開健康探測並讀取控制平面中繼資料。`,
        `${targetLabel} 會將結果彙整為標準化的執行期 payload。`,
        `${sourceLabel} 會呈現即時架構圖、儲存狀態與活動時間軸。`,
      ],
      successSignal: '拓樸與監控面板能依最新健康狀態與時間戳記刷新。',
      failureSignal: '若監控路徑失敗，前端會出現資料過期、請求錯誤或空白面板。',
      sourceOfTruth: '系統監控 API 回應內容',
    });
  }

  if (edge.label === 'Session Store') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 在 ${targetLabel} 保存並讀取工作階段狀態`,
      summary: 'SSO 控制平面會以 Redis 作為登入、驗證、登出與撤銷流程中的即時 session 權威來源。',
      steps: [
        `${sourceLabel} 會依 sid 與使用者內容計算 session key。`,
        `${targetLabel} 會為目前 session 保存 TTL、登入中繼資料與撤銷狀態。`,
        `${sourceLabel} 會在驗證、登出與全域登出流程中讀取或更新 session 紀錄。`,
        `最終的 session 狀態會決定使用者是否仍維持已登入。`,
      ],
      successSignal: '驗證生命週期相關操作可用健康延遲讀寫 session key。',
      failureSignal: '若連線遭拒、逾時或缺少 session 紀錄，登入驗證將無法穩定運作。',
      sourceOfTruth: 'Redis session 紀錄',
    });
  }

  if (edge.label === 'Identity / MFA' || edge.label === 'Identity') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 從 ${targetLabel} 查詢身分控制資料`,
      summary: '在回傳驗證結果前，身分、MFA 與帳號政策檢查都依賴中央控制平面資料。',
      steps: [
        `${sourceLabel} 會從 ${targetLabel} 載入使用者身分紀錄與相關政策中繼資料。`,
        `系統會評估密碼狀態、帳號類型、MFA 要求與租戶對應。`,
        `${sourceLabel} 會決定登入流程應簽發、挑戰或拒絕。`,
        `與稽核相關的身分異動會回寫至中央控制資料。`,
      ],
      successSignal: '身分資料可正常讀取，並在無明顯劣化延遲下回傳驗證決策。',
      failureSignal: '若身分資料缺失、DB 故障或逾時，登入與 MFA 流程將無法正確處理。',
      sourceOfTruth: '中央身分與控制平面資料表',
    });
  }

  if (edge.label === 'Registry / Control Plane') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 從 ${targetLabel} 解析租戶路由`,
      summary: '租戶管理會依賴中央註冊與中繼資料，在執行租戶範圍工作前找出正確的有效租戶端點。',
      steps: [
        `${sourceLabel} 會從 ${targetLabel} 讀取租戶註冊與端點中繼資料。`,
        `系統會為指定公司或租戶序號解析出有效的租戶路由。`,
        `當路由或狀態變更時，控制平面異動會回寫至中央中繼資料。`,
        `解析完成的端點會再用於下游租戶資料庫操作。`,
      ],
      successSignal: '租戶路由可解析到有效端點，下游租戶操作得以繼續執行。',
      failureSignal: '若註冊中繼資料缺失、路由未啟用或 DB 逾時，租戶操作將無法安全導向。',
      sourceOfTruth: '中央 tenant_registry 與 tenant_db_endpoint 資料表',
    });
  }

  if (edge.label === 'Topology / Registry Metadata' || edge.label === 'Control Data') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 從 ${targetLabel} 讀取拓樸中繼資料`,
      summary: 'System Monitor 會使用中央控制平面紀錄，將原始檢查結果轉成具環境語意的架構地圖。',
      steps: [
        `${sourceLabel} 會載入路由設定檔、服務中繼資料與有效租戶端點定義。`,
        `系統會將拓樸資料來源標準化成所選設定檔的節點與連線結構。`,
        `即時探測結果會與路由中繼資料合併。`,
        `最終 payload 會用於拓樸畫面、摘要與操作人員診斷資訊。`,
      ],
      successSignal: '執行期探測結果會結合路由中繼資料，並在 UI 中一致呈現。',
      failureSignal: '若控制平面中繼資料不可用，拓樸會退回 env 預設值或出現不完整資訊。',
      sourceOfTruth: '監控路由設定檔與中央控制資料',
    });
  }

  if (edge.label === 'Tenant Data' || edge.label === 'Data') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 對 ${targetLabel} 執行租戶範圍資料流程`,
      summary: `${sourceLabel} 會使用已解析的有效租戶端點，在 ${targetLabel} 內讀取或異動業務資料。`,
      steps: [
        `${sourceLabel} 會為指定公司或租戶解析出有效租戶端點。`,
        `系統會對 ${targetLabel} 開啟租戶範圍的 DB 連線。`,
        `業務查詢或異動會在選定資料庫中的租戶資料表上執行。`,
        `服務會將資料庫結果轉回上游消費者所需的回應格式。`,
      ],
      successSignal: '租戶查詢可成功連線，並在選定租戶 DB 上完成業務操作。',
      failureSignal: '若路由錯配、TCP 失敗、DB 逾時或查詢錯誤，租戶範圍操作會被中斷。',
      sourceOfTruth: '已解析租戶端點與租戶資料庫狀態',
    });
  }

  if (edge.label === 'Service Health') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} 經由 ${targetLabel} 檢查服務健康狀態`,
      summary: '監控後端會探測下游服務健康狀態，以判定執行期可用性並呈現操作狀態。',
      steps: [
        `${sourceLabel} 會呼叫 ${targetLabel} 對外提供的健康檢查端點。`,
        `回傳的狀態碼與延遲會被標準化成健康判定結果。`,
        `健康結果會整合進監控摘要與拓樸狀態。`,
        `操作人員可依此執行期狀態診斷可用性問題。`,
      ],
      successSignal: '健康端點穩定回傳 200，且下游服務維持健康狀態。',
      failureSignal: '若逾時、連線遭拒或健康端點回傳非 2xx，下游服務會被標示為異常。',
      sourceOfTruth: '下游服務健康檢查端點',
    });
  }

  return makeEdgeDetail({
    edge,
    sourceNode,
    targetNode,
    title: `${sourceLabel} -> ${targetLabel}`,
    summary: `${sourceLabel} 在標記為「${edge.label || edge.kind}」的執行期路徑上依賴 ${targetLabel}。`,
    steps: [
      `${sourceLabel} 會先向 ${targetLabel} 發起請求或建立連線。`,
      `目標端點會解析並處理此連線所代表的操作。`,
      `執行期狀態與 payload 會回傳給上游呼叫端。`,
      `只有在依賴維持健康時，上游流程才會繼續。`,
    ],
    successSignal: '依賴保持可達，上游執行期路徑即可成功完成。',
    failureSignal: '若發生連線問題、逾時或執行期錯誤，上游路徑會被中斷。',
    sourceOfTruth: '目前執行期依賴圖',
  });
}

function enrichEdgesWithDetails(nodes, edges) {
  const normalizedEdges = edges.map((edge) => normalizeEdge(edge));
  const nodeLookup = new Map();

  nodes.forEach((node) => {
    const nodeId = String(readNodeMeta(node, 'id') || '').trim();
    if (nodeId) nodeLookup.set(nodeId, node);
  });

  return normalizedEdges.map((edge) => {
    if (edge.detail && typeof edge.detail === 'object') return edge;
    return {
      ...edge,
      detail: buildEdgeDetail(edge, nodeLookup.get(edge.source), nodeLookup.get(edge.target)),
    };
  });
}

function getStorageCriticalThreshold() {
  if (
    Number.isFinite(VM_STORAGE_CRITICAL_FREE_PERCENT) &&
    VM_STORAGE_CRITICAL_FREE_PERCENT >= 0 &&
    VM_STORAGE_CRITICAL_FREE_PERCENT <= 100
  ) {
    return VM_STORAGE_CRITICAL_FREE_PERCENT;
  }
  return 10;
}

function parseDfLine(stdout) {
  const lines = String(stdout || '').trim().split('\n').filter(Boolean);
  if (lines.length < 2) throw new Error('Unexpected df output');
  const dataLine = lines[lines.length - 1];
  const cols = dataLine.trim().split(/\s+/);
  if (cols.length < 6) throw new Error('Unexpected df columns');

  const totalKb = Number(cols[1]);
  const usedKb = Number(cols[2]);
  const availableKb = Number(cols[3]);
  const usedPercent = Number(String(cols[4]).replace('%', ''));
  if (![totalKb, usedKb, availableKb, usedPercent].every(Number.isFinite)) {
    throw new Error('Invalid numeric values from df');
  }

  const availablePercent = Math.max(0, Math.min(100, 100 - usedPercent));
  return {
    totalBytes: totalKb * 1024,
    usedBytes: usedKb * 1024,
    availableBytes: availableKb * 1024,
    usedPercent,
    availablePercent,
  };
}

async function readDiskUsageLocal(path) {
  const { stdout } = await execFileAsync('df', ['-kP', path], {
    timeout: 5000,
    maxBuffer: 128 * 1024,
  });
  return parseDfLine(stdout);
}

function getSshConnectTimeoutSec() {
  if (Number.isFinite(VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC) && VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC > 0 && VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC <= 30) {
    return VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC;
  }
  return 4;
}

async function readDiskUsageSsh(target) {
  const sshUser = String(target.sshUser || VM_STORAGE_SSH_USER || '').trim();
  const sshHost = String(target.sshHost || target.host || '').trim();
  const sshPort = Number(target.sshPort || 22);
  const timeoutSec = getSshConnectTimeoutSec();

  if (!sshUser) throw new Error('Missing sshUser');
  if (!sshHost) throw new Error('Missing sshHost');
  if (!Number.isFinite(sshPort) || sshPort <= 0) throw new Error('Invalid sshPort');

  const args = [
    '-o', 'BatchMode=yes',
    '-o', `ConnectTimeout=${timeoutSec}`,
  ];

  if (!VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING) {
    args.push('-o', 'StrictHostKeyChecking=no', '-o', 'UserKnownHostsFile=/dev/null');
  }
  if (VM_STORAGE_SSH_KEY_PATH) {
    args.push('-i', VM_STORAGE_SSH_KEY_PATH);
  }

  args.push('-p', String(sshPort), `${sshUser}@${sshHost}`, `df -kP ${target.path || '/'}`);

  const { stdout } = await execFileAsync('ssh', args, {
    timeout: (timeoutSec + 2) * 1000,
    maxBuffer: 128 * 1024,
  });
  return parseDfLine(stdout);
}

function parseVmStorageTargets(defaultHostname) {
  if (!VM_STORAGE_TARGETS) {
    return [
      {
        id: 'dev-vm',
        label: `Development VM (${defaultHostname})`,
        mode: 'local',
        host: defaultHostname,
        path: VM_STORAGE_LOCAL_PATH,
      },
    ];
  }

  try {
    const raw = JSON.parse(VM_STORAGE_TARGETS);
    if (!Array.isArray(raw)) throw new Error('VM_STORAGE_TARGETS should be an array');

    const targets = raw
      .map((item, index) => ({
        id: String(item.id || `vm-${index + 1}`).trim(),
        label: String(item.label || item.host || `VM-${index + 1}`).trim(),
        mode: String(item.mode || 'local').trim().toLowerCase(),
        host: String(item.host || defaultHostname).trim(),
        path: String(item.path || '/').trim() || '/',
        sshUser: item.sshUser ? String(item.sshUser).trim() : '',
        sshHost: item.sshHost ? String(item.sshHost).trim() : '',
        sshPort: item.sshPort == null ? 22 : Number(item.sshPort),
      }))
      .filter((item) => item.id && item.label && item.host);

    if (targets.length > 0) return targets;
  } catch (error) {
    addActivity('error', 'Invalid VM_STORAGE_TARGETS', { error: error.message || String(error) });
  }

  return [
    {
      id: 'dev-vm',
      label: `Development VM (${defaultHostname})`,
      mode: 'local',
      host: defaultHostname,
      path: VM_STORAGE_LOCAL_PATH,
    },
  ];
}

async function collectVmStorage(target, threshold) {
  try {
    let usage;
    if (target.mode === 'local') {
      usage = await readDiskUsageLocal(target.path);
    } else if (target.mode === 'ssh') {
      usage = await readDiskUsageSsh(target);
    } else {
      return {
        id: target.id,
        label: target.label,
        host: target.host,
        path: target.path,
        status: 'unknown',
        message: `Unsupported mode: ${target.mode}`,
      };
    }

    const status = usage.availablePercent < threshold ? 'critical' : 'healthy';
    return {
      id: target.id,
      label: target.label,
      host: target.host,
      path: target.path,
      status,
      message: status === 'critical'
        ? `Free space below ${threshold}%`
        : 'Disk usage normal',
      ...usage,
    };
  } catch (error) {
    return {
      id: target.id,
      label: target.label,
      host: target.host,
      path: target.path,
      status: 'unknown',
      message: error.message || 'Disk usage check failed',
    };
  }
}

async function upsertRoutingProfile({ profile, nodes, edges, updatedBy = 'api', prune = false }) {
  return withCentralDb(async (client) => {
    await client.query('begin');
    try {
      for (const raw of nodes) {
        const n = normalizeNode(raw);
        if (!n.id || !n.layer || !n.group || !n.label || !['http', 'tcp'].includes(n.type)) {
          throw new Error(`Invalid node payload: ${JSON.stringify(raw)}`);
        }
        if (n.type === 'http' && !n.endpoint) throw new Error(`HTTP node endpoint is required: ${n.id}`);
        if (n.type === 'tcp' && (!n.host || !Number.isFinite(n.port))) throw new Error(`TCP node host/port is required: ${n.id}`);

        await client.query(
          `insert into monitor_service_target_profile
            (profile_code, node_id, layer, group_name, label, check_type, endpoint_url, display_endpoint_url, host, port, display_host, display_port, is_active, sort_order, updated_at, updated_by)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now(), $15)
           on conflict (profile_code, node_id) do update
             set layer = excluded.layer,
                 group_name = excluded.group_name,
                 label = excluded.label,
                 check_type = excluded.check_type,
                 endpoint_url = excluded.endpoint_url,
                 display_endpoint_url = excluded.display_endpoint_url,
                 host = excluded.host,
                 port = excluded.port,
                 display_host = excluded.display_host,
                 display_port = excluded.display_port,
                 is_active = excluded.is_active,
                 sort_order = excluded.sort_order,
                 updated_at = now(),
                 updated_by = excluded.updated_by`,
          [
            profile,
            n.id,
            n.layer,
            n.group,
            n.label,
            n.type,
            n.endpoint,
            n.displayEndpoint,
            n.host,
            n.port,
            n.displayHost,
            n.displayPort,
            n.isActive,
            n.sortOrder,
            updatedBy,
          ],
        );
      }

      for (const raw of edges) {
        const e = normalizeEdge(raw);
        if (!e.id || !e.source || !e.target) {
          throw new Error(`Invalid edge payload: ${JSON.stringify(raw)}`);
        }

        await client.query(
          `insert into monitor_service_edge_profile
            (profile_code, edge_id, source_node_id, target_node_id, edge_kind, label, line_style, is_active, sort_order, updated_at, updated_by)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now(), $10)
           on conflict (profile_code, edge_id) do update
             set source_node_id = excluded.source_node_id,
                 target_node_id = excluded.target_node_id,
                 edge_kind = excluded.edge_kind,
                 label = excluded.label,
                 line_style = excluded.line_style,
                 is_active = excluded.is_active,
                 sort_order = excluded.sort_order,
                 updated_at = now(),
                 updated_by = excluded.updated_by`,
          [profile, e.id, e.source, e.target, e.kind, e.label || null, e.lineStyle, e.isActive, e.sortOrder, updatedBy],
        );
      }

      if (prune) {
        const nodeIds = nodes.map((n) => normalizeNode(n).id).filter(Boolean);
        const edgeIds = edges.map((e) => normalizeEdge(e).id).filter(Boolean);

        if (nodeIds.length > 0) {
          await client.query(
            `delete from monitor_service_target_profile
             where profile_code = $1
               and node_id <> all($2::text[])`,
            [profile, nodeIds],
          );
        }
        if (edgeIds.length > 0) {
          await client.query(
            `delete from monitor_service_edge_profile
             where profile_code = $1
               and edge_id <> all($2::text[])`,
            [profile, edgeIds],
          );
        }
      }

      await client.query('commit');
      return { ok: true, profile, nodes: nodes.length, edges: edges.length, prune };
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  });
}

async function syncDevelopmentRoutingProfile() {
  const centralDbDisplayPort = readEnvPort('MONITOR_CENTRAL_DB_DISPLAY_PORT', readEnvPort('CENTRAL_DB_DISPLAY_PORT', 5443));
  const tenantDbDisplayBasePort = readEnvPort('MONITOR_TENANT_DB_DISPLAY_PORT_BASE', readEnvPort('TENANT_DB_DISPLAY_PORT_BASE', centralDbDisplayPort));
  const dynamicTenantDbTargets = await loadDynamicDevelopmentTenantDbTargets('{hostname}', tenantDbDisplayBasePort);
  const { nodes, edges } = buildDevelopmentDockerTargets('{hostname}', dynamicTenantDbTargets);
  return upsertRoutingProfile({
    profile: 'development',
    nodes,
    edges,
    updatedBy: 'seed',
    prune: true,
  });
}

async function deleteRoutingNode({ profile, nodeId }) {
  return withCentralDb(async (client) => {
    const inUse = await client.query(
      `select edge_id
       from monitor_service_edge_profile
       where profile_code = $1
         and is_active = true
         and (source_node_id = $2 or target_node_id = $2)
       limit 1`,
      [profile, nodeId],
    );
    if (inUse.rowCount > 0) {
      throw new Error(`Node ${nodeId} is referenced by edge ${inUse.rows[0].edge_id}. Delete edge first.`);
    }

    const result = await client.query(
      `delete from monitor_service_target_profile
       where profile_code = $1
         and node_id = $2`,
      [profile, nodeId],
    );
    return { deleted: result.rowCount > 0 };
  });
}

async function deleteRoutingEdge({ profile, edgeId }) {
  return withCentralDb(async (client) => {
    const result = await client.query(
      `delete from monitor_service_edge_profile
       where profile_code = $1
         and edge_id = $2`,
      [profile, edgeId],
    );
    return { deleted: result.rowCount > 0 };
  });
}

async function loadRoutingFromCentralDb(profileCode, hostname) {
  return withCentralDb(async (client) => {
    const nodeRows = await client.query(`
      select node_id, layer, group_name, label, check_type, endpoint_url, display_endpoint_url, host, port, display_host, display_port
      from monitor_service_target_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, node_id asc
    `, [profileCode]);

    const edgeRows = await client.query(`
      select edge_id, source_node_id, target_node_id, edge_kind, label, line_style, sort_order
      from monitor_service_edge_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, edge_id asc
    `, [profileCode]);

    const nodes = nodeRows.rows.map((r) => ({
      id: r.node_id,
      layer: r.layer,
      group: r.group_name,
      label: r.label,
      type: r.check_type,
      endpoint: resolveTemplate(r.endpoint_url || undefined, hostname) || undefined,
      displayEndpoint: resolveTemplate(r.display_endpoint_url || undefined, hostname) || undefined,
      host: resolveTemplate(r.host || undefined, hostname) || undefined,
      port: r.port == null ? undefined : Number(r.port),
      displayHost: resolveTemplate(r.display_host || undefined, hostname) || undefined,
      displayPort: r.display_port == null ? undefined : Number(r.display_port),
    }));

    const edges = edgeRows.rows.map((r) => ({
      id: r.edge_id,
      source: r.source_node_id,
      target: r.target_node_id,
      kind: String(r.edge_kind || 'flow').toLowerCase(),
      label: r.label || '',
      lineStyle: String(r.line_style || '').toLowerCase() || (String(r.edge_kind || 'flow').toLowerCase() === 'flow' ? 'solid' : 'dashed'),
      sortOrder: Number(r.sort_order || 100),
      isActive: true,
    }));
    if (nodes.length === 0 || edges.length === 0) {
      throw new Error(`No routing data found for profile=${profileCode}`);
    }
    return { nodes, edges };
  });
}

async function loadVmStorageTargetsFromCentralDb(profileCode, hostname) {
  return withCentralDb(async (client) => {
    const rows = await client.query(`
      select vm_id, label, mode, host, path, ssh_user, ssh_port
      from monitor_vm_storage_target_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, vm_id asc
    `, [profileCode]);

    if (rows.rowCount === 0) {
      throw new Error(`No vm storage targets found for profile=${profileCode}`);
    }

    return rows.rows.map((row) => ({
      id: row.vm_id,
      label: resolveTemplate(row.label || row.vm_id, hostname),
      mode: String(row.mode || 'local').toLowerCase(),
      host: resolveTemplate(row.host || hostname, hostname),
      path: row.path || '/',
      sshUser: row.ssh_user || '',
      sshPort: row.ssh_port == null ? 22 : Number(row.ssh_port),
    }));
  });
}

async function checkHttp(endpoint, timeoutMs = 3000) {
  const start = Date.now();
  try {
    const response = await axios.get(endpoint, { timeout: timeoutMs, validateStatus: () => true });
    const latency = Date.now() - start;
    const ok = response.status >= 200 && response.status < 500;
    return {
      status: ok ? 'healthy' : 'unhealthy',
      latencyMs: latency,
      message: `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      latencyMs: Date.now() - start,
      message: error.code || error.message || 'HTTP error',
    };
  }
}

function checkTcp(host, port, timeoutMs = 3000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (status, message) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve({ status, latencyMs: Date.now() - start, message });
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish('healthy', 'TCP connected'));
    socket.once('timeout', () => finish('unhealthy', 'TCP timeout'));
    socket.once('error', (err) => finish('unhealthy', err.code || err.message || 'TCP error'));

    socket.connect(port, host);
  });
}

app.get('/health', (req, res) => {
  return res.json({ status: 'ok', service: 'system-monitor-backend' });
});

app.get('/api/monitor/routing', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || 'localhost').split(':')[0];
  try {
    let routing;
    if (usesRuntimeDevelopmentRouting(profile)) {
      const centralDbDisplayPort = readEnvPort('MONITOR_CENTRAL_DB_DISPLAY_PORT', readEnvPort('CENTRAL_DB_DISPLAY_PORT', 5443));
      const tenantDbDisplayBasePort = readEnvPort('MONITOR_TENANT_DB_DISPLAY_PORT_BASE', readEnvPort('TENANT_DB_DISPLAY_PORT_BASE', centralDbDisplayPort));
      const dynamicTenantDbTargets = await loadDynamicDevelopmentTenantDbTargets(hostname, tenantDbDisplayBasePort);
      routing = buildDevelopmentDockerTargets(hostname, dynamicTenantDbTargets);
    } else {
      routing = await loadRoutingFromCentralDb(profile, hostname);
    }
    return res.json({
      profile,
      source: usesRuntimeDevelopmentRouting(profile) ? 'runtime_env' : CENTRAL_DATABASE_NAME,
      nodes: routing.nodes,
      edges: enrichEdgesWithDetails(routing.nodes, routing.edges),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load routing', profile });
  }
});

app.get('/api/monitor/vm-storage-targets', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || 'localhost').split(':')[0];

  try {
    const targets = await loadVmStorageTargetsFromCentralDb(profile, hostname);
    return res.json({ profile, source: CENTRAL_DATABASE_NAME, targets });
  } catch (error) {
    const targets = parseVmStorageTargets(hostname);
    return res.json({
      profile,
      source: 'env_fallback',
      message: error.message || 'Failed to load vm storage targets from central db',
      targets,
    });
  }
});

app.post('/api/monitor/routing/sync', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.body.profile);
  const nodes = Array.isArray(req.body.nodes) ? req.body.nodes : [];
  const edges = Array.isArray(req.body.edges) ? req.body.edges : [];
  const prune = Boolean(req.body.prune);
  const updatedBy = req.user?.email || 'api';

  if (nodes.length === 0 || edges.length === 0) {
    return res.status(400).json({ message: 'nodes and edges are required' });
  }

  try {
    const result = await upsertRoutingProfile({ profile, nodes, edges, updatedBy, prune });
    addActivity('routing', `Routing sync for profile=${profile}`, { nodes: nodes.length, edges: edges.length, prune, updatedBy });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Routing sync failed', profile });
  }
});

app.delete('/api/monitor/routing/:profile/nodes/:nodeId', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.params.profile);
  const nodeId = String(req.params.nodeId || '').trim();
  if (!nodeId) return res.status(400).json({ message: 'nodeId is required' });

  try {
    const result = await deleteRoutingNode({ profile, nodeId });
    addActivity('routing', `Delete node ${nodeId} for profile=${profile}`, { deleted: result.deleted, by: req.user?.email || 'api' });
    if (!result.deleted) return res.status(404).json({ message: 'Node not found', profile, nodeId });
    return res.json({ ok: true, profile, nodeId, deleted: true });
  } catch (error) {
    return res.status(409).json({ message: error.message || 'Delete node failed', profile, nodeId });
  }
});

app.delete('/api/monitor/routing/:profile/edges/:edgeId', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.params.profile);
  const edgeId = String(req.params.edgeId || '').trim();
  if (!edgeId) return res.status(400).json({ message: 'edgeId is required' });

  try {
    const result = await deleteRoutingEdge({ profile, edgeId });
    addActivity('routing', `Delete edge ${edgeId} for profile=${profile}`, { deleted: result.deleted, by: req.user?.email || 'api' });
    if (!result.deleted) return res.status(404).json({ message: 'Edge not found', profile, edgeId });
    return res.json({ ok: true, profile, edgeId, deleted: true });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Delete edge failed', profile, edgeId });
  }
});

app.get('/api/monitor/topology', centralAdminOnly, async (req, res) => {
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || '10.14.1.22').split(':')[0];
  const profile = normalizeProfile(req.query.profile);
  let routing;
  let source = CENTRAL_DATABASE_NAME;
  if (usesRuntimeDevelopmentRouting(profile)) {
    const centralDbDisplayPort = readEnvPort('MONITOR_CENTRAL_DB_DISPLAY_PORT', readEnvPort('CENTRAL_DB_DISPLAY_PORT', 5443));
    const tenantDbDisplayBasePort = readEnvPort('MONITOR_TENANT_DB_DISPLAY_PORT_BASE', readEnvPort('TENANT_DB_DISPLAY_PORT_BASE', centralDbDisplayPort));
    const dynamicTenantDbTargets = await loadDynamicDevelopmentTenantDbTargets(hostname, tenantDbDisplayBasePort);
    routing = buildDevelopmentDockerTargets(hostname, dynamicTenantDbTargets);
    source = 'runtime_env';
  } else {
    try {
      routing = await loadRoutingFromCentralDb(profile, hostname);
    } catch (error) {
      console.warn('[system-monitor] load routing from central db failed, use fallback:', error.message || error);
      routing = buildTargetsFallback(hostname, profile);
      source = 'fallback';
    }
  }

  const checks = await Promise.all(
    routing.nodes.map(async (target) => {
      if (target.type === 'http') {
        const result = await checkHttp(target.endpoint);
        return { ...target, ...result };
      }
      const result = await checkTcp(target.host, target.port);
      return { ...target, ...result };
    }),
  );

  const unhealthyCount = checks.filter((x) => x.status !== 'healthy').length;
  addActivity('monitor', `Topology check by ${req.user.email || req.user.sub || 'admin'}`, { unhealthyCount });

  return res.json({
    checkedAt: new Date().toISOString(),
    profile,
    source,
    summary: {
      total: checks.length,
      healthy: checks.length - unhealthyCount,
      unhealthy: unhealthyCount,
    },
    nodes: checks,
    edges: enrichEdgesWithDetails(checks, routing.edges),
  });
});

app.get('/api/monitor/vm-storage', centralAdminOnly, async (req, res) => {
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || 'localhost').split(':')[0];
  const profile = normalizeProfile(req.query.profile);
  const threshold = getStorageCriticalThreshold();
  let targets;
  let source = CENTRAL_DATABASE_NAME;
  try {
    targets = await loadVmStorageTargetsFromCentralDb(profile, hostname);
  } catch (error) {
    console.warn('[system-monitor] load vm storage targets from central db failed, use fallback:', error.message || error);
    targets = parseVmStorageTargets(hostname);
    source = 'env_fallback';
  }
  const vms = await Promise.all(targets.map((target) => collectVmStorage(target, threshold)));

  const critical = vms.filter((vm) => vm.status === 'critical').length;
  const healthy = vms.filter((vm) => vm.status === 'healthy').length;
  const unknown = vms.filter((vm) => vm.status === 'unknown').length;

  addActivity('monitor', `VM storage check by ${req.user.email || req.user.sub || 'admin'}`, {
    total: vms.length,
    critical,
    healthy,
    unknown,
  });

  let alertResult = { logged: 0 };
  try {
    alertResult = await recordVmStorageAlerts({
      profile,
      threshold,
      vms,
      createdBy: req.user?.email || req.user?.sub || 'system-monitor',
    });
    if (alertResult.logged > 0) {
      addActivity('audit', `VM storage alerts logged for profile=${profile}`, { logged: alertResult.logged });
    }
  } catch (error) {
    console.warn('[system-monitor] failed to persist vm storage alerts:', error.message || error);
    addActivity('error', 'Failed to persist vm storage alerts', { error: error.message || String(error) });
  }

  return res.json({
    checkedAt: new Date().toISOString(),
    profile,
    source,
    thresholdRemainingPercent: threshold,
    summary: {
      total: vms.length,
      healthy,
      critical,
      unknown,
    },
    alerts: {
      persisted: true,
      logged: alertResult.logged,
    },
    vms,
  });
});

app.get('/api/monitor/alerts', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  const limit = Math.max(1, Math.min(200, Number(req.query.limit || 50)));
  try {
    const rows = await withCentralDb(async (client) => {
      const result = await client.query(
        `select id, profile_code, vm_id, vm_label, host, severity, event_type, message,
                available_percent, threshold_percent, created_at, created_by
         from monitor_alert_log
         where profile_code = $1
         order by created_at desc
         limit $2`,
        [profile, limit],
      );
      return result.rows;
    });
    addActivity('audit', `Fetched monitor alerts profile=${profile}`, { count: rows.length });
    return res.json({ profile, count: rows.length, data: rows });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load monitor alerts', profile });
  }
});

app.get('/api/monitor/login-logs', centralAdminOnly, async (req, res) => {
  try {
    const response = await axios.get(LOGIN_HISTORY_URL, {
      headers: { Authorization: `Bearer ${req.token}` },
      timeout: 5000,
      validateStatus: () => true,
    });

    addActivity('audit', 'Fetched login logs', { status: response.status });

    if (response.status >= 400) {
      return res.json({
        source: LOGIN_HISTORY_URL,
        degraded: true,
        message: 'Upstream login-history API returned error',
        upstreamStatus: response.status,
        upstreamBody: response.data,
        data: { data: [] },
      });
    }

    return res.json({
      source: LOGIN_HISTORY_URL,
      data: response.data,
    });
  } catch (error) {
    addActivity('error', 'Failed to fetch login logs', { error: error.message });
    return res.json({
      source: LOGIN_HISTORY_URL,
      degraded: true,
      message: 'Failed to fetch login logs',
      error: error.message,
      data: { data: [] },
    });
  }
});

app.get('/api/monitor/activity-logs', centralAdminOnly, (req, res) => {
  return res.json({
    count: activityLogs.length,
    data: activityLogs,
  });
});

app.listen(PORT, () => {
  console.log(`[system-monitor-backend] listening on ${PORT}`);
  console.log(`[system-monitor-backend] API docs available at http://localhost:${PORT}/api/docs`);
  console.log(`[system-monitor-backend] OpenAPI JSON available at http://localhost:${PORT}/api/docs-json`);
  addActivity('system', 'System monitor backend started', { port: PORT });
  ensureMonitorRoutingTables()
    .then(async () => {
      if (MONITOR_PROFILE === 'development') {
        await syncDevelopmentRoutingProfile();
        addActivity('system', 'Development routing synced to local Docker topology');
      }
      addActivity('system', 'Central monitor routing tables ready');
    })
    .catch((error) => addActivity('error', 'Failed to init central monitor routing tables', { error: error.message || String(error) }));

  rabbitMqAuditLoginConsumer
    .start()
    .catch((error) => addActivity('error', 'Failed to start RabbitMQ audit login consumer', { error: error.message || String(error) }));
});

['SIGINT', 'SIGTERM'].forEach((signalName) => {
  process.once(signalName, () => {
    rabbitMqAuditLoginConsumer
      .stop()
      .catch(() => undefined)
      .finally(() => process.exit(0));
  });
});
