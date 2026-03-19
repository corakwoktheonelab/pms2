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

-- DropForeignKey
ALTER TABLE "delegation" DROP CONSTRAINT "fk_delegation_delegatee";

-- DropForeignKey
ALTER TABLE "delegation" DROP CONSTRAINT "fk_delegation_delegator";

-- DropForeignKey
ALTER TABLE "department" DROP CONSTRAINT "fk_department_parent";

-- DropForeignKey
ALTER TABLE "equipment" DROP CONSTRAINT "fk_equipment_manager";

-- DropForeignKey
ALTER TABLE "equipment_calibration" DROP CONSTRAINT "fk_calibration_equipment";

-- DropForeignKey
ALTER TABLE "equipment_maintenance" DROP CONSTRAINT "fk_maintenance_equipment";

-- DropForeignKey
ALTER TABLE "leave_request" DROP CONSTRAINT "fk_leave_request_personal";

-- DropForeignKey
ALTER TABLE "leave_request" DROP CONSTRAINT "fk_leave_request_type";

-- DropForeignKey
ALTER TABLE "personal" DROP CONSTRAINT "fk_tenant_personal_user";

-- DropForeignKey
ALTER TABLE "personal_department" DROP CONSTRAINT "fk_personal_department_department";

-- DropForeignKey
ALTER TABLE "personal_department" DROP CONSTRAINT "fk_personal_department_personal";

-- DropForeignKey
ALTER TABLE "personal_shift" DROP CONSTRAINT "fk_personal_shift_person";

-- DropForeignKey
ALTER TABLE "personal_shift" DROP CONSTRAINT "fk_personal_shift_shift";

-- DropForeignKey
ALTER TABLE "project" DROP CONSTRAINT "fk_project_coordinator";

-- DropForeignKey
ALTER TABLE "project" DROP CONSTRAINT "fk_project_manager";

-- DropForeignKey
ALTER TABLE "project" DROP CONSTRAINT "fk_project_prf";

-- DropForeignKey
ALTER TABLE "project" DROP CONSTRAINT "fk_project_status";

-- DropForeignKey
ALTER TABLE "project_request_form" DROP CONSTRAINT "fk_prf_sales";

-- DropForeignKey
ALTER TABLE "project_request_form" DROP CONSTRAINT "fk_prf_status";

-- DropForeignKey
ALTER TABLE "required_document_for_standard" DROP CONSTRAINT "fk_reqdoc_doc_type";

-- DropForeignKey
ALTER TABLE "required_document_for_standard" DROP CONSTRAINT "fk_reqdoc_standard";

-- DropForeignKey
ALTER TABLE "role_permission" DROP CONSTRAINT "fk_role_permission_permission";

-- DropForeignKey
ALTER TABLE "role_permission" DROP CONSTRAINT "fk_role_permission_role";

-- DropForeignKey
ALTER TABLE "sample" DROP CONSTRAINT "fk_sample_project";

-- DropForeignKey
ALTER TABLE "sample" DROP CONSTRAINT "fk_sample_sub_project";

-- DropForeignKey
ALTER TABLE "sample_event" DROP CONSTRAINT "fk_sample_event_sample";

-- DropForeignKey
ALTER TABLE "sub_project" DROP CONSTRAINT "fk_sub_project_project";

-- DropForeignKey
ALTER TABLE "sub_project" DROP CONSTRAINT "fk_sub_project_service_catalog";

-- DropForeignKey
ALTER TABLE "sub_project" DROP CONSTRAINT "fk_sub_project_status";

-- DropForeignKey
ALTER TABLE "sub_project_document_requirement" DROP CONSTRAINT "fk_sub_project_docreq_sub_project";

-- DropForeignKey
ALTER TABLE "sub_project_document_requirement" DROP CONSTRAINT "fk_sub_project_docreq_template";

-- DropForeignKey
ALTER TABLE "test_suite" DROP CONSTRAINT "fk_test_suite_sub_project";

-- DropForeignKey
ALTER TABLE "test_task" DROP CONSTRAINT "fk_test_task_suite";

-- DropForeignKey
ALTER TABLE "user_permission" DROP CONSTRAINT "fk_user_permission_personal";

-- DropForeignKey
ALTER TABLE "user_role" DROP CONSTRAINT "fk_user_role_personal";

-- DropForeignKey
ALTER TABLE "user_role" DROP CONSTRAINT "fk_user_role_role";

-- DropForeignKey
ALTER TABLE "workflow_instance" DROP CONSTRAINT "fk_workflow_instance_business_object";

-- DropForeignKey
ALTER TABLE "workflow_instance" DROP CONSTRAINT "fk_workflow_instance_current_step";

-- DropForeignKey
ALTER TABLE "workflow_instance" DROP CONSTRAINT "fk_workflow_instance_initiator";

-- DropForeignKey
ALTER TABLE "workflow_instance" DROP CONSTRAINT "fk_workflow_instance_workflow_def";

-- DropForeignKey
ALTER TABLE "workflow_step_def" DROP CONSTRAINT "fk_step_def_workflow_def";

-- DropForeignKey
ALTER TABLE "workflow_task" DROP CONSTRAINT "fk_workflow_task_step_def";

-- DropForeignKey
ALTER TABLE "workflow_task" DROP CONSTRAINT "fk_workflow_task_step_instance";

-- DropIndex
DROP INDEX "idx_business_object_record";

-- DropIndex
DROP INDEX "idx_business_object_type";

-- DropIndex
DROP INDEX "document_type_type_code_key";

-- DropIndex
DROP INDEX "idx_equipment_code";

-- DropIndex
DROP INDEX "idx_calibration_equipment";

-- DropIndex
DROP INDEX "idx_maint_equipment";

-- DropIndex
DROP INDEX "personal_shift_personal_id_shift_id_effective_from_key";

-- DropIndex
DROP INDEX "uq_prf_status_code";

-- DropIndex
DROP INDEX "idx_project_code";

-- DropIndex
DROP INDEX "project_project_code_key";

-- DropIndex
DROP INDEX "idx_prf_code";

-- DropIndex
DROP INDEX "project_request_form_prf_code_key";

-- DropIndex
DROP INDEX "uq_project_status_code";

-- DropIndex
DROP INDEX "idx_reqdoc_document";

-- DropIndex
DROP INDEX "idx_reqdoc_standard";

-- DropIndex
DROP INDEX "idx_sample_code";

-- DropIndex
DROP INDEX "idx_sample_project";

-- DropIndex
DROP INDEX "sample_sample_code_key";

-- DropIndex
DROP INDEX "idx_sample_event_sample";

-- DropIndex
DROP INDEX "idx_country_code";

-- DropIndex
DROP INDEX "idx_country_region";

-- DropIndex
DROP INDEX "idx_standard_code";

-- DropIndex
DROP INDEX "idx_status_history_project";

-- DropIndex
DROP INDEX "idx_sub_project_project";

-- DropIndex
DROP INDEX "idx_sub_project_service_catalog";

-- DropIndex
DROP INDEX "sub_project_sub_project_code_key";

-- DropIndex
DROP INDEX "uq_sub_project_status_code";

-- DropIndex
DROP INDEX "idx_subproj_suite_subproj";

-- DropIndex
DROP INDEX "idx_tenant_audit_logs_performed_time";

-- DropIndex
DROP INDEX "idx_tenant_audit_logs_record";

-- DropIndex
DROP INDEX "idx_tenant_audit_logs_table";

-- DropIndex
DROP INDEX "idx_tenant_setting_company";

-- DropIndex
DROP INDEX "idx_user_request_tenant_email_pending";

-- DropIndex
DROP INDEX "idx_test_item_standard";

-- DropIndex
DROP INDEX "idx_test_report_sub_project";

-- DropIndex
DROP INDEX "idx_test_standard_category";

-- DropIndex
DROP INDEX "idx_test_standard_country_code";

-- DropIndex
DROP INDEX "idx_test_standard_country_region";

-- DropIndex
DROP INDEX "idx_test_standard_field";

-- DropIndex
DROP INDEX "uq_test_standard_code_version";

-- DropIndex
DROP INDEX "idx_test_suite_project";

-- DropIndex
DROP INDEX "idx_test_suite_sub_project";

-- DropIndex
DROP INDEX "idx_test_task_suite";

-- DropIndex
DROP INDEX "uq_test_task_status_code";

-- DropIndex
DROP INDEX "idx_user_permission_active";

-- DropIndex
DROP INDEX "idx_user_permission_name";

-- DropIndex
DROP INDEX "idx_user_permission_personal_id";

-- DropIndex
DROP INDEX "workflow_instance_instance_code_key";

-- AlterTable
ALTER TABLE "business_object" DROP CONSTRAINT "business_object_pkey",
DROP COLUMN "created_by",
DROP COLUMN "object_type",
DROP COLUMN "record_id",
DROP COLUMN "table_name",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "module" TEXT NOT NULL,
ADD COLUMN     "object_name" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('business_object'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "business_object_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "delegation" DROP CONSTRAINT "delegation_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('delegation'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "delegator_id" SET DATA TYPE TEXT,
ALTER COLUMN "delegatee_id" SET DATA TYPE TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "DelegationStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "start_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "end_date" DROP NOT NULL,
ALTER COLUMN "end_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "delegation_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "department" DROP CONSTRAINT "department_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('department'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "parent_id" SET DATA TYPE TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "DepartmentStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "department_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "document" DROP CONSTRAINT "document_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "document_code",
DROP COLUMN "document_name",
DROP COLUMN "document_status",
DROP COLUMN "isdeleted",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "document_type_id" TEXT,
ADD COLUMN     "file_path" TEXT NOT NULL,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sub_project_id" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('document'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "business_object_id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "document_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "document_type" DROP CONSTRAINT "document_type_pkey",
DROP COLUMN "created_by",
DROP COLUMN "type_code",
DROP COLUMN "type_name",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3),
ALTER COLUMN "id" SET DEFAULT gen_nano_id('document_type'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "document_type_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "equipment" DROP CONSTRAINT "equipment_pkey",
DROP COLUMN "calibration_interval_days",
DROP COLUMN "calibration_required",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "equipment_code",
DROP COLUMN "equipment_status",
DROP COLUMN "equipment_type",
DROP COLUMN "isdeleted",
DROP COLUMN "location",
DROP COLUMN "manager_personal_id",
DROP COLUMN "serial_number",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "equipment_serial" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('equipment'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "equipment_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "equipment_calibration" DROP CONSTRAINT "equipment_calibration_pkey",
DROP COLUMN "calibration_doc_id",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "isdeleted",
DROP COLUMN "next_calibration_date",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('equipment_calibration'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "equipment_id" SET DATA TYPE TEXT,
ALTER COLUMN "calibration_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "equipment_calibration_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "equipment_maintenance" DROP CONSTRAINT "equipment_maintenance_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "isdeleted",
DROP COLUMN "remark",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('equipment_maintenance'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "equipment_id" SET DATA TYPE TEXT,
ALTER COLUMN "maintenance_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "maintenance_type" SET NOT NULL,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "equipment_maintenance_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "leave_request" DROP CONSTRAINT "leave_request_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "deleted_at",
DROP COLUMN "deleted_by",
DROP COLUMN "end_date",
DROP COLUMN "is_deleted",
DROP COLUMN "leave_type_id",
DROP COLUMN "personal_id",
DROP COLUMN "reason",
DROP COLUMN "start_date",
DROP COLUMN "status",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "leaveTypeId" TEXT,
ADD COLUMN     "personalId" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('leave_request'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "leave_request_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "leave_type" DROP CONSTRAINT "leave_type_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "leave_type_name",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('leave_type'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "LeaveTypeStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "leave_type_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "permission" DROP CONSTRAINT "permission_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('permission'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "category",
ADD COLUMN     "category" "PermissionCategory" NOT NULL DEFAULT 'core',
DROP COLUMN "status",
ADD COLUMN     "status" "PermissionStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "permission_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "personal" DROP CONSTRAINT "personal_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "contact_email" TEXT NOT NULL,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "full_name" TEXT NOT NULL,
ADD COLUMN     "phone_number" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('personal'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "first_name" DROP NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "PersonalStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "tenant_user_id" DROP NOT NULL,
ALTER COLUMN "tenant_user_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "personal_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "personal_department" DROP CONSTRAINT "personal_department_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "id" TEXT NOT NULL DEFAULT gen_nano_id('personal_department'),
ALTER COLUMN "personal_id" SET DATA TYPE TEXT,
ALTER COLUMN "department_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "personal_department_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "personal_shift" DROP CONSTRAINT "personal_shift_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "effective_from",
DROP COLUMN "effective_to",
DROP COLUMN "personal_id",
DROP COLUMN "shift_id",
DROP COLUMN "status",
ADD COLUMN     "personalId" TEXT NOT NULL,
ADD COLUMN     "shiftId" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('personal_shift'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "personal_shift_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "prf_status" DROP CONSTRAINT "prf_status_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "description",
DROP COLUMN "is_active",
DROP COLUMN "is_default",
DROP COLUMN "sort_order",
DROP COLUMN "status_code",
DROP COLUMN "status_name",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "order" INTEGER,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('prf_status'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "prf_status_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "project" DROP CONSTRAINT "project_pkey",
DROP COLUMN "antenna_features",
DROP COLUMN "band_features",
DROP COLUMN "client_name",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "isdeleted",
DROP COLUMN "product_info",
DROP COLUMN "project_code",
DROP COLUMN "project_coordinator_id",
DROP COLUMN "project_manager_id",
DROP COLUMN "project_title",
DROP COLUMN "remarks",
DROP COLUMN "safety_features",
DROP COLUMN "status_id",
DROP COLUMN "status_report_mail",
DROP COLUMN "status_report_mail_date",
DROP COLUMN "target_completion_date",
DROP COLUMN "updated_by",
DROP COLUMN "wireless_features",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "project_status_id" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('project'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "start_date" DROP DEFAULT,
ALTER COLUMN "start_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "end_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "prf_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "project_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "project_request_form" DROP CONSTRAINT "project_request_form_pkey",
DROP COLUMN "antenna_features",
DROP COLUMN "applicant_info",
DROP COLUMN "band_features",
DROP COLUMN "chipset_info",
DROP COLUMN "client_company_address",
DROP COLUMN "client_company_name",
DROP COLUMN "client_contact_email",
DROP COLUMN "client_contact_name",
DROP COLUMN "client_contact_phone",
DROP COLUMN "client_info",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "environment_info",
DROP COLUMN "factory_info",
DROP COLUMN "factory_name",
DROP COLUMN "io_features",
DROP COLUMN "is_converted_to_project",
DROP COLUMN "is_gma",
DROP COLUMN "isdeleted",
DROP COLUMN "manufacturer_info",
DROP COLUMN "manufacturer_name",
DROP COLUMN "model_name",
DROP COLUMN "power_info",
DROP COLUMN "prf_code",
DROP COLUMN "prf_documents",
DROP COLUMN "product_info",
DROP COLUMN "product_name",
DROP COLUMN "project_id",
DROP COLUMN "project_type",
DROP COLUMN "remarks",
DROP COLUMN "safety_features",
DROP COLUMN "sales_id",
DROP COLUMN "service_items",
DROP COLUMN "status_id",
DROP COLUMN "template",
DROP COLUMN "test_accessories",
DROP COLUMN "updated_by",
DROP COLUMN "wireless_features",
ADD COLUMN     "applicant" TEXT,
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "client_name" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "prf_status_id" TEXT,
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('project_request_form'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "project_request_form_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "project_status" DROP CONSTRAINT "project_status_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "description",
DROP COLUMN "is_active",
DROP COLUMN "is_default",
DROP COLUMN "sort_order",
DROP COLUMN "status_code",
DROP COLUMN "status_name",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "order" INTEGER,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('project_status'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "project_status_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "required_document_for_standard" DROP CONSTRAINT "required_document_for_standard_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "createdBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('required_document_for_standard'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "standard_id" SET DATA TYPE TEXT,
ALTER COLUMN "document_type_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "required_document_for_standard_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "role" DROP CONSTRAINT "role_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('role'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "role_type",
ADD COLUMN     "role_type" "RoleType" NOT NULL DEFAULT 'custom',
DROP COLUMN "status",
ADD COLUMN     "status" "RoleStatus" NOT NULL DEFAULT 'active',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "role_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "role_permission" DROP CONSTRAINT "role_permission_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "createdBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('role_permission'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "role_id" SET DATA TYPE TEXT,
ALTER COLUMN "permission_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "role_permission_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sample" DROP CONSTRAINT "sample_pkey",
DROP COLUMN "country",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "isdeleted",
DROP COLUMN "model_number",
DROP COLUMN "photo_key",
DROP COLUMN "project_id",
DROP COLUMN "sample_code",
DROP COLUMN "sample_description",
DROP COLUMN "sample_status",
DROP COLUMN "sample_type",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sample_no" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sample'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "sub_project_id" SET NOT NULL,
ALTER COLUMN "sub_project_id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "sample_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sample_event" DROP CONSTRAINT "sample_event_pkey",
DROP COLUMN "created_by",
DROP COLUMN "event_detail",
DROP COLUMN "event_time",
DROP COLUMN "performed_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3),
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sample_event'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "sample_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "sample_event_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "service_and_country_catalog" DROP CONSTRAINT "service_and_country_catalog_pkey",
DROP COLUMN "isdeleted",
ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('service_and_country_catalog'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "applied_tests_standard_name" DROP DEFAULT,
ALTER COLUMN "source_payload" DROP DEFAULT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_by" SET DATA TYPE TEXT,
ALTER COLUMN "created_by" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_by" SET DATA TYPE TEXT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "service_and_country_catalog_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "shift" DROP CONSTRAINT "shift_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('shift'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "start_time",
ADD COLUMN     "start_time" TIMESTAMP(3),
DROP COLUMN "end_time",
ADD COLUMN     "end_time" TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "shift_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "standard" DROP CONSTRAINT "standard_pkey",
DROP COLUMN "category",
DROP COLUMN "country",
DROP COLUMN "country_code",
DROP COLUMN "country_region",
DROP COLUMN "created_by",
DROP COLUMN "field",
DROP COLUMN "link",
DROP COLUMN "remark",
DROP COLUMN "standard_code",
DROP COLUMN "standard_name",
DROP COLUMN "standard_version",
DROP COLUMN "standard_year",
DROP COLUMN "status",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3),
ALTER COLUMN "id" SET DEFAULT gen_nano_id('standard'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "standard_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "status_history" DROP CONSTRAINT "status_history_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "deleted_at",
DROP COLUMN "deleted_by",
DROP COLUMN "new_status_id",
DROP COLUMN "old_status_id",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT NOT NULL,
ADD COLUMN     "new_status" TEXT,
ADD COLUMN     "old_status" TEXT,
ADD COLUMN     "sub_project_id" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('status_history'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "project_id" DROP NOT NULL,
ALTER COLUMN "project_id" SET DATA TYPE TEXT,
ALTER COLUMN "changed_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "changed_by" SET DATA TYPE TEXT,
ADD CONSTRAINT "status_history_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sub_project" DROP CONSTRAINT "sub_project_pkey",
DROP COLUMN "applicant_info",
DROP COLUMN "checklist",
DROP COLUMN "country",
DROP COLUMN "country_info",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "follow_up",
DROP COLUMN "internal_alert",
DROP COLUMN "isdeleted",
DROP COLUMN "item_name",
DROP COLUMN "kpi",
DROP COLUMN "notice_to_supplier",
DROP COLUMN "product_info",
DROP COLUMN "region",
DROP COLUMN "remarks",
DROP COLUMN "service_code",
DROP COLUMN "service_info",
DROP COLUMN "service_item_code",
DROP COLUMN "status_id",
DROP COLUMN "sub_project_code",
DROP COLUMN "sub_project_coordinator_id",
DROP COLUMN "sub_project_manager_id",
DROP COLUMN "sub_project_title",
DROP COLUMN "submission",
DROP COLUMN "supplier_note",
DROP COLUMN "target_completion_date",
DROP COLUMN "test_progress",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sub_project_status_id" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sub_project'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "project_id" SET DATA TYPE TEXT,
ALTER COLUMN "service_catalog_id" SET DATA TYPE TEXT,
ALTER COLUMN "start_date" DROP DEFAULT,
ALTER COLUMN "start_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "end_date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "sub_project_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sub_project_document_template" DROP CONSTRAINT "sub_project_document_template_pkey",
DROP COLUMN "isdeleted",
ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sub_project_document_template'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "source_payload" DROP DEFAULT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_by" SET DATA TYPE TEXT,
ALTER COLUMN "created_by" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_by" SET DATA TYPE TEXT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "sub_project_document_template_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sub_project_status" DROP CONSTRAINT "sub_project_status_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "description",
DROP COLUMN "is_active",
DROP COLUMN "is_default",
DROP COLUMN "sort_order",
DROP COLUMN "status_code",
DROP COLUMN "status_name",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "order" INTEGER,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sub_project_status'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "sub_project_status_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "sub_project_test_suite" DROP CONSTRAINT "sub_project_test_suite_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "project_id" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('sub_project_test_suite'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "test_suite_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "sub_project_test_suite_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "tenant_audit_logs" DROP CONSTRAINT "tenant_audit_logs_pkey",
DROP COLUMN "created_by",
DROP COLUMN "description",
DROP COLUMN "new_data",
DROP COLUMN "old_data",
DROP COLUMN "performed_at",
DROP COLUMN "performed_by",
DROP COLUMN "record_id",
DROP COLUMN "table_name",
ADD COLUMN     "actor_user_id" TEXT,
ADD COLUMN     "details" JSONB,
ADD COLUMN     "entity" TEXT,
ADD COLUMN     "entity_id" TEXT,
ADD COLUMN     "entity_type" TEXT NOT NULL,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "user_id" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('tenant_audit_logs'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "action",
ADD COLUMN     "action" TEXT NOT NULL,
ALTER COLUMN "ip_address" SET NOT NULL,
ALTER COLUMN "user_agent" SET NOT NULL,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "tenant_audit_logs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "tenant_setting" DROP CONSTRAINT "tenant_setting_pkey",
DROP COLUMN "company_code",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "default_locale",
DROP COLUMN "default_timezone",
DROP COLUMN "enabled_modules",
DROP COLUMN "equipment_numbering_rule",
DROP COLUMN "max_account_no",
DROP COLUMN "project_numbering_rule",
DROP COLUMN "report_numbering_rule",
DROP COLUMN "sample_numbering_rule",
ADD COLUMN     "companyCode" TEXT NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "defaultLocale" TEXT NOT NULL,
ADD COLUMN     "defaultTimezone" TEXT NOT NULL,
ADD COLUMN     "enabledModules" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "equipmentNumberingRule" TEXT NOT NULL,
ADD COLUMN     "maxAccountNo" INTEGER NOT NULL,
ADD COLUMN     "reportNumberingRule" TEXT NOT NULL,
ADD COLUMN     "sampleNumberingRule" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('tenant_setting'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "tenant_setting_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "tenant_user" DROP CONSTRAINT "tenant_user_pkey",
DROP COLUMN "central_user_email",
ADD COLUMN     "created_by" TEXT NOT NULL,
ADD COLUMN     "first_login" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "password_hash" TEXT,
ADD COLUMN     "personal_id" TEXT,
ADD COLUMN     "updated_by" TEXT,
ADD COLUMN     "username" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('tenant_user'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "central_user_id" SET DATA TYPE TEXT,
DROP COLUMN "role",
ADD COLUMN     "role" "RoleType",
ALTER COLUMN "status" DROP NOT NULL,
ALTER COLUMN "status" DROP DEFAULT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "tenant_user_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "tenant_user_request" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "test_item" DROP CONSTRAINT "test_item_pkey",
DROP COLUMN "clause",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "document_key",
DROP COLUMN "equipment_available",
DROP COLUMN "isdeleted",
DROP COLUMN "reviewers",
DROP COLUMN "standard_code",
DROP COLUMN "standard_id",
DROP COLUMN "standard_version",
DROP COLUMN "test_engineers",
DROP COLUMN "test_item_name",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "method" TEXT,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "test_standard_id" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_item'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "test_item_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "test_report" DROP CONSTRAINT "test_report_pkey",
DROP COLUMN "category",
DROP COLUMN "comment",
DROP COLUMN "created_by",
DROP COLUMN "deadline",
DROP COLUMN "deleted_by",
DROP COLUMN "document_key",
DROP COLUMN "isdeleted",
DROP COLUMN "responsible_person",
DROP COLUMN "review_date",
DROP COLUMN "reviewer",
DROP COLUMN "status",
DROP COLUMN "sub_project_id",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "comments" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "report_file" TEXT NOT NULL,
ADD COLUMN     "test_task_id" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_report'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "test_report_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "test_standard" DROP CONSTRAINT "test_standard_pkey",
DROP COLUMN "cert_fields",
DROP COLUMN "cert_name",
DROP COLUMN "country",
DROP COLUMN "country_code",
DROP COLUMN "country_region",
DROP COLUMN "country_region_letter",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "document_key",
DROP COLUMN "effective_date",
DROP COLUMN "expire_date",
DROP COLUMN "file_name",
DROP COLUMN "file_size",
DROP COLUMN "file_type",
DROP COLUMN "info_to_external",
DROP COLUMN "isdeleted",
DROP COLUMN "link",
DROP COLUMN "mandatory_date",
DROP COLUMN "remark",
DROP COLUMN "sd_code",
DROP COLUMN "service_code",
DROP COLUMN "short_name",
DROP COLUMN "standard_category",
DROP COLUMN "standard_code",
DROP COLUMN "standard_field",
DROP COLUMN "standard_name",
DROP COLUMN "standard_name_for_quotation",
DROP COLUMN "standard_scope",
DROP COLUMN "standard_version",
DROP COLUMN "standard_year",
DROP COLUMN "status",
DROP COLUMN "superseded_standard",
DROP COLUMN "updated_by",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_standard'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "test_standard_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "test_suite" DROP CONSTRAINT "test_suite_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "document_key",
DROP COLUMN "isdeleted",
DROP COLUMN "project_id",
DROP COLUMN "standard_code",
DROP COLUMN "standard_id",
DROP COLUMN "standard_version",
DROP COLUMN "standard_year",
DROP COLUMN "sub_project_id",
DROP COLUMN "test_suite_code",
DROP COLUMN "test_task",
DROP COLUMN "updated_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "suite_name" TEXT NOT NULL,
ADD COLUMN     "test_standard_id" TEXT NOT NULL,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_suite'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "test_suite_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "test_task" DROP CONSTRAINT "test_task_pkey",
DROP COLUMN "clause",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "document_key",
DROP COLUMN "equipment_used",
DROP COLUMN "isdeleted",
DROP COLUMN "remark",
DROP COLUMN "sample_used",
DROP COLUMN "standard_code",
DROP COLUMN "standard_id",
DROP COLUMN "standard_version",
DROP COLUMN "standard_year",
DROP COLUMN "test_item_id",
DROP COLUMN "test_item_name",
DROP COLUMN "test_task_code",
DROP COLUMN "tested_by",
DROP COLUMN "updated_by",
ADD COLUMN     "assigned_to" TEXT,
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "end_time" TIMESTAMP(3),
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "start_time" TIMESTAMP(3),
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_task'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "test_suite_id" SET NOT NULL,
ALTER COLUMN "test_suite_id" SET DATA TYPE TEXT,
ALTER COLUMN "status_id" SET DATA TYPE TEXT,
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "test_task_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "test_task_status" DROP CONSTRAINT "test_task_status_pkey",
DROP COLUMN "created_at",
DROP COLUMN "created_by",
DROP COLUMN "deleted_at",
DROP COLUMN "deleted_by",
DROP COLUMN "description",
DROP COLUMN "is_active",
DROP COLUMN "is_default",
DROP COLUMN "isdeleted",
DROP COLUMN "sort_order",
DROP COLUMN "status_code",
DROP COLUMN "status_name",
DROP COLUMN "updated_at",
DROP COLUMN "updated_by",
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "order" INTEGER,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('test_task_status'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "test_task_status_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "uploaded_document" DROP CONSTRAINT "uploaded_document_pkey",
DROP COLUMN "created_by",
DROP COLUMN "file_name",
DROP COLUMN "file_size",
DROP COLUMN "file_type",
DROP COLUMN "sha256_hash",
DROP COLUMN "storage_path",
DROP COLUMN "uploaded_at",
DROP COLUMN "uploaded_by",
ADD COLUMN     "business_object_id" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "document_path" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('uploaded_document'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "uploaded_document_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_permission" DROP CONSTRAINT "user_permission_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "createdBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('user_permission'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "personal_id" SET DATA TYPE TEXT,
ALTER COLUMN "permission_name" SET DATA TYPE TEXT,
ALTER COLUMN "granted_by" DROP DEFAULT,
ALTER COLUMN "granted_by" SET DATA TYPE TEXT,
ALTER COLUMN "granted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "user_permission_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_role" DROP CONSTRAINT "user_role_pkey",
DROP COLUMN "created_by",
ADD COLUMN     "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "assigned_by" TEXT NOT NULL,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "role_name" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('user_role'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "personal_id" SET DATA TYPE TEXT,
ALTER COLUMN "role_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "user_role_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "workflow_def" DROP CONSTRAINT "workflow_def_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('workflow_def'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "workflow_def_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "workflow_instance" DROP CONSTRAINT "workflow_instance_pkey",
DROP COLUMN "completed_at",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "instance_code",
DROP COLUMN "instance_name",
DROP COLUMN "metadata",
DROP COLUMN "owner_personal_id",
DROP COLUMN "started_at",
DROP COLUMN "updated_by",
ADD COLUMN     "comments" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "payload" JSONB,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('workflow_instance'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "workflow_def_id" SET DATA TYPE TEXT,
ALTER COLUMN "business_object_id" SET DATA TYPE TEXT,
ALTER COLUMN "initiator_account_id" SET DATA TYPE TEXT,
ALTER COLUMN "current_step_id" SET DATA TYPE TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "WorkflowInstanceStatus" NOT NULL DEFAULT 'pending',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "workflow_instance_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "workflow_step_def" DROP CONSTRAINT "workflow_step_def_pkey",
DROP COLUMN "created_by",
DROP COLUMN "deleted_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('workflow_step_def'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "workflow_def_id" SET DATA TYPE TEXT,
DROP COLUMN "approval_mode",
ADD COLUMN     "approval_mode" "WorkflowApprovalMode" NOT NULL DEFAULT 'single',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "is_deleted" SET NOT NULL,
ADD CONSTRAINT "workflow_step_def_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "workflow_task" DROP CONSTRAINT "workflow_task_pkey",
DROP COLUMN "assignee_account_id",
DROP COLUMN "assignee_personal_id",
DROP COLUMN "comments",
DROP COLUMN "completed_at",
DROP COLUMN "created_by",
DROP COLUMN "decision",
DROP COLUMN "decision_at",
DROP COLUMN "deleted_by",
DROP COLUMN "metadata",
DROP COLUMN "started_at",
DROP COLUMN "task_name",
DROP COLUMN "updated_by",
DROP COLUMN "workflow_step_instance_id",
DROP COLUMN "workflow_task_def_id",
ADD COLUMN     "assigned_to" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "workflow_instance_id" TEXT NOT NULL,
ADD COLUMN     "workflow_step_def_id" TEXT NOT NULL,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('workflow_task'),
ALTER COLUMN "id" SET DATA TYPE TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "WorkflowTaskStatus" NOT NULL DEFAULT 'pending',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "deleted_at" SET DATA TYPE TIMESTAMP(3),
ADD CONSTRAINT "workflow_task_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "workflow_task_def" DROP COLUMN "created_by",
DROP COLUMN "updated_by",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "id" SET DEFAULT gen_nano_id('workflow_task_def'),
ALTER COLUMN "on_approve_step_id" SET DATA TYPE TEXT,
ALTER COLUMN "on_reject_step_id" SET DATA TYPE TEXT,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" DROP NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3);

-- DropTable
DROP TABLE "calendar_exceptions";

-- DropTable
DROP TABLE "id_sequence_tracker";

-- DropTable
DROP TABLE "standard_project_engineer";

-- DropTable
DROP TABLE "standard_reviewer";

-- DropTable
DROP TABLE "standard_test_engineer";

-- DropTable
DROP TABLE "sub_project_document_requirement";

-- DropTable
DROP TABLE "system_identity";

-- DropTable
DROP TABLE "test_suite_status";

-- DropTable
DROP TABLE "workflow_step_instance";

-- DropEnum
DROP TYPE "audit_log_action_enum";

-- DropEnum
DROP TYPE "delegation_status_enum";

-- DropEnum
DROP TYPE "department_status_enum";

-- DropEnum
DROP TYPE "document_status_enum";

-- DropEnum
DROP TYPE "equipment_status_enum";

-- DropEnum
DROP TYPE "leave_request_status_enum";

-- DropEnum
DROP TYPE "leave_type_status_enum";

-- DropEnum
DROP TYPE "permission_category_enum";

-- DropEnum
DROP TYPE "permission_status_enum";

-- DropEnum
DROP TYPE "personal_shift_status_enum";

-- DropEnum
DROP TYPE "personal_status_enum";

-- DropEnum
DROP TYPE "role_status_enum";

-- DropEnum
DROP TYPE "role_type_enum";

-- DropEnum
DROP TYPE "sample_status_enum";

-- DropEnum
DROP TYPE "test_result_status_enum";

-- DropEnum
DROP TYPE "workflow_approval_mode_enum";

-- DropEnum
DROP TYPE "workflow_instance_status_enum";

-- DropEnum
DROP TYPE "workflow_step_status_enum";

-- DropEnum
DROP TYPE "workflow_task_status_enum";

-- CreateTable
CREATE TABLE "test_suite_item" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('test_suite_item'),
    "test_suite_id" TEXT NOT NULL,
    "test_item_id" TEXT NOT NULL,
    "createdBy" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_suite_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "test_suite_item_test_suite_id_test_item_id_key" ON "test_suite_item"("test_suite_id", "test_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "personal_contact_email_key" ON "personal"("contact_email");

-- CreateIndex
CREATE UNIQUE INDEX "sub_project_test_suite_sub_project_id_test_suite_id_key" ON "sub_project_test_suite"("sub_project_id", "test_suite_id");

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
CREATE UNIQUE INDEX "tenant_user_personal_id_key" ON "tenant_user"("personal_id");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_user_username_key" ON "tenant_user"("username");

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
