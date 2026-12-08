---
# vscode-calliope-md-3bcs
title: Migrate remaining major dependencies and resolve tooling audit findings
status: todo
type: task
priority: normal
created_at: 2026-12-08T03:35:43Z
updated_at: 2026-12-08T04:53:52Z
---

Follow-up to the December dependency refresh.

- [x] Migrate beautiful-mermaid 0.1.3 to 1.x: account for removal of the CommonJS export; cover SVG and ASCII rendering and review ADR-0018
- [x] Evaluate TypeScript 7 and ts-node compatibility with the current CommonJS configuration
- [ ] Resolve five moderate development-only audit findings (npm 10) in vsce/ovsx/Mocha/glob/minimatch; prefer upstream fixes over untested major overrides

The production dependency audit is currently clean. Keep Node types aligned with the minimum VS Code extension host and VS Code types aligned with engines.vscode.

User requested merging PRs #8 (TypeScript 7.0.2) and #9 (beautiful-mermaid 1.1.3). Investigating CI failures and validating the production bundle before merging each upgrade.

PR #8: reproduced missing Node globals with TypeScript 7.0.2; adding types: [node] restores diagnostics. Removed unused ts-node (no callers). Node 22 validation passed: 166 tests, tsc --noEmit, and an eight-file VSIX. ADR-0023 records the compiler/tooling boundary; 0.11.1 records this upgrade.

PR #8 merged as aa39e05 and main CI 47988388502 passed. PR #9: five new renderer cases failed with require() against Mermaid 1.1.3, then all six passed using dynamic imports. Full suite: 172 passing; type check and packaging passed. Production VSIX is 797 KB (1.77 MB JS bundle from ELK); esbuild metadata shows one Mermaid entry and no external Mermaid/ELK runtime imports. The packaged VSIX activated in real VS Code and produced actual Alpha/Beta ASCII hover output. ADR-0024 supersedes ADR-0018 loading; 0.11.2 records this migration. Remaining moderate tooling audit findings remain open.

PR #9 merged as 918d5cb; main CI 47989066752 passed. Both requested major upgrades (#8 and #9) are merged and tested. Only the previously deferred development-tool audit findings remain on this bean.
