# ID Generation Policy

This repository uses different ID strategies for different storage layers. Do not mix them.

## 1. PostgreSQL Entities

All persistent database entities must use:

```sql
gen_nano_id('<table_name>')
```

Examples:
- `login`
- `central_login_history`
- `tenant_registry`
- `personal`
- `tenant_user`

Rationale:
- keeps IDs readable
- keeps table prefixes consistent
- keeps sequence ownership inside PostgreSQL

## 2. Business Counters

Business counters must use `id_sequence_tracker`.

Examples:
- tenant sequence
- PRF number sequence
- project number sequence
- sub-project number sequence
- report number sequence

These are not row IDs. They are business-facing counters.

## 3. Redis / Cache Objects

Redis and cache objects must not use `gen_nano_id`.

They must use:
- UUID v4
- NanoID
- another cryptographically secure random token when appropriate

Rationale:
- Redis keys are not PostgreSQL entities
- they should not consume `id_sequence_tracker`
- high-churn cache/session objects would grow DB sequences unnecessarily

## 4. Session Tokens

Session tokens must use cryptographically secure random tokens.

Examples:
- UUID v4
- strong random opaque token

Session tokens must not use:
- `gen_nano_id`
- `id_sequence_tracker`

## Summary

- PostgreSQL row IDs: `gen_nano_id`
- Business counters: `id_sequence_tracker`
- Redis/cache/session IDs: random secure tokens

## Current Repository Rule

If you add a new PostgreSQL table, its primary key should follow the existing pattern:

```sql
id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('<table_name>')
```

If you add a new Redis-backed object, do not create a tracker row for it.
