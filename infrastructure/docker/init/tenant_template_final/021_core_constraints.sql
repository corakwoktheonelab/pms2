-- =====================================================================
-- 021 CORE + BASE CONSTRAINTS (TENANT A ALIGNED)
-- This file must run AFTER:
--   - 010_base_schema.sql
--   - 020_core_tables.sql
-- =====================================================================

-- ###########################################################
-- REQUIRED DOCUMENT FOR STANDARD
-- ###########################################################
ALTER TABLE required_documents_for_standards
  ADD CONSTRAINT fk_reqdoc_standard
    FOREIGN KEY (standard_id)
    REFERENCES standards(id)
    ON DELETE CASCADE;

ALTER TABLE required_documents_for_standards
  ADD CONSTRAINT fk_reqdoc_doc_type
    FOREIGN KEY (document_type_id)
    REFERENCES document_types(id)
    ON DELETE CASCADE;

-- =====================================================================
-- 021 CORE PMS CONSTRAINTS (CORRECTED)
-- =====================================================================

ALTER TABLE persons
  ADD CONSTRAINT fk_tenant_personal_user
    FOREIGN KEY (tenant_user_id)
    REFERENCES tenant_users(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE departments
  ADD CONSTRAINT fk_department_parent
    FOREIGN KEY (parent_id)
    REFERENCES departments(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- PERSONAL ↔ DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE person_departments
  ADD CONSTRAINT fk_personal_department_personal
    FOREIGN KEY (personal_id)
    REFERENCES persons(id)
    ON DELETE CASCADE;

ALTER TABLE person_departments
  ADD CONSTRAINT fk_personal_department_department
    FOREIGN KEY (department_id)
    REFERENCES departments(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- ROLE ↔ PERMISSION
-- ---------------------------------------------------
ALTER TABLE role_permissions
  ADD CONSTRAINT fk_role_permission_role
    FOREIGN KEY (role_id)
    REFERENCES roles(id)
    ON DELETE CASCADE;

ALTER TABLE role_permissions
  ADD CONSTRAINT fk_role_permission_permission
    FOREIGN KEY (permission_id)
    REFERENCES permissions(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- USER ROLE
-- ---------------------------------------------------
ALTER TABLE user_roles
  ADD CONSTRAINT fk_user_role_personal
    FOREIGN KEY (personal_id)
    REFERENCES persons(id)
    ON DELETE CASCADE;

ALTER TABLE user_roles
  ADD CONSTRAINT fk_user_role_role
    FOREIGN KEY (role_id)
    REFERENCES roles(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- USER PERMISSION
-- ---------------------------------------------------
ALTER TABLE user_permissions
  ADD CONSTRAINT fk_user_permission_personal
    FOREIGN KEY (personal_id)
    REFERENCES persons(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- WORKFLOW STEP DEF
-- ---------------------------------------------------
ALTER TABLE workflow_step_definitions
  ADD CONSTRAINT fk_step_def_workflow_def
    FOREIGN KEY (workflow_def_id)
    REFERENCES workflow_definitions(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- WORKFLOW INSTANCE
-- ---------------------------------------------------
ALTER TABLE workflow_instances
  ADD CONSTRAINT fk_workflow_instance_workflow_def
    FOREIGN KEY (workflow_def_id) REFERENCES workflow_definitions(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_workflow_instance_business_object
    FOREIGN KEY (business_object_id) REFERENCES business_objects(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_initiator
    FOREIGN KEY (initiator_account_id) REFERENCES tenant_users(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_current_step
    FOREIGN KEY (current_step_id) REFERENCES workflow_step_definitions(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- WORKFLOW TASK
-- ---------------------------------------------------
ALTER TABLE workflow_tasks
  ADD CONSTRAINT fk_workflow_task_step_instance
    FOREIGN KEY (workflow_step_instance_id)
    REFERENCES workflow_step_instances(id)
    ON DELETE CASCADE;

ALTER TABLE workflow_tasks
  ADD CONSTRAINT fk_workflow_task_step_def
    FOREIGN KEY (workflow_task_def_id)
    REFERENCES workflow_step_definitions(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- DELEGATION
-- ---------------------------------------------------
ALTER TABLE delegations
  ADD CONSTRAINT fk_delegation_delegator
    FOREIGN KEY (delegator_id)
    REFERENCES persons(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_delegation_delegatee
    FOREIGN KEY (delegatee_id)
    REFERENCES persons(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- PERSONAL SHIFT
-- ---------------------------------------------------
ALTER TABLE person_shifts
  ADD CONSTRAINT fk_personal_shift_person
    FOREIGN KEY (personal_id)
    REFERENCES persons(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_personal_shift_shift
    FOREIGN KEY (shift_id)
    REFERENCES shifts(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- LEAVE REQUEST
-- ---------------------------------------------------
ALTER TABLE leave_requests
  ADD CONSTRAINT fk_leave_request_personal
    FOREIGN KEY (personal_id)
    REFERENCES persons(id)
    ON DELETE CASCADE;

ALTER TABLE leave_requests
  ADD CONSTRAINT fk_leave_request_type
    FOREIGN KEY (leave_type_id)
    REFERENCES leave_types(id)
    ON DELETE SET NULL;
