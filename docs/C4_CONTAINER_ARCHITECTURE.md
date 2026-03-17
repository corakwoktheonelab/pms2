# C4 Container Architecture

## Purpose

This document provides a C4-style container view of the local OS Docker stack.

It is intended for:

- architecture review
- security review
- ISO 27001 documentation
- onboarding engineers to the current auth, session, and multi-tenant runtime model

## Scope

This view reflects the current local stack driven by [`.env.local`](/Users/corakwok/src/OS/.env.local) and [docker-compose.yml](/Users/corakwok/src/OS/infrastructure/docker/docker-compose.yml).

It focuses on:

- user-facing frontends
- core backend containers
- centralized authentication and session control
- central and tenant data stores
- direct business/data flow versus cross-cutting auth/session dependency

## C4 Level

This is a **C4 Level 2 container view**.

- `Person`: end user in browser
- `Software System`: local OS platform
- `Containers`: frontends, backend services, Redis, central DB, tenant DBs

## Container Diagram

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "fontFamily": "Arial, Helvetica, sans-serif",
    "background": "#FFFFFF",
    "primaryColor": "#FFFFFF",
    "secondaryColor": "#F8FAFC",
    "tertiaryColor": "#FFFFFF",
    "lineColor": "#64748B",
    "textColor": "#0F172A"
  }
}}%%

flowchart LR
  U["Person<br/>Central Admin / Tenant User"]

  subgraph SYS["OS Platform - Local Docker Stack"]
    direction LR

    subgraph L0["L0  User Access Layer"]
      LoginFE["SSO Login FE<br/>Next.js<br/>host: 4999"]
      OSFE["OS FE / Portal Shell<br/>static app<br/>host: 4000"]
      TMFE["Tenant Mgmt FE<br/>Next.js<br/>host: 4102"]
      SMFE["System Monitor FE<br/>static app<br/>host: 4103"]
    end

    subgraph ZT["Zero Trust Internal Service Boundary"]
      direction LR

      subgraph L1["L1  Business Service Layer"]
        TMBE["Tenant Mgmt BE<br/>Node/Nest<br/>container: 3101"]
        SMBE["System Monitor BE<br/>Node API<br/>container: 3103"]
      end

      subgraph L2["L2  Identity & Session Control"]
        SSOBE["SSO BE<br/>NestJS<br/>container: 5002"]
        REDIS[("Redis<br/>Session Store<br/>container: 6379")]
      end

      subgraph L3["L3  Core Control Data"]
        CENTRAL[("Central DB<br/>PostgreSQL<br/>container: 5432")]
      end

      subgraph L4["L4  Tenant Data Plane"]
        T1[("Tenant 00001 DB<br/>PostgreSQL")]
        T2[("Tenant 00002 DB<br/>PostgreSQL")]
        T3[("Tenant 00003 DB<br/>PostgreSQL")]
      end
    end

    subgraph LEGEND["Legend"]
      direction TB
      LG1["Solid line = Business / Data Flow"]
      LG2["Dashed line = Auth / Session Dependency"]
    end
  end

  U -->|Uses| LoginFE
  U -->|Uses| OSFE

  LoginFE -->|Login / Validate| SSOBE
  OSFE -->|Hosts micro-frontend| TMFE
  OSFE -->|Hosts micro-frontend| SMFE

  TMFE -->|Business API| TMBE
  SMFE -->|Monitoring API| SMBE

  SSOBE -->|Identity / MFA / Login History| CENTRAL
  SSOBE -->|Persist session| REDIS

  TMBE -->|Registry / Control Plane| CENTRAL
  TMBE -->|Tenant business data| T1
  TMBE -->|Tenant business data| T2
  TMBE -->|Tenant business data| T3

  SMBE -->|Topology / registry metadata| CENTRAL

  TMBE -.->|Auth (JWT)| SSOBE
  TMBE -.->|Session (sid)| REDIS

  SMBE -.->|Auth (JWT)| SSOBE
  SMBE -.->|Session (sid)| REDIS

  classDef person fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#0F172A;
  classDef frontend fill:#EAF2FF,stroke:#2563EB,stroke-width:2px,color:#0F172A;
  classDef service fill:#ECFDF3,stroke:#16A34A,stroke-width:2px,color:#0F172A;
  classDef auth fill:#FFF7ED,stroke:#EA580C,stroke-width:2px,color:#0F172A;
  classDef coredb fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#0F172A;
  classDef tenantdb fill:#F0FDF4,stroke:#22C55E,stroke-width:2px,color:#0F172A;
  classDef legend fill:#F8FAFC,stroke:#94A3B8,stroke-width:1px,color:#334155;

  class U person;
  class LoginFE,OSFE,TMFE,SMFE frontend;
  class TMBE,SMBE service;
  class SSOBE,REDIS auth;
  class CENTRAL coredb;
  class T1,T2,T3 tenantdb;
  class LG1,LG2 legend;

  style SYS fill:#FFFFFF,stroke:#CBD5E1,stroke-width:2px
  style L0 fill:#F8FBFF,stroke:#BFDBFE,stroke-width:1.5px
  style ZT fill:#FCFCFD,stroke:#94A3B8,stroke-width:2px,stroke-dasharray: 6 4
  style L1 fill:#F0FDF4,stroke:#BBF7D0,stroke-width:1.5px
  style L2 fill:#FFF7ED,stroke:#FED7AA,stroke-width:1.5px
  style L3 fill:#EEF2FF,stroke:#C7D2FE,stroke-width:1.5px
  style L4 fill:#F0FDF4,stroke:#BBF7D0,stroke-width:1.5px
  style LEGEND fill:#F8FAFC,stroke:#CBD5E1,stroke-width:1.5px

  linkStyle default stroke:#64748B,stroke-width:2px;
  linkStyle 14,15,16,17 stroke:#7C3AED,stroke-width:2px,color:#7C3AED;
```

## Reading Guide

### Solid lines

Solid lines show direct runtime communication:

- browser to frontend
- frontend to backend
- backend to database
- backend to Redis

### Dashed lines

Dashed lines show cross-cutting security dependencies:

- `Auth (JWT)` means the backend depends on the SSO backend to establish or validate identity
- `Session (sid)` means the backend depends on Redis-backed session state

This separation keeps the diagram accurate without turning it into a full dependency graph.

## Architecture Notes

### Centralized authentication

Authentication and session control are centralized in the login service backend and Redis.

This is implemented in:

- [jwt-auth.guard.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/auth/guards/jwt-auth.guard.ts)
- [auth-session.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/auth/services/auth-session.service.ts)
- [redis.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/shared/redis/redis.service.ts)

### Distributed tenant data

Business data remains distributed across tenant databases, while control-plane identity data stays in the central database.

This gives the platform:

- centralized identity and audit control
- isolated tenant data planes
- a clear split between platform control and tenant workloads

### OS FE relationship to service frontends

`OS FE` is shown as hosting `Tenant Mgmt FE` and `System Monitor FE` because the current shell acts as the access portal for those frontend applications. That relationship is presentation/runtime composition, not data ownership.

## Runtime Port View

The current local host-facing ports come from [`.env.local`](/Users/corakwok/src/OS/.env.local):

| Container | Host port | Purpose |
| --- | --- | --- |
| SSO Login FE | `4999` | user login UI |
| SSO BE | `3999` | auth API exposed to browser |
| OS FE | `4000` | shell / access portal |
| Tenant Mgmt FE | `4102` | tenant admin UI |
| Tenant Mgmt BE | `3101` | tenant management API |
| System Monitor FE | `4103` | monitoring UI |
| System Monitor BE | `3103` | monitoring API |

The diagram keeps the container roles primary, while host ports are shown only where they help operators navigate the local stack.

## Audit Interpretation

For architecture and audit discussions:

- **business/data path** is shown with solid edges
- **security enforcement path** is shown with dashed edges
- **identity** is centralized
- **session state** is centralized
- **tenant data** is segregated

This makes the document suitable for:

- design review
- threat-model discussion
- ISO 27001 control explanation
- future system-monitor topology refinement
