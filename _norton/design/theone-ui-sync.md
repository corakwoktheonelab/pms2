# TheOne UI CSS Sync

## Goal
Use one source of truth for UI tokens/components CSS across OS shell and microservice frontends.

## Source of truth
- `shared/theone-ui/tokens.css`
- `shared/theone-ui/components.css`

## Consumers
- `oss/os-frontend-app/theone-ui/tokens.css`
- `oss/os-frontend-app/theone-ui/components.css`
- `tenant-management/frontend/src/styles/theone-tokens.css`
- `tenant-management/frontend/src/styles/theone-components.css`

## Commands
- Sync files:
```bash
cd /home/theone/apps/oss
node scripts/sync-theone-ui.js
```

- Check only (CI-friendly):
```bash
cd /home/theone/apps/oss
node scripts/sync-theone-ui.js --check
```

## Workflow
1. Edit only files under `shared/theone-ui/`.
2. Run `node scripts/sync-theone-ui.js`.
3. Rebuild affected frontends (`os-frontend`, `tenant-management-frontend`).
