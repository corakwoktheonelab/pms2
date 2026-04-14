# Tenant Management Microservice

## Overview

This is a dedicated microservice for managing tenant users and company-specific operations. It supports multiple tenants (companies) through a multi-tenant architecture where each company has its own database.

## Features

- ✅ **Multi-tenant Support**: Separate databases for each company (ONE, GDC)
- ✅ **User CRUD Operations**: Create, read, update, delete users by company
- ✅ **Role & Permission Management**: Pre-configured roles and permissions per company
- ✅ **Department Management**: Organize users by departments
- ✅ **Audit Logging**: Track user actions
- ✅ **Secure API**: Company code header validation

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│         Tenant Management Frontend                       │
│              (Next.js - Port 41001)                      │
└────────────────────┬────────────────────────────────────┘
                     │ (HTTP)
                     │
┌────────────────────▼────────────────────────────────────┐
│         Tenant Management Backend                        │
│              (NestJS - Port 31001)                       │
└─────┬──────────────┬──────────────┬───────────────────┘
      │              │              │
  ┌───▼──┐       ┌───▼──┐     ┌────▼────┐
  │Prisma│       │Users │     │ Tenant  │
  │Module│       │Module│     │ Module  │
  └───┬──┘       └──────┘     └────┬────┘
      │                            │
  ┌───┴──────────────────────────┬─┴────────┐
  │      Multi-Tenant Router      │          │
  └───┬────────────────────────┬──┴────┬──────┘
      │                        │       │
 ┌────▼──────┐          ┌─────▼──┐ ┌─▼──────┐
 │ Tenant A  │          │Tenant B│ │Tenant C│
 │(Company   │          │(Company│ │(Future)│
 │   ONE)    │          │  GDC)  │ │        │
 └───────────┘          └────────┘ └────────┘
```

## Database Schema

### Core Tables (in both tenant DBs)

- **tenant_user**: Link to central authentication user
- **personal**: Employee/user details
- **department**: Organization structure
- **personal_department**: User-to-department mapping
- **role**: Role definitions (Admin, Manager, Employee, etc.)
- **user_role**: User-to-role mapping
- **permission**: Fine-grained permissions
- **role_permission**: Role-to-permission mapping
- **tenant_settings**: Company-specific configurations
- **tenant_audit_logs**: Audit trail

## API Endpoints

### Users API

```bash
# Get all users (requires x-company-code header)
GET /api/users
Headers: x-company-code: ONE

# Get specific user
GET /api/users/:id
Headers: x-company-code: ONE

# Create user
POST /api/users
Headers: x-company-code: ONE
Body: {
  "centralUserId": "user123",
  "firstName": "John",
  "lastName": "Doe",
  "displayName": "John Doe",
  "role": "employee",
  "departmentId": "dept123"
}

# Update user
PUT /api/users/:id
Headers: x-company-code: ONE
Body: {
  "firstName": "Jane",
  "status": "active"
}

# Delete user
DELETE /api/users/:id
Headers: x-company-code: ONE
```

### Tenant API

```bash
# Get tenant settings
GET /api/tenant/settings
Headers: x-company-code: ONE

# Get departments
GET /api/tenant/departments
Headers: x-company-code: ONE

# Get roles
GET /api/tenant/roles
Headers: x-company-code: ONE
```

## Setup & Deployment

### Development

```bash
# From root oss directory
cd tenant-management-backend
npm install
npm run start:dev

# In another terminal
cd tenant-management-frontend
npm install
npm run dev
```

Access:
- Frontend: http://localhost:41001
- Backend: http://localhost:31001

### Docker Deployment

```bash
cd /home/theone/apps/oss

# Option 1: Standalone (with its own databases)
docker compose -f tenant-management-docker-compose.yml up -d --build

# Option 2: Integrated with main services (uses shared tenant databases)
docker compose -f login-service-backend/docker-compose.yml up -d --build
```

Then add the tenant microservices in a separate compose file:
```bash
docker compose -f tenant-management-integration-compose.yml up -d --build
```

## Company Configurations

### Company ONE
- **Database**: tenant_a_db
- **Host**: postgres_tenant_a:5432
- **Departments**: Head Office, IT, HR, Sales
- **Roles**: Administrator, Manager, Employee
- **Max Users**: 100

### Company GDC
- **Database**: tenant_b_db
- **Host**: postgres_tenant_b:5432
- **Departments**: Head Office, Laboratory, QA, Admin, Production
- **Roles**: Administrator, Manager, Employee, Analyst
- **Max Users**: 150
- **Additional Permissions**: Report viewing (LIMS)

## Environment Variables

**Backend (.env)**
```
NODE_ENV=production
PORT=31001
POSTGRES_TENANT_A_URL=postgresql://postgres:postgres@postgres_tenant_a:5432/tenant_a_db
POSTGRES_TENANT_B_URL=postgresql://postgres:postgres@postgres_tenant_b:5432/tenant_b_db
```

**Frontend (.env.local)**
```
PORT=41001
NODE_ENV=production
NEXT_PUBLIC_BACKEND_URL=http://10.14.1.22:31001
```

## Testing

### Test User Creation (curl)

```bash
# Create user in company ONE
curl -X POST http://localhost:31001/api/users \
  -H "Content-Type: application/json" \
  -H "x-company-code: ONE" \
  -d '{
    "centralUserId": "central_user_123",
    "firstName": "Test",
    "lastName": "User",
    "displayName": "Test User",
    "role": "employee"
  }'

# Get all users from company ONE
curl http://localhost:31001/api/users \
  -H "x-company-code: ONE"

# Get all users from company GDC
curl http://localhost:31001/api/users \
  -H "x-company-code: GDC"
```

## Integration with Central Authentication

When users log in through the central login service (`/api/auth/login`), they receive a token that includes their `centralUserId`. The tenant management microservice uses this `centralUserId` to:

1. Create an entry in the tenant database
2. Link the user to company-specific data
3. Enforce role-based access control

## Future Enhancements

- [ ] WebSocket support for real-time updates
- [ ] Advanced filtering and search
- [ ] Bulk user import/export
- [ ] Custom permission definitions per company
- [ ] Advanced reporting and analytics
- [ ] SSO integration with main platform
- [ ] Tenant-specific API keys
- [ ] Rate limiting per company

## Troubleshooting

### Connection Issues
```bash
# Check if databases are running
docker ps | grep tenant

# Check backend logs
docker logs tenant-management-backend

# Test database connectivity
docker exec -it postgres_tenant_a psql -U postgres -d tenant_a_db -c "SELECT COUNT(*) FROM tenant_user;"
```

### Missing Headers
Ensure all API requests include the `x-company-code` header. This is required for multi-tenancy.

## Support

For issues or questions, check the logs:
```bash
docker compose logs -f tenant-management-backend
docker compose logs -f tenant-management-frontend
```
