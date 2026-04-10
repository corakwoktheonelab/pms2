-- ============================================================================
-- TENANT DATABASE INITIALIZATION - COMPANY CODE: GDC
-- ============================================================================

-- Enable PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE personal_status AS ENUM ('active', 'inactive');
CREATE TYPE department_status AS ENUM ('active', 'inactive');
CREATE TYPE role_type AS ENUM ('system', 'custom');
CREATE TYPE role_status AS ENUM ('active', 'inactive');
CREATE TYPE permission_category AS ENUM ('core', 'workflow', 'hr', 'lims');
CREATE TYPE permission_status AS ENUM ('active', 'inactive');

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Tenant User (link to central user)
CREATE TABLE tenant_user (
    id VARCHAR(21) PRIMARY KEY,
    central_user_id VARCHAR(255) NOT NULL UNIQUE,
    role role_type NOT NULL DEFAULT 'custom'::role_type,
    status personal_status NOT NULL DEFAULT 'active'::personal_status,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- Tenant Settings (per company)
CREATE TABLE tenant_settings (
    id VARCHAR(21) PRIMARY KEY,
    company_code VARCHAR(50) NOT NULL UNIQUE,
    max_account_no INT NOT NULL DEFAULT 100,
    default_timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    default_locale VARCHAR(50) NOT NULL DEFAULT 'en-US',
    sample_numbering_rule VARCHAR(255),
    equipment_numbering_rule VARCHAR(255),
    report_numbering_rule VARCHAR(255),
    enabled_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    created_by VARCHAR(255)
);

-- Personal (employee/user details)
CREATE TABLE personal (
    id VARCHAR(21) PRIMARY KEY,
    tenant_user_id VARCHAR(21) NOT NULL UNIQUE,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255),
    display_name VARCHAR(255),
    status personal_status NOT NULL DEFAULT 'active'::personal_status,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_by VARCHAR(255),
    updated_at TIMESTAMP,
    deleted_by VARCHAR(255),
    deleted_at TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    FOREIGN KEY (tenant_user_id) REFERENCES tenant_user(id) ON DELETE CASCADE
);

-- Department
CREATE TABLE department (
    id VARCHAR(21) PRIMARY KEY,
    department_name VARCHAR(255) NOT NULL,
    parent_id VARCHAR(21),
    status department_status NOT NULL DEFAULT 'active'::department_status,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_by VARCHAR(255),
    updated_at TIMESTAMP,
    deleted_by VARCHAR(255),
    deleted_at TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    FOREIGN KEY (parent_id) REFERENCES department(id)
);

-- Personal-Department (join table)
CREATE TABLE personal_department (
    id VARCHAR(21) PRIMARY KEY,
    personal_id VARCHAR(21) NOT NULL,
    department_id VARCHAR(21) NOT NULL,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES department(id) ON DELETE CASCADE
);

-- Permission
CREATE TABLE permission (
    id VARCHAR(21) PRIMARY KEY,
    permission_code VARCHAR(255) NOT NULL UNIQUE,
    permission_name VARCHAR(255) NOT NULL,
    category permission_category NOT NULL DEFAULT 'core'::permission_category,
    status permission_status NOT NULL DEFAULT 'active'::permission_status,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_by VARCHAR(255),
    updated_at TIMESTAMP,
    deleted_by VARCHAR(255),
    deleted_at TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT false
);

-- Role
CREATE TABLE role (
    id VARCHAR(21) PRIMARY KEY,
    role_name VARCHAR(255) NOT NULL,
    role_type role_type NOT NULL DEFAULT 'custom'::role_type,
    status role_status NOT NULL DEFAULT 'active'::role_status,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_by VARCHAR(255),
    updated_at TIMESTAMP,
    deleted_by VARCHAR(255),
    deleted_at TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT false
);

-- RolePermission (join table)
CREATE TABLE role_permission (
    id VARCHAR(21) PRIMARY KEY,
    role_id VARCHAR(21) NOT NULL,
    permission_id VARCHAR(21) NOT NULL,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    FOREIGN KEY (role_id) REFERENCES role(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permission(id) ON DELETE CASCADE,
    UNIQUE(role_id, permission_id)
);

-- UserRole (join table)
CREATE TABLE user_role (
    id VARCHAR(21) PRIMARY KEY,
    personal_id VARCHAR(21) NOT NULL,
    role_id VARCHAR(21) NOT NULL,
    created_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES role(id) ON DELETE CASCADE,
    UNIQUE(personal_id, role_id)
);

-- Audit Logs
CREATE TABLE tenant_audit_logs (
    id VARCHAR(21) PRIMARY KEY DEFAULT gen_nano_id('tenant_audit_logs'),
    actor_user_id VARCHAR(255) NOT NULL,
    action VARCHAR(255) NOT NULL,
    entity VARCHAR(255) NOT NULL,
    entity_id VARCHAR(255),
    detail JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_tenant_user_central_user_id ON tenant_user(central_user_id);
CREATE INDEX idx_tenant_settings_company_code ON tenant_settings(company_code);
CREATE INDEX idx_personal_tenant_user_id ON personal(tenant_user_id);
CREATE INDEX idx_personal_status ON personal(status);
CREATE INDEX idx_department_parent_id ON department(parent_id);
CREATE INDEX idx_personal_department_personal_id ON personal_department(personal_id);
CREATE INDEX idx_personal_department_department_id ON personal_department(department_id);
CREATE INDEX idx_permission_code ON permission(permission_code);
CREATE INDEX idx_role_role_type ON role(role_type);
CREATE INDEX idx_tenant_audit_logs_actor ON tenant_audit_logs(actor_user_id);
CREATE INDEX idx_tenant_audit_logs_entity ON tenant_audit_logs(entity, entity_id);

-- ============================================================================
-- INITIAL DATA - COMPANY GDC
-- ============================================================================

-- Insert default company settings for "GDC"
INSERT INTO tenant_settings (id, company_code, max_account_no, default_timezone, default_locale, created_at)
VALUES (
    'settings_GDC01',
    'GDC',
    150,
    'Asia/Hong_Kong',
    'en-US',
    now()
) ON CONFLICT DO NOTHING;

-- Create default roles for company GDC
INSERT INTO role (id, role_name, role_type, status, created_at)
VALUES 
    ('role_admin_gdc', 'Administrator', 'system'::role_type, 'active'::role_status, now()),
    ('role_manager_gdc', 'Manager', 'system'::role_type, 'active'::role_status, now()),
    ('role_employee_gdc', 'Employee', 'system'::role_type, 'active'::role_status, now()),
    ('role_analyst_gdc', 'Analyst', 'system'::role_type, 'active'::role_status, now())
ON CONFLICT DO NOTHING;

-- Create default permissions for company GDC
INSERT INTO permission (id, permission_code, permission_name, category, status, created_at)
VALUES 
    ('perm_user_create_gdc', 'user.create', 'Create User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_read_gdc', 'user.read', 'Read User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_update_gdc', 'user.update', 'Update User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_delete_gdc', 'user.delete', 'Delete User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_dept_manage_gdc', 'department.manage', 'Manage Departments', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_report_view_gdc', 'report.view', 'View Reports', 'lims'::permission_category, 'active'::permission_status, now())
ON CONFLICT DO NOTHING;

-- Assign permissions to roles
INSERT INTO role_permission (id, role_id, permission_id, created_at)
VALUES
    ('roleperm_admin_usercreate_gdc', 'role_admin_gdc', 'perm_user_create_gdc', now()),
    ('roleperm_admin_userread_gdc', 'role_admin_gdc', 'perm_user_read_gdc', now()),
    ('roleperm_admin_userupdate_gdc', 'role_admin_gdc', 'perm_user_update_gdc', now()),
    ('roleperm_admin_userdelete_gdc', 'role_admin_gdc', 'perm_user_delete_gdc', now()),
    ('roleperm_admin_deptmanage_gdc', 'role_admin_gdc', 'perm_dept_manage_gdc', now()),
    ('roleperm_admin_reportview_gdc', 'role_admin_gdc', 'perm_report_view_gdc', now()),
    ('roleperm_manager_userread_gdc', 'role_manager_gdc', 'perm_user_read_gdc', now()),
    ('roleperm_manager_userupdate_gdc', 'role_manager_gdc', 'perm_user_update_gdc', now()),
    ('roleperm_manager_deptmanage_gdc', 'role_manager_gdc', 'perm_dept_manage_gdc', now()),
    ('roleperm_analyst_userread_gdc', 'role_analyst_gdc', 'perm_user_read_gdc', now()),
    ('roleperm_analyst_reportview_gdc', 'role_analyst_gdc', 'perm_report_view_gdc', now()),
    ('roleperm_employee_userread_gdc', 'role_employee_gdc', 'perm_user_read_gdc', now())
ON CONFLICT DO NOTHING;

-- Create default departments for company GDC
INSERT INTO department (id, department_name, status, created_at)
VALUES
    ('dept_head_gdc', 'Head Office', 'active'::department_status, now()),
    ('dept_lab_gdc', 'Laboratory', 'active'::department_status, now()),
    ('dept_qa_gdc', 'QA Department', 'active'::department_status, now()),
    ('dept_admin_gdc', 'Administration', 'active'::department_status, now()),
    ('dept_production_gdc', 'Production', 'active'::department_status, now())
ON CONFLICT DO NOTHING;

-- ============================================================================
-- CREATE MIGRATION LOCK TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS _prisma_migrations (
    id VARCHAR(36) PRIMARY KEY,
    checksum VARCHAR(64) NOT NULL,
    finished_at TIMESTAMP,
    migration_name VARCHAR(255) NOT NULL,
    logs TEXT,
    rolled_back_at TIMESTAMP,
    started_at TIMESTAMP NOT NULL DEFAULT now(),
    applied_steps_count INT NOT NULL DEFAULT 0
);
