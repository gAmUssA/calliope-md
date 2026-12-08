---
# vscode-calliope-md-bj02
title: Activate trusted publishing and verify the first automated release
status: in-progress
type: task
priority: normal
created_at: 2026-12-08T03:40:24Z
updated_at: 2026-12-08T03:50:47Z
---

The local dependency/publishing change prepares 0.10.1 and .github/workflows/publish.yml; account-side activation and a real GitHub run are still required. See docs/publishing.md and ADR-0020.

- [ ] Merge the prepared change through a PR and verify GitHub checks
- [x] Create the marketplace GitHub environment restricted to branch main
- [x] Register Marketplace trust for gAmUssA/calliope-md, publish.yml, environment marketplace
- [ ] Register Open VSX trust for vikgamov.calliope-md using the same workflow identity
- [ ] Dispatch validation-only and smoke-test its VSIX in VS Code
- [ ] Publish the selected registries and verify the exact release version
- [ ] Remove obsolete publishing credentials after successful OIDC publication

Local proof: 128 tests, type checking, packaging on Node 22 and actionlint passed. A local run cannot validate the registry trust exchange.

User confirmed creating the Marketplace trust registration. This stage configures GitHub, ships the workflow and validates it without publishing.
