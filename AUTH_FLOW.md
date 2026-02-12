# Authentication Flow: Login Service → OS Frontend

## Overview

This document explains how users are authenticated and given access to the OS-frontend-app after successful login through the login-service-frontend and login-service-backend.

## Architecture

```
┌─────────────────┐
│  User Browser   │
└────────┬────────┘
         │
         ├────────────────────────────────────────────┐
         │                                            │
         ▼                                            ▼
┌──────────────────────────┐              ┌──────────────────────────┐
│  login-service-frontend  │              │  login-service-backend   │
│  (port 3100)             │◄────────────►│  (port 5002)             │
│  - Next.js UI            │  HTTP/REST   │  - NestJS API            │
│  - CAPTCHA               │ (CORS 3100)  │  - JWT generation        │
│  - Login form            │              │  - DB validation         │
└──────────────┬───────────┘              └──────────────────────────┘
               │
               │ SUCCESS: Store authToken + redirect
               │ to /dashboard
               │
               ▼
        ┌─────────────────┐
        │   Dashboard     │
        │   (port 3100)   │
        └────────┬────────┘
                 │
                 │ User clicks "OS Frontend" service
                 │ Pass token in URL params
                 │
                 ▼
        ┌──────────────────────────────┐
        │  OS Frontend App             │
        │  (port 40000 - static)       │
        │  - Validates token           │
        │  - Checks JWT expiry         │
        │  - Grants access or redirects│
        └──────────────────────────────┘
```

## Step-by-Step Flow

### 1. **User Login (login-service-frontend + login-service-backend)**

#### Frontend (port 3100):
- User enters credentials + CAPTCHA in login form
- Frontend calls `/api/auth/login` (proxy to backend)
- User sees:
  - MFA form (if required)
  - Dashboard (if successful)
  - Error message (if failed)

#### Backend (port 5002):
- Receives login request from frontend
- Validates credentials against Postgres database:
  - `central_db` (port 5442) - central authentication
  - `tenant_a_db` (port 5443) - tenant data
  - `tenant_b_db` (port 5444) - tenant data
  - `tenant_c_db` (port 5446) - tenant data
- Generates JWT token with:
  - User ID
  - Email
  - Role (central_admin, tenant_admin, tenant_user)
  - Company Code
  - Expiry (8 hours)
  - Signature (secret key)
- Returns token + user metadata

**Success Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-123",
    "email": "admin@example.com",
    "role": "central_admin",
    "displayName": "Admin User"
  }
}
```

### 2. **Token Storage (login-service-frontend)**

After successful login:
```typescript
// store/auth.ts or components/auth/login-form.tsx
localStorage.setItem('authToken', data.token);
localStorage.setItem('userInfo', JSON.stringify(data.user));
router.push('/dashboard');
```

Token is stored in browser's `localStorage` for later use.

### 3. **Service Discovery & Launch (Dashboard)**

Dashboard loads services from `public/config/services-config.js`:

```javascript
window.ServicesConfig = [
  // ... other services ...
  {
    id: "os-frontend",
    nameEn: "OS Frontend",
    entry: "http://localhost:40000",
    kind: "external-with-auth",  // ← Special handling
    roles: ["central_admin", "tenant_admin", "tenant_user"]
  }
];
```

When user clicks "OS Frontend" service in dashboard:

```typescript
// app/dashboard/page.tsx
const openService = (service: Service) => {
  if (service.kind === 'external-with-auth') {
    const serviceUrl = window.getServiceUrl(
      service.id,
      localStorage.getItem('authToken'),      // ← JWT token
      localStorage.getItem('authEmail'),      // ← User email
      user?.companyCode                       // ← Company code
    );
    window.open(serviceUrl, '_blank');  // Opens in new tab with params
  }
};
```

### 4. **OS Frontend App Access (port 40000)**

Browser navigates to OS Frontend with auth token in URL:

```
http://localhost:40000/?token=eyJhbGc...&email=admin@example.com&companyCode=TENANT-001
```

#### Frontend Auth Gate (index.html - lines 50-170):

a) **Extract token from URL:**
```javascript
const tokenFromUrl = getQueryParam('token');
const emailFromUrl = getQueryParam('email');
if (tokenFromUrl) {
  localStorage.setItem('authToken', tokenFromUrl);
}
```

b) **Validate token presence:**
```javascript
const token = localStorage.getItem('authToken');
if (!token) {
  // No token → redirect to login
  window.location.href = LOGIN_URL;  // http://localhost:3100/auth/login
  return;
}
```

c) **Decode & validate JWT:**
```javascript
// Parse JWT payload
const parts = token.split('.');
const payload = JSON.parse(atob(parts[1]));
const now = Math.floor(Date.now() / 1000);

// Check expiry
if (payload.exp && payload.exp < now) {
  // Token expired → redirect to login
  localStorage.removeItem('authToken');
  window.location.href = LOGIN_URL;
  return;
}

// Token valid → display user info
el.innerText = 'Welcome: ' + (payload.email || 'user');
```

d) **Clean URL (remove token params):**
```javascript
const cleanUrl = window.location.origin + window.location.pathname;
window.history.replaceState({}, document.title, cleanUrl);
```

### 5. **Logout Flow**

User clicks "Logout" in OS Frontend:
```javascript
function doLogout() {
  localStorage.removeItem('authToken');
  localStorage.removeItem('authEmail');
  window.location.href = LOGIN_URL;  // Redirect to login-service
}
```

---

## Security Considerations

✅ **What's Protected:**
- JWT tokens are verified on the backend
- Tokens include expiry times (8 hours default)
- Tokens are signed with a secret key
- OS-frontend-app validates token presence and expiry

⚠️ **What to Consider:**
- **HTTPS in Production**: Tokens in URL may be visible in browser history
  - Solution: Use `sessionStorage` or secure HTTP-only cookies
  - Alternative: Pass token via POST redirect instead of URL params
  
- **CORS**: Backend must allow requests from port 3100
  - Currently configured: `CORS_ORIGINS=http://localhost:3100`
  - Update in [login-service-backend/.env](backend/.env) for production URLs

- **Token Refresh**: Current implementation uses static 8-hour tokens
  - Consider implementing refresh token mechanism
  - Add `/api/auth/refresh` endpoint in backend

## Configuration Files

### Backend Environment ([login-service-backend/.env](login-service-backend/.env))
```env
PORT=5002
CORS_ORIGINS=http://localhost:3100
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=8h
CENTRAL_DATABASE_URL=postgres://postgres:postgres@localhost:5442/central_db
TENANT_A_DATABASE_URL=postgres://postgres:postgres@localhost:5443/tenant_a_db
TENANT_B_DATABASE_URL=postgres://postgres:postgres@localhost:5444/tenant_b_db
TENANT_C_DATABASE_URL=postgres://postgres:postgres@localhost:5446/tenant_c_db
```

### Frontend Environment ([login-service-frontend/.env.local](login-service-frontend/.env.local))
```env
PORT=3100
BACKEND_URL=http://localhost:5002
NEXT_PUBLIC_BACKEND_URL=http://localhost:5002
```

### Services Config ([login-service-frontend/public/config/services-config.js](login-service-frontend/public/config/services-config.js))
```javascript
// Helper to build service URLs with auth
window.getServiceUrl = function(serviceId, token, userEmail, companyCode) {
  const service = window.ServicesConfig.find(s => s.id === serviceId);
  if (service.kind === 'external-with-auth') {
    const params = new URLSearchParams();
    if (token) params.append('token', token);
    if (userEmail) params.append('email', userEmail);
    if (companyCode) params.append('companyCode', companyCode);
    return service.entry + '?' + params.toString();
  }
  return service.entry;
};
```

## Testing

### 1. **Test Login Flow**
```bash
# Start backend & frontend
cd /Users/corakwok/src/OS/login-service-backend && npm run start:dev
cd /Users/corakwok/src/OS/login-service-frontend && npm run dev

# Open browser
http://localhost:3100

# Login with test credentials:
# Organization: ECTEST
# Account: admin@ectest.com
# Password: (check DB or backend fixtures)
# CAPTCHA: (enter displayed value)
```

### 2. **Test Service Launch**
- After login, go to Dashboard
- Click "OS Frontend" service
- Verify browser opens with token in URL
- Verify token is stored in localStorage
- Verify URL is cleaned (token removed from history)

### 3. **Test Token Expiry**
- Manually set an expired token in localStorage:
  ```javascript
  localStorage.setItem('authToken', 'expired_token_with_past_exp');
  ```
- Navigate to `http://localhost:40000`
- Should redirect to login page

### 4. **Test Role-Based Access**
- Test with different user roles (central_admin, tenant_admin, tenant_user)
- Verify only authorized services appear in dashboard
- Test that unauthorized users cannot access restricted services

## Database Schema (for reference)

### Central DB (port 5442)
```sql
-- Login table (for authentication)
CREATE TABLE login (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  company_code VARCHAR(50),
  role VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Login history tracking
CREATE TABLE central_login_history (
  id UUID PRIMARY KEY,
  login_id UUID REFERENCES login(id),
  login_at TIMESTAMP,
  login_success BOOLEAN,
  failure_reason VARCHAR(255),
  ip_address VARCHAR(45),
  user_agent TEXT
);
```

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "Not authenticated" on OS-frontend | No token in localStorage | Login again via port 3100 |
| "Session expired" on OS-frontend | JWT token exp passed | Login again to get fresh token |
| CORS error when calling backend | CORS_ORIGINS not set correctly | Update [.env](backend/.env): `CORS_ORIGINS=http://localhost:3100` |
| Token not passed to OS-frontend | Service kind not set to `external-with-auth` | Verify [services-config.js](login-service-frontend/public/config/services-config.js) |
| OS Frontend shows "undefined" fields | User data not mapped correctly | Check [login-history.service.ts](backend/src/central/core/login-history/services/login-history.service.ts) field mapping |

---

## Next Steps

1. ✅ Ensure all services have correct CORS settings
2. ✅ Test token passing with different browsers
3. ⚠️ Consider HTTPS setup for production (remove token from URL)
4. ⚠️ Implement token refresh mechanism
5. ⚠️ Add rate limiting on `/api/auth/login` endpoint
6. ⚠️ Use secure HTTP-only cookies instead of localStorage in production
