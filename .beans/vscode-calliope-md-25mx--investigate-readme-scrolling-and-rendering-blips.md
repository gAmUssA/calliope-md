---
# vscode-calliope-md-25mx
title: Investigate README scrolling and rendering blips
status: completed
type: task
priority: normal
created_at: 2026-12-20T23:49:39Z
updated_at: 2026-12-21T01:35:25Z
---

Investigation completed; the user subsequently authorized implementing and shipping the fix.

- [x] Exercise README scrolling in VS Code; reproduce wrapped table layout and redundant refreshes, with transient flicker still unconfirmed
- [x] Trace viewport and decoration updates; verify boundary scheduling with real VS Code traces and a deterministic manager probe; distinguish paint hypotheses
- [x] Record evidence, limits and a minimal performance-safe fix recommendation

## Findings

Investigated main revision c76c5b149f3efacbab16d5e59a1dae508fc9820f, Calliope 0.14.0, VS Code 1.150.0 on macOS. The ordinary installed extension is 0.13.0; the reproduction host used current source, so this is not a claim of an exact installed-version reproduction. README has 214 TextDocument lines including its trailing empty line.

### Confirmed: unnecessary refreshes near document boundaries

`src/decorations/decorationManager.ts:151` requires the visible range to stay at least ten lines inside both edges of the buffered range. The buffer is clamped to document boundaries, so this condition cannot hold near the first or last ten lines even when the visible content is already decorated.

A real extension-host trace showed a scroll to zero-based visible lines 2–15 at 19976.964 ms, followed by a 47-call decoration pass starting about 152 ms later. Scrolls to 12–31, 37–55, and back to 12–31 caused no decoration calls. Disabling experimental table rendering in the temporary workspace did not remove the boundary refresh: another scroll to 2–15 triggered it about 152 ms later. No document or selection events occurred during those scroll samples.

A deterministic probe of the actual bundled manager, using the existing benchmark's VS Code boundary stub and Sinon timers, confirmed: interior scroll = 0 calls; top boundary = 47 calls; bottom boundary = 47 calls. Ten events 100 ms apart produced no calls during the burst and 47 calls after the final 150 ms quiet period. This confirms debounce postponement; it does not prove a visible pop on this short README. Larger documents or jumps beyond the 200-line buffer need a separate visual test before changing scheduling.

### Confirmed: shared hidden-marker ranges are replaced twice per pass

`src/decorations/elements/headers.ts:105` applies headings-only `syntaxHidden` and `syntaxGhost` ranges. The manager later reapplies the aggregate ranges at lines 372–373. Real VS Code calls changed the hidden range count from 372 to 17 and back to 372 on a redundant pass. With tables disabled, the sequence was 369 to 17 to 369. The two hidden writes were about 1–2 ms apart in these samples.

This intermediate state is unnecessary and includes width-collapsing decorations (`letterSpacing: -1000px`). It is a plausible source of extra layout work or transient visual change. The trace measures extension API calls, not compositor frames: it does not establish that the intermediate state was painted or that it alone caused the user's blip.

### Observed: table wrapping makes the README layout fragile

With font size 18, line height 1.4, a narrow editor and Markdown wrapping, the first table's header and body cells wrapped onto multiple visual lines; its injected borders appeared in disconnected segments. Disabling table rendering exposed raw table rows that still wrapped, so wrapping itself is not caused solely by Calliope.

The current table renderer puts separator rows into the width-collapsing shared `syntaxHidden` set (`src/decorations/elements/tables.ts:104`). ADR-0013 documents an earlier table/viewport shimmer feedback loop; ADR-0014 later changed separator handling. This is a reason to include table separators in regression tests, not proof that the historical loop recurred here. No self-sustaining viewport loop was observed in the captured session.

## Verification and limits

- `acr realize && acr check`: passed, with warnings for unselected adapters.
- `npm ci --ignore-scripts` and `npm run compile` under the existing temporary Node 22 installation: passed.
- Launched an instrumented build in a real VS Code extension development host, opened README.md, scrolled down/up, compared temporary-workspace table rendering on/off, and inspected screenshots and event logs. The probe calls the real decoration API and batches its logs; instrumentation can affect timing.
- `PATH=/tmp/calliope-node22-validation/node_modules/.bin:$PATH node /tmp/calliope-scroll-probe/check.cjs`: passed all assertions for interior/boundary/burst behavior. Stub/fake-timer checks are scheduling proof, not paint proof.
- Diagnostic source, bundle and JSONL logs remain under `/tmp/calliope-scroll-probe/` as temporary local evidence. Source instrumentation was applied in memory during bundling; production source is unchanged.
- The test host used a default light theme and restricted mode, not the user's exact normal workspace. It reproduced redundant updates and wrapped table artifacts, but a frame-level reproduction of the reported transient blip remains unconfirmed.
- Parse results are cached by document version in `src/parser/parseCache.ts`; pure scrolling does not normally reparse Markdown. Existing performance benchmarks exclude VS Code IPC, layout and paint, so their timings cannot establish smooth scrolling.
- Full tests and hosted CI were not run: no implementation changed. The diagnostic window was closed; the pre-existing scratch editor window was preserved. Only temporary workspace settings were changed for the table comparison and restored afterward.

## Recommended fix scope

1. Apply the combined shared syntaxHidden/syntaxGhost ranges once per decoration pass; remove the headings-only intermediate application while preserving header styling and marker aggregation.
2. Make buffered-range containment account for clamped document edges, and track coverage per editor so split views cannot borrow another editor's coverage.
3. Add regression checks for top/bottom/interior scrolling, split editors, and repeated events. Verify actual paint behavior with wrapped tables and long-document jumps before deciding whether viewport refill needs a bounded throttle instead of trailing debounce. Do not lower the debounce globally or add full-document parsing on scroll.

Acceptance should include real editor scrolling at the user's font size and theme, with table rendering both on and off, plus unchanged parser/construction performance. The initial two changes should reduce decoration traffic rather than add work to every scroll event.

## Summary of Changes

Recorded the original investigation, then implemented the authorized fix: edge-aware per-editor coverage and one combined marker write per refresh. Added 14 regression tests and prepared version 0.14.1. Verification evidence is below; remote review and merge outcomes are tracked in the delivery PR.


## Fix delivery

- [x] Add regression tests and demonstrate failures before the fix (6 passed, 8 failed on original code; all 14 pass after fix)
- [x] Fix edge containment and per-editor coverage; apply shared markers once
- [x] Run full checks and verify scrolling in VS Code (285 tests, clean types/shellcheck/ACR, packaged VSIX, real editor trace)
- [x] Prepare the verified fix for delivery; track independent review, merge, and main CI in the PR


## Fix verification

- Added 14 manager regression tests using real parsing and a VS Code boundary spy. Before the fix: 6 passed and 8 failed. After the fix: all 14 passed. Covered document edges, a fully covered short document, interior/prefetch/outside ranges, split editors, new editors, changed document/version, disposal/clearing, and combined hidden/ghost markers.
- `npm test`: 285 passed. `npx --no-install tsc --noEmit`, `shellcheck .github/codex-review/*.sh`, `git diff --check`, and `acr check`: passed. ACR retained its existing unselected-adapter warnings.
- `npm run package -- --out /tmp/calliope-md-0.14.1.vsix`: passed (8 files, about 803 KB). Package warnings note the existing 1.78 MB bundle.
- Real VS Code host with the fixed build: one initial 45-call pass, one combined hidden-marker write, then six viewport events including top 0–12, the original 2–15 reproduction, table 12–31, bottom 213–213, and 208–213 with no further decoration calls. This directly eliminates the previously measured redundant refresh. Table wrapping remains an existing layout limitation; no claim that all possible compositor glitches are eliminated.
- Table rendering was also disabled in the temporary workspace. Jumping from bottom coverage back to the top correctly caused a refill; the shared hidden-marker type was written once. Temporary settings were restored and the inspected diagnostic window was closed. Two hosts shared the log late in this comparison, so no aggregate timing claim is made for that segment.
- `npm run bench` before/after, three trials each on the same machine: 5,000-line cursor median ranges 0.072–0.084 ms before and 0.080–0.081 ms after; edit medians 103.530–104.579 ms before and 103.250–109.075 ms after. Cursor p95 ranges 0.076–0.099 ms before and 0.087–0.159 ms after. These noisy construction-only timings are not compositor measurements; the exact improvement is fewer decoration API writes, with no new parsing on scroll.
- Prepared patch version 0.14.1 for the Markdown extension only. Calliope Paper is unchanged. No dependency, workflow or public setting changes. This preserves the existing buffered-decoration architecture, so no new ADR is required.
