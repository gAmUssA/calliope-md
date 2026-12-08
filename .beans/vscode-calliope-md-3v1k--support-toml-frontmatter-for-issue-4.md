---
# vscode-calliope-md-3v1k
title: 'Support TOML frontmatter for issue #4'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T04:19:31Z
updated_at: 2026-12-08T04:23:13Z
---

Implement +++ TOML frontmatter dimming and preserve metadata during OSPL formatting. Ship through the policy reviewer and publish both registries.

- [x] Add delimiter detection and regression tests
- [x] Verify metadata decorations and formatter behavior
- [x] Update documentation and release version
- [ ] Pass local checks and policy review; merge PR
- [ ] Publish and verify Marketplace and Open VSX

Regression proof: parser tests failed in seven cases before implementation and passed afterward; formatter tests failed for TOML with LF and CRLF before the shared detector was wired in, then all 27 focused tests passed.

Local validation: npm test passed 166 tests; tsc --noEmit passed; npm run package built 0.11.0 with eight expected VSIX files. Marketplace and Open VSX both report 0.10.0 before publication.

Packaged VSIX smoke test passed in the real VS Code 1.149.0 extension host: activation, YAML/TOML metadata preservation during OSPL, adjacent body splitting, and toggling rendering. Rendering ranges and cursor dimming are covered by unit tests; no visual screenshot comparison was performed.
