# Frontend to Backend API Mapping (V1)

## Session bootstrap
- Receive shell ticket in frontend
- Call `POST /api/auth/exchange`
- Then call `GET /api/session/context`

## Workspace list
- Dashboard load: `GET /api/workspaces`
- Create workspace: `POST /api/workspaces`

## Document pages
For each document page code (example `p2-d4-art14-notification`):

1. Resolve workspace and document id in FE state.
2. Load latest content:
   - `GET /api/documents/:documentId`
3. Save form content:
   - `PUT /api/documents/:documentId/content`
   - body includes `payload`, `schemaVersion`, and for new doc: `workspaceId`, `docCode`, `docTitle`
4. Publish stable version:
   - `POST /api/documents/:documentId/publish`
5. View history:
   - `GET /api/documents/:documentId/versions`

## Payload recommendation
Store each page fields under stable keys:

```json
{
  "header": { "docId": "...", "owner": "..." },
  "sections": {
    "incidentBasics": { "fieldA": "..." },
    "timeline": { "rows": [] }
  },
  "meta": {
    "lastEditedBy": "user@example.com",
    "lastEditedAt": "2026-04-08T00:00:00.000Z"
  }
}
```
