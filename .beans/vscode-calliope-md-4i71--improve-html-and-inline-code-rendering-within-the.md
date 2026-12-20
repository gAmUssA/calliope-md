---
# vscode-calliope-md-4i71
title: Improve HTML and inline code rendering within the performance budget
status: completed
type: feature
priority: normal
created_at: 2026-12-20T22:35:02Z
updated_at: 2026-12-20T22:51:18Z
---

Implement feasible Inkline comparison improvements without slowing the typing or cursor path. Related investigation: vscode-calliope-md-2yc6.

- [x] Measure baseline and define bounded rendering contracts
- [x] Implement and test limited HTML rendering
- [x] Implement and test cached inline token coloring
- [x] Verify performance, full tests, diagnostics and real editor behavior
- [x] Prepare the versioned release and publication verification steps

Keep full table reflow, direct painted controls and inline ASCII outside this decoration-based change; record feasibility limits.

## Verification evidence

ADR 0030 defines the parser/decorator boundary and limits. Final benchmark: 5000-line edit medians 104.206–107.796 ms versus 384.182–388.136 ms at cbc070d; cursor medians 0.074–0.084 ms. Measurements exclude VS Code IPC and painting. HTML tests against the base parser: 2 passed, 6 expected failures. Multi-backtick regression failed before the fix and passed after. Node 22 full suite: 271 passed; strict TypeScript diagnostics clean; VSIX packaging passed with 8 files and no test bundles. Real VS Code 1.150 host passed activation, HTML anchor provider, edit/undo, toggle and diagnostics. Native screenshot capture unavailable; no visual contrast claim.

Large-document parsing follow-up: vscode-calliope-md-0ov1. Public README addition passed the Blog Writer final mechanical sweep; surface, sentence/series structure and assignment checks preserved the bounded feature/performance claims. Personal voice calibration not applicable. No new runtime dependencies.

## Summary of Changes

Prepared 0.14.0 with bounded HTML rendering, cached JS/TS/Python inline accents, correct multi-backtick ranges and faster link position extraction. Added regression, consumer, settings and boundary tests plus a repeatable benchmark. Release delivery uses the enrolled independent Rex reviewer and existing CI, followed by publish.yml with registry=both and publication verification. Review and publication outcomes belong to the resulting PR and Actions runs.

Guard proof: removing the snippet-length/token-count checks and visible-token cap from temporary compiled test bundles produced 2 expected failures; rebuilding restored 12 passing lexer/consumer/settings tests. The full suite has 271 tests. Additional oversized-tag input remains literal. Publication procedure: dispatch publish.yml on the merged main revision with publish=true and registry=both; watch the exact run, then inspect each registry artifact/version.
