---
# vscode-calliope-md-bj02
title: Activate trusted publishing and verify the first automated release
status: in-progress
type: task
priority: normal
created_at: 2026-12-08T03:40:24Z
updated_at: 2026-12-08T04:23:13Z
---

The local dependency/publishing change prepares 0.10.1 and .github/workflows/publish.yml; account-side activation and a real GitHub run are still required. See docs/publishing.md and ADR-0020.

- [x] Merge the prepared change through a PR and verify GitHub checks
- [x] Create the marketplace GitHub environment restricted to branch main
- [x] Register Marketplace trust for gAmUssA/calliope-md, publish.yml, environment marketplace
- [x] Register Open VSX trust for vikgamov.calliope-md using the same workflow identity
- [x] Dispatch validation-only workflow; smoke-test the 0.11.0 release VSIX in VS Code
- [ ] Publish the selected registries and verify the exact release version
- [ ] Remove obsolete publishing credentials after successful OIDC publication

Local proof: 128 tests, type checking, packaging on Node 22 and actionlint passed. A local run cannot validate the registry trust exchange.

User confirmed creating the Marketplace trust registration. This stage configures GitHub, ships the workflow and validates it without publishing.

User requested installing the policy reviewer before merging PR #6.

- [x] Install and configure the Codex policy reviewer
- [x] Obtain its review verdict on PR #6

PR #6 CI and validation-only packaging passed at 95bb8ba. The downloaded VSIX contains 0.10.1 and eight expected files; both publishing jobs were skipped.

Marketplace environment created with a single main branch deployment policy. PR #6 is open with CI and packaging checks green. The user selected installing the policy reviewer instead of a CI-only merge exception; onboarding is isolated in PR #7, tracked by vscode-calliope-md-1sfx. CODEX_AUTH_JSON is configured and the first reviewer run is in progress.

PR #7 merged with a clean policy verdict and 143 passing tests. Rebased PR #6 onto that setup, preserving both ADRs and all VSIX exclusions. The reviewer now evaluates the publishing migration.

The policy reviewer found the refreshed lockfile missing required .gitattributes metadata. Added linguist-generated=true and merge=ours, verified with git check-attr, and excluded .gitattributes from the VSIX. A clean re-review is required before merging.

PRs #7 and #6 merged. Main CI 47985347802 and validation-only workflow 47985400401 passed at 75b0814; both publishing jobs were skipped. User now authorizes implementing #4 and publishing both registries, and confirms Open VSX trusted publishing is registered. Release target advances to 0.11.0 for the new feature.

The 0.11.0 packaged extension passed real VS Code extension-host activation, formatting, and rendering-toggle smoke checks. GitHub has no obsolete publishing secrets (only CODEX_AUTH_JSON); revocation of any old issuer-side PAT remains account-owner work.
