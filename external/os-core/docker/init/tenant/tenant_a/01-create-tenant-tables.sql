-- ============================================================================
-- TENANT DATABASE INITIALIZATION - COMPANY CODE: ONE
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
-- INITIAL DATA - COMPANY ONE
-- ============================================================================

-- Insert default company settings for "ONE"
INSERT INTO tenant_settings (id, company_code, max_account_no, default_timezone, default_locale, created_at)
VALUES (
    'settings_ONE01',
    'ONE',
    100,
    'Asia/Hong_Kong',
    'en-US',
    now()
) ON CONFLICT DO NOTHING;

-- Create default roles for company ONE
INSERT INTO role (id, role_name, role_type, status, created_at)
VALUES 
    ('role_admin_one', 'Administrator', 'system'::role_type, 'active'::role_status, now()),
    ('role_manager_one', 'Manager', 'system'::role_type, 'active'::role_status, now()),
    ('role_employee_one', 'Employee', 'system'::role_type, 'active'::role_status, now())
ON CONFLICT DO NOTHING;

-- Create default permissions for company ONE
INSERT INTO permission (id, permission_code, permission_name, category, status, created_at)
VALUES 
    ('perm_user_create_one', 'user.create', 'Create User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_read_one', 'user.read', 'Read User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_update_one', 'user.update', 'Update User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_user_delete_one', 'user.delete', 'Delete User', 'core'::permission_category, 'active'::permission_status, now()),
    ('perm_dept_manage_one', 'department.manage', 'Manage Departments', 'core'::permission_category, 'active'::permission_status, now())
ON CONFLICT DO NOTHING;

-- Assign permissions to roles
INSERT INTO role_permission (id, role_id, permission_id, created_at)
VALUES
    ('roleperm_admin_usercreate_one', 'role_admin_one', 'perm_user_create_one', now()),
    ('roleperm_admin_userread_one', 'role_admin_one', 'perm_user_read_one', now()),
    ('roleperm_admin_userupdate_one', 'role_admin_one', 'perm_user_update_one', now()),
    ('roleperm_admin_userdelete_one', 'role_admin_one', 'perm_user_delete_one', now()),
    ('roleperm_admin_deptmanage_one', 'role_admin_one', 'perm_dept_manage_one', now()),
    ('roleperm_manager_userread_one', 'role_manager_one', 'perm_user_read_one', now()),
    ('roleperm_manager_userupdate_one', 'role_manager_one', 'perm_user_update_one', now()),
    ('roleperm_manager_deptmanage_one', 'role_manager_one', 'perm_dept_manage_one', now()),
    ('roleperm_employee_userread_one', 'role_employee_one', 'perm_user_read_one', now())
ON CONFLICT DO NOTHING;

-- Create default departments for company ONE
INSERT INTO department (id, department_name, status, created_at)
VALUES
    ('dept_head_one', 'Head Office', 'active'::department_status, now()),
    ('dept_it_one', 'IT Department', 'active'::department_status, now()),
    ('dept_hr_one', 'HR Department', 'active'::department_status, now()),
    ('dept_sales_one', 'Sales Department', 'active'::department_status, now())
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
