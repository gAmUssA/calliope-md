---
# vscode-calliope-md-0ov1
title: Keep large-document parsing off the typing path
status: todo
type: task
created_at: 2026-12-20T22:49:33Z
updated_at: 2026-12-20T22:49:33Z
---

The fixed 5000-line benchmark still takes roughly 113 ms median for a full edit parse on M5 Max (Node 26), after removing repeated link-position scans. Investigate incremental parsing or an asynchronous worker while preserving parser positions, cursor reveal, cancellation, multi-editor updates and undo behavior. Establish real VS Code typing and painting measurements before changing the architecture. Evidence: docs/rendering-performance.md; related vscode-calliope-md-4i71.
