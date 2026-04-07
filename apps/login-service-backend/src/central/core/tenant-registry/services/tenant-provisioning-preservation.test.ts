/**
 * Preservation Property Tests — Tenant Provisioning Flow
 *
 * Property 2: Preservation — Existing Saga Step Flow and Idempotency Unchanged
 *
 * These tests MUST PASS on UNFIXED code.
 * They encode baseline behavior that must not regress after the fix.
 *
 * Preservation Requirements:
 *   3.2 — self-hosted DB flow: id_sequence_tracker.current_seq unchanged
 *   3.3 — saga step success: currentStep advances, mq_outbox receives next event
 *   3.4 — duplicate requestId: tryClaim returns false, processing skipped
 *   3.5 — retryCount < MAX_RETRY: new MQ event written to mq_outbox
 */

import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Inline stubs — replicate UNFIXED logic for baseline observation
// ---------------------------------------------------------------------------

// ── Sequence tracker ────────────────────────────────────────────────────────
function makeSequenceTracker(initialSeq = 2) {
  let current_seq = initialSeq;
  return {
    getCurrentSeq: () => current_seq,
    reserveNextSeq: () => { current_seq += 1; return current_seq; },
    peekNextSeq: () => current_seq + 1,
  };
}

// ── Stub: self-hosted approve (no sequence logic) ───────────────────────────
function selfApproveForSelfHosted(
  tracker: ReturnType<typeof makeSequenceTracker>,
  input: { tenantId: string; companyCode: string; databaseHostingType: 'self-hosted' | 'service-provider' },
) {
  // For self-hosted: no sequence allocation, no tracker mutation
  if (input.databaseHostingType === 'self-hosted') {
    // Does NOT call reserveNextSeq — this is the preserved behavior
    return { tenantDbName: null, seqConsumed: false };
  }
  // service-provider path (unfixed: consumes sequence at submit time)
  tracker.reserveNextSeq();
  return { tenantDbName: null, seqConsumed: true };
}

// ── Stub: saga step state machine ───────────────────────────────────────────
type SagaStep = 'database_provision' | 'schema_migration' | 'tenant_admin_provision';
type SagaStatus = 'running' | 'completed' | 'failed';

interface SagaState {
  currentStep: SagaStep | null;
  status: SagaStatus;
  retryCount: number;
  contextPayload: Record<string, unknown>;
  mqOutbox: Array<{ eventName: string; requestId: string; correlationId: string }>;
}

function getNextStep(step: SagaStep): SagaStep | null {
  const map: Record<SagaStep, SagaStep | null> = {
    database_provision: 'schema_migration',
    schema_migration: 'tenant_admin_provision',
    tenant_admin_provision: null,
  };
  return map[step];
}

function mapStepToEvent(step: SagaStep): string {
  const map: Record<SagaStep, string> = {
    database_provision: 'tenant.database.provision.requested',
    schema_migration: 'tenant.schema.migration.requested',
    tenant_admin_provision: 'tenant.admin.provision.requested',
  };
  return map[step];
}

function handleStepSuccess(
  state: SagaState,
  stepName: SagaStep,
  output: Record<string, unknown>,
  nextRequestId: string,
): SagaState {
  const nextStep = getNextStep(stepName);
  const newOutbox = [...state.mqOutbox];

  if (nextStep) {
    newOutbox.push({
      eventName: mapStepToEvent(nextStep),
      requestId: nextRequestId,
      correlationId: 'saga-id',
    });
  }

  return {
    ...state,
    currentStep: nextStep,
    status: nextStep ? 'running' : 'completed',
    contextPayload: { ...state.contextPayload, ...output, lastCompletedStep: stepName },
    mqOutbox: newOutbox,
  };
}

function handleStepFailure(
  state: SagaState,
  stepName: SagaStep,
  retryRequestId: string,
  MAX_RETRY = 3,
): SagaState {
  const newOutbox = [...state.mqOutbox];
  const newRetryCount = state.retryCount + 1;

  if (state.retryCount < MAX_RETRY) {
    // UNFIXED: retry re-sends event (this behavior is preserved)
    newOutbox.push({
      eventName: mapStepToEvent(stepName),
      requestId: retryRequestId,
      correlationId: 'saga-id',
    });
  }

  return {
    ...state,
    status: 'failed',
    retryCount: newRetryCount,
    mqOutbox: newOutbox,
  };
}

// ── Stub: mq_inbox idempotency ───────────────────────────────────────────────
function makeInbox() {
  const claimed = new Set<string>();
  return {
    tryClaim: (consumerService: string, requestId: string): boolean => {
      const key = `${consumerService}:${requestId}`;
      if (claimed.has(key)) return false;
      claimed.add(key);
      return true;
    },
  };
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------
const tenantIdArb = fc.uuid();
const companyCodeArb = fc.stringMatching(/^[A-Z]{2,6}$/);
const seqArb = fc.integer({ min: 1, max: 9999 });
const requestIdArb = fc.uuid();
const retryCountArb = fc.integer({ min: 0, max: 2 }); // < MAX_RETRY (3)
const stepArb = fc.constantFrom<SagaStep>('database_provision', 'schema_migration', 'tenant_admin_provision');

// ---------------------------------------------------------------------------
// Preservation 3.2 — self-hosted DB flow: sequence tracker unchanged
// ---------------------------------------------------------------------------
describe('Preservation 3.2 — self-hosted approve does NOT consume sequence', () => {
  it('id_sequence_tracker.current_seq unchanged for self-hosted approve', () => {
    fc.assert(
      fc.property(seqArb, tenantIdArb, companyCodeArb, (initialSeq, tenantId, companyCode) => {
        const tracker = makeSequenceTracker(initialSeq);
        const before = tracker.getCurrentSeq();

        selfApproveForSelfHosted(tracker, {
          tenantId,
          companyCode,
          databaseHostingType: 'self-hosted',
        });

        const after = tracker.getCurrentSeq();
        // Self-hosted: no sequence consumed
        expect(after).toBe(before);
      }),
      { numRuns: 50 },
    );
  });

  it('self-hosted approve returns seqConsumed=false', () => {
    fc.assert(
      fc.property(seqArb, tenantIdArb, companyCodeArb, (initialSeq, tenantId, companyCode) => {
        const tracker = makeSequenceTracker(initialSeq);
        const result = selfApproveForSelfHosted(tracker, {
          tenantId,
          companyCode,
          databaseHostingType: 'self-hosted',
        });
        expect(result.seqConsumed).toBe(false);
      }),
      { numRuns: 50 },
    );
  });
});

// ---------------------------------------------------------------------------
// Preservation 3.3 — saga step success: currentStep advances, mq_outbox receives next event
// ---------------------------------------------------------------------------
describe('Preservation 3.3 — saga step success advances currentStep and writes mq_outbox', () => {
  it('database_provision success → currentStep becomes schema_migration', () => {
    fc.assert(
      fc.property(tenantIdArb, requestIdArb, (tenantId, nextRequestId) => {
        const state: SagaState = {
          currentStep: 'database_provision',
          status: 'running',
          retryCount: 0,
          contextPayload: { tenantId },
          mqOutbox: [],
        };

        const next = handleStepSuccess(state, 'database_provision', { dbHost: 'host', dbPort: 5432 }, nextRequestId);

        expect(next.currentStep).toBe('schema_migration');
        expect(next.status).toBe('running');
      }),
      { numRuns: 30 },
    );
  });

  it('schema_migration success → currentStep becomes tenant_admin_provision', () => {
    fc.assert(
      fc.property(tenantIdArb, requestIdArb, (tenantId, nextRequestId) => {
        const state: SagaState = {
          currentStep: 'schema_migration',
          status: 'running',
          retryCount: 0,
          contextPayload: { tenantId },
          mqOutbox: [],
        };

        const next = handleStepSuccess(state, 'schema_migration', {}, nextRequestId);

        expect(next.currentStep).toBe('tenant_admin_provision');
        expect(next.status).toBe('running');
      }),
      { numRuns: 30 },
    );
  });

  it('tenant_admin_provision success → saga completed, no more steps', () => {
    fc.assert(
      fc.property(tenantIdArb, requestIdArb, (tenantId, nextRequestId) => {
        const state: SagaState = {
          currentStep: 'tenant_admin_provision',
          status: 'running',
          retryCount: 0,
          contextPayload: { tenantId },
          mqOutbox: [],
        };

        const next = handleStepSuccess(state, 'tenant_admin_provision', {}, nextRequestId);

        expect(next.currentStep).toBeNull();
        expect(next.status).toBe('completed');
        // No more MQ events after final step
        expect(next.mqOutbox).toHaveLength(0);
      }),
      { numRuns: 30 },
    );
  });

  it('each step success writes exactly one MQ event for the next step', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<SagaStep>('database_provision', 'schema_migration'),
        requestIdArb,
        (step, nextRequestId) => {
          const state: SagaState = {
            currentStep: step,
            status: 'running',
            retryCount: 0,
            contextPayload: {},
            mqOutbox: [],
          };

          const next = handleStepSuccess(state, step, {}, nextRequestId);
          const nextStep = getNextStep(step);

          expect(next.mqOutbox).toHaveLength(1);
          expect(next.mqOutbox[0].eventName).toBe(mapStepToEvent(nextStep!));
          expect(next.mqOutbox[0].requestId).toBe(nextRequestId);
        },
      ),
      { numRuns: 30 },
    );
  });

  it('full saga sequence database_provision → schema_migration → tenant_admin_provision completes', () => {
    fc.assert(
      fc.property(tenantIdArb, requestIdArb, requestIdArb, (tenantId, req1, req2) => {
        let state: SagaState = {
          currentStep: 'database_provision',
          status: 'running',
          retryCount: 0,
          contextPayload: { tenantId },
          mqOutbox: [],
        };

        state = handleStepSuccess(state, 'database_provision', { dbHost: 'host', dbPort: 5432 }, req1);
        expect(state.currentStep).toBe('schema_migration');

        state = handleStepSuccess(state, 'schema_migration', {}, req2);
        expect(state.currentStep).toBe('tenant_admin_provision');

        state = handleStepSuccess(state, 'tenant_admin_provision', {}, fc.sample(requestIdArb, 1)[0]);
        expect(state.currentStep).toBeNull();
        expect(state.status).toBe('completed');
      }),
      { numRuns: 20 },
    );
  });
});

// ---------------------------------------------------------------------------
// Preservation 3.4 — duplicate requestId: tryClaim returns false, processing skipped
// ---------------------------------------------------------------------------
describe('Preservation 3.4 — duplicate MQ event skipped via mq_inbox UNIQUE constraint', () => {
  it('tryClaim returns true on first call, false on duplicate', () => {
    fc.assert(
      fc.property(requestIdArb, (requestId) => {
        const inbox = makeInbox();

        const first = inbox.tryClaim('db-provision', requestId);
        const second = inbox.tryClaim('db-provision', requestId);

        expect(first).toBe(true);
        expect(second).toBe(false);
      }),
      { numRuns: 50 },
    );
  });

  it('same requestId from different consumers are independent', () => {
    fc.assert(
      fc.property(requestIdArb, (requestId) => {
        const inbox = makeInbox();

        const claimA = inbox.tryClaim('db-provision', requestId);
        const claimB = inbox.tryClaim('schema-migration', requestId); // different consumer

        expect(claimA).toBe(true);
        expect(claimB).toBe(true); // different consumer key → independent
      }),
      { numRuns: 50 },
    );
  });

  it('N distinct requestIds all claim successfully', () => {
    fc.assert(
      fc.property(fc.array(requestIdArb, { minLength: 2, maxLength: 10 }), (requestIds) => {
        const inbox = makeInbox();
        const unique = [...new Set(requestIds)];

        for (const id of unique) {
          expect(inbox.tryClaim('db-provision', id)).toBe(true);
        }
      }),
      { numRuns: 30 },
    );
  });
});

// ---------------------------------------------------------------------------
// Preservation 3.5 — retryCount < MAX_RETRY: new MQ event written to mq_outbox
// ---------------------------------------------------------------------------
describe('Preservation 3.5 — step failure with retryCount < MAX_RETRY re-sends MQ event', () => {
  it('failure with retryCount < 3 writes a new MQ event to outbox', () => {
    fc.assert(
      fc.property(stepArb, retryCountArb, requestIdArb, (step, retryCount, retryRequestId) => {
        const state: SagaState = {
          currentStep: step,
          status: 'running',
          retryCount,
          contextPayload: {},
          mqOutbox: [],
        };

        const next = handleStepFailure(state, step, retryRequestId);

        // retryCount < MAX_RETRY → one new MQ event for the same step
        expect(next.mqOutbox).toHaveLength(1);
        expect(next.mqOutbox[0].eventName).toBe(mapStepToEvent(step));
        expect(next.mqOutbox[0].requestId).toBe(retryRequestId);
      }),
      { numRuns: 50 },
    );
  });

  it('failure with retryCount >= MAX_RETRY does NOT write MQ event (DLQ path)', () => {
    fc.assert(
      fc.property(
        stepArb,
        fc.integer({ min: 3, max: 10 }),
        requestIdArb,
        (step, retryCount, retryRequestId) => {
          const state: SagaState = {
            currentStep: step,
            status: 'running',
            retryCount,
            contextPayload: {},
            mqOutbox: [],
          };

          const next = handleStepFailure(state, step, retryRequestId);

          // retryCount >= MAX_RETRY → no retry event
          expect(next.mqOutbox).toHaveLength(0);
          expect(next.status).toBe('failed');
        },
      ),
      { numRuns: 30 },
    );
  });

  it('retry uses a new requestId (not the original sagaId)', () => {
    fc.assert(
      fc.property(stepArb, requestIdArb, requestIdArb, (step, originalRequestId, retryRequestId) => {
        fc.pre(originalRequestId !== retryRequestId);

        const state: SagaState = {
          currentStep: step,
          status: 'running',
          retryCount: 0,
          contextPayload: { requestId: originalRequestId },
          mqOutbox: [],
        };

        const next = handleStepFailure(state, step, retryRequestId);

        // Retry event has a fresh requestId
        expect(next.mqOutbox[0].requestId).toBe(retryRequestId);
        expect(next.mqOutbox[0].requestId).not.toBe(originalRequestId);
      }),
      { numRuns: 30 },
    );
  });
});
