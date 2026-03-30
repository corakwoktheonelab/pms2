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
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { Client } = require('pg');
const { RabbitMqConsumer, buildRabbitMqUrl } = require('./mq/rabbitmq');

const app = express();
const PORT = Number(process.env.PORT || 31003);
const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_strong_secret';
const LOGIN_HISTORY_URL = process.env.LOGIN_HISTORY_URL || 'http://10.14.1.21:39999/api/services/login-history?page=1&limit=50';
const CENTRAL_DATABASE_URL = process.env.CENTRAL_DATABASE_URL || 'postgresql://postgres:postgres@host.docker.internal:5433/central_db?sslmode=disable';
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

app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: true,
  credentials: true,
}));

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
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header is required' });
  }

  try {
    const token = auth.slice('Bearer '.length).trim();
    const payload = verifyJwtHs256(token);

    const companyCode = String(payload.companyCode || '').toUpperCase();
    const accountType = String(payload.accountType || '').toLowerCase();
    if (companyCode !== 'ADMIN' || accountType !== 'central_admin') {
      return res.status(403).json({ message: 'ADMIN + central_admin required' });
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

async function loadDynamicDevelopmentTenantDbTargets(hostname, displayBasePort) {
  try {
    return await withCentralDb(async (client) => {
      const result = await client.query(`
        SELECT
          tr.company_code,
          tr.tenant_seq,
          tde.db_host,
          tde.db_port,
          tde.db_name
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
        WHERE tde.status = 'active'
          AND tde.is_deleted = FALSE
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
        ORDER BY COALESCE(tr.tenant_seq, 9223372036854775807), tr.company_code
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

function getNodeLabel(node, fallback = 'Unknown node') {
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
  return parts.length > 0 ? parts.join(' / ') : 'N/A';
}

function getEdgeKindLabel(kind) {
  if (kind === 'auth') return 'Auth (JWT)';
  if (kind === 'session') return 'Session (sid)';
  return 'Business / Data Flow';
}

function makeObservabilityItems({ sourceNode, targetNode, successSignal, failureSignal, sourceOfTruth }) {
  const items = [];

  const push = (label, value) => {
    if (value == null) return;
    const normalized = String(value).trim();
    if (!normalized || normalized === '-') return;
    items.push({ label, value: normalized });
  };

  push('Source runtime', getNodeStatusSummary(sourceNode));
  push('Target runtime', getNodeStatusSummary(targetNode));
  push('Display target', getNodeDisplayTarget(targetNode));
  push('Probe target', getNodeProbeTarget(targetNode));
  push('Success signal', successSignal);
  push('Failure signal', failureSignal);
  push('Source of truth', sourceOfTruth);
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
      title: `${sourceLabel} authenticates via ${targetLabel}`,
      summary: `${sourceLabel} delegates JWT validation to ${targetLabel} before protected operations continue.`,
      steps: [
        `${sourceLabel} extracts the bearer token or forwarded identity from the incoming request.`,
        `${sourceLabel} invokes the shared auth validation path exposed by ${targetLabel}.`,
        `${targetLabel} verifies signature, expiry, company code, and account role claims.`,
        `${sourceLabel} continues only when the normalized identity context is accepted.`,
      ],
      successSignal: 'Protected API calls continue after JWT validation returns a trusted identity context.',
      failureSignal: '401, 403, timeout, or signature validation failure blocks the protected request path.',
      sourceOfTruth: 'SSO auth validation flow',
    });
  }

  if (edge.kind === 'session') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} checks session state in ${targetLabel}`,
      summary: `${sourceLabel} verifies that the sid is still active before session-bound access continues.`,
      steps: [
        `${sourceLabel} extracts sid from cookie or normalized auth context.`,
        `${sourceLabel} queries ${targetLabel} for key existence, TTL, and revocation state.`,
        `Session metadata is mapped back to the current caller identity and access window.`,
        `${sourceLabel} rejects expired, missing, or revoked sessions before serving data.`,
      ],
      successSignal: 'Redis returns an active sid with healthy latency and the request remains authorized.',
      failureSignal: 'Missing key, TTL expiry, timeout, or connection refusal terminates session-bound access.',
      sourceOfTruth: 'Redis session keyspace',
    });
  }

  if (edge.label === 'Login / Validate') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} submits the login flow to ${targetLabel}`,
      summary: 'Interactive sign-in enters the SSO control plane, where credentials, MFA, and session issuance are handled.',
      steps: [
        `${sourceLabel} submits organization code, account, password, and any captcha or MFA inputs.`,
        `${targetLabel} resolves company context and validates credentials against identity data.`,
        `${targetLabel} issues JWT + sid and persists the session state for downstream validation.`,
        `${sourceLabel} stores the auth result and redirects the user into the portal shell.`,
      ],
      successSignal: 'Login responds successfully and the user is redirected into the authenticated portal path.',
      failureSignal: 'Credential rejection, MFA failure, timeout, or upstream error keeps the user at the sign-in step.',
      sourceOfTruth: 'Central identity records and SSO login workflow',
    });
  }

  if (edge.label === 'Validate Session') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} validates the existing session with ${targetLabel}`,
      summary: 'The portal shell checks whether the current JWT and sid still represent a live authenticated user.',
      steps: [
        `${sourceLabel} loads with an existing cookie or token context.`,
        `${targetLabel} validates JWT claims and linked session state before shell access is granted.`,
        `User identity and allowed application context are returned to the shell.`,
        `${sourceLabel} unlocks the portal surface or redirects the browser back to login.`,
      ],
      successSignal: 'Portal shell remains open and app launchers render under the current identity.',
      failureSignal: 'Expired token, revoked sid, timeout, or service outage returns the user to login.',
      sourceOfTruth: 'SSO validate flow and Redis-backed session state',
    });
  }

  if (edge.label === 'Business API') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} invokes business APIs on ${targetLabel}`,
      summary: 'Tenant management frontend traffic enters protected service routes where auth, routing, and tenant operations are orchestrated.',
      steps: [
        `${sourceLabel} calls protected tenant-management routes exposed by ${targetLabel}.`,
        `${targetLabel} validates auth and session dependencies before business work continues.`,
        `${targetLabel} reads central routing or tenant data needed for the requested action.`,
        `Structured business results are returned for frontend rendering and operator action.`,
      ],
      successSignal: 'Frontend actions return expected data or mutation responses with healthy latency.',
      failureSignal: 'Auth rejection, control-plane lookup failure, tenant DB error, or timeout breaks the business journey.',
      sourceOfTruth: 'Tenant management API contract',
    });
  }

  if (edge.label === 'Monitoring API') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} requests live telemetry from ${targetLabel}`,
      summary: 'System Monitor FE retrieves topology, storage, and activity views from the monitoring backend.',
      steps: [
        `${sourceLabel} requests the current topology, VM storage, login logs, and activity feeds.`,
        `${targetLabel} fans out health probes and reads control-plane metadata for the selected profile.`,
        `${targetLabel} aggregates results into a normalized runtime payload.`,
        `${sourceLabel} renders the live architecture map, storage state, and activity timeline.`,
      ],
      successSignal: 'Topology and monitor panels refresh with current health state and timestamps.',
      failureSignal: 'Frontend shows stale data, request errors, or empty panels when the monitoring path fails.',
      sourceOfTruth: 'System monitor API payload',
    });
  }

  if (edge.label === 'Session Store') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} persists and reads session state in ${targetLabel}`,
      summary: 'The SSO control plane uses Redis as the live session authority for login, validate, logout, and revoke flows.',
      steps: [
        `${sourceLabel} computes the session key from sid and user context.`,
        `${targetLabel} stores TTL, login metadata, and revocation state for the active session.`,
        `${sourceLabel} reads or mutates the session record during validate, logout, and global logout flows.`,
        `The resulting session state governs whether the user remains authenticated.`,
      ],
      successSignal: 'Session keys are readable and writable with healthy latency for auth lifecycle actions.',
      failureSignal: 'Connection refusal, timeout, or missing session record prevents stable login validation.',
      sourceOfTruth: 'Redis session records',
    });
  }

  if (edge.label === 'Identity / MFA' || edge.label === 'Identity') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} queries identity control data from ${targetLabel}`,
      summary: 'Identity, MFA, and account policy checks rely on central control-plane data before an auth decision is returned.',
      steps: [
        `${sourceLabel} loads the user identity record and related policy metadata from ${targetLabel}.`,
        `Password status, account type, MFA requirements, and tenant mapping are evaluated.`,
        `${sourceLabel} decides whether to issue, challenge, or reject the login flow.`,
        `Audit-relevant identity changes persist back into central control data.`,
      ],
      successSignal: 'Identity reads complete and auth decisions are returned without degraded latency.',
      failureSignal: 'Missing identity rows, DB failure, or timeout prevents correct login and MFA handling.',
      sourceOfTruth: 'Central identity and control-plane tables',
    });
  }

  if (edge.label === 'Registry / Control Plane') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} resolves tenant routing from ${targetLabel}`,
      summary: 'Tenant management relies on central registry metadata to find the correct active tenant endpoint before executing tenant-scoped work.',
      steps: [
        `${sourceLabel} reads tenant registry and endpoint metadata from ${targetLabel}.`,
        `Active tenant routing is resolved for the requested company or tenant sequence.`,
        `Control-plane changes are written back into central metadata when routes or state change.`,
        `Resolved endpoints are then used for downstream tenant database operations.`,
      ],
      successSignal: 'Tenant routing resolves to an active endpoint and downstream tenant operations continue.',
      failureSignal: 'Missing registry metadata, inactive routes, or DB timeout prevents tenant operations from being routed safely.',
      sourceOfTruth: 'Central tenant registry and tenant_db_endpoint tables',
    });
  }

  if (edge.label === 'Topology / Registry Metadata' || edge.label === 'Control Data') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} reads topology metadata from ${targetLabel}`,
      summary: 'System Monitor uses central control-plane records to turn raw checks into an environment-aware architecture map.',
      steps: [
        `${sourceLabel} loads routing profiles, service metadata, and active tenant endpoint definitions.`,
        `Topology source-of-truth is normalized into node and edge structures for the selected profile.`,
        `Live probe results are joined with the routing metadata.`,
        `The final payload drives topology, summaries, and operator-facing diagnostics.`,
      ],
      successSignal: 'Runtime probe results are enriched with routing metadata and rendered coherently in the UI.',
      failureSignal: 'Topology falls back to env defaults or becomes incomplete when control-plane metadata is unavailable.',
      sourceOfTruth: 'Monitor routing profile and central control data',
    });
  }

  if (edge.label === 'Tenant Data' || edge.label === 'Data') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} executes tenant-scoped data flow against ${targetLabel}`,
      summary: `${sourceLabel} uses the resolved active tenant endpoint to read or mutate business data inside ${targetLabel}.`,
      steps: [
        `${sourceLabel} resolves the active tenant endpoint for the requested company or tenant.`,
        `A tenant-scoped DB connection is opened to ${targetLabel}.`,
        `Business queries or mutations run against tenant tables within the selected database.`,
        `The service maps database results back into the response contract for upstream consumers.`,
      ],
      successSignal: 'Tenant queries connect successfully and business operations complete against the selected tenant DB.',
      failureSignal: 'Route mismatch, TCP failure, DB timeout, or query error interrupts tenant-scoped operations.',
      sourceOfTruth: 'Resolved tenant endpoint and tenant database state',
    });
  }

  if (edge.label === 'Service Health') {
    return makeEdgeDetail({
      edge,
      sourceNode,
      targetNode,
      title: `${sourceLabel} checks service health via ${targetLabel}`,
      summary: 'The monitor backend probes downstream service health to classify runtime availability and render operator status.',
      steps: [
        `${sourceLabel} calls the downstream health endpoint exposed by ${targetLabel}.`,
        `Returned status codes and latency are normalized into a health verdict.`,
        `Health results are merged into the monitor summary and topology status.`,
        `Operators consume the runtime state to diagnose availability issues.`,
      ],
      successSignal: 'Health endpoint returns 200 with stable latency and the downstream service remains green.',
      failureSignal: 'Timeout, connection refusal, or non-2xx health response marks the downstream service as degraded.',
      sourceOfTruth: 'Downstream service health endpoint',
    });
  }

  return makeEdgeDetail({
    edge,
    sourceNode,
    targetNode,
    title: `${sourceLabel} -> ${targetLabel}`,
    summary: `${sourceLabel} depends on ${targetLabel} for the runtime path labeled "${edge.label || edge.kind}".`,
    steps: [
      `${sourceLabel} initiates the request or connection toward ${targetLabel}.`,
      `The target endpoint resolves and handles the operation identified by this edge.`,
      `Runtime status and payload are returned to the upstream caller.`,
      `The upstream flow continues only if the dependency remains healthy.`,
    ],
    successSignal: 'The dependency remains reachable and the upstream runtime path completes successfully.',
    failureSignal: 'Connectivity issues, timeout, or runtime errors interrupt the upstream path.',
    sourceOfTruth: 'Current runtime dependency graph',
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
      source: usesRuntimeDevelopmentRouting(profile) ? 'runtime_env' : 'central_db',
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
    return res.json({ profile, source: 'central_db', targets });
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
  let source = 'central_db';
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
  let source = 'central_db';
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
