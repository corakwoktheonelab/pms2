# THE ONE Service Manifest

`theone-service.manifest.json` is the release contract for installable microservice repos discovered by the Service Installation marketplace.

## File name

- `theone-service.manifest.json`

## Minimum contract

```json
{
  "serviceSlug": "cra-reporting",
  "displayName": {
    "zh-Hant": "CRA 通報中心",
    "en": "CRA Reporting"
  },
  "serviceKey": "cra-reporting",
  "authMode": "sso-session-ticket",
  "iconUrl": "icon.png",
  "kind": "micro",
  "routeHint": {
    "mode": "port",
    "slug": "cra-reporting"
  },
  "frontend": {
    "type": "docker-image",
    "image": "registry.example.com/cra-reporting-frontend:1.2.0",
    "internalPort": 41005,
    "healthPath": "/"
  },
  "backend": {
    "type": "docker-image",
    "image": "registry.example.com/cra-reporting-backend:1.2.0",
    "internalPort": 31005,
    "healthPath": "/health"
  },
  "envSchema": [
    { "key": "DATABASE_URL", "required": true },
    { "key": "PUBLIC_SSO_BASE_URL", "required": true },
    { "key": "INTERNAL_SSO_BASE_URL", "required": true }
  ]
}
```

## Current Phase 2 usage

- Gitea release sync reads this file from the tagged revision.
- Marketplace writes normalized fields into `service_catalog_release`.
- Draft install planning reads:
  - `serviceSlug`
  - `displayName`
  - `serviceKey`
  - `authMode`
  - `iconUrl`
  - `kind`
  - `routeHint`
  - `frontend`
  - `backend`
  - `envSchema`

## Recommended environment variables

- `GITEA_BASE_URL`
- `GITEA_DEFAULT_OWNER`
- `GITEA_TOKEN`
- `GITEA_SERVICE_MANIFEST_PATH`
- `MARKETPLACE_PUBLIC_DOMAIN_DEV`
- `MARKETPLACE_PUBLIC_DOMAIN_UAT`
- `MARKETPLACE_PUBLIC_DOMAIN_PROD`

## Phase boundary

This contract is already enough for:

- release catalog discovery
- registry prefill
- draft installation planning

Later phases will extend it for:

- install worker execution
- ingress binding
- health checks
- rollback rules
