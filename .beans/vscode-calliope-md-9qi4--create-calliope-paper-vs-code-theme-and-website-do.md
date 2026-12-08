---
# vscode-calliope-md-9qi4
title: Create Calliope Paper VS Code theme and website downloads
status: completed
type: feature
priority: normal
created_at: 2026-12-08T06:05:28Z
updated_at: 2026-12-08T06:40:45Z
---

Create a standalone VS Code theme matching the Calliope website, with editable sources and installable downloads.

- [x] Implement and validate the theme in VS Code
- [x] Package versioned VSIX and JSON downloads
- [x] Add website downloads, deploy and verify

## Summary of Changes

Calliope Paper 1.0.0 is a declarative light theme in themes/calliope-paper, with paper backgrounds, ink text, forest controls and terracotta accents. It styles the workbench, terminal, TextMate syntax and semantic tokens without changing user fonts. ADR 0027 records separate versioning and distribution; CI packages a dedicated artifact, and the renderer's VSIX excludes theme sources.

PR 15 introduced the theme and CI packaging. PR 16 fixes a source link that vsce rewrote against the repository root. The initial website release uses the corrected artifact from successful main CI run 48003359232 at commit 68cfc5923a5b97e9a12c2803db351fbe01e00edc.

All 251 tests and TypeScript diagnostics pass. An isolated VS Code profile verified installation, light-theme registration, switching back to dark, document preservation and actual editor appearance. Website browser checks compare downloaded bytes with the CI artifact and verify the JSON matches the VSIX's embedded theme.

VSIX: https://gamov.io/calliope/downloads/calliope-paper-1.0.0.vsix
JSON: https://gamov.io/calliope/downloads/calliope-paper-1.0.0.json
VSIX SHA-256: c93c2468851b65cbba0734db2cc995360aaed41c3d77c24f91fb86c9f1e90a9e
JSON SHA-256: 44777afe199665036438f4987cb0bc884086550882c41d45d31cd0adeeee7ad2

Website PR 57 merged; deployment 48003734252 succeeded. Live browser clicks downloaded both artifacts with the expected checksums, and the source link opened successfully.
