This folder is a rendered debug bundle for `tenant_00001`.

Purpose:
- Keep the tenant init SQL split by file and execution order.
- Match the per-tenant Docker bootstrap path for `tenant_00001_db`.
- Make debugging easier than a single merged SQL file.

Source template:
- `docker/init/tenant_template_final/`

Rendered values in this bundle:
- `COMPANY_CODE = ECTEST`
- `TENANT_ADMIN_EMAIL = corakwok.ectest@gmail.com`
- `TENANT_ADMIN_CENTRAL_USER_ID = central_user_20260302_00004`
- `TENANT_ADMIN_DISPLAY_NAME = Norton Yuen`
- `TENANT_ADMIN_FIRST_NAME = Norton`
- `TENANT_ADMIN_LAST_NAME = Yuen`

Notes:
- Files are executed in filename order.
- This folder is for local inspection/debugging.
- The canonical source remains `docker/init/tenant_template_final/`.
- `meta.json` records the rendered inputs, SQL order, source-data hashes, and commit used to produce this debug bundle.
