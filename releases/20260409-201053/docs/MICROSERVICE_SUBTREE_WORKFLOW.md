# Microservice Subtree Workflow

`OS` is the parent repository.

The following folders are tracked inside `OS` as normal files and synchronized to standalone microservice repositories with `git subtree`:

- `cra-reporting`
  - remote: `cra-reporting-remote`
  - repo: `http://10.14.1.14:3003/THEONE-Microservices/cra-reporting.git`
  - default branch: `dev`
- `System-Monitor`
  - remote: `system-monitor-remote`
  - repo: `http://10.14.1.14:3003/THEONE/System-Monitor.git`
  - default branch: `main`

## Why This Setup

This avoids embedded git repositories inside `OS`.

Git should see these folders as normal tracked files, not `160000` gitlink entries.

## Daily Commands

Run commands from the `OS` repo root:

```bash
cd /Users/corakwok/src/OS
```

Pull updates from a standalone repo into `OS`:

```bash
scripts/microservice-subtree.sh pull cra-reporting
scripts/microservice-subtree.sh pull system-monitor
```

Push updates from `OS` back to the standalone repo:

```bash
scripts/microservice-subtree.sh push cra-reporting
scripts/microservice-subtree.sh push system-monitor
```

If you need a different branch, pass it explicitly:

```bash
scripts/microservice-subtree.sh pull cra-reporting main
scripts/microservice-subtree.sh push system-monitor feat/session-ticket-cookie-bridge
```

## Important Rules

- Keep the `OS` repo clean before running subtree sync commands.
- Do not reintroduce nested `.git` directories under `cra-reporting` or `System-Monitor`.
- Ignore local-only files such as `.env` in the microservice folders.
- Use the standalone repo when you want isolated history and direct PRs.
- Use the parent `OS` repo when you want the microservice code included in the monorepo snapshot.

## Backups

Nested git metadata was backed up outside the repo during conversion:

- `/Users/corakwok/src/.repo-backups/cra-reporting.git.*`
- `/Users/corakwok/src/.repo-backups/System-Monitor.git.*`
