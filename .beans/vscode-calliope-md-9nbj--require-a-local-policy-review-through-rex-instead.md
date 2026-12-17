---
# vscode-calliope-md-9nbj
title: Require a local policy review through Rex instead of the hosted Codex job
status: completed
type: task
priority: high
created_at: 2026-12-17T17:22:19Z
updated_at: 2026-12-17T17:59:18Z
---

Keep deterministic CI and require a fresh, independent policy verdict for the reviewed revision.

- [x] Switch the repository review workflow.
- [x] Validate review and delivery.

## Summary of Changes

Enrolled the repository in local policy review with Coding Policy 4.1.0. Removed the hosted Codex workflow and credential placeholder. Retained the CI and publication workflows. Verified ACR, all 251 tests, TypeScript, ShellCheck and both packages. See [ADR 0029](../docs/adr/0029-run-policy-review-through-rex.md).
