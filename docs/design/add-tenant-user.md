我已經把 **`add-tenant-users.md`** 更新為 **「需要 approval flow」的設計版本**，現在的流程已經符合你剛剛描述的架構：

核心變化包括：

**1️⃣ tenant_admin 不再直接建立 Login**

* `login` table 只會在 **central_admin approval 後才建立**

**2️⃣ tenant_admin 只建立 organisation records**
在 **tenant_00002 DB** 內建立：

* `personal`
* `personal_department`
* `user_role`
* `tenant_user`
* `tenant_user_request`（pending）

**3️⃣ tenant_user 先是 pending user**

```
tenant_user.status = pending
```

還沒有 login account。

**4️⃣ tenant_admin 提交 request**

```
tenant_user_request
status = pending
```

**5️⃣ central_admin approval**

中央系統檢查：

* license
* max_accounts
* email uniqueness

**6️⃣ central DB 才建立 login**

```
login
account_type = tenant_user
```

**7️⃣ tenant DB 更新 mapping**

```
tenant_user.central_user_id = login_id
status = active
```

---

現在整個流程變成：

```
tenant_admin
   │
   │ create user profile
   ▼
tenant DB
 personal
 role
 department
 tenant_user (pending)
   │
   │ submit request
   ▼
central_admin
 approve
   │
   ▼
central DB
 create login
   │
   ▼
tenant DB
 activate tenant_user
```

這個設計其實非常接近 **enterprise IAM + SaaS multi-tenant governance** 的模式。

---

如果你願意，我可以再幫你補兩個 **非常重要但很多系統會漏掉的設計**：

1️⃣ **tenant_user_request table schema**（現在這個表其實很關鍵）
2️⃣ **User creation sequence diagram（架構圖版）**

這兩個會讓這份 spec **直接變成 CTO / architect review level 文件**。
