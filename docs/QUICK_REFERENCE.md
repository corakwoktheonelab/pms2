# Quick Reference: Authentication System

## Port Mapping
```
Frontend (Next.js):      http://localhost:3100
Backend (NestJS):        http://localhost:5002
OS Frontend (Static):    http://localhost:40000

Databases:
  central_db:  localhost:5443
  tenant_00001_db: localhost:5444
  tenant_00002_db: localhost:5445
  tenant_00003_db: localhost:5446
```

## Start All Services

### Option 1: Terminal Sessions (Recommended for Development)
```bash
# Terminal 1: Start databases
cd /Users/corakwok/src/OS/docker
docker-compose up -d

# Terminal 2: Start backend
cd /Users/corakwok/src/OS/login-service-backend
pnpm run start:dev

# Terminal 3: Start frontend
cd /Users/corakwok/src/OS/login-service-frontend
pnpm run dev

# Terminal 4: Start OS Frontend
cd /Users/corakwok/src/OS/os-frontend-app
./dev.sh
# Or: python3 -m http.server 40000
```

### Option 2: Docker Compose Only
```bash
cd /Users/corakwok/src/OS/docker
docker-compose up
# Includes: databases, backend, frontend, pgadmin
```

## Key Files

### Configuration
- Backend .env: `/Users/corakwok/src/OS/login-service-backend/.env`
- Frontend .env: `/Users/corakwok/src/OS/login-service-frontend/.env.local`
- Services config: `/Users/corakwok/src/OS/login-service-frontend/public/config/services-config.js`
- Docker: `/Users/corakwok/src/OS/docker/docker-compose.yml`

### Authentication Logic
- Login form: `/Users/corakwok/src/OS/login-service-frontend/components/auth/login-form.tsx`
- Backend auth: `/Users/corakwok/src/OS/login-service-backend/src/central/auth/`
- OS Frontend gate: `/Users/corakwok/src/OS/os-frontend-app/index.html` (lines 50-170)

### APIs
- Login: `POST /api/auth/login` (backend: 5002)
- Login History: `GET /api/services/login-history` (backend: 5002)
- MFA: `POST /api/auth/mfa` (backend: 5002)

## Login Test Credentials

Check database for test accounts:
```bash
# Connect to central DB
psql -h localhost -p 5443 -U postgres -d central_db

# Query login table
SELECT email, role FROM login LIMIT 10;
```

Common test account:
- **Email:** admin@ectest.com
- **Organization:** ECTEST
- **Password:** (check backend test fixtures)

## Authentication JWT Token Structure

```json
Header: {
  "alg": "HS256",
  "typ": "JWT"
}

Payload: {
  "id": "user-123",
  "email": "admin@example.com",
  "role": "central_admin",
  "companyCode": "ECTEST",
  "iat": 1704099600,
  "exp": 1704145200  // 8 hours = 45600 seconds
}

Signature: HMAC-SHA256(header + payload, JWT_SECRET)
```

## Common Tasks

### Check Service Status
```bash
# Check ports
lsof -i :3100 && echo "Frontend running"
lsof -i :5002 && echo "Backend running"
lsof -i :40000 && echo "OS Frontend running"

# Or use verification script
/Users/corakwok/src/OS/verify-auth-flow.sh
```

### View Database
```bash
# pgAdmin interface
http://localhost:5050
# Default: admin@admin.com / admin

# Or use psql
psql -h localhost -p 5443 -U postgres -d central_db
```

### Debug Token
```javascript
// In browser console:
// Check if token exists
localStorage.getItem('authToken')

// Decode token
const token = localStorage.getItem('authToken');
const payload = JSON.parse(atob(token.split('.')[1]));
console.log(payload);

// Check expiry
const now = Math.floor(Date.now() / 1000);
console.log('Expires in', payload.exp - now, 'seconds');
```

### Kill Port (if stuck)
```bash
# Kill process on port
lsof -i :3100 -t | xargs kill -9
lsof -i :5002 -t | xargs kill -9
lsof -i :40000 -t | xargs kill -9
```

### Clear All Services
```bash
# Stop Docker
cd /Users/corakwok/src/OS/docker
docker-compose down

# Kill node processes
pkill -f "pnpm run dev\|pnpm run start"

# Kill Python server
pkill -f "http.server 40000"
```

## Environment Variables Explained

### Backend (.env)
```env
PORT=5002                          # Backend server port
CORS_ORIGINS=http://localhost:3100 # Allowed frontend URL
JWT_SECRET=...                     # Secret key for signing tokens
JWT_EXPIRES_IN=8h                  # Token validity period
CENTRAL_DATABASE_URL=...           # Central DB for authentication
TENANT_DATABASE_URL=...            # Default tenant DB for CLI/manual tools
```

### Frontend (.env.local)
```env
PORT=3100                              # Frontend dev server port
BACKEND_URL=http://localhost:5002      # Backend URL (server-side)
NEXT_PUBLIC_BACKEND_URL=http://localhost:5002  # Backend URL (client-side)
```

## Common Issues & Fixes

### Issue: "Port already in use"
```bash
# Find what's using the port
lsof -i :PORT_NUMBER

# Kill the process
kill -9 PID_NUMBER
```

### Issue: "Database connection refused"
1. Check databases are running: `docker ps`
2. Check .env database URLs match docker-compose ports
3. Restart docker: `docker-compose restart`

### Issue: CORS error
1. Check backend .env has correct CORS_ORIGINS
2. Restart backend: kill and restart pnpm run start:dev
3. Try: `curl -H "Origin: http://localhost:3100" http://localhost:5002/health`

### Issue: Token not being passed to OS-frontend
1. Check services-config.js has os-frontend service
2. Verify kind is "external-with-auth"
3. Check getServiceUrl function is defined
4. Test in browser console: `window.getServiceUrl('os-frontend', 'token123', 'user@example.com', 'ECTEST')`

## Monitoring

### View Live Logs
```bash
# Backend
tail -f /tmp/backend.log

# Frontend  
tail -f /tmp/frontend.log

# Docker logs
docker-compose logs -f login-service-backend
docker-compose logs -f central_db
```

### Performance Check
```bash
# Check memory usage
ps aux | grep -E "node|python" | grep -v grep

# Check CPU
top -b -n 1 | grep -E "node|python"
```

## Documentation

- **Full Auth Flow:** [AUTH_FLOW.md](AUTH_FLOW.md)
- **Setup Complete:** [SETUP_COMPLETE.md](SETUP_COMPLETE.md)
- **Verify Script:** [verify-auth-flow.sh](verify-auth-flow.sh)

---

**Last Updated:** February 11, 2026
**System Status:** ✅ All services running and authenticated
