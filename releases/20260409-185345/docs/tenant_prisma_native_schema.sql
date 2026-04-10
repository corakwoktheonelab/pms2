-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PersonalStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "DepartmentStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "RoleType" AS ENUM ('system', 'custom');

-- CreateEnum
CREATE TYPE "RoleStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "PermissionCategory" AS ENUM ('core', 'workflow', 'hr', 'lims');

-- CreateEnum
CREATE TYPE "PermissionStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "WorkflowApprovalMode" AS ENUM ('single', 'all', 'any');

-- CreateEnum
CREATE TYPE "WorkflowInstanceStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "WorkflowTaskStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "DelegationStatus" AS ENUM ('active', 'expired', 'revoked');

-- CreateEnum
CREATE TYPE "PersonalShiftStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "LeaveTypeStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "LeaveRequestStatus" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "request_source_enum" AS ENUM ('manual', 'excel_import', 'api', 'sync');

-- CreateEnum
CREATE TYPE "tenant_user_request_status_enum" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "document_type" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('document_type'),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "document_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_document" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('uploaded_document'),
    "business_object_id" TEXT,
    "document_path" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploaded_document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('document'),
    "sub_project_id" TEXT,
    "document_type_id" TEXT,
    "business_object_id" TEXT,
    "file_path" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('shift'),
    "shift_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "start_time" TIMESTAMP(3),
    "end_time" TIMESTAMP(3),
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Taipei',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "shift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_shift" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('personal_shift'),
    "personalId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,

    CONSTRAINT "personal_shift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_type" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('leave_type'),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "LeaveTypeStatus" NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "leave_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_request" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('leave_request'),
    "personalId" TEXT NOT NULL,
    "leaveTypeId" TEXT,

    CONSTRAINT "leave_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_user" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_user'),
    "personal_id" TEXT,
    "username" TEXT,
    "password_hash" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "first_login" BOOLEAN NOT NULL DEFAULT true,
    "central_user_id" TEXT,
    "role" "RoleType",
    "status" VARCHAR(20),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "tenant_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_audit_logs" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_audit_logs'),
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "actor_user_id" TEXT,
    "entity" TEXT,
    "details" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_address" TEXT NOT NULL,
    "user_agent" TEXT NOT NULL,
    "session_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_setting" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_setting'),
    "companyCode" TEXT NOT NULL,
    "maxAccountNo" INTEGER NOT NULL,
    "defaultTimezone" TEXT NOT NULL,
    "defaultLocale" TEXT NOT NULL,
    "sampleNumberingRule" TEXT NOT NULL,
    "equipmentNumberingRule" TEXT NOT NULL,
    "reportNumberingRule" TEXT NOT NULL,
    "enabledModules" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "tenant_setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('personal'),
    "full_name" TEXT NOT NULL,
    "contact_email" TEXT NOT NULL,
    "phone_number" TEXT NOT NULL,
    "tenant_user_id" TEXT,
    "first_name" TEXT,
    "last_name" TEXT,
    "display_name" TEXT,
    "status" "PersonalStatus" NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "personal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_user_request" (
    "id" VARCHAR(100) NOT NULL,
    "tenant_code" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "phone_number" VARCHAR(50),
    "personal_id" VARCHAR(100),
    "department_id" VARCHAR(100),
    "role_ids" JSONB,
    "permission_codes" JSONB,
    "status" "tenant_user_request_status_enum" NOT NULL DEFAULT 'pending',
    "request_source" "request_source_enum" NOT NULL DEFAULT 'manual',
    "submitted_by" VARCHAR(100),
    "reviewed_by" VARCHAR(100),
    "reviewed_at" TIMESTAMPTZ(6),
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" VARCHAR(100),
    "updated_by" VARCHAR(100),
    "deleted_by" VARCHAR(100),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_user_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('department'),
    "department_name" TEXT NOT NULL,
    "parent_id" TEXT,
    "status" "DepartmentStatus" NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_department" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('personal_department'),
    "personal_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "personal_department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permission" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('permission'),
    "permission_code" TEXT NOT NULL,
    "permission_name" TEXT NOT NULL,
    "category" "PermissionCategory" NOT NULL DEFAULT 'core',
    "status" "PermissionStatus" NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('role'),
    "role_name" TEXT NOT NULL,
    "role_type" "RoleType" NOT NULL DEFAULT 'custom',
    "status" "RoleStatus" NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permission" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('role_permission'),
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_role" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('user_role'),
    "personal_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "role_name" TEXT NOT NULL,
    "assigned_by" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_permission" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('user_permission'),
    "personal_id" TEXT NOT NULL,
    "permission_name" TEXT NOT NULL,
    "granted_by" TEXT NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delegation" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('delegation'),
    "delegator_id" TEXT NOT NULL,
    "delegatee_id" TEXT NOT NULL,
    "status" "DelegationStatus" NOT NULL DEFAULT 'active',
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "delegation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_object" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('business_object'),
    "module" TEXT NOT NULL,
    "object_name" TEXT,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_object_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_request_form" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('project_request_form'),
    "title" TEXT NOT NULL,
    "client_name" TEXT,
    "applicant" TEXT,
    "description" TEXT,
    "prf_status_id" TEXT,
    "business_object_id" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "project_request_form_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prf_status" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('prf_status'),
    "name" TEXT NOT NULL,
    "order" INTEGER,

    CONSTRAINT "prf_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('project'),
    "prf_id" TEXT,
    "project_status_id" TEXT,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "business_object_id" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_status" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('project_status'),
    "name" TEXT NOT NULL,
    "order" INTEGER,

    CONSTRAINT "project_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_project" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sub_project'),
    "project_id" TEXT NOT NULL,
    "service_catalog_id" TEXT,
    "sub_project_status_id" TEXT,
    "business_object_id" TEXT,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sub_project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_and_country_catalog" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('service_and_country_catalog'),
    "source_oid" TEXT NOT NULL,
    "service_code" TEXT,
    "service_item_code" TEXT,
    "sd_code" TEXT,
    "country" TEXT,
    "region" TEXT,
    "certification_name" TEXT,
    "item_name" TEXT,
    "applied_tests_standard_name" JSONB,
    "authority" TEXT,
    "certificate_validity" TEXT,
    "certification_requirement" TEXT,
    "in_country_testing" TEXT,
    "item_number" TEXT,
    "label_marking_requirement" TEXT,
    "local_rep_required" TEXT,
    "main_cert_field" TEXT,
    "source_status" TEXT,
    "title" TEXT,
    "csm" TEXT,
    "csm_backup" TEXT,
    "source_payload" JSONB NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMP(3),
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "service_and_country_catalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_project_document_template" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sub_project_document_template'),
    "source_oid" TEXT NOT NULL,
    "service_code" TEXT,
    "group_name" TEXT,
    "group_description" TEXT,
    "document_category" TEXT,
    "document_type" TEXT,
    "name" TEXT,
    "cert_name" TEXT,
    "country" TEXT,
    "project_type" TEXT,
    "document_feature" TEXT,
    "cert_field" TEXT,
    "remark_to_client" TEXT,
    "source_payload" JSONB NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMP(3),
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sub_project_document_template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_project_status" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sub_project_status'),
    "name" TEXT NOT NULL,
    "order" INTEGER,

    CONSTRAINT "sub_project_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_project_test_suite" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sub_project_test_suite'),
    "sub_project_id" TEXT NOT NULL,
    "test_suite_id" TEXT NOT NULL,
    "project_id" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sub_project_test_suite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "status_history" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('status_history'),
    "business_object_id" TEXT NOT NULL,
    "project_id" TEXT,
    "sub_project_id" TEXT,
    "old_status" TEXT,
    "new_status" TEXT,
    "changed_by" TEXT,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "standard" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('standard'),
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "standard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "required_document_for_standard" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('required_document_for_standard'),
    "standard_id" TEXT NOT NULL,
    "document_type_id" TEXT NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "required_document_for_standard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('equipment'),
    "equipment_name" TEXT NOT NULL,
    "equipment_serial" TEXT,
    "description" TEXT,
    "business_object_id" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment_calibration" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('equipment_calibration'),
    "equipment_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "calibration_date" TIMESTAMP(3) NOT NULL,
    "result" TEXT,
    "remarks" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "equipment_calibration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment_maintenance" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('equipment_maintenance'),
    "equipment_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "maintenance_date" TIMESTAMP(3) NOT NULL,
    "maintenance_type" TEXT NOT NULL,
    "remarks" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "equipment_maintenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sample" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sample'),
    "sub_project_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "sample_no" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sample_event" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('sample_event'),
    "sample_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "remarks" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sample_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_standard" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_standard'),
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "test_standard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_item" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_item'),
    "test_standard_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "method" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "test_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_suite" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_suite'),
    "test_standard_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "suite_name" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "test_suite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_suite_item" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_suite_item'),
    "test_suite_id" TEXT NOT NULL,
    "test_item_id" TEXT NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_suite_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_task" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_task'),
    "test_suite_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "assigned_to" TEXT,
    "status_id" TEXT,
    "start_time" TIMESTAMP(3),
    "end_time" TIMESTAMP(3),
    "remarks" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "test_task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_task_status" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_task_status'),
    "name" TEXT NOT NULL,
    "order" INTEGER,

    CONSTRAINT "test_task_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_report" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_report'),
    "test_task_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "report_file" TEXT NOT NULL,
    "comments" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "test_report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_def" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('workflow_def'),
    "workflow_name" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "workflow_def_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_step_def" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('workflow_step_def'),
    "workflow_def_id" TEXT NOT NULL,
    "step_name" TEXT NOT NULL,
    "approval_mode" "WorkflowApprovalMode" NOT NULL DEFAULT 'single',
    "step_order" INTEGER NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "workflow_step_def_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_instance" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('workflow_instance'),
    "workflow_def_id" TEXT NOT NULL,
    "business_object_id" TEXT,
    "initiator_account_id" TEXT,
    "current_step_id" TEXT,
    "status" "WorkflowInstanceStatus" NOT NULL DEFAULT 'pending',
    "payload" JSONB,
    "comments" TEXT,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "workflow_instance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_task" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('workflow_task'),
    "workflow_instance_id" TEXT NOT NULL,
    "workflow_step_def_id" TEXT NOT NULL,
    "assigned_to" TEXT,
    "status" "WorkflowTaskStatus" NOT NULL DEFAULT 'pending',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "workflow_task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_task_def" (
    "id" VARCHAR(100) NOT NULL DEFAULT gen_nano_id('workflow_task_def'),
    "workflow_step_def_id" VARCHAR(100) NOT NULL,
    "task_name" TEXT NOT NULL,
    "assignee_role" TEXT,
    "assignee_type" TEXT,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "on_approve_step_id" TEXT,
    "on_reject_step_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updated_at" TIMESTAMP(3),
    "deletedBy" TEXT,
    "deleted_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "workflow_task_def_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shift_shift_code_key" ON "shift"("shift_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_user_personal_id_key" ON "tenant_user"("personal_id");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_user_username_key" ON "tenant_user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_user_central_user_id_key" ON "tenant_user"("central_user_id");

-- CreateIndex
CREATE INDEX "tenant_audit_logs_user_id_idx" ON "tenant_audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "tenant_audit_logs_timestamp_idx" ON "tenant_audit_logs"("timestamp");

-- CreateIndex
CREATE INDEX "tenant_audit_logs_action_idx" ON "tenant_audit_logs"("action");

-- CreateIndex
CREATE INDEX "tenant_audit_logs_entity_type_idx" ON "tenant_audit_logs"("entity_type");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_setting_companyCode_key" ON "tenant_setting"("companyCode");

-- CreateIndex
CREATE UNIQUE INDEX "personal_contact_email_key" ON "personal"("contact_email");

-- CreateIndex
CREATE UNIQUE INDEX "personal_tenant_user_id_key" ON "personal"("tenant_user_id");

-- CreateIndex
CREATE INDEX "idx_user_request_tenant" ON "tenant_user_request"("tenant_code");

-- CreateIndex
CREATE INDEX "idx_user_request_status" ON "tenant_user_request"("status");

-- CreateIndex
CREATE INDEX "idx_user_request_source" ON "tenant_user_request"("request_source");

-- CreateIndex
CREATE UNIQUE INDEX "permission_permission_code_key" ON "permission"("permission_code");

-- CreateIndex
CREATE UNIQUE INDEX "role_permission_role_id_permission_id_key" ON "role_permission"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_role_personal_id_role_id_key" ON "user_role"("personal_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_permission_personal_id_permission_name_key" ON "user_permission"("personal_id", "permission_name");

-- CreateIndex
CREATE UNIQUE INDEX "service_and_country_catalog_source_oid_key" ON "service_and_country_catalog"("source_oid");

-- CreateIndex
CREATE INDEX "idx_service_country_service_code" ON "service_and_country_catalog"("service_code");

-- CreateIndex
CREATE INDEX "idx_service_country_service_item_code" ON "service_and_country_catalog"("service_item_code");

-- CreateIndex
CREATE INDEX "idx_service_country_country" ON "service_and_country_catalog"("country");

-- CreateIndex
CREATE UNIQUE INDEX "sub_project_document_template_source_oid_key" ON "sub_project_document_template"("source_oid");

-- CreateIndex
CREATE INDEX "idx_subproj_doc_template_lookup" ON "sub_project_document_template"("service_code", "country", "project_type");

-- CreateIndex
CREATE INDEX "idx_subproj_doc_template_category" ON "sub_project_document_template"("document_category", "document_type");

-- CreateIndex
CREATE UNIQUE INDEX "sub_project_test_suite_sub_project_id_test_suite_id_key" ON "sub_project_test_suite"("sub_project_id", "test_suite_id");

-- CreateIndex
CREATE UNIQUE INDEX "test_suite_item_test_suite_id_test_item_id_key" ON "test_suite_item"("test_suite_id", "test_item_id");

-- AddForeignKey
ALTER TABLE "uploaded_document" ADD CONSTRAINT "uploaded_document_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_sub_project_id_fkey" FOREIGN KEY ("sub_project_id") REFERENCES "sub_project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "document_type"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_shift" ADD CONSTRAINT "personal_shift_personalId_fkey" FOREIGN KEY ("personalId") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_shift" ADD CONSTRAINT "personal_shift_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "shift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_request" ADD CONSTRAINT "leave_request_personalId_fkey" FOREIGN KEY ("personalId") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_request" ADD CONSTRAINT "leave_request_leaveTypeId_fkey" FOREIGN KEY ("leaveTypeId") REFERENCES "leave_type"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_user" ADD CONSTRAINT "tenant_user_personal_id_fkey" FOREIGN KEY ("personal_id") REFERENCES "personal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal" ADD CONSTRAINT "personal_tenant_user_id_fkey" FOREIGN KEY ("tenant_user_id") REFERENCES "tenant_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_user_request" ADD CONSTRAINT "tenant_user_request_personal_id_fkey" FOREIGN KEY ("personal_id") REFERENCES "personal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_department" ADD CONSTRAINT "personal_department_personal_id_fkey" FOREIGN KEY ("personal_id") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_department" ADD CONSTRAINT "personal_department_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_personal_id_fkey" FOREIGN KEY ("personal_id") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission" ADD CONSTRAINT "user_permission_personal_id_fkey" FOREIGN KEY ("personal_id") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegation" ADD CONSTRAINT "delegation_delegator_id_fkey" FOREIGN KEY ("delegator_id") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegation" ADD CONSTRAINT "delegation_delegatee_id_fkey" FOREIGN KEY ("delegatee_id") REFERENCES "personal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_request_form" ADD CONSTRAINT "project_request_form_prf_status_id_fkey" FOREIGN KEY ("prf_status_id") REFERENCES "prf_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_request_form" ADD CONSTRAINT "project_request_form_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_prf_id_fkey" FOREIGN KEY ("prf_id") REFERENCES "project_request_form"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_project_status_id_fkey" FOREIGN KEY ("project_status_id") REFERENCES "project_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project" ADD CONSTRAINT "sub_project_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project" ADD CONSTRAINT "sub_project_service_catalog_id_fkey" FOREIGN KEY ("service_catalog_id") REFERENCES "service_and_country_catalog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project" ADD CONSTRAINT "sub_project_sub_project_status_id_fkey" FOREIGN KEY ("sub_project_status_id") REFERENCES "sub_project_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project" ADD CONSTRAINT "sub_project_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project_test_suite" ADD CONSTRAINT "sub_project_test_suite_sub_project_id_fkey" FOREIGN KEY ("sub_project_id") REFERENCES "sub_project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project_test_suite" ADD CONSTRAINT "sub_project_test_suite_test_suite_id_fkey" FOREIGN KEY ("test_suite_id") REFERENCES "test_suite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_project_test_suite" ADD CONSTRAINT "sub_project_test_suite_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_history" ADD CONSTRAINT "status_history_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_history" ADD CONSTRAINT "status_history_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_history" ADD CONSTRAINT "status_history_sub_project_id_fkey" FOREIGN KEY ("sub_project_id") REFERENCES "sub_project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "required_document_for_standard" ADD CONSTRAINT "required_document_for_standard_standard_id_fkey" FOREIGN KEY ("standard_id") REFERENCES "standard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "required_document_for_standard" ADD CONSTRAINT "required_document_for_standard_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "document_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment" ADD CONSTRAINT "equipment_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_calibration" ADD CONSTRAINT "equipment_calibration_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_calibration" ADD CONSTRAINT "equipment_calibration_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_maintenance" ADD CONSTRAINT "equipment_maintenance_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_maintenance" ADD CONSTRAINT "equipment_maintenance_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sample" ADD CONSTRAINT "sample_sub_project_id_fkey" FOREIGN KEY ("sub_project_id") REFERENCES "sub_project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sample" ADD CONSTRAINT "sample_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sample_event" ADD CONSTRAINT "sample_event_sample_id_fkey" FOREIGN KEY ("sample_id") REFERENCES "sample"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_item" ADD CONSTRAINT "test_item_test_standard_id_fkey" FOREIGN KEY ("test_standard_id") REFERENCES "test_standard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_suite" ADD CONSTRAINT "test_suite_test_standard_id_fkey" FOREIGN KEY ("test_standard_id") REFERENCES "test_standard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_suite" ADD CONSTRAINT "test_suite_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_suite_item" ADD CONSTRAINT "test_suite_item_test_suite_id_fkey" FOREIGN KEY ("test_suite_id") REFERENCES "test_suite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_suite_item" ADD CONSTRAINT "test_suite_item_test_item_id_fkey" FOREIGN KEY ("test_item_id") REFERENCES "test_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_task" ADD CONSTRAINT "test_task_test_suite_id_fkey" FOREIGN KEY ("test_suite_id") REFERENCES "test_suite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_task" ADD CONSTRAINT "test_task_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_task" ADD CONSTRAINT "test_task_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "test_task_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_report" ADD CONSTRAINT "test_report_test_task_id_fkey" FOREIGN KEY ("test_task_id") REFERENCES "test_task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_report" ADD CONSTRAINT "test_report_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_def" ADD CONSTRAINT "workflow_step_def_workflow_def_id_fkey" FOREIGN KEY ("workflow_def_id") REFERENCES "workflow_def"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instance" ADD CONSTRAINT "workflow_instance_workflow_def_id_fkey" FOREIGN KEY ("workflow_def_id") REFERENCES "workflow_def"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instance" ADD CONSTRAINT "workflow_instance_current_step_id_fkey" FOREIGN KEY ("current_step_id") REFERENCES "workflow_step_def"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instance" ADD CONSTRAINT "workflow_instance_business_object_id_fkey" FOREIGN KEY ("business_object_id") REFERENCES "business_object"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instance" ADD CONSTRAINT "workflow_instance_initiator_account_id_fkey" FOREIGN KEY ("initiator_account_id") REFERENCES "tenant_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_task" ADD CONSTRAINT "workflow_task_workflow_instance_id_fkey" FOREIGN KEY ("workflow_instance_id") REFERENCES "workflow_instance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_task" ADD CONSTRAINT "workflow_task_workflow_step_def_id_fkey" FOREIGN KEY ("workflow_step_def_id") REFERENCES "workflow_step_def"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
