---
# vscode-calliope-md-4h3g
title: Release Calliope Paper through the marketplaces
status: completed
type: task
priority: normal
created_at: 2026-12-20T23:07:41Z
updated_at: 2026-12-20T23:15:46Z
---

Publish the standalone paper theme with no renderer runtime changes.

- [x] Prepare selectable, backward-compatible publishing and document registry bootstrap
- [x] Validate the theme, package and release workflow
- [x] Prepare reviewed version, copy and release evidence

Track external delivery through the resulting PR and registry workflow runs. Preserve the website 1.0.0 download; the registry package has its own patch version.

## Summary of Changes

Prepared Calliope Paper 1.0.1 with the unchanged palette, independent versioning and selectable OIDC publishing (ADR 0031). Existing dispatches still select Calliope MD. Website 1.0.0 remains available.

Validation: 271 tests passed; tsc --noEmit, shellcheck and YAML parsing passed; VSIX packaged (7 files, 6.71 KB). An isolated VS Code 1.150.0 host installed 1.0.1, switched Paper/Dark/Paper, preserved Markdown and TypeScript contents, and confirmed no theme runtime activation.

Applied surface, sentence/structure and assignment-preservation copy sweeps. Final mechanical checks had no required hits. Retained contextual low-burstiness matches in README compatibility facts, publishing setup/version/recovery procedures and ADR context/decision/consequences: each sentence conveys a distinct constraint or next action; similar lengths do not establish a rhetorical defect. Existing wording remains outside the scoped edit.

Live Open VSX settings show only the renderer trust registration; Calliope Paper is absent from the extension dropdown, matching the documented existing-version prerequisite. Marketplace can use the publisher-level trust policy. External delivery is tracked by the PR and its publication runs; Open VSX initial publication remains a maintainer setup step.
