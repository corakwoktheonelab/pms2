# Tenant Provisioning Flow — Bugfix Design

## Overview

本 design 描述如何修復 tenant provisioning flow 中的 sequence 管理與 saga context 傳遞問題。

核心策略：
- `tenantDbName` **只在 approve transaction 內 allocate 一次**，其他所有元件（UI preview、submit、saga retry、consumer）均 reuse 已分配的值
- Saga context 採用 **deep merge**，保護 `tenantDbName`、`tenantId`、`tenantCode`、`companyCode` 不被後續 step output 覆蓋
- MQ idempotency key 統一使用 `event.requestId`（per-event），不使用 `sagaId`

---

## Glossary

- **Bug_Condition (C)**: 觸發 bug 的條件 — sequence 在 approve 以外的時機被 consume，或 `tenantDbName` 未正確貫穿 saga context
- **Property (P)**: 正確行為 — `tenantDbName` 在 approve transaction 內 allocate 一次，並透過 saga context 傳遞至所有下游步驟
- **Preservation**: 不受本次修改影響的現有行為 — self-hosted DB flow、saga step 推進、MQ idempotency check、retry 機制
- **`allocateNextTenantDbName()`**: 新增方法，在 approve transaction 內執行 `SELECT FOR UPDATE` + `UPDATE id_sequence_tracker`，回傳 `tenantDbName`
- **`mergeSagaContext()`**: `TenantProvisionSagaService` 中的 private method，目前使用 shallow merge；修復後改為 deep merge 並保護關鍵欄位
- **`buildNextStepPayload()`**: 組裝下一步 MQ event payload 的 private method；修復後從 context 讀取 `tenantDbName`
- **`context_payload`**: `tenant_provision_saga.context_payload` (JSONB)，儲存整個 saga 的共享狀態
- **`id_sequence_tracker`**: 儲存 `tenant` sequence 的 table，`table_name = 'tenant'`
- **`mq_inbox`**: MQ consumer 的 idempotency table，UNIQUE KEY 為 `(consumer_service, request_id)`
- **`mq_outbox`**: transactional outbox table，由 saga service 在 transaction 內寫入


---

## System Components

現有架構中涉及本次修復的元件：

| 元件 | 路徑 | 說明 |
|------|------|------|
| `tenant_registry` | DB table | 儲存 tenant 主檔，含 `tenant_db_name`、`tenant_seq`、`status` |
| `tenant_db_endpoint` | DB table | 儲存 tenant DB 連線資訊（host、port、db_name） |
| `id_sequence_tracker` | DB table | 儲存 `table_name = 'tenant'` 的 `current_seq` |
| `tenant_provision_saga` | DB table | 儲存 saga 狀態，含 `context_payload` (JSONB) |
| `tenant_provision_saga_step` | DB table | 儲存每個 step 的狀態與 payload |
| `mq_outbox` | DB table | Transactional outbox，由 saga service 在 transaction 內寫入 |
| `mq_inbox` | DB table | Consumer idempotency table，UNIQUE KEY `(consumer_service, request_id)` |
| `TenantProvisionSagaService` | `saga/tenant-provision-saga.service.ts` | Saga 主要邏輯，含 `startOnboardingSaga()`、`handleStepSuccess()`、`handleStepFailure()` |
| `TenantProvisionSagaRepository` | `saga/tenant-provision-saga.repository.ts` | DB 操作封裝，含 `startStep()`、`completeStep()`、`failStep()`、`mergeJsonObjects()` |
| `TenantDatabaseProvisionConsumer` | `consumers/tenant-database-provision.consumer.ts` | 處理 `tenant.database.provision.requested` event |
| `TenantSchemaMigrationConsumer` | `consumers/tenant-schema-migration-consumer.ts` | 處理 `tenant.schema.migration.requested` event |
| `CentralAdminCreationService` | `services/central-admin-creation.service.ts` | 含 `selfApproveRegistrationRequest()`、`reserveNextTenantSequence()`、`peekNextTenantSequence()` |
| `TenantRegistrationApprovalService` | `services/tenant-registration-approval.service.ts` | Approval 入口，目前直接 delegate 給 `CentralAdminCreationService` |
| `TenantRegistryController` | `controllers/tenant-registry.controller.ts` | REST API，含 preview endpoint（待新增）與 self-approve endpoint |

---

## Sequence Allocation Design

對應 bugfix.md 2.11–2.17。

### 核心原則

`tenantDbName` **SHALL be allocated exactly once**，在 approve 的單一 DB transaction 內完成。

### `allocateNextTenantDbName()` 方法設計

新增於 `CentralAdminCreationService`（或抽取至獨立 repository）：

```typescript
async allocateNextTenantDbName(tx: Prisma.TransactionClient): Promise<string> {
  // 1. 使用 SERIALIZABLE isolation（由外層 transaction 設定）
  // 2. SELECT FOR UPDATE 鎖定 id_sequence_tracker row
  const rows = await tx.$queryRawUnsafe<Array<{ current_seq: number }>>(
    `SELECT current_seq
     FROM id_sequence_tracker
     WHERE table_name = 'tenant'
     FOR UPDATE`
  );

  // [補強 1] id_sequence_tracker row 不存在的 guard
  // 若 row 不存在，先 INSERT 初始 row 再 retry，而非直接 crash
  let nextSeq: number;
  if (!rows.length) {
    await tx.$executeRawUnsafe(`
      INSERT INTO id_sequence_tracker (table_name, current_seq, created_at, updated_at)
      VALUES ('tenant', 0, NOW(), NOW())
      ON CONFLICT (table_name) DO NOTHING
    `);
    // re-fetch after insert
    const retryRows = await tx.$queryRawUnsafe<Array<{ current_seq: number }>>(
      `SELECT current_seq FROM id_sequence_tracker WHERE table_name = 'tenant' FOR UPDATE`
    );
    nextSeq = (retryRows[0]?.current_seq ?? 0) + 1;
  } else {
    nextSeq = (rows[0].current_seq ?? 0) + 1;
  }

  const tenantDbName = `tenant_${String(nextSeq).padStart(5, '0')}`;

  // 3. 更新 id_sequence_tracker
  await tx.$executeRawUnsafe(
    `UPDATE id_sequence_tracker
     SET current_seq = $1, updated_at = NOW()
     WHERE table_name = 'tenant'`,
    nextSeq
  );

  return tenantDbName;
}
```

### Approve Transaction 完整流程

```typescript
await prisma.$transaction(async (tx) => {
  // [補強 2] 重入 guard：approve API retry / UI double click 防護
  // 若 tenant_registry 已有 tenantDbName，reuse 而不重新 allocate sequence
  const existing = await tx.tenantRegistry.findUnique({ where: { id: tenantId } });
  let tenantDbName: string;
  if (existing?.tenantDbName) {
    tenantDbName = existing.tenantDbName; // reuse，不消耗 sequence
  } else {
    tenantDbName = await allocateNextTenantDbName(tx); // 首次 allocate
  }

  // 2. 更新 tenant_registry
  await tx.tenantRegistry.update({
    where: { id: tenantId },
    data: {
      tenantDbName,
      status: 'provisioning',
    },
  });

  // 3. 啟動 saga（帶入 tenantDbName）
  await startOnboardingSaga({ tenantId, tenantDbName, ...otherFields }, tx);

  // 4. 寫入 mq_outbox（在同一 transaction 內）
  // → 由 startOnboardingSaga 內部處理
}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
```

### Isolation Level

使用 `SERIALIZABLE` isolation 防止兩個並發 approve 分配到相同 sequence number 的 race condition（對應 bugfix.md 2.15）。

### Preview API（只讀，不消耗 sequence）

新增 `GET /api/services/tenant-registry/approval-requests/:requestId/preview-db-name`：

```typescript
// 只呼叫 peekNextTenantSequence()，不執行 UPDATE
const { tenantSeq, dbName } = await this.peekNextTenantSequence();
return { tenantDbName: dbName, tenantSeq };
```

`peekNextTenantSequence()` 已存在於 `CentralAdminCreationService`，只執行 SELECT，不消耗 sequence（對應 bugfix.md 2.1、2.17）。


---

## Saga Context Design

### `context_payload` Schema

`tenant_provision_saga.context_payload` 的標準結構：

```json
{
  "sagaId": "tenant_onboarding_1748000000000_abc123",
  "tenantId": "uuid-of-tenant",
  "tenantCode": "GDC001",
  "companyCode": "GDC",
  "tenantDbName": "tenant_00003",
  "requestedBy": "user-id-of-approver",
  "databaseHostingType": "service-provider",
  "databaseConnectionDetails": null,
  "lastCompletedStep": "database_provision",
  "stepOutputs": {
    "database_provision": { "dbHost": "tenant_00003_db", "dbPort": 5432 }
  }
}
```

**關鍵欄位保護規則**（對應 bugfix.md 2.13）：
- `tenantDbName`：一旦寫入，任何後續 merge 均不得覆蓋
- `tenantId`：entity identity，不得覆蓋
- `tenantCode`：tenant 識別碼，不得覆蓋
- `companyCode`：公司代碼，不得覆蓋

### [補強 4] Saga Context Size Growth 風險

`stepOutputs` 長期累積會導致 `context_payload` JSONB 持續增長，需注意以下風險與緩解策略：

**風險**：每個 step 完成後，其 output 會被 merge 進 `context_payload.stepOutputs`。若 step output 包含大量資料（如 migration log、DB metadata），JSONB 欄位會持續膨脹，影響 query 效能與 storage。

**緩解策略**：
- `stepOutputs` 只保留 essential fields（如 `dbHost`、`dbPort`），不儲存完整 log 或 raw response
- 若 step output 包含大量資料，考慮移至獨立 table（如 `tenant_provision_step_output`），`stepOutputs` 只儲存 reference ID
- 長期可考慮只保留最近 N steps 的 output，或在 saga 完成後 prune `stepOutputs`

**目前 schema 建議**：`stepOutputs` 每個 step 的 value 應限制為：
```typescript
// ✅ 精簡 step output（推薦）
{ "database_provision": { "dbHost": "tenant_00003_db", "dbPort": 5432 } }

// ❌ 避免儲存大量資料
{ "database_provision": { "dbHost": "...", "fullMigrationLog": "...(10KB)..." } }
```

### `mergeSagaContext()` Deep Merge 規則

修復 `TenantProvisionSagaService.mergeSagaContext()`，從 shallow merge 改為 deep merge 並保護關鍵欄位：

```typescript
private mergeSagaContext(
  currentContext: Record<string, unknown> | null,
  stepName: string,
  payload: Record<string, unknown> | null,
): Record<string, unknown> {
  const stepOutputs = this.readRecord(currentContext?.stepOutputs) ?? {};

  // Deep merge：patch 不得覆蓋已存在的關鍵欄位
  const merged = {
    ...(currentContext ?? {}),
    ...(payload ?? {}),
    lastCompletedStep: stepName,
    stepOutputs: {
      ...stepOutputs,
      [stepName]: payload ?? null,
    },
  };

  // 保護關鍵欄位：若 currentContext 已有值，強制 restore
  const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const;
  for (const key of PROTECTED_KEYS) {
    if (currentContext?.[key] != null) {
      merged[key] = currentContext[key];
    }
  }

  return merged;
}
```

同樣地，`TenantProvisionSagaRepository.mergeJsonObjects()` 也需要套用相同的保護邏輯。

### `buildNextStepPayload()` Propagation 規則

修復 `buildNextStepPayload()`，確保每個 step 的 payload 都帶入 `tenantDbName`（對應 bugfix.md 2.5）：

```typescript
private buildNextStepPayload(
  sagaId: string,
  requestId: string,
  nextStep: string,
  context: Record<string, unknown>,
): Record<string, unknown> {
  const basePayload = {
    requestId,                                          // per-event idempotency key
    correlationId: sagaId,                              // workflow id
    tenantId: this.readString(context.tenantId),
    tenantCode: this.readString(context.tenantCode),
    companyCode: this.readString(context.companyCode),
    tenantDbName: this.readString(context.tenantDbName), // ← 必須帶入
    requestedBy: this.readString(context.requestedBy),
  };

  switch (nextStep) {
    case 'schema_migration':
      return {
        ...basePayload,
        dbName: this.readString(context.tenantDbName),  // ← 使用 tenantDbName
        dbHost: this.readString(context.dbHost),
      };
    case 'tenant_admin_provision':
      return {
        ...basePayload,
        contactEmail: this.readString(context.contactEmail),
        contactPersonName: this.readString(context.contactPersonName),
        telephoneNumber: this.readString(context.telephoneNumber),
      };
    case 'database_provision':
      return {
        ...basePayload,
        databaseHostingType: this.readString(context.databaseHostingType) ?? 'service-provider',
        databaseConnectionDetails: this.readRecord(context.databaseConnectionDetails) ?? null,
      };
    default:
      throw new Error(`Unsupported saga step payload: ${nextStep}`);
  }
}
```


---

## Step Flow

```mermaid
sequenceDiagram
    participant UI
    participant ApprovalSvc as TenantRegistrationApprovalService
    participant CentralAdminSvc as CentralAdminCreationService
    participant SagaSvc as TenantProvisionSagaService
    participant DB as PostgreSQL
    participant Outbox as mq_outbox
    participant DbConsumer as TenantDatabaseProvisionConsumer
    participant MigConsumer as TenantSchemaMigrationConsumer
    participant AdminConsumer as TenantAdminProvisionConsumer

    UI->>ApprovalSvc: POST /approval-requests/:id/self-approve
    ApprovalSvc->>CentralAdminSvc: selfApproveRegistrationRequest()

    CentralAdminSvc->>DB: BEGIN TRANSACTION (SERIALIZABLE)
    CentralAdminSvc->>DB: SELECT current_seq FROM id_sequence_tracker FOR UPDATE
    CentralAdminSvc->>DB: UPDATE id_sequence_tracker SET current_seq = nextSeq
    Note over CentralAdminSvc,DB: tenantDbName = "tenant_00003"
    CentralAdminSvc->>DB: UPDATE tenant_registry SET tenant_db_name, status = 'provisioning'
    CentralAdminSvc->>SagaSvc: startOnboardingSaga({ tenantId, tenantDbName, ... })
    SagaSvc->>DB: INSERT tenant_provision_saga (context_payload 含 tenantDbName)
    SagaSvc->>DB: INSERT tenant_provision_saga_step (database_provision)
    SagaSvc->>Outbox: INSERT mq_outbox (tenant.database.provision.requested)
    CentralAdminSvc->>DB: COMMIT

    Outbox-->>DbConsumer: tenant.database.provision.requested (requestId, tenantDbName)
    DbConsumer->>DB: INSERT mq_inbox (consumer_service='db-provision', requestId)
    DbConsumer->>DB: createDatabase(event.tenantDbName)
    Note over DbConsumer: 使用 event.tenantDbName，不自行計算
    DbConsumer->>SagaSvc: handleStepSuccess('database_provision', { dbHost, dbPort })
    SagaSvc->>DB: UPDATE tenant_provision_saga (context_payload deep merge，保留 tenantDbName)
    SagaSvc->>Outbox: INSERT mq_outbox (tenant.schema.migration.requested, tenantDbName)

    Outbox-->>MigConsumer: tenant.schema.migration.requested (requestId, tenantDbName)
    MigConsumer->>DB: runMigration(event.tenantDbName)
    MigConsumer->>SagaSvc: handleStepSuccess('schema_migration', {})
    SagaSvc->>Outbox: INSERT mq_outbox (tenant.admin.provision.requested, tenantDbName)

    Outbox-->>AdminConsumer: tenant.admin.provision.requested (requestId, tenantDbName)
    AdminConsumer->>DB: createTenantAdmin(event.tenantDbName)
    AdminConsumer->>SagaSvc: handleStepSuccess('tenant_admin_provision', {})
    SagaSvc->>DB: UPDATE tenant_provision_saga SET status = 'completed'
```

---

## MQ Design

### Event Names

| Step | Event Name |
|------|-----------|
| `database_provision` | `tenant.database.provision.requested` |
| `schema_migration` | `tenant.schema.migration.requested` |
| `tenant_admin_provision` | `tenant.admin.provision.requested` |

### Event Payload Structure

每個 event 均帶入 `tenantDbName` 與 `requestId`（對應 bugfix.md 2.4、2.5、2.16）：

**`tenant.database.provision.requested`**
```typescript
{
  requestId: string;          // per-event UUID（MQ idempotency key）
  correlationId: string;      // sagaId（workflow id）
  tenantId: string;
  tenantCode: string | null;
  companyCode: string;
  tenantDbName: string;       // ← 新增，來自 saga context
  databaseHostingType: 'self-hosted' | 'service-provider';
  databaseConnectionDetails: Record<string, unknown> | null;
  requestedBy: string | null;
}
```

**`tenant.schema.migration.requested`**
```typescript
{
  requestId: string;
  correlationId: string;
  tenantId: string;
  tenantCode: string | null;
  companyCode: string;
  tenantDbName: string;       // ← 新增，來自 saga context
  dbName: string;             // = tenantDbName（保持向後相容）
  dbHost: string | null;
  requestedBy: string | null;
}
```

**`tenant.admin.provision.requested`**
```typescript
{
  requestId: string;
  correlationId: string;
  tenantId: string;
  tenantCode: string | null;
  companyCode: string;
  tenantDbName: string;       // ← 新增，來自 saga context
  contactEmail: string;
  contactPersonName: string;
  telephoneNumber: string | null;
  requestedBy: string | null;
}
```


---

## Idempotency Design

對應 bugfix.md 2.16。

### Idempotency Key 對應關係

| Key | 層級 | 用途 |
|-----|------|------|
| `requestId` | per MQ event | `mq_inbox` 的 idempotency key |
| `sagaId` | per workflow | business workflow identifier，`correlationId` |
| `tenantId` | entity | tenant entity identifier |

### `mq_inbox` UNIQUE KEY

```sql
UNIQUE (consumer_service, request_id)
```

**不得使用 `sagaId` 作為 idempotency key**（對應 bugfix.md 1.7 的 bug）。

### `TenantDatabaseProvisionConsumer` 修復

```typescript
// ❌ 現有（錯誤）
const requestId = event.sagaId;

// ✅ 修復後
const requestId = event.requestId;
```

---

## Retry Strategy

對應 bugfix.md 2.7、2.14、3.5。

### Retry 流程

```
retryCount < MAX_RETRY (3)
  → failStep() 更新 saga status = 'failed'，retryCount++
  → 重新發送相同 event 至 mq_outbox
  → event payload 使用 saga context 中已存在的 tenantDbName
  → 不重新 allocate sequence
```

### `handleStepFailure()` 修復

```typescript
// retry 時重新發送 event，payload 從 saga context 讀取 tenantDbName
await tx.mqOutbox.create({
  data: {
    requestId: randomUUID(),          // 新的 per-event requestId
    correlationId: sagaId,
    eventName: this.mapStepToEvent(stepName),
    sourceService: 'tenant-provision-saga',
    tenantId: state.tenantId,
    tenantCode: state.tenantCode,
    payload: this.toJsonInput(
      this.buildNextStepPayload(       // ← 使用 buildNextStepPayload，帶入 tenantDbName
        sagaId,
        randomUUID(),
        stepName,
        mergedContext,                 // ← mergedContext 含 tenantDbName
      )
    ),
  },
});
```

**關鍵**：retry 使用新的 `requestId`（新的 per-event UUID），但 `tenantDbName` 來自 saga context，不重新 allocate。

---

## Error Handling

| 失敗情境 | 處理方式 |
|---------|---------|
| DB provision 失敗 | `handleStepFailure()` → `retryCount++` → 重新發送 event（reuse `tenantDbName`） |
| Schema migration 失敗 | 同上 |
| Admin provision 失敗 | 同上 |
| `retryCount >= MAX_RETRY` | saga status → `FAILED`，不再發送 event（DLQ / 人工介入） |
| Duplicate MQ event（相同 `requestId`） | `mq_inbox` UNIQUE constraint → `tryClaim()` 回傳 `false` → 跳過處理 |

---

## Data Consistency Rules

直接引用 bugfix.md 2.11–2.17：

**2.11** `tenantDbName` SHALL be allocated exactly once，在 approve 的單一 DB transaction 內完成。其他任何元件均不得自行 allocate。

**2.12** `tenantDbName` 一旦 allocated 後 SHALL be immutable。必須儲存於：
- `tenant_registry.tenant_db_name`
- `tenant_provision_saga.context_payload.tenantDbName`

所有下游步驟 MUST reuse 此值。

**2.13** `mergeSagaContext()` 執行 deep merge，MUST 保留以下欄位不被覆蓋：`tenantDbName`、`tenantId`、`tenantCode`、`companyCode`。

**2.14** Saga retry 時 SHALL reuse `tenantDbName`、`sagaId`、`tenantId`，SHALL NOT allocate new sequence。

**2.15** Approve transaction 使用 `SERIALIZABLE` isolation level，防止並發 approve 的 race condition。

**2.16** Idempotency key：`requestId` = per MQ event，`sagaId` = per workflow。`mq_inbox` UNIQUE KEY 為 `(consumerService, requestId)`。

**2.17** Sequence SHALL NOT be consumed 於 UI preview、validation、submit。SHALL ONLY be consumed 於 approve transaction 內。

### [補強 5] tenant_seq vs tenant_db_name Source of Truth 明確化

為避免未來混淆，明確定義兩個欄位的職責：

| 欄位 | 職責 | 備註 |
|------|------|------|
| `tenant_db_name` | **唯一 provisioning identity（source of truth）** | 用於 DB 建立、routing、saga context、MQ event payload |
| `tenant_seq` | **Optional display field only** | 僅供 UI 顯示，不作為 runtime routing 或 DB name 計算依據 |

**規則**：
- 任何需要識別 tenant DB 的 runtime 邏輯（createDatabase、schema migration、connection routing）均 MUST 使用 `tenant_db_name`
- `tenant_seq` MUST NOT 被用於計算 `tenant_db_name`（即不得在 consumer 端執行 `tenant_${seq.padStart(5, '0')}` 這類計算）
- 長期建議：phase out `tenant_seq` 作為 identity，統一使用 `tenant_db_name` 作為 provisioning 的唯一識別符


---

## Correctness Properties

Property 1: Fault Condition - tenantDbName Allocated Once in Approve Transaction

_For any_ approve request where `databaseHostingType = 'service-provider'`，fixed `selfApproveRegistrationRequest()` SHALL allocate `tenantDbName` exactly once via `SELECT FOR UPDATE` within a single SERIALIZABLE transaction，並將 `tenantDbName` 寫入 `tenant_registry.tenant_db_name` 及 saga `context_payload`，且後續所有 saga steps 均 reuse 此值，不重新 allocate。

**Validates: Requirements 2.11, 2.12, 2.15, 2.17**

Property 2: Preservation - Non-Approve Operations Do Not Consume Sequence

_For any_ operation that is NOT an approve transaction（UI preview、submit、saga retry、consumer side effect），the fixed code SHALL NOT consume `id_sequence_tracker` sequence，且 `id_sequence_tracker.current_seq` SHALL remain unchanged after the operation。

**Validates: Requirements 2.1, 2.2, 2.7, 2.17**

Property 3: Fault Condition - tenantDbName Propagated Through Saga Context

_For any_ saga where `context_payload.tenantDbName` is set，the fixed `mergeSagaContext()` and `buildNextStepPayload()` SHALL preserve `tenantDbName` across all step transitions，such that every MQ event payload contains the same `tenantDbName` as originally allocated。

**Validates: Requirements 2.4, 2.5, 2.6, 2.10, 2.13**

Property 4: Preservation - Self-Hosted DB Flow Unchanged

_For any_ approve request where `databaseHostingType = 'self-hosted'`，the fixed code SHALL use client-provided connection details without applying service-provider sequence logic，preserving existing self-hosted behavior。

**Validates: Requirements 3.2**

---

## Files to Modify

### 1. `saga/tenant-provision-saga.service.ts`

**改動說明**：

- `startOnboardingSaga()`：新增 `tenantDbName` 參數，寫入 saga context payload 及 mq_outbox event
- `mergeSagaContext()`：改為 deep merge，加入 `PROTECTED_KEYS` 保護邏輯（`tenantDbName`、`tenantId`、`tenantCode`、`companyCode`）
- `buildNextStepPayload()`：在 `basePayload` 加入 `tenantDbName: this.readString(context.tenantDbName)`；`schema_migration` case 改用 `context.tenantDbName` 作為 `dbName`
- `handleStepFailure()`：retry 時改用 `buildNextStepPayload()` 組裝 event payload（帶入 `tenantDbName`），不直接使用 `state.contextPayload`

### 2. `saga/tenant-provision-saga.repository.ts`

**改動說明**：

- `mergeJsonObjects()`：加入 `PROTECTED_KEYS` 保護邏輯，確保 `startStep()`、`completeStep()`、`failStep()` 在合併 context 時不覆蓋關鍵欄位
- 此修改影響所有呼叫 `mergeJsonObjects()` 的路徑（`startStep`、`completeStep`、`failStep`）

### 3. `consumers/tenant-database-provision.consumer.ts`

**改動說明**：

- `handle()`：
  - 修復 `requestId = event.sagaId` → `requestId = event.requestId`（對應 bugfix.md 1.7）
  - 修復 `createDatabase(tenantCode ?? companyCode ?? tenantId)` → `createDatabase(event.tenantDbName)`（對應 bugfix.md 1.8）
  - `handleStepSuccess()` 的 output 加入 `{ tenantDbName: event.tenantDbName, dbHost: ..., dbPort: ... }`
- **[補強 3] `createDatabase()` idempotency guard**：`createDatabase()` 必須是 idempotent 操作，使用 `IF NOT EXISTS` 或 try-catch ignore `duplicate_database` error（PostgreSQL error code `42P04`），防止 retry / duplicate message 導致 crash：

```typescript
// 方案 A：SQL IF NOT EXISTS（推薦）
await tx.$executeRawUnsafe(
  `CREATE DATABASE "${dbName}" IF NOT EXISTS`
);

// 方案 B：try-catch ignore duplicate_database
try {
  await createDatabase(dbName);
} catch (err) {
  if (err?.code === '42P04') {
    // duplicate_database — already exists, safe to ignore on retry
  } else {
    throw err;
  }
}
```

### 4. Approval Service（`services/tenant-registration-approval.service.ts` + `services/central-admin-creation.service.ts`）

**改動說明**：

- `CentralAdminCreationService.selfApproveRegistrationRequest()`：
  - 新增 `allocateNextTenantDbName(tx)` 呼叫（在 transaction 內）
  - 將 `tenantDbName` 寫入 `tenant_registry.tenant_db_name`
  - 呼叫 `startOnboardingSaga()` 時帶入 `tenantDbName`
  - 整個 approve 流程包在 `SERIALIZABLE` transaction 內
- 移除 `selfApproveRegistrationRequest()` 中對 `reserveNextTenantSequence()` 的呼叫（若存在）
- `peekNextTenantSequence()` 保持不變（供 preview API 使用）

### 5. Preview API Endpoint（新增）

**改動說明**：

- 新增 `GET /api/services/tenant-registry/approval-requests/:requestId/preview-db-name`
- 於 `TenantRegistryController` 新增對應 endpoint
- 呼叫 `peekNextTenantSequence()`（只讀，不消耗 sequence）
- 回傳 `{ tenantDbName: string, tenantSeq: number }`

---

## Edge Case Guards

本節彙整補強 1–5 的隱藏風險與對應 guard，確保實作時不遺漏。

| # | 風險 | 位置 | Guard 策略 |
|---|------|------|-----------|
| 補強 1 | `id_sequence_tracker` row 不存在 | `allocateNextTenantDbName()` | `rows.length === 0` 時先 INSERT 初始 row（`ON CONFLICT DO NOTHING`）再 retry SELECT FOR UPDATE |
| 補強 2 | Approve API retry / UI double click 導致重複 allocate sequence | Approve transaction | 先 `findUnique` 檢查 `tenant_registry.tenant_db_name`，已存在則 reuse，不重新 allocate |
| 補強 3 | `createDatabase()` retry / duplicate MQ message 導致 crash | `TenantDatabaseProvisionConsumer` | 使用 `IF NOT EXISTS` 或 catch PostgreSQL `42P04 duplicate_database` error |
| 補強 4 | `stepOutputs` 長期累積導致 `context_payload` JSONB 膨脹 | Saga context merge | 每個 step output 只保留 essential fields；大量資料移至獨立 table |
| 補強 5 | `tenant_seq` 與 `tenant_db_name` 職責混淆 | 全域 | `tenant_db_name` 為 source of truth；`tenant_seq` 僅供 display；不得在 consumer 端重新計算 DB name |

---

## Enterprise Enhancements（Future）

以下為企業級增強功能，非本次 bugfix 的 scope，但 data model 已具備基礎，可在未來迭代中實作。

### Enhancement 1: Sequence Audit Log

**目的**：ISO audit、debugging、forensic trace — 追蹤每一次 sequence allocation 的完整記錄。

**新增 Table**: `tenant_sequence_audit`

```sql
CREATE TABLE tenant_sequence_audit (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID NOT NULL REFERENCES tenant_registry(id),
  tenant_db_name VARCHAR(64) NOT NULL,
  allocated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  allocated_by  UUID,           -- user id of approver
  saga_id       VARCHAR(128)    -- saga correlation id
);
```

**寫入時機**：在 `allocateNextTenantDbName()` 成功後，於同一 transaction 內寫入此 audit log：

```typescript
// 在 allocateNextTenantDbName() 成功後，同一 tx 內
await tx.$executeRawUnsafe(
  `INSERT INTO tenant_sequence_audit (tenant_id, tenant_db_name, allocated_at, allocated_by, saga_id)
   VALUES ($1, $2, NOW(), $3, $4)`,
  tenantId, tenantDbName, allocatedBy, sagaId
);
```

**保證**：audit log 與 sequence allocation 在同一 transaction 內，不會出現 allocation 成功但 audit 未寫入的情況。

### Enhancement 2: Saga Status Observability Dashboard

**目的**：提供 ops / support team 即時查看 provisioning 進度的 UI dashboard。

**現有 data model 已具備所需資料**：

| 資料 | 來源 |
|------|------|
| Current step | `tenant_provision_saga_step.step_name` WHERE `status = 'in_progress'` |
| Retry count | `tenant_provision_saga_step.retry_count` |
| Failure reason | `tenant_provision_saga_step.failure_reason` |
| Overall status | `tenant_provision_saga.status` |
| Timeline | `tenant_provision_saga_step.started_at`, `completed_at`, `failed_at` |

**建議查詢**（dashboard 基礎）：

```sql
SELECT
  s.id AS saga_id,
  s.status,
  s.created_at,
  step.step_name AS current_step,
  step.retry_count,
  step.failure_reason
FROM tenant_provision_saga s
LEFT JOIN tenant_provision_saga_step step
  ON step.saga_id = s.id AND step.status IN ('in_progress', 'failed')
ORDER BY s.created_at DESC;
```

**Non-goal for this bugfix**：dashboard UI 實作不在本次 scope 內，但 data model 已 ready，未來可直接基於此建立。

---

## Non-Goals

本次修復**不處理**以下項目：

- Cross-region DB replication 或 multi-region failover
- Multi-endpoint routing（一個 tenant 對應多個 DB endpoint）
- `tenant_db_endpoint` 的自動建立或更新（由現有邏輯處理）
- Saga compensation（rollback）機制
- `mq_outbox` 的 relay/dispatcher 實作（現有機制不變）

---

## Migration / Deployment Plan

### Step 1: Fix `id_sequence_tracker` Seed

確認 `id_sequence_tracker` 有 `table_name = 'tenant'` 的 row，且 `current_seq` 與 `tenant_registry` 中最大的 `tenant_seq` 一致：

```sql
-- 檢查現有狀態
SELECT current_seq FROM id_sequence_tracker WHERE table_name = 'tenant';
SELECT MAX(tenant_seq) FROM tenant_registry WHERE is_deleted = false;

-- 若 current_seq < MAX(tenant_seq)，手動修正
UPDATE id_sequence_tracker
SET current_seq = (SELECT COALESCE(MAX(tenant_seq), 0) FROM tenant_registry WHERE is_deleted = false),
    updated_at = NOW()
WHERE table_name = 'tenant';
```

### Step 2: Deploy Code

部署修改後的程式碼，包含：
- `tenant-provision-saga.service.ts`
- `tenant-provision-saga.repository.ts`
- `tenant-database-provision.consumer.ts`
- `central-admin-creation.service.ts`
- `tenant-registry.controller.ts`（新增 preview endpoint）

### Step 3: Run Test Provisioning

使用測試 tenant 執行完整 provisioning 流程：
1. Submit 申請
2. 呼叫 preview API，確認回傳 `tenantDbName` 但 `current_seq` 未增加
3. 執行 approve，確認 `tenantDbName` 被正確分配並寫入 `tenant_registry`
4. 確認 saga context 在每個 step 後仍保留 `tenantDbName`
5. 確認 consumer 使用 `event.tenantDbName` 建立 DB

### Step 4: Verify No Sequence Skip

```sql
-- 確認 id_sequence_tracker 與 tenant_registry 的 sequence 一致，無跳號
SELECT
  t.current_seq AS tracker_seq,
  MAX(r.tenant_seq) AS max_registry_seq,
  t.current_seq - MAX(r.tenant_seq) AS diff
FROM id_sequence_tracker t
CROSS JOIN tenant_registry r
WHERE t.table_name = 'tenant'
  AND (r.is_deleted = false OR r.is_deleted IS NULL)
GROUP BY t.current_seq;
-- 預期 diff = 0（或 1，若有一個 pending allocation）
```
