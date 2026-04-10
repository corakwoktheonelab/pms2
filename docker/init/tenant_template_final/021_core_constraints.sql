-- =====================================================================
-- 021 CORE + BASE CONSTRAINTS (Enterprise PMS-LIMS2 Tenant Template)
-- This file must run AFTER:
--   - 010_base_schema.sql
--   - 020_core_tables.sql
-- =====================================================================



-- ###########################################################
-- REQUIRED DOCUMENT FOR STANDARD
-- ###########################################################
ALTER TABLE required_document_for_standard
  ADD CONSTRAINT fk_reqdoc_standard
    FOREIGN KEY (standard_id)
    REFERENCES standard(id)
    ON DELETE CASCADE;

ALTER TABLE required_document_for_standard
  ADD CONSTRAINT fk_reqdoc_doc_type
    FOREIGN KEY (document_type_id)
    REFERENCES document_type(id)
    ON DELETE CASCADE;



-- =====================================================================
-- 021 CORE PMS CONSTRAINTS (CORRECTED)
-- =====================================================================

-- ---------------------------------------------------
-- tenant_user
-- ---------------------------------------------------
ALTER TABLE tenant_user
  ADD CONSTRAINT fk_tenant_user_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE SET NULL;




-- ---------------------------------------------------
-- DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE department
  ADD CONSTRAINT fk_department_parent
    FOREIGN KEY (parent_id)
    REFERENCES department(id)
    ON DELETE SET NULL;



-- ---------------------------------------------------
-- PERSONAL ↔ DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE personal_department
  ADD CONSTRAINT fk_personal_department_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE personal_department
  ADD CONSTRAINT fk_personal_department_department
    FOREIGN KEY (department_id)
    REFERENCES department(id)
    ON DELETE CASCADE;






-- ---------------------------------------------------
-- ROLE ↔ PERMISSION
-- ---------------------------------------------------
ALTER TABLE role_permission
  ADD CONSTRAINT fk_role_permission_role
    FOREIGN KEY (role_id)
    REFERENCES role(id)
    ON DELETE CASCADE;

ALTER TABLE role_permission
  ADD CONSTRAINT fk_role_permission_permission
    FOREIGN KEY (permission_id)
    REFERENCES permission(id)
    ON DELETE CASCADE;




-- ---------------------------------------------------
-- USER ROLE
-- ---------------------------------------------------
ALTER TABLE user_role
  ADD CONSTRAINT fk_user_role_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE user_role
  ADD CONSTRAINT fk_user_role_role
    FOREIGN KEY (role_id)
    REFERENCES role(id)
    ON DELETE CASCADE;






 





-- ---------------------------------------------------
-- WORKFLOW STEP DEF
-- ---------------------------------------------------
ALTER TABLE workflow_step_def
  ADD CONSTRAINT fk_step_def_workflow_def
    FOREIGN KEY (workflow_def_id)
    REFERENCES workflow_def(id)
    ON DELETE CASCADE;




-- ---------------------------------------------------
-- WORKFLOW INSTANCE
-- ---------------------------------------------------
ALTER TABLE workflow_instance
  ADD CONSTRAINT fk_workflow_instance_workflow_def
    FOREIGN KEY (workflow_def_id) REFERENCES workflow_def(id) 
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_workflow_instance_business_object
    FOREIGN KEY (business_object_id) REFERENCES business_object(id) 
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_initiator
    FOREIGN KEY (initiator_account_id) REFERENCES auth_account(id) 
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_current_step
    FOREIGN KEY (current_step_id) REFERENCES workflow_step_def(id) 
    ON DELETE SET NULL;



-- ---------------------------------------------------
-- WORKFLOW TASK
-- ---------------------------------------------------
ALTER TABLE workflow_task
  ADD CONSTRAINT fk_workflow_task_step_instance
    FOREIGN KEY (workflow_step_instance_id)
    REFERENCES workflow_step_instance(id)
    ON DELETE CASCADE;


ALTER TABLE workflow_task
  ADD CONSTRAINT fk_workflow_task_step_def
    FOREIGN KEY (workflow_task_def_id)
    REFERENCES workflow_step_def(id)
    ON DELETE SET NULL;




-- ---------------------------------------------------
-- DELEGATION
-- ---------------------------------------------------
ALTER TABLE delegation
  ADD CONSTRAINT fk_delegation_delegator
    FOREIGN KEY (delegator_id)
    REFERENCES personal(id)
    ON DELETE CASCADE,

  ADD CONSTRAINT fk_delegation_delegatee
    FOREIGN KEY (delegatee_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;


-- ---------------------------------------------------
-- PERSONAL SHIFT
-- ---------------------------------------------------
ALTER TABLE personal_shift
  ADD CONSTRAINT fk_personal_shift_person
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE,

  ADD CONSTRAINT fk_personal_shift_shift
    FOREIGN KEY (shift_id)
    REFERENCES shift(id)
    ON DELETE CASCADE;



-- ---------------------------------------------------
-- LEAVE REQUEST
-- ---------------------------------------------------
ALTER TABLE leave_request
  ADD CONSTRAINT fk_leave_request_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE leave_request
  ADD CONSTRAINT fk_leave_request_type
    FOREIGN KEY (leave_type_id)
    REFERENCES leave_type(id)
    ON DELETE SET NULL;



  
-- ---------------------------------------------------
-- END OF FILE
-- ---------------------------------------------------