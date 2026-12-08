---
# vscode-calliope-md-tpx6
title: 'Implement Wikilink support for issue #5'
status: completed
type: feature
priority: normal
created_at: 2026-12-08T04:46:41Z
updated_at: 2026-12-08T04:53:52Z
---

Add basic Markdown note Wikilinks with aliases, syntax hiding, hover text and relative note navigation. Preserve Wikilinks during OSPL formatting.

- [x] Add parsing and excluded-context regression tests
- [x] Integrate link decorations, hover and file resolution
- [x] Preserve links during sentence formatting
- [x] Update release metadata and documentation
- [x] Pass tests, type checks, packaging and a real VS Code smoke test

Regression proof: five parser cases and eight provider/hover cases failed before implementation; three formatter cases split inside note names/aliases before atomic range handling. The focused tests now pass with real parser and formatter code, mocking only VS Code/filesystem boundaries.

## Summary of Changes

Implemented basic Wikilinks and aliases in the shared link pipeline, with source-position-safe scanning outside code/frontmatter/HTML/normal links, cursor-aware syntax hiding, plain-text hovers and relative Markdown navigation. File lookup prefers exact names then unique case-insensitive matches; the OSPL formatter keeps note names and aliases atomic. Added 45 tests (217 total), passed TypeScript checks and packaged an eight-file 0.12.0 VSIX. Real VS Code extension-host checks opened note-1.md through its alias and about.md through [[About]], checked hover output and preserved Wikilinks during OSPL. ADR-0025 and README document supported forms and limits. Public publication was not requested for this change.
