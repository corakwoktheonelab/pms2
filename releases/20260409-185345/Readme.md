下面是一份 **完整的 `README.md` 範本（繁體中文-台灣）**，是依照你現在的 **實際目錄結構** 寫的，不再要求你修改 folder。
內容包含：

* 專案架構
* 新服務建立規範
* Git 分支流程
* Prisma Schema 驗證
* Schema migration 防止資料遺失
* Docker / Port 部署
* Redis / Session 驗證
* CI/CD 流程

你可以 **直接存成 `README.md` 放在 OS root**。

---

# OS Platform Monorepo

OS Platform 是 LIMS-PMS 2.0 的核心平台，用於整合多個服務，包括：

* Authentication
* Tenant Management
* System Monitoring
* OS Frontend Portal

本專案採用 **Monorepo Architecture**，統一管理多個應用與服務。

---

# 1. 專案目錄結構

目前專案結構如下：

```
OS
├── apps
│   ├── login-service-backend
│   ├── login-service-frontend
│   └── os-frontend-app
│
├── services
│   ├── system-monitor-service
│   └── tenant-management-service
│
├── packages
│   └── prisma
│
├── infrastructure
│   ├── docker
│   └── migrations
│
├── docker
│   └── init
│
├── docs
│
├── tools
│
└── temp_dev
```

---

# 2. Folder 功能說明

| Folder         | 說明                 |
| -------------- | ------------------ |
| apps           | 平台核心應用程式           |
| services       | 平台後端 microservices |
| packages       | 共用 library         |
| infrastructure | 部署相關設定             |
| docker         | docker 初始化         |
| docs           | 文件                 |
| tools          | 工具腳本               |
| temp_dev       | 開發暫存               |

---

# 3. Apps 說明

`apps/` 內為平台核心應用：

```
apps/
├── login-service-backend
├── login-service-frontend
└── os-frontend-app
```

| App                    | 說明        |
| ---------------------- | --------- |
| login-service-backend  | 認證 API    |
| login-service-frontend | 登入 UI     |
| os-frontend-app        | OS Portal |

---

# 4. Services 說明

`services/` 為平台 microservices。

```
services/
├── system-monitor-service
└── tenant-management-service
```

| Service                   | 說明                     |
| ------------------------- | ---------------------- |
| system-monitor-service    | VM / System monitoring |
| tenant-management-service | tenant provisioning    |

未來可新增：

```
services/
├── audit-service
├── notification-service
└── billing-service
```

---

# 5. 新 Service 建立規範

新增 service 時：

建立於

```
services/{service-name}
```

例如：

```
services/audit-service
```

Backend service 基本結構：

```
audit-service
├── src
├── package.json
├── Dockerfile
└── .env
```

Frontend service：

```
audit-service-frontend
├── src
├── package.json
└── Dockerfile
```

---

# Git Branch 管理策略

本專案採用 **多環境分支流程（Environment-based branching）**，用於對應不同部署環境。

## Branch 結構

```text
main
uat
staging
dev
feature/*
fix/*
hotfix/*
```

---

# Branch 用途

| Branch  | 用途                   | 對應環境        |
| ------- | -------------------- | ----------- |
| dev     | 日常開發整合               | Development |
| staging | 整合測試                 | Staging     |
| uat     | User Acceptance Test | UAT         |
| main    | Production release   | Production  |

---

# 開發流程

開發流程如下：

```text
feature branch
      ↓
dev
      ↓
staging
      ↓
uat
      ↓
main
```

---

# Feature 開發流程

建立 feature branch：

```bash
git checkout dev
git pull origin dev

git checkout -b feature/system-monitor
```

開發完成後：

```bash
git push origin feature/system-monitor
```

建立 Pull Request：

```text
feature/* → dev
```

---

# Dev → Staging

當 dev 穩定後：

```bash
git checkout staging
git merge dev
git push origin staging
```

此時會部署至：

```text
Staging Environment
```

用於整合測試。

---

# Staging → UAT

測試完成後：

```bash
git checkout uat
git merge staging
git push origin uat
```

部署至：

```text
UAT Environment
```

供使用者驗收。

---

# UAT → Production

UAT 驗收通過後：

```bash
git checkout main
git merge uat
git push origin main
```

部署至：

```text
Production
```

---

# Hotfix 流程

若 Production 發生緊急問題：

```bash
git checkout main
git checkout -b hotfix/login-bug
```

修復後：

```bash
hotfix → main
hotfix → dev
```

確保修復同步回開發分支。

---

# CI/CD Trigger

CI/CD pipeline 依據 branch 自動部署：

| Branch  | Deploy              |
| ------- | ------------------- |
| dev     | Dev Environment     |
| staging | Staging Environment |
| uat     | UAT Environment     |
| main    | Production          |

---

# 建議 CI/CD Pipeline

```text
git push feature
        ↓
CI build
        ↓
merge to dev
        ↓
deploy DEV

merge to staging
        ↓
deploy STAGING

merge to uat
        ↓
deploy UAT

merge to main
        ↓
deploy PROD
```

---

# Branch 保護策略

建議設定：

| Branch  | 保護        |
| ------- | --------- |
| main    | 不可直接 push |
| uat     | 需要 PR     |
| staging | 需要 PR     |
| dev     | 允許開發 PR   |

---

# Commit 規範（建議）

```text
feat: 新功能
fix: bug 修復
refactor: 重構
docs: 文件更新
chore: maintenance
```

例如：

```text
feat: add system monitor service
fix: login session redis bug
```

# 8. Prisma Schema

目前 Prisma 以 `packages/prisma` 為唯一有效來源：

* `packages/prisma`：
  共用 Prisma 7 schema / config / generated client，供 login-service-backend、tenant-management service 與 shared schema tooling 使用
* `apps/login-service-backend/archive/prisma-legacy`：
  舊的 app-local Prisma schema / generated client，僅保留作為封存比對，不再參與 build、generate、validate、runtime

共用 Prisma schema 位置：

```
packages/prisma
```

包含：

```
.
└── prisma
    ├── central
    │   └── schema.prisma
    └── tenant
        ├── modules
        │   ├── _enums.prisma
        │   ├── document-domain.prisma
        │   ├── hr-domain.prisma
        │   ├── iam-domain.prisma
        │   ├── project-domain.prisma
        │   ├── quality-domain.prisma
        │   ├── resource-domain.prisma
        │   ├── testing-domain.prisma
        │   └── workflow-domain.prisma
        └── schema.prisma
```

共用 Prisma generated client 位置：

```
packages/prisma/generated
```

---

# 9. Prisma Schema 驗證

共用 Prisma 7 schema 驗證：

中央 DB：

```
pnpm --dir packages/prisma prisma validate --config central/prisma.config.ts
```

Tenant DB：

```
pnpm --dir packages/prisma prisma validate --config tenant/prisma.config.ts
```

常用共用 Prisma 指令：

```
pnpm prisma:format:central
pnpm prisma:generate:central
pnpm prisma:format:tenant
pnpm prisma:generate:tenant
```

若需驗證 login-service-backend 目前仍使用的 Prisma 6 schema：

```
cd apps/login-service-backend
pnpm run prisma:validate:central
pnpm run prisma:validate:tenant
```

---

# 10. Migration 規範

共用 `packages/prisma` 目前作為 schema source of truth 與 generate / validate 工具。

實際 migration 管理仍以：

```
apps/login-service-backend/scripts/migrations
```

以及 backend app 自己的 Prisma 6 migration 指令為主。

開發 DB migration（login-service-backend）：

```
cd apps/login-service-backend
pnpm run prisma:migrate:central
```

Tenant migration：

```
cd apps/login-service-backend
pnpm run prisma:migrate:tenant
```

---

# 11. 防止 Schema 資料遺失

Migration 必須避免：

```
DROP TABLE
DROP COLUMN
```

建議流程：

1. Dev DB migrate
2. code review
3. migration approval
4. deploy

---

# 12. Tenant Schema Migration

Tenant migration 需記錄於：

```
central.tenant_schema_migration
```

用於追蹤：

* migration name
* applied time
* tenant id

---

# 13. Docker 本地開發

啟動 docker：

```
pnpm docker:up
```

查看 container：

```
pnpm docker:ps
```

---

# 14. Service Port

目前對外發布的 service port 由 env file 管理：

```
.env.local
.env.uat
```

對應的 Docker 啟動方式例如：

```bash
docker compose --env-file .env.local -f infrastructure/docker/docker-compose.yml up -d --build
docker compose --env-file .env.uat -f infrastructure/docker/docker-compose.yml up -d --build
```

## Swagger 單一入口

建議優先使用 `login-service-backend` 提供的 Swagger hub：

| Environment | Swagger URL |
| ----------- | ----------- |
| local       | `http://localhost:3999/api/docs` |
| uat         | `http://localhost:39999/api/docs` |

此入口可切換查看：

- `Login Service Backend`
- `Tenant Management Backend`
- `System Monitor Backend`

## Local Port

`.env.local` 目前使用：

| Env Var                       | Service                | Port |
| ----------------------------- | ---------------------- | ---- |
| `LOGIN_BACKEND_PORT`          | login backend          | 3999 |
| `LOGIN_FRONTEND_PORT`         | login frontend         | 4999 |
| `OS_FRONTEND_PORT`            | OS frontend            | 4000 |
| `TENANT_MGMT_BACKEND_PORT`    | tenant management API  | 3101 |
| `TENANT_MGMT_FRONTEND_PORT`   | tenant management UI   | 4102 |
| `SYSTEM_MONITOR_BACKEND_PORT` | system monitor API     | 3103 |
| `SYSTEM_MONITOR_FRONTEND_PORT`| system monitor UI      | 4103 |

local 常用網址：

```
Swagger hub        http://localhost:3999/api/docs
Login frontend     http://localhost:4999
Login backend      http://localhost:3999
OS frontend        http://localhost:4000
Tenant management  http://localhost:4102
Tenant mgmt docs   http://localhost:3101/api/docs
System monitor     http://localhost:4103
System monitor docs http://localhost:3103/api/docs
```

## UAT Port

`.env.uat` 目前使用：

| Env Var                        | Service                | Port  |
| ------------------------------ | ---------------------- | ----- |
| `LOGIN_BACKEND_PORT`           | login backend          | 39999 |
| `LOGIN_FRONTEND_PORT`          | login frontend         | 49999 |
| `OS_FRONTEND_PORT`             | OS frontend            | 40000 |
| `TENANT_MGMT_BACKEND_PORT`     | tenant management API  | 31001 |
| `TENANT_MGMT_FRONTEND_PORT`    | tenant management UI   | 41002 |
| `SYSTEM_MONITOR_BACKEND_PORT`  | system monitor API     | 31003 |
| `SYSTEM_MONITOR_FRONTEND_PORT` | system monitor UI      | 41003 |
| `PGADMIN_PORT`                 | pgAdmin                | 5050  |
| `L1_CENTRAL_BACKEND_PORT`      | reserved L1 central API| 20001 |
| `L1_TENANT_BACKEND_PORT`       | reserved L1 tenant API | 21001 |
| `ADMIN_USER_BACKEND_PORT`      | reserved admin-user API| 31004 |
| `ADMIN_USER_FRONTEND_PORT`     | reserved admin-user UI | 41004 |

uat 常用網址：

```
Swagger hub        http://localhost:39999/api/docs
Login frontend     http://localhost:49999
Login backend      http://localhost:39999
OS frontend        http://localhost:40000
Tenant management  http://localhost:41002
Tenant mgmt docs   http://localhost:31001/api/docs
System monitor     http://localhost:41003
System monitor docs http://localhost:31003/api/docs
pgAdmin            http://localhost:5050
```

---

# 15. Redis Session

本系統使用 Redis session。

Redis container：

```
os_auth_redis
```

驗證 Redis：

```
docker exec -it os_auth_redis redis-cli
```

登入後：

```
AUTH <password>
MONITOR
```

若看到：

```
SADD pms:auth:user-sessions
EXPIRE
```

代表 session 已存入 Redis。

---

# 16. Service 部署

CI/CD deploy flow：

```
git push OS
      ↓
CI build
      ↓
docker build
      ↓
docker push
      ↓
deploy VM
```

---

# 17. 驗證服務

```
docker ps
```

範例：

```
os_auth_login_service_backend
os_auth_login_service_frontend
os_auth_os_frontend_app
os_auth_redis
os_auth_central_db
```

---

# 18. 開發工具

常用工具：

```
pgAdmin
Redis
Docker
Prisma
Node.js
```

---

# 19. Architecture 概念

平台架構：

```
OS Platform
│
├── Apps
│     ├ login-service
│     └ os-frontend
│
├── Services
│     ├ tenant-management
│     └ system-monitor
│
├── Packages
│     └ prisma
│
└── Infrastructure
      └ docker
```

---

# 20. Verify Auth Flow

驗證 auth：

```
tools/verify-auth-flow.sh
```

---

# 21. 開發注意事項

1. 不可直接修改 production schema
2. migration 必須 code review
3. services 必須獨立 Dockerfile
4. 不可 hardcode credentials
5. Redis 必須啟用

---
