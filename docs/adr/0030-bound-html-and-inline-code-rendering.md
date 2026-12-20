# 0030. Bound HTML and inline-code rendering

- Status: Accepted
- Date: 2026-12-20

## Context

Reading Markdown often means reading embedded HTML and short code examples. Calliope already caches parsed documents and limits decoration work to the viewport. These additions must preserve that model without introducing a browser renderer or a language service on the typing path.

## Decision

Translate an allowlist of single-line HTML tags from remark's HTML nodes into existing element records. Markdown and HTML produce the same emphasis, code, link and image contracts. HTML headings add an optional closing syntax range consumed by the header decorator. Existing render settings control all consumers; image loading remains opt-in. Unsupported or malformed HTML stays literal. Bound each eligible line to 64 tags, 8 nesting levels and an end column of 8192, with at most 512 characters inside a tag.

Use a small lexical pass for explicitly prefixed JS, TS and Python snippets. Cache token ranges in a WeakMap keyed by parsed inline-code elements. Use four static decoration types with VS Code theme colors. Limit snippets to 4096 UTF-16 units and 256 tokens, and each visible update to 2048 colored tokens. Oversized snippets keep their ordinary code background. Add no dependency, process, network request or persisted state.

Verify producers and consumers with `npm test` and `npx --no-install tsc --noEmit`. Measure the actual parser and decoration manager with `npm run bench`; use a VS Code development host for activation, editing, link navigation and toggling.

## Consequences

HTML styling and token coloring reuse cursor reveal, settings and cache invalidation. The lexer provides accents rather than full language parsing; templates and strings remain opaque. HTML layout, arbitrary attributes and multiline blocks remain unsupported. Table reflow, painted controls and expanded ASCII diagrams need a separate rendering design. Keep those outside the decoration path until their interaction and performance costs can be measured.
