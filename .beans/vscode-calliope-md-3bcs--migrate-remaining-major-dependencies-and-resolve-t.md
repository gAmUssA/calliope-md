---
# vscode-calliope-md-3bcs
title: Migrate remaining major dependencies and resolve tooling audit findings
status: todo
type: task
priority: normal
created_at: 2026-12-08T03:35:43Z
updated_at: 2026-12-08T03:40:44Z
---

Follow-up to the December dependency refresh.

- [ ] Migrate beautiful-mermaid 0.1.3 to 1.x: account for removal of the CommonJS export; cover SVG and ASCII rendering and review ADR-0018
- [ ] Evaluate TypeScript 7 and ts-node compatibility with the current CommonJS configuration
- [ ] Resolve five moderate development-only audit findings (npm 10) in vsce/ovsx/Mocha/glob/minimatch; prefer upstream fixes over untested major overrides

The production dependency audit is currently clean. Keep Node types aligned with the minimum VS Code extension host and VS Code types aligned with engines.vscode.
