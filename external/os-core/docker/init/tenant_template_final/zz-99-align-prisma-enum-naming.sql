-- ============================================================================
-- Align tenant enum type names with new Prisma naming rules (PascalCase)
-- Target: PostgreSQL tenant schema (public)
-- Safe to run multiple times.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) Enums requiring value-set migration + type rename
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  -- role_status_enum -> "RoleStatus" (drop archived -> inactive)
  IF to_regtype('public.role_status_enum') IS NOT NULL
     AND to_regtype('public."RoleStatus"') IS NULL THEN
    CREATE TYPE public."RoleStatus" AS ENUM ('active', 'inactive');
    ALTER TABLE public.role ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.role
      ALTER COLUMN status TYPE public."RoleStatus"
      USING (
        CASE
          WHEN status::text = 'archived' THEN 'inactive'
          ELSE status::text
        END
      )::public."RoleStatus";
    ALTER TABLE public.role ALTER COLUMN status SET DEFAULT 'active'::public."RoleStatus";
    DROP TYPE public.role_status_enum;
  END IF;

  -- permission_category_enum -> "PermissionCategory"
  -- core/workflow/hr/lims
  IF to_regtype('public.permission_category_enum') IS NOT NULL
     AND to_regtype('public."PermissionCategory"') IS NULL THEN
    CREATE TYPE public."PermissionCategory" AS ENUM ('core', 'workflow', 'hr', 'lims');
    ALTER TABLE public.permission ALTER COLUMN category DROP DEFAULT;
    ALTER TABLE public.permission
      ALTER COLUMN category TYPE public."PermissionCategory"
      USING (
        CASE category::text
          WHEN 'core' THEN 'core'
          WHEN 'admin' THEN 'core'
          WHEN 'project' THEN 'lims'
          WHEN 'sample' THEN 'lims'
          WHEN 'document' THEN 'lims'
          WHEN 'equipment' THEN 'lims'
          WHEN 'workflow' THEN 'workflow'
          WHEN 'hr' THEN 'hr'
          WHEN 'lims' THEN 'lims'
          ELSE 'core'
        END
      )::public."PermissionCategory";
    ALTER TABLE public.permission ALTER COLUMN category SET DEFAULT 'core'::public."PermissionCategory";
    DROP TYPE public.permission_category_enum;
  END IF;

  -- permission_status_enum -> "PermissionStatus" (drop deprecated -> inactive)
  IF to_regtype('public.permission_status_enum') IS NOT NULL
     AND to_regtype('public."PermissionStatus"') IS NULL THEN
    CREATE TYPE public."PermissionStatus" AS ENUM ('active', 'inactive');
    ALTER TABLE public.permission ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.permission
      ALTER COLUMN status TYPE public."PermissionStatus"
      USING (
        CASE
          WHEN status::text = 'deprecated' THEN 'inactive'
          ELSE status::text
        END
      )::public."PermissionStatus";
    ALTER TABLE public.permission ALTER COLUMN status SET DEFAULT 'active'::public."PermissionStatus";
    DROP TYPE public.permission_status_enum;
  END IF;

  -- workflow_approval_mode_enum -> "WorkflowApprovalMode"
  -- keep single/all/any; fold legacy sequential/parallel
  IF to_regtype('public.workflow_approval_mode_enum') IS NOT NULL
     AND to_regtype('public."WorkflowApprovalMode"') IS NULL THEN
    CREATE TYPE public."WorkflowApprovalMode" AS ENUM ('single', 'all', 'any');
    ALTER TABLE public.workflow_step_def ALTER COLUMN approval_mode DROP DEFAULT;
    ALTER TABLE public.workflow_step_def
      ALTER COLUMN approval_mode TYPE public."WorkflowApprovalMode"
      USING (
        CASE approval_mode::text
          WHEN 'sequential' THEN 'single'
          WHEN 'parallel' THEN 'all'
          ELSE approval_mode::text
        END
      )::public."WorkflowApprovalMode";
    ALTER TABLE public.workflow_step_def ALTER COLUMN approval_mode SET DEFAULT 'single'::public."WorkflowApprovalMode";
    DROP TYPE public.workflow_approval_mode_enum;
  END IF;

  -- workflow_instance_status_enum -> "WorkflowInstanceStatus"
  -- pending/approved/rejected
  IF to_regtype('public.workflow_instance_status_enum') IS NOT NULL
     AND to_regtype('public."WorkflowInstanceStatus"') IS NULL THEN
    CREATE TYPE public."WorkflowInstanceStatus" AS ENUM ('pending', 'approved', 'rejected');
    ALTER TABLE public.workflow_instance ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.workflow_instance
      ALTER COLUMN status TYPE public."WorkflowInstanceStatus"
      USING (
        CASE status::text
          WHEN 'completed' THEN 'approved'
          WHEN 'in_progress' THEN 'pending'
          WHEN 'cancelled' THEN 'rejected'
          ELSE status::text
        END
      )::public."WorkflowInstanceStatus";
    ALTER TABLE public.workflow_instance ALTER COLUMN status SET DEFAULT 'pending'::public."WorkflowInstanceStatus";
    DROP TYPE public.workflow_instance_status_enum;
  END IF;

  -- workflow_task_status_enum -> "WorkflowTaskStatus"
  -- pending/approved/rejected
  IF to_regtype('public.workflow_task_status_enum') IS NOT NULL
     AND to_regtype('public."WorkflowTaskStatus"') IS NULL THEN
    CREATE TYPE public."WorkflowTaskStatus" AS ENUM ('pending', 'approved', 'rejected');
    ALTER TABLE public.workflow_task ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.workflow_task
      ALTER COLUMN status TYPE public."WorkflowTaskStatus"
      USING (
        CASE status::text
          WHEN 'completed' THEN 'approved'
          WHEN 'in_progress' THEN 'pending'
          WHEN 'cancelled' THEN 'rejected'
          WHEN 'skipped' THEN 'rejected'
          ELSE status::text
        END
      )::public."WorkflowTaskStatus";
    ALTER TABLE public.workflow_task ALTER COLUMN status SET DEFAULT 'pending'::public."WorkflowTaskStatus";
    DROP TYPE public.workflow_task_status_enum;
  END IF;

  -- leave_type_status_enum -> "LeaveTypeStatus" (drop archived -> inactive)
  IF to_regtype('public.leave_type_status_enum') IS NOT NULL
     AND to_regtype('public."LeaveTypeStatus"') IS NULL THEN
    CREATE TYPE public."LeaveTypeStatus" AS ENUM ('active', 'inactive');
    ALTER TABLE public.leave_type ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.leave_type
      ALTER COLUMN status TYPE public."LeaveTypeStatus"
      USING (
        CASE
          WHEN status::text = 'archived' THEN 'inactive'
          ELSE status::text
        END
      )::public."LeaveTypeStatus";
    ALTER TABLE public.leave_type ALTER COLUMN status SET DEFAULT 'active'::public."LeaveTypeStatus";
    DROP TYPE public.leave_type_status_enum;
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 2) Enums with same value-set (rename only)
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF to_regtype('public.personal_status_enum') IS NOT NULL
     AND to_regtype('public."PersonalStatus"') IS NULL THEN
    ALTER TYPE public.personal_status_enum RENAME TO "PersonalStatus";
  END IF;

  IF to_regtype('public.department_status_enum') IS NOT NULL
     AND to_regtype('public."DepartmentStatus"') IS NULL THEN
    ALTER TYPE public.department_status_enum RENAME TO "DepartmentStatus";
  END IF;

  IF to_regtype('public.role_type_enum') IS NOT NULL
     AND to_regtype('public."RoleType"') IS NULL THEN
    ALTER TYPE public.role_type_enum RENAME TO "RoleType";
  END IF;

  IF to_regtype('public.delegation_status_enum') IS NOT NULL
     AND to_regtype('public."DelegationStatus"') IS NULL THEN
    ALTER TYPE public.delegation_status_enum RENAME TO "DelegationStatus";
  END IF;

  IF to_regtype('public.personal_shift_status_enum') IS NOT NULL
     AND to_regtype('public."PersonalShiftStatus"') IS NULL THEN
    ALTER TYPE public.personal_shift_status_enum RENAME TO "PersonalShiftStatus";
  END IF;

  IF to_regtype('public.leave_request_status_enum') IS NOT NULL
     AND to_regtype('public."LeaveRequestStatus"') IS NULL THEN
    ALTER TYPE public.leave_request_status_enum RENAME TO "LeaveRequestStatus";
  END IF;

  -- Extra enums aligned to Prisma-style naming for consistency
  IF to_regtype('public.audit_log_action_enum') IS NOT NULL
     AND to_regtype('public."AuditLogAction"') IS NULL THEN
    ALTER TYPE public.audit_log_action_enum RENAME TO "AuditLogAction";
  END IF;

  IF to_regtype('public.document_status_enum') IS NOT NULL
     AND to_regtype('public."DocumentStatus"') IS NULL THEN
    ALTER TYPE public.document_status_enum RENAME TO "DocumentStatus";
  END IF;

  IF to_regtype('public.equipment_status_enum') IS NOT NULL
     AND to_regtype('public."EquipmentStatus"') IS NULL THEN
    ALTER TYPE public.equipment_status_enum RENAME TO "EquipmentStatus";
  END IF;

  IF to_regtype('public.sample_status_enum') IS NOT NULL
     AND to_regtype('public."SampleStatus"') IS NULL THEN
    ALTER TYPE public.sample_status_enum RENAME TO "SampleStatus";
  END IF;

  IF to_regtype('public.test_result_status_enum') IS NOT NULL
     AND to_regtype('public."TestResultStatus"') IS NULL THEN
    ALTER TYPE public.test_result_status_enum RENAME TO "TestResultStatus";
  END IF;

  IF to_regtype('public.workflow_step_status_enum') IS NOT NULL
     AND to_regtype('public."WorkflowStepStatus"') IS NULL THEN
    ALTER TYPE public.workflow_step_status_enum RENAME TO "WorkflowStepStatus";
  END IF;
END
$$;

COMMIT;
