---
# vscode-calliope-md-d5g0
title: Implement collapsible callouts and publish 0.13.0
status: completed
type: feature
priority: normal
created_at: 2026-12-08T05:12:36Z
updated_at: 2026-12-08T05:27:55Z
---

- [x] Implement parsing, rendering, folding and formatting
- [x] Validate tests and packaged extension
- [x] Review, merge and publish both registries

Validation: Node 22 npm test: 247 passing; tsc --noEmit: clean; VSIX: 8 files, about 801 KB. Packaged VS Code smoke passed native ranges, initial collapse, Fold/Unfold, caret/text preservation and OSPL; light/dark rendering inspected. Disabling detection made all five type regression tests fail, restoring it passes.

## Summary of Changes

Implemented the five built-in callout types, custom/default titles, nested styling, cursor-aware headers, native folding with one-time minus defaults, setting gates and OSPL protection. PR #13 merged after green CI and a clean policy review. Version 0.13.0 published to Marketplace and Open VSX through OIDC run 47994011522 from 2672528168818e5ff539732a656a3252ac09795a. Both public VSIX downloads report 0.13.0 and contain the same extension bundle as CI and the locally smoke-tested package (SHA-256 7ec525c3536b87b8fe57c4873437730784f27d13aed0e050e05c7daef9851040). Wikilink autocomplete (l9b8) and note previews (rmht) remain in the backlog.
