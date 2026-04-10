# CRA Reporting Release Push Protocol

Last updated: 2026-04-07

## Goal

From now on, every push must include:

1. Version bump
2. Release notes update
3. Pending session update for the next handoff

This keeps each push traceable and makes the next session start point explicit.

## Mandatory per Push

### A) Version bump (patch)

- Bump patch version by default (`x.y.z -> x.y.(z+1)`).
- Update at least:
  - `.env.example` (`CRA_APP_VERSION`)
  - `docker-compose.yml` (`CRA_APP_VERSION` default)
  - `docker-compose.vm1.frontend.yml` (`CRA_APP_VERSION` default)
  - `README.md` (“current implementation slice” text)

### B) Release notes

- Create/update: `docs/release-notes/v<version>.md`
- Update frontend release notes list:
  - `frontend/src/releaseNotes.ts`
- If needed, update documentation index:
  - `docs/README.md`
  - `README.md`

### C) Pending session block (required)

Every release notes entry must include a section named:

`Pending Session (Carry Over To Next Push)`

Minimum contents:

- Session status: `OPEN` / `IN_PROGRESS` / `BLOCKED` / `DONE`
- Exact next session start point
- Itemized unfinished work

## Pending Session Template

```md
## Pending Session (Carry Over To Next Push)

Session status: `OPEN`

### 1) <Work item title>
- Current state: <not started / partial / blocked>
- Next session start point: <first concrete screen/module/API to open>
- Target outcome: <definition of done>
```

## Push Checklist (Operator)

Before pushing, verify:

- [ ] Version bumped across env/compose/readme references
- [ ] Release notes file updated for this version
- [ ] `Pending Session` section updated with latest handoff state
- [ ] `frontend/src/releaseNotes.ts` includes the new/updated release entry
- [ ] Build/smoke/UAT note recorded in release notes summary

## Team Rule

When the user asks to push, release bump + release notes + pending session are treated as default required steps, unless the user explicitly says “skip release update”.
