# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Fault Condition** - tenantDbName Sequence Consumed Outside Approve Transaction
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope to concrete failing cases — call `peekNextTenantSequence()` (preview) then `reserveNextTenantSequence()` (submit), assert `id_sequence_tracker.current_seq` is unchanged after preview; also call `selfApproveRegistrationRequest()` on unfixed code and assert `tenant_registry.tenant_db_name` is set AND `context_payload.tenantDbName` equals it
  - Test that calling preview / submit does NOT increment `id_sequence_tracker.current_seq` (from Fault Condition 1.1 in bugfix.md)
  - Test that `selfApproveRegistrationRequest()` on unfixed code does NOT write `tenantDbName` into `tenant_registry` nor into saga `context_payload` (from Fault Condition 1.2, 1.3)
  - Test that `buildNextStepPayload()` on unfixed code returns a payload where `tenantDbName` is `null` / `undefined` (from Fault Condition 1.4)
  - Test that `mergeSagaContext()` on unfixed code drops `tenantDbName` after a step merge (from Fault Condition 1.5)
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found (e.g., "preview increments current_seq from 2 to 3", "context_payload.tenantDbName is undefined after step merge")
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Existing Saga Step Flow and Idempotency Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: `databaseHostingType = 'self-hosted'` flow on unfixed code — `selfApproveRegistrationRequest()` uses client-provided connection details, no sequence logic applied
  - Observe: saga step sequence `database_provision → schema_migration → tenant_admin_provision` completes correctly on unfixed code
  - Observe: duplicate MQ event with same `requestId` is skipped via `mq_inbox` UNIQUE constraint on unfixed code
  - Observe: `retryCount < MAX_RETRY` triggers re-send of MQ event on unfixed code
  - Write property-based test: for all `databaseHostingType = 'self-hosted'` approve requests, `id_sequence_tracker.current_seq` is unchanged (from Preservation Requirement 3.2)
  - Write property-based test: for all saga step success transitions, `currentStep` advances correctly and `mq_outbox` receives the next event (from Preservation Requirement 3.3)
  - Write property-based test: for all duplicate `requestId` events, `tryClaim()` returns false and processing is skipped (from Preservation Requirement 3.4)
  - Write property-based test: for all `retryCount < 3` failures, a new MQ event is written to `mq_outbox` (from Preservation Requirement 3.5)
  - Verify tests pass on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 3. Fix CentralAdminCreationService — sequence allocation and approve transaction

  - [x] 3.1 Add `allocateNextTenantDbName(tx)` method
    - Add private async method `allocateNextTenantDbName(tx: Prisma.TransactionClient): Promise<string>`
    - Execute `SELECT current_seq FROM id_sequence_tracker WHERE table_name = 'tenant' FOR UPDATE`
    - Guard: if `rows.length === 0`, INSERT initial row with `ON CONFLICT DO NOTHING` then re-fetch (補強 1)
    - Compute `nextSeq = (rows[0].current_seq ?? 0) + 1`
    - Execute `UPDATE id_sequence_tracker SET current_seq = $1, updated_at = NOW() WHERE table_name = 'tenant'`
    - Return `tenant_${String(nextSeq).padStart(5, '0')}`
    - _Bug_Condition: isBugCondition(input) where sequence is consumed outside approve transaction_
    - _Expected_Behavior: tenantDbName allocated exactly once inside SERIALIZABLE transaction_
    - _Requirements: 2.11, 2.15, 2.17, 3.7_

  - [x] 3.2 Add re-entrancy guard and wrap `selfApproveRegistrationRequest()` in SERIALIZABLE transaction
    - Wrap entire approve flow in `prisma.$transaction(async (tx) => { ... }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })`
    - At transaction start, `findUnique` on `tenant_registry` for the tenantId from the request (補強 2)
    - If `existing.tenantDbName` is already set, reuse it (idempotent re-entry guard)
    - Otherwise call `allocateNextTenantDbName(tx)` to get a fresh `tenantDbName`
    - Update `tenant_registry` with `{ tenantDbName, status: 'provisioning' }` inside the same transaction
    - Remove any existing call to `reserveNextTenantSequence()` from this flow
    - _Bug_Condition: isBugCondition(input) where approve is called twice (double-click / retry)_
    - _Expected_Behavior: tenantDbName allocated once; second call reuses existing value_
    - _Requirements: 2.3, 2.11, 2.12, 2.15, 2.17_

  - [x] 3.3 Pass `tenantDbName` into `startOnboardingSaga()` call
    - After allocating `tenantDbName`, pass it as a parameter when calling `startOnboardingSaga({ tenantId, tenantDbName, ... })`
    - Ensure the call is inside the same SERIALIZABLE transaction
    - _Requirements: 2.3, 2.4_

- [x] 4. Fix TenantProvisionSagaService — context propagation

  - [x] 4.1 Add `tenantDbName` to `startOnboardingSaga()` input and saga context payload
    - Add `tenantDbName: string` to the input type of `startOnboardingSaga()`
    - Include `tenantDbName` in the `payload` object written to `context_payload` and `mq_outbox`
    - _Bug_Condition: isBugCondition(input) where startOnboardingSaga is called without tenantDbName_
    - _Expected_Behavior: context_payload.tenantDbName equals the allocated tenantDbName_
    - _Requirements: 2.4, 2.12_

  - [x] 4.2 Fix `mergeSagaContext()` — deep merge with PROTECTED_KEYS
    - Change shallow spread `{ ...(currentContext ?? {}), ...(payload ?? {}) }` to deep merge
    - After merging, restore protected keys from `currentContext` if they were non-null:
      `const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const`
    - For each key in `PROTECTED_KEYS`: if `currentContext?.[key] != null`, set `merged[key] = currentContext[key]`
    - Keep `lastCompletedStep` and `stepOutputs` merge logic unchanged
    - _Bug_Condition: isBugCondition(input) where step output overwrites tenantDbName_
    - _Expected_Behavior: tenantDbName preserved across all step merges_
    - _Requirements: 2.6, 2.13_

  - [x] 4.3 Fix `buildNextStepPayload()` — include `tenantDbName` in every step
    - Add `tenantDbName: this.readString(context.tenantDbName)` to `basePayload`
    - In `schema_migration` case, change `dbName: this.readString(context.dbName)` to `dbName: this.readString(context.tenantDbName)`
    - `database_provision` and `tenant_admin_provision` cases inherit `tenantDbName` from `basePayload`
    - _Bug_Condition: isBugCondition(input) where buildNextStepPayload omits tenantDbName_
    - _Expected_Behavior: every MQ event payload contains tenantDbName from saga context_
    - _Requirements: 2.5_

  - [x] 4.4 Fix `handleStepFailure()` — retry uses `buildNextStepPayload()` with saga context
    - Replace `payload: this.toJsonInput(state.contextPayload)` with `payload: this.toJsonInput(this.buildNextStepPayload(sagaId, randomUUID(), stepName, mergedContext))`
    - Use `mergedContext` (which contains `tenantDbName`) as the context argument
    - This ensures retry events carry the already-allocated `tenantDbName`, not a re-allocated one
    - _Bug_Condition: isBugCondition(input) where retry re-allocates sequence_
    - _Expected_Behavior: retry reuses tenantDbName from saga context_
    - _Requirements: 2.7, 2.14, 3.5_

- [x] 5. Fix TenantProvisionSagaRepository — PROTECTED_KEYS in `mergeJsonObjects()`
  - Add `PROTECTED_KEYS` guard to `mergeJsonObjects()` method
  - After `const merged = { ...baseObj, ...patchObj }`, restore protected keys from `base` if non-null:
    `const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode']`
  - For each key: if `baseObj[key] != null`, set `merged[key] = baseObj[key]`
  - This protects all callers: `startStep()`, `completeStep()`, `failStep()`
  - _Bug_Condition: isBugCondition(input) where mergeJsonObjects shallow-overwrites tenantDbName_
  - _Expected_Behavior: tenantDbName preserved in context_payload across all saga DB operations_
  - _Preservation: startStep / completeStep / failStep behavior unchanged for non-protected keys_
  - _Requirements: 2.10, 2.13_

- [x] 6. Fix TenantDatabaseProvisionConsumer — requestId and tenantDbName

  - [x] 6.1 Fix `requestId` source
    - Change `const requestId = event.sagaId` to `const requestId = event.requestId`
    - This aligns the `mq_inbox` idempotency key with the per-event UUID, not the workflow ID
    - _Bug_Condition: isBugCondition(input) where sagaId is used as mq_inbox key_
    - _Expected_Behavior: mq_inbox UNIQUE KEY is (consumerService, requestId) per event_
    - _Requirements: 2.8, 2.16_

  - [x] 6.2 Fix `createDatabase()` call to use `event.tenantDbName`
    - Change `await this.createDatabase(tenantCode ?? companyCode ?? tenantId)` to `await this.createDatabase(event.tenantDbName)`
    - Destructure `tenantDbName` from `event` at the top of `handle()`
    - _Bug_Condition: isBugCondition(input) where consumer self-computes db name_
    - _Expected_Behavior: consumer uses tenantDbName from saga context (via event payload)_
    - _Requirements: 2.9, 2.11, 2.12_

  - [x] 6.3 Add idempotency guard in `createDatabase()` — catch PostgreSQL `42P04`
    - Wrap the actual DB creation call in try-catch
    - If `err.code === '42P04'` (duplicate_database), log and continue — safe to ignore on retry
    - Otherwise rethrow the error
    - _Bug_Condition: isBugCondition(input) where retry crashes on already-existing DB_
    - _Expected_Behavior: createDatabase is idempotent; duplicate DB is not an error_
    - _Requirements: 2.8, 3.4_

  - [x] 6.4 Include `tenantDbName` in `handleStepSuccess()` output
    - Change `handleStepSuccess(sagaId, 'database_provision', { tenantId })` to include `{ tenantDbName: event.tenantDbName, dbHost: ..., dbPort: ... }`
    - This ensures `stepOutputs.database_provision` carries `tenantDbName` for downstream steps
    - _Requirements: 2.5, 2.12_

- [x] 7. Add Preview API endpoint

  - [x] 7.1 Add `GET /api/services/tenant-registry/approval-requests/:requestId/preview-db-name` to `TenantRegistryController`
    - Add `@Get('approval-requests/:requestId/preview-db-name')` handler
    - Call `this.centralAdminService.peekNextTenantSequence()` (read-only, no UPDATE)
    - Return `{ tenantDbName: dbName, tenantSeq }`
    - Add Swagger decorators: `@ApiOperation`, `@ApiParam`, `@ApiOkResponse`
    - _Bug_Condition: isBugCondition(input) where preview consumes sequence_
    - _Expected_Behavior: preview returns next db name without incrementing current_seq_
    - _Requirements: 2.1, 2.17_

  - [x] 7.2 Make `peekNextTenantSequence()` accessible (if currently private)
    - If `peekNextTenantSequence()` is `private` in `CentralAdminCreationService`, change to `public` or extract to a dedicated method
    - Verify it only executes SELECT (no UPDATE to `id_sequence_tracker`)
    - _Requirements: 2.1, 2.17_

- [x] 8. Verify bug condition exploration test now passes
  - **Property 1: Expected Behavior** - tenantDbName Allocated Once in Approve Transaction
  - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
  - The test from task 1 encodes the expected behavior
  - When this test passes, it confirms the expected behavior is satisfied
  - Run bug condition exploration test from step 1
  - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
  - Verify `id_sequence_tracker.current_seq` is unchanged after preview/submit
  - Verify `tenant_registry.tenant_db_name` is set after approve
  - Verify `context_payload.tenantDbName` equals `tenant_registry.tenant_db_name`
  - Verify every MQ event payload contains the same `tenantDbName`
  - _Requirements: 2.11, 2.12, 2.15, 2.17_

- [x] 9. Verify preservation tests still pass
  - **Property 2: Preservation** - Existing Saga Step Flow and Idempotency Unchanged
  - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
  - Run preservation property tests from step 2
  - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
  - Confirm self-hosted DB flow is unaffected
  - Confirm saga step sequence still advances correctly
  - Confirm MQ idempotency check still works
  - Confirm retry still re-sends MQ event

- [x] 10. Checkpoint - Ensure all tests pass
  - Run full test suite; ensure all tests pass
  - Verify no TypeScript compilation errors (`getDiagnostics` on modified files)
  - Ask the user if questions arise
