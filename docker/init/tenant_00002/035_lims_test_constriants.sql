-- =====================================================================
-- 035 LIMS TEST CONSTRAINTS (TENANT A ALIGNED)
-- =====================================================================

ALTER TABLE test_suite
  ADD CONSTRAINT fk_test_suite_sub_project
  FOREIGN KEY (sub_project_id)
  REFERENCES sub_project(id)
  ON DELETE CASCADE;

ALTER TABLE test_task
  ADD CONSTRAINT fk_test_task_suite
  FOREIGN KEY (test_suite_id)
  REFERENCES test_suite(id)
  ON DELETE CASCADE;
