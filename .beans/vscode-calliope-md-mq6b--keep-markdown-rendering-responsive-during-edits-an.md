---
# vscode-calliope-md-mq6b
title: Keep Markdown rendering responsive during edits and scrolling
status: completed
type: bug
priority: normal
created_at: 2026-12-21T02:32:21Z
updated_at: 2026-12-21T02:39:11Z
---

- [x] Coalesce edits and refresh all visible panes and spans.
- [x] Bound table work and deduplicate link lookups.
- [x] Verify behavior and performance in tests and VS Code.

## Summary of Changes

Coalesced edit-triggered selections into a document refresh with a 600 ms upper bound on scheduling. Kept viewport refreshes independent and covered disjoint visible spans. Limited table work to buffered rows and reused wikilink resolutions and directory listings per request. Added regression tests and expanded npm run bench.

In three complete instrumented VS Code 1.150.0 runs, typing 12 characters at roughly 45 ms intervals caused one parse per 5,000-line burst, down from 12. The remaining synchronous parse took 94–121 ms. A README copy saw two or three parses per burst including provider requests. Both splits updated after each spaced edit. Median cursor work above a 2,500-row table fell from about 40 ms to 1.05–1.39 ms, with 1,802 submitted ranges instead of 20,010.

With two headings 800 lines apart, folding the first section refreshed the lower span. All 84 viewport moves in three fast-scroll runs stayed inside the decoration buffer. Measurements cover extension-host work, excluding screen painting. Two initial typing attempts lost editor focus and were excluded after failing the content assertion. The focused reruns verified the resulting document text.
