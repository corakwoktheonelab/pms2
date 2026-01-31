-- =====================================================================
-- 035 LIMS TEST CONSTRAINTS (REGENERATED, CLEAN, PMS-LIMS2 COMPLIANT)
-- =====================================================================




-- ---------------------------------------------------
-- STANDARD ENGINEER MAPPINGS
-- ---------------------------------------------------

-- Test Engineer
ALTER TABLE standard_test_engineer
  ADD CONSTRAINT fk_std_test_eng_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_std_test_eng_personal
    FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;
  

-- Project Engineer
ALTER TABLE standard_project_engineer
  ADD CONSTRAINT fk_std_proj_eng_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_std_proj_eng_personal
    FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;

-- Reviewer
ALTER TABLE standard_reviewer
  ADD CONSTRAINT fk_std_reviewer_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_std_reviewer_personal
    FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;


-- ---------------------------------------------------
-- TEST ITEM
-- ---------------------------------------------------
ALTER TABLE test_item
  ADD CONSTRAINT fk_test_item_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE SET NULL;


-- ---------------------------------------------------
-- TEST SUITE
-- ---------------------------------------------------
ALTER TABLE test_suite
  ADD CONSTRAINT fk_test_suite_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE SET NULL;


-- ---------------------------------------------------
-- TEST TASK
-- ---------------------------------------------------
ALTER TABLE test_task
  ADD CONSTRAINT fk_test_task_suite
    FOREIGN KEY (test_suite_id) REFERENCES test_suite(id) ON DELETE SET NULL,

  ADD CONSTRAINT fk_test_task_item
    FOREIGN KEY (test_item_id) REFERENCES test_item(id) ON DELETE SET NULL,

  ADD CONSTRAINT fk_test_task_status
    FOREIGN KEY (status_id) REFERENCES test_task_status(id) ON DELETE SET NULL,

  ADD CONSTRAINT fk_test_task_standard
    FOREIGN KEY (standard_id) REFERENCES test_standard(id) ON DELETE SET NULL;





-- ---------------------------------------------------
-- SUB PROJECT ↔ TEST SUITE
-- ---------------------------------------------------
ALTER TABLE sub_project_test_suite

  ADD CONSTRAINT fk_subproj_suite_test_suite
    FOREIGN KEY (test_suite_id) REFERENCES test_suite(id) ON DELETE CASCADE;






-- =====================================================================
-- ============================================================
-- APPENDED FIX: TEST SUITE OWNERSHIP & DERIVED KEY CLEANUP
-- ============================================================

DO $$
BEGIN
  ----------------------------------------------------------------
  -- 1. TEST_SUITE → SUB_PROJECT (REAL OWNERSHIP)
  ----------------------------------------------------------------
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'test_suite'
      AND column_name = 'sub_project_id'
  ) THEN
    ALTER TABLE test_suite
      ALTER COLUMN sub_project_id TYPE VARCHAR(100);

    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints
      WHERE constraint_name = 'fk_test_suite_sub_project'
    ) THEN
      ALTER TABLE test_suite
        ADD CONSTRAINT fk_test_suite_sub_project
        FOREIGN KEY (sub_project_id)
        REFERENCES sub_project(id)
        ON DELETE CASCADE;
    END IF;
  END IF;

  ----------------------------------------------------------------
  -- 2. TEST_TASK → TEST_SUITE (STRICT CHILD)
  ----------------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_test_task_suite'
  ) THEN
    ALTER TABLE test_task
      ADD CONSTRAINT fk_test_task_suite
      FOREIGN KEY (test_suite_id)
      REFERENCES test_suite(id)
      ON DELETE CASCADE;
  END IF;

  ----------------------------------------------------------------
  -- 3. REMOVE DERIVED BUSINESS KEYS FROM TEST_TASK
  ----------------------------------------------------------------
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'test_task'
      AND column_name = 'project_id'
  ) THEN
    ALTER TABLE test_task DROP COLUMN project_id;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'test_task'
      AND column_name = 'sub_project_id'
  ) THEN
    ALTER TABLE test_task DROP COLUMN sub_project_id;
  END IF;

END $$;
