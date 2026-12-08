---
# vscode-calliope-md-3v1k
title: 'Support TOML frontmatter for issue #4'
status: completed
type: feature
priority: normal
created_at: 2026-12-08T04:19:31Z
updated_at: 2026-12-08T04:33:45Z
---

Implement +++ TOML frontmatter dimming and preserve metadata during OSPL formatting. Ship through the policy reviewer and publish both registries.

- [x] Add delimiter detection and regression tests
- [x] Verify metadata decorations and formatter behavior
- [x] Update documentation and release version
- [x] Pass local checks and policy review; merge PR
- [x] Publish and verify Marketplace and Open VSX

Regression proof: parser tests failed in seven cases before implementation and passed afterward; formatter tests failed for TOML with LF and CRLF before the shared detector was wired in, then all 27 focused tests passed.

Local validation: npm test passed 166 tests; tsc --noEmit passed; npm run package built 0.11.0 with eight expected VSIX files. Marketplace and Open VSX both report 0.10.0 before publication.

Packaged VSIX smoke test passed in the real VS Code 1.149.0 extension host: activation, YAML/TOML metadata preservation during OSPL, adjacent body splitting, and toggling rendering. Rendering ranges and cursor dimming are covered by unit tests; no visual screenshot comparison was performed.

PR #10 merged as 9a4695ddcf308fa2c9d2b6f66aa3bb7dc0e70c45 after green CI and a non-blocking policy verdict. Issue #4 closed. Live publish run 47986441541 targets both registries for that exact commit.

## Summary of Changes

Implemented TOML frontmatter dimming with shared YAML/TOML detection and metadata-safe paragraph formatting. PR #10 merged after 166 passing tests, TypeScript checks, VSIX packaging and a real VS Code extension-host smoke test. Both registries published 0.11.0 via OIDC in run 47986441541 (attempt 3); public version metadata and downloaded extension bundles match the tested build. The only review advisory is tracked by vscode-calliope-md-8w7w.
