---
# vscode-calliope-md-9f7u
title: Update dependencies and assess deployment pipeline migration
status: completed
type: task
priority: normal
created_at: 2026-12-08T03:32:39Z
updated_at: 2026-12-08T03:40:54Z
---

Update project dependencies and research a practical migration from the current deployment pipeline.

- [x] Inspect contribution rules, dependencies, and existing release workflow
- [x] Update appropriate dependencies and validate the extension
- [x] Document pipeline options and a recommended migration path

Scope expanded by the user to help replace retired Azure DevOps global PATs with federated publishing.

- [x] Prepare a GitHub Actions publishing workflow with a validation-only default
- [x] Document the exact Marketplace and Open VSX trust registrations

Live publication requires registry trust registration and an explicit publish run.

Validation: clean npm ci on Node 22.23.5/npm 10.9.11; npm test reports 128 passing; tsc --noEmit passes; npm run package creates an 8-file VSIX for 0.10.1. actionlint accepts both workflows. After adding ovsx, CI's npm 10 reports five moderate development findings (npm 12 reports four); production audit is clean. Deferred dependency migrations are tracked in vscode-calliope-md-3bcs.

## Summary of Changes

Prepared 0.10.1 with refreshed dependencies, compatible VS Code types, weekly dependency maintenance, and clean VSIX packaging. Added a manually dispatched OIDC workflow for both registries, migrated Makefile publication commands, and documented exact trust settings in docs/publishing.md and ADR-0020. All local validation passed; no commit, push, GitHub workflow execution, account trust change, or publication was performed. Account activation and the first live verification remain tracked in vscode-calliope-md-bj02.
