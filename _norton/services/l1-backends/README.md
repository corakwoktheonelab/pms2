# L1 Backends (Development)

Provides two independent Level-1 backends for development:

- `l1-central-backend` on port `20001`
- `l1-tenant-backend` on port `21001`

Both services are lightweight and expose:

- `GET /health`
- `GET /api-docs`

## Start

```bash
cp .env.example .env
docker compose up -d --build
```

## Quick Test

```bash
curl http://127.0.0.1:20001/health
curl http://127.0.0.1:21001/health
curl http://127.0.0.1:20001/api-docs
curl http://127.0.0.1:21001/api-docs
```
