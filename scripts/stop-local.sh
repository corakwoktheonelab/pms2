docker compose \
  --env-file ../../.env.local \
  down -v

 docker stop \
  os_auth_central_db \
  os_auth_tenant_00001_db \
  os_auth_tenant_00002_db \
  os_auth_tenant_00003_db \
  os_auth_pgadmin 