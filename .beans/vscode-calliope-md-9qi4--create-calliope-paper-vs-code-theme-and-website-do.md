---
# vscode-calliope-md-9qi4
title: Create Calliope Paper VS Code theme and website downloads
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T06:05:28Z
updated_at: 2026-12-08T06:24:18Z
---

After the marketing page ships, create a standalone VS Code color theme matching its paper, ink, forest and terracotta palette. Keep editable theme sources in the Calliope repository and provide installable VSIX and JSON downloads from the marketing website.

- [x] Implement and validate the theme in VS Code
- [x] Package versioned VSIX and JSON downloads
- [ ] Add website downloads, deploy and verify

Calliope Paper 1.0.0 is a declarative standalone theme (ADR 0027). All 251 tests and TypeScript diagnostics pass. Installed VSIX in an isolated VS Code profile, verified light registration and viewed actual editor colors. CI packaging is included in the theme PR scope; website handoff will use the merged CI artifact.
