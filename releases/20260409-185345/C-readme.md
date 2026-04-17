
# CI/CD Architecture

本專案採用 **Gitea Actions + Docker + VM Deployment** 的 CI/CD 架構。

整體流程如下：

```text
Git Push
   ↓
Gitea Actions
   ↓
Docker Build
   ↓
Docker Image Registry
   ↓
VM Deploy
   ↓
Database Migration
```

---

# CI/CD 流程說明

## 1 Git Push

開發者將程式碼 push 至 repository：

```bash
git push origin dev
```

或

```bash
git push origin feature/system-monitor
```

---

## 2 Gitea Actions

Gitea Actions 會偵測 branch push 並啟動 CI pipeline。

CI 任務包括：

* install dependencies
* build application
* run lint / test
* build Docker image

CI workflow 檔案位置：

```text
.gitea/workflows/
```

例如：

```text
.gitea/workflows/build.yml
```

---

# 範例 Gitea Action Workflow

```yaml
name: Build and Deploy

on:
  push:
    branches:
      - dev
      - staging
      - uat
      - main

jobs:
  build:
    runs-on: ubuntu-latest

    steps:

      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install Dependencies
        run: pnpm install

      - name: Build
        run: pnpm run build

      - name: Build Docker Image
        run: |
          docker build -t os-platform:${{ github.sha }} .

      - name: Push Docker Image
        run: |
          docker tag os-platform:${{ github.sha }} registry.local/os-platform:${{ github.sha }}
          docker push registry.local/os-platform:${{ github.sha }}
```

---

# 3 Docker Build

CI pipeline 會建立 Docker image。

```bash
docker build -t os-platform:latest .
```

Dockerfile 位置：

```text
apps/
services/
```

每個 service 必須有自己的 Dockerfile。

範例：

```text
services/system-monitor-service/Dockerfile
```

---

# 4 Docker Image Registry

Docker image 會 push 至 internal registry。

例如：

```text
registry.local/os-platform
```

image tag：

```text
os-platform:dev
os-platform:staging
os-platform:uat
os-platform:prod
```

---

# 5 VM Deploy

VM server 會 pull 最新 image。

```bash
docker pull registry.local/os-platform:dev
```

然後重新啟動 container：

```bash
docker compose up -d
```

---

# 6 Database Migration

部署完成後執行 Prisma migration。

```bash
npx prisma migrate deploy
```

Migration schema：

```text
packages/prisma/central.schema.prisma
packages/prisma/tenant.schema.prisma
```

---

# CI/CD 與 Branch 對應

| Branch  | Environment | Deploy        |
| ------- | ----------- | ------------- |
| dev     | Development | Dev VM        |
| staging | Staging     | Staging VM    |
| uat     | UAT         | UAT VM        |
| main    | Production  | Production VM |

---

# CI/CD Pipeline

完整流程：

```text
Developer Push Code
        ↓
Gitea Actions Trigger
        ↓
Build Application
        ↓
Docker Image Build
        ↓
Push Image to Registry
        ↓
VM Pull Image
        ↓
Docker Compose Restart
        ↓
Run Prisma Migration
```

---

# Deployment Verification

部署完成後可使用：

```bash
docker ps
```

查看服務：

```text
login-service-backend
login-service-frontend
os-frontend-app
system-monitor-service
tenant-management-service
redis
central_db
tenant_db
```

---

# CI/CD Security 建議

建議：

1. main branch 不可直接 push
2. migration 必須 PR review
3. production deploy 必須 approval
4. secrets 存於 Gitea Secrets

---

# Gitea Actions Secrets

建議設定：

```text
DOCKER_REGISTRY
DOCKER_USERNAME
DOCKER_PASSWORD
SSH_DEPLOY_KEY
```

---

# Architecture Diagram

```text
Developer
   ↓
Git Push
   ↓
Gitea Repository
   ↓
Gitea Actions
   ↓
Docker Build
   ↓
Docker Registry
   ↓
VM Server
   ↓
Docker Compose
   ↓
PostgreSQL + Redis
```


