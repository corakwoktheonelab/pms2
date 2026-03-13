# OS Monorepo – Git Subtree 開發指南

## 概述

**OS repository** 是 LIMS-PMS 2.0 平台的 **核心 Monorepo（單一程式碼庫）**。

此 repository 包含多個服務與應用程式，例如：

```
OS
 ├─ apps
 │   ├─ login-service-backend
 │   ├─ login-service-frontend
 │   └─ os-frontend-app
 ├─ packages
 ├─ prisma
 └─ docker
```

部分應用程式原本可能來自 **獨立 repository**。

為了將它們整合進 OS monorepo 並保留原始 Git 歷史紀錄，本專案使用 **Git Subtree**。

Git Subtree 的優點：

* 支援 Monorepo 開發模式
* 仍可與原始 repository 同步
* CI/CD 流程更簡單
* 不需要使用複雜的 Git Submodule

---

# 何時使用 Git Subtree

在以下情況使用 **git subtree**：

* 某個應用程式已存在於 **獨立 repository**
* 需要將其整合進 **OS monorepo**
* 仍希望未來可以 **與原 repository 同步**

以下情況 **不要使用 subtree**：

* 新建立的服務直接在 OS repository 開發

---

# 新增一個 Subtree Repository

範例：將一個新服務加入 `apps/new-service`

### Step 1 — 確認目標資料夾不存在

```
rm -rf apps/new-service
```

在新增 subtree 前，目標資料夾 **必須不存在**。

---

### Step 2 — 加入 Subtree

```
git subtree add \
  --prefix=apps/new-service \
  http://10.14.1.14:3003/THEONE/new-service.git \
  main \
  --squash
```

參數說明：

| 參數         | 說明                     |
| ---------- | ---------------------- |
| `--prefix` | 指定 OS repo 中的目標資料夾     |
| `main`     | 外部 repository 的 branch |
| `--squash` | 將歷史紀錄壓縮為一個 commit      |

完成後：

```
apps/new-service
```

資料夾會包含完整原始碼。

---

# 從外部 Repository 更新 Subtree

如果原 repository 有新的 commit：

```
git subtree pull \
  --prefix=apps/new-service \
  http://10.14.1.14:3003/THEONE/new-service.git \
  main \
  --squash
```

然後推送到 OS repository：

```
git push origin dev
```

---

# 將修改同步回原 Repository

如果在 OS monorepo 修改了 subtree 的程式碼，需要同步回原 repository：

```
git subtree push \
  --prefix=apps/new-service \
  http://10.14.1.14:3003/THEONE/new-service.git \
  main
```

---

# 一般開發流程

大部分開發者 **不需要使用 subtree 指令**。

日常開發只需要：

```
git add .
git commit -m "update service"
git push origin dev
```

Subtree 資料夾在 monorepo 中 **與一般程式碼沒有差別**。

---

# Dev Server 部署流程

在開發伺服器上：

```
cd /home/theone/src/OS

git pull origin dev

docker compose up -d
```

Dev server **不需要使用任何 subtree 指令**。

---

# Repository 開發規範

### 資料夾命名規則

```
apps/
  service-name-backend
  service-name-frontend
```

例如：

```
apps/login-service-backend
apps/login-service-frontend
apps/os-frontend-app
```

---

### 禁止使用 Git Submodule

本 repository **禁止使用 Git Submodule**，原因包括：

* 開發流程過於複雜
* CI/CD 容易出錯
* 經常出現同步問題

本專案只允許使用：

```
git subtree
```

或直接將程式碼加入 monorepo。

---

# Repository 架構理念

OS repository 採用 **平台型 Monorepo 架構**。

優點包括：

* 統一 dependency 管理
* Docker build 流程更簡單
* CI/CD pipeline 更一致
* 跨服務開發更容易

---

# 維護單位

Repository Owner：

```
THEONE / ECTest
LIMS-PMS 2.0 Platform
```

---

# 建議加入的重要提醒

建議在 README 最上方加入：

```
Important: This repository uses Git Subtree instead of Git Submodule.
```

可避免開發者誤使用 submodule。

---


* Docker Compose 架構
* Prisma schema 管理方式
* Microservices 模組設計
* CI/CD Pipeline 說明
* 新開發者環境建置指南

這樣會變成一份 **接近 CTO / Architect 等級的 repo documentation**，對團隊 onboarding 非常有幫助。
