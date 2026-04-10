# Naming Convention Audit

Source standard: `/Users/corakwok/Downloads/程式碼撰寫規範文件_V3_Final_with_Diagrams_附錄C命名規範對照表.docx`

## Rules Applied

- PostgreSQL physical table names: lowercase singular `snake_case`
  - Meaning: all letters are lowercase, words are joined with `_`, and the table name must follow the existing schema as the source of truth. Do not rename tables just to pluralize them.
  - Examples:
    - `central_user`
    - `tenant_registry`
    - `test_item`
- PostgreSQL column names: lowercase singular `snake_case`
  - Meaning: all letters are lowercase, words are joined with `_`, and the name should describe one field value, not a collection.
  - Examples:
    - `company_code`
    - `created_at`
    - `password_hash`
- TypeScript service/controller filenames: `kebab-case` with framework suffixes
  - Meaning: words are lowercase and joined with `-`. The filename ends with the NestJS suffix such as `.service.ts` or `.controller.ts`.
  - Examples:
    - `audit-log.service.ts`
    - `tenant-personal.service.ts`
    - `tenant-registry.controller.ts`
- Frontend route folder names: `kebab-case`
  - Meaning: words are lowercase and joined with `-`. This is different from `PascalCase`, which starts each word with a capital letter and has no separators.
  - Examples:
    - `login-history`
    - `tenant-user-approvals`
    - `tenant-registration-form`
- Prisma model and enum names: `PascalCase`
  - Meaning: every word starts with a capital letter and there are no `_` or `-` separators. Use the existing Prisma schema as the source of truth instead of changing physical table names.
  - Examples:
    - `CentralUser`
    - `TenantRegistry`
    - `AccountTypeEnum`

- Data access rule: prefer existing Prisma models instead of raw SQL where the model already covers the query
  - Meaning: use the current Prisma schema and generated client first. Raw SQL should be limited to gaps the existing Prisma model cannot express cleanly.
  - Examples:
    - use `prisma.tenantRegistry.findMany(...)` instead of manually selecting from `tenant_registry`
    - use `prisma.centralUser.findUnique(...)` instead of a hand-written `SELECT` when reading one user
    - use `prisma.tenantLicense.update(...)` instead of raw `UPDATE tenant_license`

## Mismatches Found

### Fixed low-risk file and folder mismatches

- `src/tenant/core/service/auditLog.service.ts` -> `src/tenant/core/service/audit-log.service.ts`
- `src/tenant/core/service/passwordPolicy.service.ts` -> `src/tenant/core/service/password-policy.service.ts`
- `src/tenant/core/service/passwordReset.service.ts` -> `src/tenant/core/service/password-reset.service.ts`
- `login-service-frontend/app/services/loginHistory/` -> `login-service-frontend/app/services/login-history/`

### Rolled back naming direction

- Physical PostgreSQL tables remain singular.
- No table pluralization should be applied.
- Existing Prisma schema remains the source of truth for model-to-table mapping.
- Existing raw SQL should be moved toward Prisma model usage where practical, instead of renaming tables.

## Intentional Exceptions

- The kebab-case filename and folder fixes remain valid and should be kept.
- Domain literals such as `tenant_user`, `central_user`, `tenant_admin`, `tenant_user_creation`, and enum names should stay aligned with the existing schema and codebase terminology.
- Legacy migration filenames remain unchanged to preserve migration history.
