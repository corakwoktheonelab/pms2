AI CODING RULES

1. DO NOT change table names
2. DO NOT pluralize tables
3. ALWAYS use existing Prisma schema
4. ALWAYS reference Prisma model instead of raw SQL
5. All tables are singular

File Naming Convention

1. All filenames must use kebab-case.

Example:
audit-log.service.ts
password-reset.service.ts
workflow-instance.service.ts

2. Folder names must use kebab-case.

Example:
login-history/
workflow-engine/
tenant-management/

3. Class names must use PascalCase.

Example:
AuditLogService
PasswordResetService

4. Variables and functions use camelCase.

Example:
createAuditLog()
validatePasswordPolicy()