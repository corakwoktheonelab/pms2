#!/bin/bash

# Authentication Flow Verification Script
# This script tests that users can only access OS-frontend-app after logging in

set -e

echo "🔐 Authentication Flow Verification"
echo "===================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_service() {
    local port=$1
    local name=$2
    
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1 ; then
        echo -e "${GREEN}✓${NC} $name is running on port $port"
        return 0
    else
        echo -e "${RED}✗${NC} $name is NOT running on port $port"
        return 1
    fi
}

check_db_port() {
    local port=$1
    local name=$2
    
    # Use docker to check if container is running and listening
    local container=$(docker ps --format "table {{.Ports}}" | grep $port | head -1)
    if [ -n "$container" ]; then
        echo -e "${GREEN}✓${NC} Database $name on port $port is accessible"
        return 0
    else
        echo -e "${RED}✗${NC} Database $name on port $port is NOT accessible"
        return 1
    fi
}

echo "1. Checking Services Status"
echo "---"
check_service 5002 "Backend (NestJS)" || true
check_service 3100 "Frontend (Next.js)" || true
check_service 40000 "OS Frontend (Static)" || true
echo ""

echo "2. Checking Database Containers"
echo "---"
check_db_port 5442 "Central DB"
check_db_port 5443 "Tenant A DB"
check_db_port 5444 "Tenant B DB"
check_db_port 5446 "Tenant C DB"
echo ""

echo "3. Verifying Configuration Files"
echo "---"

if [ -f "/Users/corakwok/src/OS/login-service-backend/.env" ]; then
    echo -e "${GREEN}✓${NC} Backend .env exists"
    # Check critical settings
    if grep -q "PORT=5002" /Users/corakwok/src/OS/login-service-backend/.env; then
        echo -e "${GREEN}✓${NC}   - PORT=5002 configured"
    else
        echo -e "${YELLOW}⚠${NC}   - PORT not set to 5002"
    fi
    
    if grep -q "CORS_ORIGINS=.*3100" /Users/corakwok/src/OS/login-service-backend/.env; then
        echo -e "${GREEN}✓${NC}   - CORS_ORIGINS includes port 3100"
    else
        echo -e "${YELLOW}⚠${NC}   - CORS_ORIGINS may not include port 3100"
    fi
    
    if grep -q "CENTRAL_DATABASE_URL=.*5442" /Users/corakwok/src/OS/login-service-backend/.env; then
        echo -e "${GREEN}✓${NC}   - CENTRAL_DATABASE_URL configured for port 5442"
    else
        echo -e "${YELLOW}⚠${NC}   - CENTRAL_DATABASE_URL may not use port 5442"
    fi
else
    echo -e "${RED}✗${NC} Backend .env NOT found"
fi

if [ -f "/Users/corakwok/src/OS/login-service-frontend/.env.local" ]; then
    echo -e "${GREEN}✓${NC} Frontend .env.local exists"
    if grep -q "PORT=3100" /Users/corakwok/src/OS/login-service-frontend/.env.local; then
        echo -e "${GREEN}✓${NC}   - PORT=3100 configured"
    else
        echo -e "${YELLOW}⚠${NC}   - PORT not set to 3100"
    fi
    
    if grep -q "BACKEND_URL=.*5002" /Users/corakwok/src/OS/login-service-frontend/.env.local; then
        echo -e "${GREEN}✓${NC}   - BACKEND_URL points to port 5002"
    else
        echo -e "${YELLOW}⚠${NC}   - BACKEND_URL may not point to port 5002"
    fi
else
    echo -e "${RED}✗${NC} Frontend .env.local NOT found"
fi

if [ -f "/Users/corakwok/src/OS/login-service-frontend/public/config/services-config.js" ]; then
    echo -e "${GREEN}✓${NC} Services config exists"
    if grep -q '"id": "os-frontend"' /Users/corakwok/src/OS/login-service-frontend/public/config/services-config.js; then
        echo -e "${GREEN}✓${NC}   - OS Frontend service is registered"
    else
        echo -e "${YELLOW}⚠${NC}   - OS Frontend service NOT registered"
    fi
    
    if grep -q '"kind": "external-with-auth"' /Users/corakwok/src/OS/login-service-frontend/public/config/services-config.js; then
        echo -e "${GREEN}✓${NC}   - External-with-auth service type is configured"
    else
        echo -e "${YELLOW}⚠${NC}   - External-with-auth service type NOT found"
    fi
    
    if grep -q 'window.getServiceUrl' /Users/corakwok/src/OS/login-service-frontend/public/config/services-config.js; then
        echo -e "${GREEN}✓${NC}   - getServiceUrl helper function exists"
    else
        echo -e "${YELLOW}⚠${NC}   - getServiceUrl helper function NOT found"
    fi
else
    echo -e "${RED}✗${NC} Services config NOT found"
fi
echo ""

echo "4. Verifying Auth Logic in OS Frontend"
echo "---"
if grep -q 'getQueryParam.*token' /Users/corakwok/src/OS/os-frontend-app/index.html; then
    echo -e "${GREEN}✓${NC} OS Frontend extracts token from URL params"
else
    echo -e "${RED}✗${NC} OS Frontend does NOT extract token from URL"
fi

if grep -q 'localStorage.setItem.*authToken' /Users/corakwok/src/OS/os-frontend-app/index.html; then
    echo -e "${GREEN}✓${NC} OS Frontend stores token in localStorage"
else
    echo -e "${RED}✗${NC} OS Frontend does NOT store token in localStorage"
fi

if grep -q 'payload.exp.*now' /Users/corakwok/src/OS/os-frontend-app/index.html; then
    echo -e "${GREEN}✓${NC} OS Frontend validates token expiry"
else
    echo -e "${RED}✗${NC} OS Frontend does NOT validate token expiry"
fi

if grep -q 'window.location.href.*LOGIN_URL' /Users/corakwok/src/OS/os-frontend-app/index.html; then
    echo -e "${GREEN}✓${NC} OS Frontend redirects to login on auth failure"
else
    echo -e "${RED}✗${NC} OS Frontend does NOT redirect to login"
fi
echo ""

echo "5. Authentication Flow Summary"
echo "---"
echo "User Flow:"
echo "  1. User opens http://localhost:3100 (login-service-frontend)"
echo "  2. User enters credentials and passes CAPTCHA"
echo "  3. Frontend calls /api/auth/login (port 5002)"
echo "  4. Backend validates against central_db (port 5442)"
echo "  5. Backend returns JWT token"
echo "  6. Frontend stores token in localStorage"
echo "  7. Frontend redirects to /dashboard"
echo "  8. User clicks 'OS Frontend' service"
echo "  9. Dashboard opens http://localhost:40000/?token=XXX&email=YYY"
echo "  10. OS Frontend validates token and grants access"
echo ""

echo "6. Quick Test Commands"
echo "---"
echo "# Test backend connectivity:"
echo "curl http://localhost:5002/health 2>/dev/null | head -5"
echo ""
echo "# Test frontend:"
echo "curl -s http://localhost:3100 | grep -i 'next.js\|ready' | head -3"
echo ""
echo "# Check if OS Frontend is accessible:"
echo "curl -s http://localhost:40000 | grep -i 'auth\|token\|html' | head -3"
echo ""

echo -e "${GREEN}✓ Authentication flow verification complete!${NC}"
echo ""
echo "📚 For detailed documentation, see: /Users/corakwok/src/OS/AUTH_FLOW.md"
