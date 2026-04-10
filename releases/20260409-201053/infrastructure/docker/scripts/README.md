# Docker Log Helpers

These wrappers tail the latest Docker Compose logs for the services defined in [docker-compose.yml](/Users/corakwok/src/OS/docker/docker-compose.yml).
They resolve the Compose environment from [OS/.env](/Users/corakwok/src/OS/.env).

Examples:

```bash
./docker/scripts/logs-all.sh
./docker/scripts/logs-backend.sh
./docker/scripts/logs-central-db.sh --tail 100
./docker/scripts/logs-follow.sh tenant_00003_db
./docker/scripts/logs-follow.sh os_auth_login_service_backend
./docker/scripts/logs-follow.sh --no-follow --tail 50 redis
```

Available wrappers:

- `logs-all.sh`
- `logs-backend.sh`
- `logs-redis.sh`
- `logs-central-db.sh`
- `logs-tenant-00001-db.sh`
- `logs-tenant-00002-db.sh`
- `logs-tenant-00003-db.sh`
- `logs-pgadmin.sh`
