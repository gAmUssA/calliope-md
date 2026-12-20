# Rendering measurements

Run `npm ci`, then `npm run bench` from a clean checkout with Node.js 22 or later.
The benchmark bundles the actual decoration manager into a temporary directory,
runs fixed Markdown fixtures and deletes the bundle afterward. It writes JSON to
stdout and exits nonzero on a build or runtime error. It changes no project files.

Each fixture repeats headings, links, tasks, prefixed inline code and HTML. The
editor exposes 40 visible lines plus Calliope's existing viewport buffer. Edit
samples change the document version, forcing a parse. Cursor samples reuse that
version. Each of three trials discards five warmup samples and reports the median
and P95 of 30 measurements. VS Code API calls are stubbed at the host boundary;
these timings exclude IPC, layout and painting. They are measurements, not CI
timing assertions or typing-latency guarantees.

## Before and after

Measured on an Apple M5 Max, macOS arm64, Node.js 26.15.0. The baseline is
`cbc070d5ba83a37aeb74f784995ea0785c170080`; the same fixture ran with the HTML,
inline-token and link-position changes. Ranges below span all three trials.

| Lines | Work | Before median (ms) | After median (ms) | Before P95 (ms) | After P95 (ms) |
|---:|---|---:|---:|---:|---:|
| 100 | Edit | 1.892–2.357 | 1.690–2.089 | 2.333–3.148 | 2.184–3.347 |
| 1,000 | Edit | 29.475–31.153 | 18.970–19.342 | 35.427–41.667 | 22.973–32.702 |
| 5,000 | Edit | 384.182–388.136 | 104.206–107.796 | 417.405–454.648 | 116.847–124.221 |
| 100 | Cursor | 0.009 | 0.011–0.014 | 0.009–0.015 | 0.015–0.019 |
| 1,000 | Cursor | 0.021–0.026 | 0.036–0.037 | 0.027–0.054 | 0.036–0.051 |
| 5,000 | Cursor | 0.054–0.061 | 0.074–0.084 | 0.056–0.086 | 0.076–0.092 |

Link extraction previously scanned from the document's start for each source
position. It now scans only within the link. This accounts for the large-document
improvement. The added token ranges carry a small cursor-update cost. The
5,000-line edit path still exceeds 100 ms on this machine; whole-document remark
parsing remains synchronous and deserves separate work before promising smooth
editing of arbitrarily large documents.

## Work limits

Inline tokenization reads at most 4096 UTF-16 units per snippet and produces at
most 256 tokens. An update applies at most 2048 colored tokens. Snippets above a
limit keep their ordinary code background. A WeakMap holds token ranges for the
lifetime of the cached parsed element; cursor movement reads no snippet text
again. Document edits replace the parsed elements. Four shared decoration types
avoid creating a type per token.

HTML conversion handles remark-recognized single-line groups only, with at most
64 tags, 8 nested pairs, an end column of 8192 and 512 characters inside each tag.
Unsupported groups remain source text. The conversion performs no network or
filesystem access. Existing image rendering remains disabled by default.

## Editor validation

Run the extension in a VS Code development host. Open Markdown containing
`<h2>Heading</h2>`, `<kbd>Ctrl</kbd>`, an HTTPS anchor and prefixed JS, TS and
Python snippets. Check that tags hide away from the cursor and return while
editing, token colors remain legible in light and dark themes, and Ctrl/Cmd-click
opens the anchor. Type and undo; toggle Calliope off and on. Disabled rendering
must leave no token or prefix decorations. Repeat with two editors on one file.

The Node test suite covers parsing, source positions, cache reuse, limits, heading
reveal and clearing token decorations. A VS Code 1.150.0 extension-host check
passed activation, anchor resolution, edit/undo, toggle off/on and zero diagnostics.
Native screenshot capture was unavailable in this session; no screenshot-based
contrast or painting-latency measurement is claimed.
