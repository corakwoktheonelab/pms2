# Tenant Management Microservice - Deployment & Setup Guide

## ✅ Completed Setup

### 1. Tenant Databases Initialized

**Company ONE (tenant_a_db)**
- Tables: 11 core tables created
- Initial Data:
  - 1 Company Setting (maxAccountNo: 100, Timezone: Asia/Hong_Kong)
  - 3 Default Roles: Administrator, Manager, Employee
  - 5 Permissions: user.create, user.read, user.update, user.delete, department.manage
  - 4 Departments: Head Office, IT, HR, Sales

**Company GDC (tenant_b_db)**
- Tables: 11 core tables created
- Initial Data:
  - 1 Company Setting (maxAccountNo: 150, Timezone: Asia/Hong_Kong)
  - 4 Default Roles: Administrator, Manager, Employee, Analyst
  - 6 Permissions: [same as ONE] + report.view (LIMS)
  - 5 Departments: Head Office, Laboratory, QA, Admin, Production

### 2. Database Tables Created

Each tenant database includes:
```
✓ tenant_user          - Central user link
✓ personal             - Employee details
✓ tenant_settings      - Company configuration
✓ department           - Organization structure
✓ personal_department  - User-to-dept mapping
✓ role                 - Role definitions
✓ user_role            - User-to-role mapping
✓ permission           - Permission definitions
✓ role_permission      - Role-to-permission mapping
✓ tenant_audit_logs    - Audit trail
✓ _prisma_migrations   - Migration tracking
```

### 3. Microservices Created

#### Backend (NestJS - Port 31001)
- **Location**: `/home/theone/apps/oss/tenant-management-backend`
- **Modules**:
  - `UsersModule` - CRUD operations for users
  - `TenantModule` - Tenant settings, departments, roles
  - `PrismaModule` - Multi-tenant database connections
- **Features**:
  - Company code header validation
  - Automatic tenant routing based on company code
  - REST API with full user management
  - Support for 2+ tenant databases

#### Frontend (Next.js - Port 41001)
- **Location**: `/home/theone/apps/oss/tenant-management-frontend`
- **Pages**:
  - Dashboard with user list
  - Create/Edit/Delete users
  - Company switcher (ONE / GDC)
  - Departments & Roles display
- **Features**:
  - Switch between companies
  - Real-time API integration
  - Form validation
  - Responsive UI

### 4. Docker Integration

#### Docker Compose Configuration
- Added to: `/home/theone/apps/oss/login-service-backend/docker-compose.yml`
- Services:
  - `tenant-management-backend` (Port 31001)
  - `tenant-management-frontend` (Port 41001)
  - Uses existing: `postgres_tenant_a`, `postgres_tenant_b`
- Health checks included
- Auto-restart enabled

## 🚀 Deployment Instructions

### Option 1: Quick Start (Using existing docker-compose)

```bash
cd /home/theone/apps/oss/login-service-backend

# Build and start all services including tenant management
docker compose up -d --build

# Verify services
docker compose ps
```

Expected services:
```
✓ postgres_central
✓ postgres_tenant_a
✓ postgres_tenant_b
✓ pms-backend (39998)
✓ pms-frontend (49998)
✓ os-frontend (40001)
✓ tenant-management-backend (31001)
✓ tenant-management-frontend (41001)
```

### Option 2: Separate Deployment

```bash
cd /home/theone/apps/oss

# Deploy only tenant management microservices
docker compose -f tenant-management-docker-compose.yml up -d --build

# Verify
docker compose -f tenant-management-docker-compose.yml ps
```

## 📊 File Structure

```
/home/theone/apps/oss/
├── tenant-management-backend/
│   ├── src/
│   │   ├── main.ts                    - Application entry point
│   │   ├── app.module.ts              - Root module
│   │   ├── users/
│   │   │   ├── users.controller.ts    - User endpoints
│   │   │   ├── users.service.ts       - User business logic
│   │   │   ├── users.module.ts        - User module
│   │   │   └── dto/
│   │   │       └── user.dto.ts        - DTOs
│   │   ├── tenant/
│   │   │   ├── tenant.controller.ts   - Tenant endpoints
│   │   │   ├── tenant.service.ts      - Tenant logic
│   │   │   └── tenant.module.ts       - Tenant module
│   │   └── prisma/
│   │       ├── prisma.service.ts      - Multi-tenant client factory
│   │       └── prisma.module.ts       - Prisma module
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
│
├── tenant-management-frontend/
│   ├── pages/
│   │   ├── index.tsx                  - Main dashboard
│   │   ├── _app.tsx                   - App wrapper
│   │   └── _document.tsx              - Document template
│   ├── src/
│   │   ├── lib/
│   │   │   └── api.ts                 - API client
│   │   └── types/
│   │       └── index.ts               - TypeScript types
│   ├── Dockerfile
│   ├── next.config.js
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.local
│
├── docker/
│   └── init/
│       └── tenant/
│           ├── tenant_a/
│           │   └── 01-create-tenant-tables.sql
│           └── tenant_b/
│               └── 01-create-tenant-tables.sql
│
├── login-service-backend/
│   └── docker-compose.yml (UPDATED with tenant services)
│
├── tenant-management-docker-compose.yml
└── TENANT_MANAGEMENT_README.md
```

## 🔌 API Reference

### Users API

**Get all users**
```bash
curl -X GET http://localhost:31001/api/users \
  -H "x-company-code: ONE"
```

**Create user**
```bash
curl -X POST http://localhost:31001/api/users \
  -H "x-company-code: ONE" \
  -H "Content-Type: application/json" \
  -d '{
    "centralUserId": "user123",
    "firstName": "John",
    "lastName": "Doe",
    "displayName": "John Doe",
    "role": "employee",
    "departmentId": "dept_head_one"
  }'
```

**Update user**
```bash
curl -X PUT http://localhost:31001/api/users/personal_123 \
  -H "x-company-code: ONE" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Jane",
    "status": "active"
  }'
```

**Delete user**
```bash
curl -X DELETE http://localhost:31001/api/users/personal_123 \
  -H "x-company-code: ONE"
```

### Tenant API

**Get settings**
```bash
curl -X GET http://localhost:31001/api/tenant/settings \
  -H "x-company-code: ONE"
```

**Get departments**
```bash
curl -X GET http://localhost:31001/api/tenant/departments \
  -H "x-company-code: ONE"
```

**Get roles**
```bash
curl -X GET http://localhost:31001/api/tenant/roles \
  -H "x-company-code: ONE"
```

## 🌐 Web Interface Access

After deployment:

- **Tenant Management Dashboard**: http://10.14.1.22:41001
  - Switch company: ONE ↔ GDC
  - View/Create/Edit/Delete users
  - Manage departments and roles

- **Backend API**: http://10.14.1.22:31001
  - Health check: http://10.14.1.22:31001/health
  - Documentation: See API Reference above

## ⚙️ Configuration

### Backend Environment (.env)
```
NODE_ENV=production
PORT=31001
POSTGRES_TENANT_A_URL=postgresql://postgres:postgres@postgres_tenant_a:5432/tenant_a_db
POSTGRES_TENANT_B_URL=postgresql://postgres:postgres@postgres_tenant_b:5432/tenant_b_db
```

### Frontend Environment (.env.local)
```
PORT=41001
NODE_ENV=production
NEXT_PUBLIC_BACKEND_URL=http://10.14.1.22:31001
```

## 🔐 Security Notes

1. **Company Code Header**: All requests require `x-company-code` header
2. **Data Isolation**: Users from Company ONE cannot access Company GDC data
3. **Soft Deletes**: Users are marked as deleted, not removed
4. **Audit Logging**: All actions logged in tenant_audit_logs table

## 🐛 Troubleshooting

### Check Container Status
```bash
docker ps | grep tenant-management

# View logs
docker logs tenant-management-backend
docker logs tenant-management-frontend
```

### Database Verification
```bash
# Check tenant_a
docker exec -it postgres_tenant_a psql -U postgres -d tenant_a_db \
  -c "SELECT COUNT(*) as count FROM personal;"

# Check tenant_b
docker exec -it postgres_tenant_b psql -U postgres -d tenant_b_db \
  -c "SELECT COUNT(*) as count FROM personal;"
```

### API Health Check
```bash
curl http://localhost:31001/health
```

## 📈 Scaling & Future Development

### Add New Company
1. Create new database in PostgreSQL
2. Run SQL init script
3. Update `PrismaService` in `prisma.service.ts`:
   ```typescript
   const dbUrls: Record<string, string> = {
     ONE: "...",
     GDC: "...",
     NEWCOMPANY: "postgresql://postgres:postgres@new_host:5432/new_db",
   };
   ```

### Extend Permissions
Modify the SQL scripts to add more permissions:
```sql
INSERT INTO permission (...) VALUES (...);
INSERT INTO role_permission (...) VALUES (...);
```

## 📞 Support

For detailed documentation, see: `/home/theone/apps/oss/TENANT_MANAGEMENT_README.md`

---

**Deployment Status**: ✅ Complete
**Database Status**: ✅ Initialized
**API Status**: ✅ Ready
**Frontend Status**: ✅ Ready
**Docker Integration**: ✅ Configured
