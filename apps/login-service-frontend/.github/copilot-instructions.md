# Copilot Instructions: Login Service Frontend

## Project Overview
**Type**: Next.js 15.5 SSO (Single Sign-On) Frontend  
**Tech Stack**: React 19, TypeScript, Tailwind CSS 4, Radix UI Components  
**Purpose**: Multi-tenant login portal with MFA support and role-based service access

## Architecture & Key Flows

### Authentication Flow
1. **Login** (`/auth/login`) → POST to `app/api/auth/login` → Backend NestJS API
   - Payload: `companyCode`, `account`, `password`
   - Backend returns: JWT token OR `mfaRequired: true`
   - Client stores: `authToken` and `userInfo` in localStorage
   
2. **MFA Verification** (`/auth/mfa`) → POST to `app/api/auth/verify-mfa`
   - Payload: `companyCode`, `email`, `token` (OTP)
   - Returns: JWT token on success
   
3. **Token Validation** → `useAuth` hook checks token via `GET /api/auth/validate`
   - Invalid tokens trigger auto-logout and redirect to `/auth/login`

### Component Organization
- **`components/auth/`**: Form components (`LoginForm`, `OtpValidation`)
  - Handle UI state, validation, rate-limiting (failed attempts + cooldown timers)
  - Self-contained CAPTCHA implementation in `LoginForm`
  
- **`components/ui/`**: Radix UI + shadcn/ui wrapper components
  - Styled with Tailwind CSS 4
  - Examples: `Button`, `Input`, `Card`, `InputOTP`, `Dialog`

- **`hooks/useAuth`**: Authentication context
  - Reads `localStorage` for `authToken` and `userInfo`
  - Provides `user`, `isLoading`, `isAuthenticated`, `logout`, `requireAuth`

### Environment Variables
- `NEXT_PUBLIC_BACKEND_URL`: Frontend-accessible backend URL (e.g., `http://localhost:5001`)
- `BACKEND_URL`: Server-side backend URL (used in API routes for secure communication)
- No `.env` file in repo; configuration is externalized

## Code Patterns & Conventions

### Form Handling with React Hook Form + Zod
Forms use `react-hook-form` with `@hookform/resolvers` for Zod schema validation:
```tsx
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema)
});
```

### Error Toast Notifications
Use `sonner` toast library for user feedback:
```tsx
import { toast } from "sonner";
toast.error("Login failed");
toast.success("MFA code sent");
```

### Rate Limiting & Cooldown
Login forms implement:
- `failedAttempts` counter
- `cooldownUntil` timestamp (prevents abuse)
- `cooldownRemaining` countdown display
- Throttle check: prevent double-submit within short window

### Next.js API Routes as Backend Proxies
Files in `app/api/auth/` act as Next.js middleware:
- Receive requests from frontend
- Forward to backend with request transformation (e.g., `organization` → `companyCode`)
- Log extensively for debugging
- Return consistent response format: `{ success: bool, message, token?, data? }`

### Client-Side vs Server-Side Rendering
- **Client Components** (`"use client"`): Forms, interactive components with hooks
- **Server Components** (default): Layout wrappers, page shells
- Metadata in `app/layout.tsx` (Next.js 15 convention)

## Developer Workflows

### Local Development
```bash
pnpm install
pnpm dev           # Starts Next.js dev server on port 3000
pnpm build         # Builds for production
pnpm start         # Runs production build
pnpm lint          # ESLint checks
```

### Key Configuration Files
- `next.config.mjs`: Disables strict TypeScript checks (see `ignoreBuildErrors: true`), enables unoptimized images
- `tsconfig.json`: Uses `@/*` path alias for absolute imports
- `tailwind.config.ts`: Theme customization (likely shadcn/ui defaults)
- `components.json`: shadcn/ui configuration for component generation

### Build Considerations
- TypeScript build errors are ignored (set in `next.config.mjs`)
- Production images unoptimized for flexibility
- CSS: Tailwind 4 with PostCSS pipeline

## Service Dashboard & Multi-Tenancy

### Dashboard Page (`app/dashboard/page.tsx`)
- Dynamically loads services from external config: `/config/services-config.js`
- Filters services by user role: `service.roles.includes(userRole)`
- Supports internationalization (nameZh, nameEn)
- Each service has `entry` URL for cross-origin navigation

### Multi-Tenant Architecture
- User object includes `companyCode` (tenant identifier)
- All API calls send `companyCode` or `organization` for tenant isolation
- Role-based access control: services filtered by `user.role`

## Integration Points & External Dependencies

### Backend Communication
- **NestJS Backend**: Handles auth, MFA, token validation
- Endpoints: `/api/auth/login`, `/api/auth/verify-mfa`, `/api/auth/validate`
- Credential-safe: passwords never logged (masked as `***` in console)

### UI Component Library
- **Radix UI**: Accessible, unstyled primitives (accordion, dialog, dropdown, etc.)
- **shadcn/ui Pattern**: Copy-paste components with Tailwind styling (in `components/ui/`)
- **Sonner**: Toast notifications (replaces default react-toastify)
- **Lucide React**: Icons (Eye, EyeOff, RefreshCw, etc.)

### Development Tools
- **Prettier**: Code formatting
- **ESLint**: Linting (check with `pnpm lint`)
- **TypeScript 5**: Strict mode enabled
- **React Hook Form + Zod**: Form validation

## Important Caveats
- No database ORM in frontend; all data comes from backend
- localStorage is used for auth state (not secure for sensitive data; consider httpOnly cookies in production)
- CAPTCHA is client-side only (not truly secure; visual deterrent)
- TypeScript strict checks disabled in build; watch for type issues in development

## Files to Reference When Modifying
- New auth flows → Edit `components/auth/*` + `app/api/auth/*`
- New UI components → Use shadcn/ui pattern in `components/ui/`
- Global styles → `app/globals.css`
- User state → `hooks/useAuth.ts`
- Services/dashboard → `app/dashboard/page.tsx`
