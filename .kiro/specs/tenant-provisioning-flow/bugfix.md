# Bugfix Requirements Document

## Introduction

Tenant provisioning flow 存在多個 sequence 管理與 saga 狀態傳遞的 bug，導致 `tenant_db_name` 跳號、retry 時 db name 不一致、consumer 自行計算 db name 而非使用 saga context，以及 `requestId` 使用錯誤的來源。這些問題的根本原因是 sequence 在不應該被消耗的時機（UI preview、submit）被提前 consume，且 saga context 沒有正確攜帶 `tenantDbName` 貫穿整個 provisioning 流程。

---

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN UI preview 或 submit 呼叫時 THEN 系統會 consume `id_sequence_tracker` 的 sequence，導致 `tenant_db_name` 跳號（例如跳到 `tenant_00004` 而非 `tenant_00003`）

1.2 WHEN `selfApproveRegistrationRequest()` 被呼叫時 THEN 系統不會在 transaction 內 allocate sequence，也不會將 `tenantDbName` 寫入 `tenant_registry.tenant_db_name`，再啟動 saga

1.3 WHEN `startOnboardingSaga()` 被呼叫時 THEN 系統不會將 `tenantDbName` 放入 saga context payload，導致後續步驟無法取得已分配的 db name

1.4 WHEN `buildNextStepPayload()` 組裝下一步 MQ event 時 THEN 系統不會從 saga context 讀取 `tenantDbName`，導致 `schema_migration` 及 `tenant_admin_provision` 步驟收不到正確的 db name

1.5 WHEN `mergeSagaContext()` 合併 saga context 時 THEN 系統不會保留 `tenantDbName` 欄位，導致每次 step 完成後 `tenantDbName` 從 context 消失

1.6 WHEN saga retry 發生時 THEN 系統會重新 allocate sequence，產生新的 `tenantDbName`，與原本已分配的不一致

1.7 WHEN `TenantDatabaseProvisionConsumer.handle()` 執行時 THEN 系統使用 `event.sagaId` 作為 `requestId`（idempotency key），而非 `event.requestId`

1.8 WHEN `TenantDatabaseProvisionConsumer.handle()` 執行 side effect 時 THEN 系統使用 `tenantCode ?? companyCode ?? tenantId` 自行計算 db name，而非使用 saga context 中的 `tenantDbName`

1.9 WHEN `sagaRepository.startStep()` / `completeStep()` / `failStep()` 合併 context 時 THEN 系統使用 shallow merge，可能覆蓋掉已存在的 `tenantDbName`

### Expected Behavior (Correct)

2.1 WHEN UI preview API 被呼叫時 THEN 系統 SHALL 只讀取 `id_sequence_tracker.current_seq + 1`（SELECT only，不執行 UPDATE），不消耗 sequence

2.2 WHEN submit 申請時 THEN 系統 SHALL 只建立 pending approval request，不消耗 sequence

2.3 WHEN approve 被觸發時 THEN 系統 SHALL 在同一個 transaction 內：執行 `SELECT ... FOR UPDATE` lock `id_sequence_tracker`、allocate `tenantDbName`、更新 `tenant_registry.tenant_db_name`、更新 `tenant_registry.status = provisioning`、呼叫 `startOnboardingSaga()`、寫入 `mq_outbox`，然後 commit

2.4 WHEN `startOnboardingSaga()` 被呼叫時 THEN 系統 SHALL 將 `tenantDbName` 包含在 saga context payload 及 MQ outbox event 中

2.5 WHEN `buildNextStepPayload()` 組裝下一步 event 時 THEN 系統 SHALL 從 saga context 讀取 `tenantDbName` 並帶入每個步驟的 payload（`schema_migration`、`tenant_admin_provision`）

2.6 WHEN `mergeSagaContext()` 合併 context 時 THEN 系統 SHALL 保留 `tenantDbName` 欄位，不被後續 step output 覆蓋

2.7 WHEN saga retry 發生時 THEN 系統 SHALL reuse saga context 中已存在的 `tenantDbName`，不重新 allocate sequence

2.8 WHEN `TenantDatabaseProvisionConsumer.handle()` 執行時 THEN 系統 SHALL 使用 `event.requestId` 作為 idempotency key

2.9 WHEN `TenantDatabaseProvisionConsumer.handle()` 執行 side effect 時 THEN 系統 SHALL 使用 `event.tenantDbName`（來自 saga context）建立實際 DB，不自行計算 db name

2.10 WHEN `sagaRepository` 的 `startStep()` / `completeStep()` / `failStep()` 合併 context 時 THEN 系統 SHALL 保留已存在的 `tenantDbName`，不被 patch 覆蓋

### Allocation & Consistency Rules

2.11 `tenantDbName` SHALL be allocated exactly once，在 approve 的單一 DB transaction 內完成。其他任何元件（UI、saga、consumer、retry）均不得自行 allocate。

2.12 `tenantDbName` 一旦 allocated 後 SHALL be immutable。它 MUST 被儲存於：
- `tenant_registry.tenant_db_name`
- saga context payload

所有下游步驟 MUST reuse 此值，任何步驟 SHALL NOT 重新計算或覆蓋它。

2.13 WHEN `mergeSagaContext()` 合併 context 時 THEN 系統 SHALL 執行 deep merge，且 MUST 保留以下欄位不被覆蓋：
- `tenantDbName`
- `tenantId`
- `tenantCode`
- `companyCode`

2.14 WHEN saga retry 發生時 THEN 系統 SHALL reuse：
- `tenantDbName`（已分配的 db name）
- `sagaId`（原始 workflow id）
- `tenantId`（entity id）

系統 SHALL NOT allocate new sequence。

2.15 WHEN approve transaction allocate `tenantDbName` 時 THEN 系統 SHALL 使用 `SERIALIZABLE` 或 `REPEATABLE READ` isolation level，以防止兩個並發 approve 分配到相同 sequence number 的 race condition。

2.16 Idempotency key 的對應關係 SHALL 明確如下：
- `requestId` = per MQ event（MQ idempotency key）
- `sagaId` = per workflow（business workflow id）
- `tenantId` = entity id

`mq_inbox` 的 UNIQUE KEY SHALL 為 `(consumerService, requestId)`，不得使用 `sagaId`。

2.17 Sequence SHALL NOT be consumed 於以下時機：
- UI preview
- validation
- submit request

Sequence SHALL ONLY be consumed 於 approve transaction 內。

### Unchanged Behavior (Regression Prevention)

3.1 WHEN quantity 為正常 tenant 申請流程（submit → approve → provision）時 THEN 系統 SHALL CONTINUE TO 依序執行 `database_provision` → `schema_migration` → `tenant_admin_provision` 三個 saga 步驟

3.2 WHEN `databaseHostingType` 為 `self-hosted` 時 THEN 系統 SHALL CONTINUE TO 使用 client 提供的 connection details，不套用 service-provider 的 sequence 邏輯

3.3 WHEN saga 步驟成功完成時 THEN 系統 SHALL CONTINUE TO 正確推進到下一步並寫入 `mq_outbox`

3.4 WHEN MQ consumer 收到重複的 event（相同 `requestId`）時 THEN 系統 SHALL CONTINUE TO 透過 `mq_inbox` idempotency check 跳過重複處理

3.5 WHEN saga 步驟失敗且 `retryCount < MAX_RETRY` 時 THEN 系統 SHALL CONTINUE TO 重新發送 MQ event 進行 retry

3.6 WHEN `tenant_registry` 已存在對應 `tenantDbName` 時 THEN 系統 SHALL CONTINUE TO reuse 已分配的 `tenantDbName`，不重新 allocate

3.7 WHEN `id_sequence_tracker` 不存在 `tenant` row 時 THEN 系統 SHALL CONTINUE TO 自動 seed 初始 row（`current_seq = 0`）
