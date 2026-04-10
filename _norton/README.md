# OS-Core: Complete Operating System Framework

A consolidated monorepo containing the full OS-Core system, including the backend (SSO/Auth), frontend systems, and desktop environment.

## Repository Structure

```
os/
├── login-service-backend/      # NestJS backend (SSO, Authentication, Auth Management)
│   ├── src/
│   │   ├── central/           # Central auth & login service
│   │   ├── tenant/            # Tenant-specific services
│   │   ├── lib/               # Prisma services & DB adapters
│   │   └── shared/            # Shared utils & middleware
│   ├── prisma/                # Central & tenant Prisma schemas
│   └── Dockerfile
│
├── login-service-frontend/     # Next.js SSO login page (Port 49998)
│   ├── components/auth/       # Login form, MFA flow
│   ├── pages/                 # Auth pages
│   └── Dockerfile
│
├── os-frontend-app/           # Desktop OS frontend (Port 40000)
│   ├── js/                    # Desktop, window, menu scripts
│   ├── css/                   # Theming
│   ├── index.html             # Main app shell
│   └── Dockerfile (nginx)
│
├── docker/                    # Docker infrastructure files
├── design/                    # Design & documentation
├── migrations/                # DB migrations
│
└── docker-compose.yml         # Orchestration (from login-service-backend)
```

### Design References

- SSO shared file service design (reusing avatar/wallpaper upload stack):  
  [`design/sso-shared-file-service-v1.md`](/home/theone/apps/oss/design/sso-shared-file-service-v1.md)

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)
- PostgreSQL 15 (or use Docker containers)

### Setup

1. Clone the repository:
```bash
git clone http://10.14.1.14:3003/nortonyuen/OS-Core.git
cd OS-Core
```

2. Install dependencies:
```bash
# Backend
cd login-service-backend
npm install  # or pnpm install

# Frontend (SSO login page)
cd ../login-service-frontend
npm install --legacy-peer-deps

# OS Frontend (desktop)
cd ../os-frontend-app
# Static frontend, no npm needed
```

3. Setup databases:
```bash
# From login-service-backend, initialize central DB and seed test data
psql -h localhost -U postgres < ../login-service-backend/scripts/init-central-db.sql
```

4. Run with Docker Compose:
```bash
cd login-service-backend
docker compose up --build
```

This will start:
- Backend at `http://localhost:39998`
- SSO Frontend at `http://localhost:49998`
- OS Frontend at `http://localhost:40001`
- PostgreSQL containers for central & tenant databases

### Environment Files

Each service may require `.env` or `.env.local` files. See respective README files in each service directory.

## Key Services

### 1. Login Service Backend
- **Port**: 39998
- **Tech**: NestJS, Prisma, PostgreSQL
- **Features**: Multi-tenant auth, 2FA/MFA, JWT, SMTP
- **See**: [login-service-backend/README.md](./login-service-backend/README.md)

### 2. Login Service Frontend (SSO)
- **Port**: 49998
- **Tech**: Next.js, React, Tailwind CSS
- **Features**: Login form, CAPTCHA, 2FA flow, redirect to OS after login
- **See**: [login-service-frontend](./login-service-frontend)

### 3. OS Frontend (Desktop Shell)
- **Port**: 40001
- **Tech**: Static HTML/CSS/JS, nginx
- **Features**: Desktop environment, window management, app launcher, theming
- **Linked to Gitea**: http://10.14.1.14:3003/THEONE/OS-Framework

### External Dependencies

- **OS Framework**: [http://10.14.1.14:3003/THEONE/OS-Framework](http://10.14.1.14:3003/THEONE/OS-Framework)
  - Clone into `../os-frontend-app` for docker-compose

## Development

### Backend
```bash
cd login-service-backend
npm run dev          # Development server
npm run build        # Build for production
npm run start:prod   # Production mode
```

### Frontend (SSO)
```bash
cd login-service-frontend
npm run dev          # Dev server (http://localhost:49998)
npm run build        # Build for production
npm run start        # Start production build
```

### OS Frontend
```bash
cd os-frontend-app
# Static files; serve with Python or nginx
python3 -m http.server 40000
```

## Testing

Login with test credentials:
- **Organization**: ONE
- **Email**: norton.yuen@theonelab.co
- **Password**: password

2FA will be triggered if `mfa_skip = false` in the central DB.

## Docker

All services have Dockerfiles. Use `docker-compose.yml` in `login-service-backend/` for orchestration:

```bash
cd login-service-backend
docker compose up --build     # Start all services
docker compose down           # Stop all services
docker compose logs -f        # View logs
```

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -am 'Add new feature'`
3. Push to remote: `git push origin feature/your-feature`
4. Open a merge request in Gitea

## Security Notes

- Use strong `JWT_SECRET` in production
- Change database passwords
- Enable HTTPS in production
- Update SMTP credentials in docker-compose.yml
- Use environment variables for sensitive data

## License

[Your License Here]

## Support

For issues and questions, open an issue in Gitea or contact the maintainers.
