---
# vscode-calliope-md-5sxb
title: Build Calliope marketing page at gamov.io/calliope
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T05:50:44Z
updated_at: 2026-12-08T06:17:50Z
---

Create a writing-inspired one-page marketing site in the gamov.io source repository. Validate responsive layout and product claims, then ship through the existing site workflow.

- [x] Inspect site conventions and design the page
- [x] Implement and validate desktop/mobile behavior
- [ ] Merge, deploy and verify the live route

Implementation is isolated in gamussa.github.com worktree /Users/vikgamov/.worktrees/gamov-calliope on feat/calliope-page. Existing locked Tempus worktree preserved. User chose antislop during. Product-page layout follows the existing Hugo pattern with scoped CSS and a small progressive demo script.

Pinned Hugo production build passes. Real Chromium checks at 320/390/768/1024/1440/1920px, 200% text, keyboard and JavaScript-disabled mode pass. All links exercised; 72 text contrast checks pass (minimum 5.22:1); every control has 44px targets. Desktop/mobile screenshots inspected and Safari preview opened. Full design and delivery evidence is in the website docs/calliope-page.md.

PR #55 deployed successfully (run 47999465154), but live mobile verification caught whitespace lost around hidden line breaks after minification. A follow-up replaces those breaks with natural CSS wrapping; production HTML assertions pass; the browser fixture is being isolated from the dev server before rerunning the minified-build check. Awaiting the corrective deployment before closing this bean.

User additions: include a poetic origin note for Calliope and a third workflow example showing Mermaid diagrams. Production-minified browser checks now pass at six widths, 200% text and without JavaScript; corrective deployment remains pending.
