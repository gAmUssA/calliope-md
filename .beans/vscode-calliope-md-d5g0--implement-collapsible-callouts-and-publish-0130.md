---
# vscode-calliope-md-d5g0
title: Implement collapsible callouts and publish 0.13.0
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T05:12:36Z
updated_at: 2026-12-08T05:21:20Z
---

- [x] Implement parsing, rendering, folding and formatting
- [x] Validate tests and packaged extension
- [ ] Review, merge and publish both registries

Validation: Node 22 npm test: 247 passing; tsc --noEmit: clean; VSIX: 8 files, about 801 KB. Packaged VS Code smoke passed native ranges, initial collapse, Fold/Unfold, caret/text preservation and OSPL; light/dark rendering inspected. Disabling detection made all five type regression tests fail, restoring it passes.
