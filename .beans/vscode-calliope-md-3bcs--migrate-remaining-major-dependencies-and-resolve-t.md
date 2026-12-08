---
# vscode-calliope-md-3bcs
title: Migrate remaining major dependencies and resolve tooling audit findings
status: in-progress
type: task
priority: normal
created_at: 2026-12-08T03:35:43Z
updated_at: 2026-12-08T04:39:22Z
---

Follow-up to the December dependency refresh.

- [ ] Migrate beautiful-mermaid 0.1.3 to 1.x: account for removal of the CommonJS export; cover SVG and ASCII rendering and review ADR-0018
- [x] Evaluate TypeScript 7 and ts-node compatibility with the current CommonJS configuration
- [ ] Resolve five moderate development-only audit findings (npm 10) in vsce/ovsx/Mocha/glob/minimatch; prefer upstream fixes over untested major overrides

The production dependency audit is currently clean. Keep Node types aligned with the minimum VS Code extension host and VS Code types aligned with engines.vscode.

User requested merging PRs #8 (TypeScript 7.0.2) and #9 (beautiful-mermaid 1.1.3). Investigating CI failures and validating the production bundle before merging each upgrade.

PR #8: reproduced missing Node globals with TypeScript 7.0.2; adding types: [node] restores diagnostics. Removed unused ts-node (no callers). Node 22 validation passed: 166 tests, tsc --noEmit, and an eight-file VSIX. ADR-0023 records the compiler/tooling boundary; 0.11.1 records this upgrade.
