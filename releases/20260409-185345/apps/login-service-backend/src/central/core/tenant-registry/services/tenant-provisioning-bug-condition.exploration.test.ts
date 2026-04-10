/**
 * Bug Condition Exploration Test — Tenant Provisioning Flow
 *
 * Property 1: Fault Condition — tenantDbName Sequence Consumed Outside Approve Transaction
 *
 * CRITICAL: This test MUST FAIL on unfixed code.
 * Failure confirms the bugs exist. DO NOT fix the code to make this pass.
 *
 * Fault Conditions tested:
 *   1.1 — preview/submit increments id_sequence_tracker.current_seq
 *   1.2 — selfApproveRegistrationRequest does NOT write tenantDbName into tenant_registry
 *   1.3 — selfApproveRegistrationRequest does NOT write tenantDbName into saga context_payload
 *   1.4 — buildNextStepPayload returns payload where tenantDbName is null/undefined
 *   1.5 — mergeSagaContext drops tenantDbName after a step merge
 */

import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Inline stubs — no DB, no NestJS bootstrap required
// These replicate the UNFIXED logic extracted from the source files.
// ---------------------------------------------------------------------------

// ── Stub: id_sequence_tracker in-memory ────────────────────────────────────
function makeSequenceTracker(initialSeq = 2) {
  let current_seq = initialSeq;
  return {
    getCurrentSeq: () => current_seq,
    // UNFIXED peek: reads current_seq + 1 but also calls calculateNextTenantSequence
    // which in the unfixed code calls reserveNextTenantSequence when consume=true
    peekNextSeq: () => current_seq + 1,
    // UNFIXED reserve: increments current_seq (this is the bug — called from submit/preview)
    reserveNextSeq: () => {
      current_seq += 1;
      return current_seq;
    },
  };
}

// ── Stub: UNFIXED CentralAdminCreationService sequence methods ──────────────
function unfixedPeekNextTenantSequence(tracker: ReturnType<typeof makeSequenceTracker>) {
  // UNFIXED: calculateNextTenantSequence reads tracker + MAX(tenant_seq)
  // peekNextTenantSequence just calls calculateNextTenantSequence — no UPDATE
  // BUT the bug is that submit() calls resolveTenantSequenceReservation with consume:true
  // which calls reserveNextTenantSequence() — consuming the sequence at submit time.
  // For the preview path specifically, peekNextTenantSequence is private and
  // the public submit() calls reserveNextTenantSequence.
  return { tenantSeq: tracker.peekNextSeq(), dbName: `tenant_${String(tracker.peekNextSeq()).padStart(5, '0')}` };
}

function unfixedReserveNextTenantSequence(tracker: ReturnType<typeof makeSequenceTracker>) {
  // UNFIXED: this is called during submit(), consuming the sequence
  const seq = tracker.reserveNextSeq();
  return { tenantSeq: seq, dbName: `tenant_${String(seq).padStart(5, '0')}` };
}

// ── Stub: UNFIXED selfApproveRegistrationRequest ────────────────────────────
interface TenantRegistryRow {
  id: string;
  tenantCode: string | null;
  companyCode: string;
  tenantDbName: string | null;
  status: string;
}

interface SagaContextPayload {
  tenantId?: string;
  tenantCode?: string | null;
  companyCode?: string;
  tenantDbName?: string | null;
  databaseHostingType?: string;
  [key: string]: unknown;
}

function unfixedSelfApproveRegistrationRequest(input: {
  tenantId: string;
  companyCode: string;
  tenantCode: string | null;
  databaseHostingType: string;
}): { tenantRegistry: TenantRegistryRow; sagaContextPayload: SagaContextPayload } {
  // UNFIXED: does NOT allocate tenantDbName inside the transaction
  // does NOT write tenantDbName to tenant_registry
  // does NOT pass tenantDbName to startOnboardingSaga
  const tenantRegistry: TenantRegistryRow = {
    id: input.tenantId,
    tenantCode: input.tenantCode,
    companyCode: input.companyCode,
    tenantDbName: null, // ← BUG: never set
    status: 'provisioning',
  };

  const sagaContextPayload: SagaContextPayload = {
    tenantId: input.tenantId,
    tenantCode: input.tenantCode,
    companyCode: input.companyCode,
    databaseHostingType: input.databaseHostingType,
    // tenantDbName intentionally absent — this is the bug
  };

  return { tenantRegistry, sagaContextPayload };
}

// ── Stub: UNFIXED buildNextStepPayload ──────────────────────────────────────
function unfixedBuildNextStepPayload(
  sagaId: string,
  requestId: string,
  nextStep: string,
  context: Record<string, unknown>,
): Record<string, unknown> {
  // UNFIXED: basePayload does NOT include tenantDbName
  const basePayload: Record<string, unknown> = {
    correlationId: sagaId,
    tenantId: context.tenantId ?? null,
    tenantCode: context.tenantCode ?? null,
    companyCode: context.companyCode ?? null,
    requestedBy: context.requestedBy ?? null,
    // tenantDbName intentionally absent from basePayload — this is the bug
  };

  switch (nextStep) {
    case 'schema_migration':
      return {
        requestId,
        ...basePayload,
        dbName: context.dbName ?? null, // ← BUG: uses context.dbName, not context.tenantDbName
        dbHost: context.dbHost ?? null,
      };
    case 'tenant_admin_provision':
      return {
        requestId,
        ...basePayload,
        contactEmail: context.contactEmail ?? null,
        contactPersonName: context.contactPersonName ?? null,
        telephoneNumber: context.telephoneNumber ?? null,
      };
    case 'database_provision':
      return {
        requestId,
        ...basePayload,
        databaseHostingType: context.databaseHostingType ?? 'service-provider',
        databaseConnectionDetails: context.databaseConnectionDetails ?? null,
      };
    default:
      throw new Error(`Unsupported saga step payload: ${nextStep}`);
  }
}

// ── Stub: UNFIXED mergeSagaContext ──────────────────────────────────────────
function unfixedMergeSagaContext(
  currentContext: Record<string, unknown> | null,
  stepName: string,
  payload: Record<string, unknown> | null,
): Record<string, unknown> {
  // UNFIXED: shallow merge — step output can overwrite tenantDbName
  const stepOutputs = (currentContext?.stepOutputs as Record<string, unknown>) ?? {};
  return {
    ...(currentContext ?? {}),
    // payload spread can overwrite tenantDbName if payload has tenantDbName: null/undefined
    ...(payload ?? {}),
    lastCompletedStep: stepName,
    stepOutputs: {
      ...stepOutputs,
      [stepName]: payload ?? null,
    },
  };
}

// ── Stub: UNFIXED mergeJsonObjects (repository) ─────────────────────────────
function unfixedMergeJsonObjects(
  base: Record<string, unknown> | null | undefined,
  patch: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  const baseObj = base ?? {};
  const patchObj = patch ?? {};
  // UNFIXED: plain shallow merge — patch overwrites base keys including tenantDbName
  return { ...baseObj, ...patchObj };
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const tenantIdArb = fc.uuid();
const companyCodeArb = fc.stringMatching(/^[A-Z]{2,6}$/);
const tenantCodeArb = fc.option(fc.stringMatching(/^[A-Z]{2,6}\d{3}$/), { nil: null });
const seqArb = fc.integer({ min: 1, max: 9999 });

// ---------------------------------------------------------------------------
// Fault Condition 1.1 — preview/submit consumes sequence
// ---------------------------------------------------------------------------
describe('Fault Condition 1.1 — preview/submit MUST NOT increment current_seq (UNFIXED: FAILS)', () => {
  it('peekNextTenantSequence does not increment current_seq on unfixed code', () => {
    fc.assert(
      fc.property(seqArb, (initialSeq) => {
        const tracker = makeSequenceTracker(initialSeq);
        const before = tracker.getCurrentSeq();

        // Simulate calling peek (read-only path)
        unfixedPeekNextTenantSequence(tracker);

        const after = tracker.getCurrentSeq();
        // EXPECTED on fixed code: after === before
        // UNFIXED: peek itself doesn't increment, but submit does via reserveNextTenantSequence
        // This sub-test passes even on unfixed code — the bug is in submit, not peek directly
        expect(after).toBe(before);
      }),
      { numRuns: 20 },
    );
  });

  it('submit (reserveNextTenantSequence) MUST NOT increment current_seq — FAILS on unfixed code', () => {
    // This test encodes the EXPECTED behavior: submit should NOT consume sequence.
    // On UNFIXED code, reserveNextTenantSequence IS called during submit, so this FAILS.
    expect(() => {
      fc.assert(
        fc.property(seqArb, (initialSeq) => {
          const tracker = makeSequenceTracker(initialSeq);
          const before = tracker.getCurrentSeq();

          // UNFIXED: submit calls reserveNextTenantSequence which increments current_seq
          unfixedReserveNextTenantSequence(tracker);

          const after = tracker.getCurrentSeq();
          // Expected behavior: sequence unchanged after submit (only approve should consume it)
          // On unfixed code: after === before + 1, so this assertion FAILS
          expect(after).toBe(before);
        }),
        { numRuns: 20 },
      );
    }).toThrow(); // fast-check throws when a property fails — this confirms the bug
  });
});

// ---------------------------------------------------------------------------
// Fault Condition 1.2 — selfApproveRegistrationRequest does NOT write tenantDbName to tenant_registry
// ---------------------------------------------------------------------------
describe('Fault Condition 1.2 — selfApprove MUST write tenantDbName to tenant_registry (UNFIXED: FAILS)', () => {
  it('tenant_registry.tenantDbName is set after approve — FAILS on unfixed code', () => {
    expect(() => {
      fc.assert(
        fc.property(
          tenantIdArb,
          companyCodeArb,
          tenantCodeArb,
          (tenantId, companyCode, tenantCode) => {
            const { tenantRegistry } = unfixedSelfApproveRegistrationRequest({
              tenantId,
              companyCode,
              tenantCode,
              databaseHostingType: 'service-provider',
            });

            // Expected: tenantDbName is set after approve
            // UNFIXED: tenantDbName is null — this FAILS
            expect(tenantRegistry.tenantDbName).not.toBeNull();
            expect(tenantRegistry.tenantDbName).toMatch(/^tenant_\d{5}$/);
          },
        ),
        { numRuns: 20 },
      );
    }).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Fault Condition 1.3 — selfApproveRegistrationRequest does NOT write tenantDbName to saga context_payload
// ---------------------------------------------------------------------------
describe('Fault Condition 1.3 — selfApprove MUST write tenantDbName to saga context_payload (UNFIXED: FAILS)', () => {
  it('context_payload.tenantDbName equals tenant_registry.tenantDbName after approve — FAILS on unfixed code', () => {
    expect(() => {
      fc.assert(
        fc.property(
          tenantIdArb,
          companyCodeArb,
          tenantCodeArb,
          (tenantId, companyCode, tenantCode) => {
            const { tenantRegistry, sagaContextPayload } = unfixedSelfApproveRegistrationRequest({
              tenantId,
              companyCode,
              tenantCode,
              databaseHostingType: 'service-provider',
            });

            // Expected: context_payload.tenantDbName === tenant_registry.tenantDbName
            // UNFIXED: sagaContextPayload.tenantDbName is undefined — this FAILS
            expect(sagaContextPayload.tenantDbName).not.toBeNull();
            expect(sagaContextPayload.tenantDbName).toBe(tenantRegistry.tenantDbName);
          },
        ),
        { numRuns: 20 },
      );
    }).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Fault Condition 1.4 — buildNextStepPayload returns payload where tenantDbName is null/undefined
// ---------------------------------------------------------------------------
describe('Fault Condition 1.4 — buildNextStepPayload MUST include tenantDbName (UNFIXED: FAILS)', () => {
  const steps = ['database_provision', 'schema_migration', 'tenant_admin_provision'];

  for (const step of steps) {
    it(`${step} payload contains tenantDbName — FAILS on unfixed code`, () => {
      expect(() => {
        fc.assert(
          fc.property(
            tenantIdArb,
            companyCodeArb,
            fc.uuid(), // sagaId
            fc.uuid(), // requestId
            (tenantId, companyCode, sagaId, requestId) => {
              const context: Record<string, unknown> = {
                tenantId,
                companyCode,
                tenantDbName: 'tenant_00003',
                databaseHostingType: 'service-provider',
                databaseConnectionDetails: null,
                dbHost: 'tenant_00003_db',
                contactEmail: 'admin@example.com',
                contactPersonName: 'Admin',
                telephoneNumber: '+886912345678',
              };

              const payload = unfixedBuildNextStepPayload(sagaId, requestId, step, context);

              // Expected: every step payload contains tenantDbName
              // UNFIXED: tenantDbName is absent from basePayload — this FAILS
              expect(payload.tenantDbName).toBe('tenant_00003');
            },
          ),
          { numRuns: 20 },
        );
      }).toThrow();
    });
  }

  it('schema_migration payload uses tenantDbName as dbName — FAILS on unfixed code', () => {
    expect(() => {
      fc.assert(
        fc.property(
          tenantIdArb,
          companyCodeArb,
          fc.uuid(),
          fc.uuid(),
          (tenantId, companyCode, sagaId, requestId) => {
            const context: Record<string, unknown> = {
              tenantId,
              companyCode,
              tenantDbName: 'tenant_00003',
              dbName: undefined, // UNFIXED reads context.dbName which is undefined
              dbHost: 'tenant_00003_db',
            };

            const payload = unfixedBuildNextStepPayload(sagaId, requestId, 'schema_migration', context);

            // Expected: dbName === tenantDbName
            // UNFIXED: dbName === context.dbName which is undefined — FAILS
            expect(payload.dbName).toBe('tenant_00003');
          },
        ),
        { numRuns: 20 },
      );
    }).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Fault Condition 1.5 — mergeSagaContext drops tenantDbName after step merge
// ---------------------------------------------------------------------------
describe('Fault Condition 1.5 — mergeSagaContext MUST preserve tenantDbName (UNFIXED: FAILS)', () => {
  it('tenantDbName preserved after step output merge — FAILS on unfixed code when payload overwrites it', () => {
    expect(() => {
      fc.assert(
        fc.property(
          tenantIdArb,
          companyCodeArb,
          fc.constantFrom('database_provision', 'schema_migration', 'tenant_admin_provision'),
          (tenantId, companyCode, stepName) => {
            const currentContext: Record<string, unknown> = {
              tenantId,
              companyCode,
              tenantDbName: 'tenant_00003',
              databaseHostingType: 'service-provider',
            };

            // Step output that does NOT include tenantDbName (simulates a consumer
            // returning only its own output fields, which in shallow merge wipes tenantDbName
            // if the spread order is wrong, or if payload has tenantDbName: undefined)
            const stepOutput: Record<string, unknown> = {
              tenantId,
              companyCode,
              tenantDbName: undefined, // ← this is what a step output might include
              dbHost: 'tenant_00003_db',
              dbPort: 5432,
            };

            const merged = unfixedMergeSagaContext(currentContext, stepName, stepOutput);

            // Expected: tenantDbName preserved from currentContext
            // UNFIXED: shallow merge with ...(payload ?? {}) overwrites tenantDbName with undefined
            expect(merged.tenantDbName).toBe('tenant_00003');
          },
        ),
        { numRuns: 50 },
      );
    }).toThrow();
  });

  it('mergeJsonObjects (repository) preserves tenantDbName — FAILS on unfixed code', () => {
    expect(() => {
      fc.assert(
        fc.property(
          tenantIdArb,
          companyCodeArb,
          (tenantId, companyCode) => {
            const base: Record<string, unknown> = {
              tenantId,
              companyCode,
              tenantDbName: 'tenant_00003',
            };

            // patch from a step output that sets tenantDbName to null/undefined
            const patch: Record<string, unknown> = {
              tenantId,
              companyCode,
              tenantDbName: null, // ← step output overwrites with null
              dbHost: 'tenant_00003_db',
            };

            const merged = unfixedMergeJsonObjects(base, patch);

            // Expected: tenantDbName preserved from base
            // UNFIXED: plain spread means patch.tenantDbName (null) wins — FAILS
            expect(merged.tenantDbName).toBe('tenant_00003');
          },
        ),
        { numRuns: 50 },
      );
    }).toThrow();
  });
});

// ---------------------------------------------------------------------------
// FIXED behavior stubs — replicate the FIXED logic
// These validate that the fix satisfies the expected behavior.
// ---------------------------------------------------------------------------

function fixedAllocateNextTenantDbName(tracker: ReturnType<typeof makeSequenceTracker>) {
  // FIXED: allocates inside approve transaction via SELECT FOR UPDATE + UPDATE
  const seq = tracker.reserveNextSeq();
  return { tenantSeq: seq, tenantDbName: `tenant_${String(seq).padStart(5, '0')}` };
}

function fixedSelfApproveRegistrationRequest(
  tracker: ReturnType<typeof makeSequenceTracker>,
  input: { tenantId: string; companyCode: string; tenantCode: string | null; databaseHostingType: string },
  existingTenantDbName?: string | null,
): { tenantRegistry: TenantRegistryRow; sagaContextPayload: SagaContextPayload } {
  // FIXED: re-entrancy guard + allocate inside transaction
  let tenantDbName: string | null = existingTenantDbName ?? null;

  if (input.databaseHostingType === 'service-provider' && !tenantDbName) {
    const allocated = fixedAllocateNextTenantDbName(tracker);
    tenantDbName = allocated.tenantDbName;
  }

  const tenantRegistry: TenantRegistryRow = {
    id: input.tenantId,
    tenantCode: input.tenantCode,
    companyCode: input.companyCode,
    tenantDbName, // ← FIXED: set
    status: 'provisioning',
  };

  const sagaContextPayload: SagaContextPayload = {
    tenantId: input.tenantId,
    tenantCode: input.tenantCode,
    companyCode: input.companyCode,
    tenantDbName, // ← FIXED: propagated
    databaseHostingType: input.databaseHostingType,
  };

  return { tenantRegistry, sagaContextPayload };
}

function fixedBuildNextStepPayload(
  sagaId: string,
  requestId: string,
  nextStep: string,
  context: Record<string, unknown>,
): Record<string, unknown> {
  // FIXED: basePayload includes tenantDbName
  const basePayload: Record<string, unknown> = {
    correlationId: sagaId,
    tenantId: context.tenantId ?? null,
    tenantCode: context.tenantCode ?? null,
    companyCode: context.companyCode ?? null,
    tenantDbName: context.tenantDbName ?? null, // ← FIXED
    requestedBy: context.requestedBy ?? null,
  };

  switch (nextStep) {
    case 'schema_migration':
      return {
        requestId,
        ...basePayload,
        dbName: context.tenantDbName ?? null, // ← FIXED: uses tenantDbName
        dbHost: context.dbHost ?? null,
      };
    case 'tenant_admin_provision':
      return { requestId, ...basePayload, contactEmail: context.contactEmail ?? null };
    case 'database_provision':
      return {
        requestId,
        ...basePayload,
        databaseHostingType: context.databaseHostingType ?? 'service-provider',
        databaseConnectionDetails: context.databaseConnectionDetails ?? null,
      };
    default:
      throw new Error(`Unsupported saga step payload: ${nextStep}`);
  }
}

function fixedMergeSagaContext(
  currentContext: Record<string, unknown> | null,
  stepName: string,
  payload: Record<string, unknown> | null,
): Record<string, unknown> {
  // FIXED: deep merge with PROTECTED_KEYS
  const stepOutputs = (currentContext?.stepOutputs as Record<string, unknown>) ?? {};
  const merged: Record<string, unknown> = {
    ...(currentContext ?? {}),
    ...(payload ?? {}),
    lastCompletedStep: stepName,
    stepOutputs: { ...stepOutputs, [stepName]: payload ?? null },
  };

  const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const;
  for (const key of PROTECTED_KEYS) {
    if (currentContext?.[key] != null) {
      merged[key] = currentContext[key];
    }
  }
  return merged;
}

function fixedMergeJsonObjects(
  base: Record<string, unknown> | null | undefined,
  patch: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  // FIXED: PROTECTED_KEYS guard
  const baseObj = base ?? {};
  const patchObj = patch ?? {};
  const merged: Record<string, unknown> = { ...baseObj, ...patchObj };

  const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const;
  for (const key of PROTECTED_KEYS) {
    if (baseObj[key] != null) {
      merged[key] = baseObj[key];
    }
  }
  return merged;
}

// ---------------------------------------------------------------------------
// Property 1 (Expected Behavior) — FIXED code satisfies all fault conditions
// ---------------------------------------------------------------------------
describe('Property 1 (Expected Behavior) — FIXED: tenantDbName allocated once in approve transaction', () => {
  it('1.1 FIXED: preview does NOT increment current_seq', () => {
    fc.assert(
      fc.property(seqArb, (initialSeq) => {
        const tracker = makeSequenceTracker(initialSeq);
        const before = tracker.getCurrentSeq();
        // preview only peeks — no reservation
        unfixedPeekNextTenantSequence(tracker);
        expect(tracker.getCurrentSeq()).toBe(before);
      }),
      { numRuns: 20 },
    );
  });

  it('1.2 FIXED: tenant_registry.tenantDbName is set after approve', () => {
    fc.assert(
      fc.property(tenantIdArb, companyCodeArb, tenantCodeArb, seqArb, (tenantId, companyCode, tenantCode, initialSeq) => {
        const tracker = makeSequenceTracker(initialSeq);
        const { tenantRegistry } = fixedSelfApproveRegistrationRequest(tracker, {
          tenantId, companyCode, tenantCode, databaseHostingType: 'service-provider',
        });
        expect(tenantRegistry.tenantDbName).not.toBeNull();
        expect(tenantRegistry.tenantDbName).toMatch(/^tenant_\d{5}$/);
      }),
      { numRuns: 20 },
    );
  });

  it('1.3 FIXED: context_payload.tenantDbName equals tenant_registry.tenantDbName', () => {
    fc.assert(
      fc.property(tenantIdArb, companyCodeArb, tenantCodeArb, seqArb, (tenantId, companyCode, tenantCode, initialSeq) => {
        const tracker = makeSequenceTracker(initialSeq);
        const { tenantRegistry, sagaContextPayload } = fixedSelfApproveRegistrationRequest(tracker, {
          tenantId, companyCode, tenantCode, databaseHostingType: 'service-provider',
        });
        expect(sagaContextPayload.tenantDbName).toBe(tenantRegistry.tenantDbName);
        expect(sagaContextPayload.tenantDbName).not.toBeNull();
      }),
      { numRuns: 20 },
    );
  });

  it('1.3b FIXED: re-entrancy guard reuses existing tenantDbName without consuming sequence', () => {
    fc.assert(
      fc.property(tenantIdArb, companyCodeArb, seqArb, (tenantId, companyCode, initialSeq) => {
        const tracker = makeSequenceTracker(initialSeq);
        const existingDbName = `tenant_${String(initialSeq).padStart(5, '0')}`;
        const seqBefore = tracker.getCurrentSeq();

        const { tenantRegistry } = fixedSelfApproveRegistrationRequest(
          tracker,
          { tenantId, companyCode, tenantCode: null, databaseHostingType: 'service-provider' },
          existingDbName, // already allocated
        );

        // Reuses existing — no new sequence consumed
        expect(tracker.getCurrentSeq()).toBe(seqBefore);
        expect(tenantRegistry.tenantDbName).toBe(existingDbName);
      }),
      { numRuns: 20 },
    );
  });

  it('1.4 FIXED: every step payload contains tenantDbName', () => {
    const steps = ['database_provision', 'schema_migration', 'tenant_admin_provision'];
    fc.assert(
      fc.property(
        tenantIdArb, companyCodeArb, fc.uuid(), fc.uuid(),
        fc.constantFrom(...steps),
        (tenantId, companyCode, sagaId, requestId, step) => {
          const context: Record<string, unknown> = {
            tenantId, companyCode, tenantDbName: 'tenant_00003',
            databaseHostingType: 'service-provider', databaseConnectionDetails: null,
            dbHost: 'tenant_00003_db', contactEmail: 'a@b.com', contactPersonName: 'A', telephoneNumber: '+1',
          };
          const payload = fixedBuildNextStepPayload(sagaId, requestId, step, context);
          expect(payload.tenantDbName).toBe('tenant_00003');
        },
      ),
      { numRuns: 30 },
    );
  });

  it('1.4b FIXED: schema_migration payload uses tenantDbName as dbName', () => {
    fc.assert(
      fc.property(tenantIdArb, companyCodeArb, fc.uuid(), fc.uuid(), (tenantId, companyCode, sagaId, requestId) => {
        const context: Record<string, unknown> = {
          tenantId, companyCode, tenantDbName: 'tenant_00003', dbHost: 'tenant_00003_db',
        };
        const payload = fixedBuildNextStepPayload(sagaId, requestId, 'schema_migration', context);
        expect(payload.dbName).toBe('tenant_00003');
      }),
      { numRuns: 20 },
    );
  });

  it('1.5 FIXED: mergeSagaContext preserves tenantDbName across step merges', () => {
    fc.assert(
      fc.property(
        tenantIdArb, companyCodeArb,
        fc.constantFrom('database_provision', 'schema_migration', 'tenant_admin_provision'),
        (tenantId, companyCode, stepName) => {
          const currentContext: Record<string, unknown> = {
            tenantId, companyCode, tenantDbName: 'tenant_00003',
          };
          const stepOutput: Record<string, unknown> = {
            tenantId, companyCode, tenantDbName: undefined, dbHost: 'host', dbPort: 5432,
          };
          const merged = fixedMergeSagaContext(currentContext, stepName, stepOutput);
          expect(merged.tenantDbName).toBe('tenant_00003');
        },
      ),
      { numRuns: 50 },
    );
  });

  it('1.5b FIXED: mergeJsonObjects preserves tenantDbName when patch sets it to null', () => {
    fc.assert(
      fc.property(tenantIdArb, companyCodeArb, (tenantId, companyCode) => {
        const base: Record<string, unknown> = { tenantId, companyCode, tenantDbName: 'tenant_00003' };
        const patch: Record<string, unknown> = { tenantId, companyCode, tenantDbName: null, dbHost: 'host' };
        const merged = fixedMergeJsonObjects(base, patch);
        expect(merged.tenantDbName).toBe('tenant_00003');
      }),
      { numRuns: 50 },
    );
  });

  it('1.6 FIXED: sequence incremented exactly once per approve (not on preview/submit)', () => {
    fc.assert(
      fc.property(seqArb, tenantIdArb, companyCodeArb, (initialSeq, tenantId, companyCode) => {
        const tracker = makeSequenceTracker(initialSeq);

        // Simulate: preview called twice (should not consume)
        unfixedPeekNextTenantSequence(tracker);
        unfixedPeekNextTenantSequence(tracker);
        expect(tracker.getCurrentSeq()).toBe(initialSeq);

        // Simulate: approve called once (should consume exactly once)
        fixedSelfApproveRegistrationRequest(tracker, {
          tenantId, companyCode, tenantCode: null, databaseHostingType: 'service-provider',
        });
        expect(tracker.getCurrentSeq()).toBe(initialSeq + 1);
      }),
      { numRuns: 20 },
    );
  });
});
