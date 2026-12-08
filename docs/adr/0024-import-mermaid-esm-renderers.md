# 24. Import both Mermaid renderers from the ESM entry

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

Dependabot PR #9 upgrades beautiful-mermaid to 1.1.3, which only exports an ESM
entry. The `require()` calls chosen in ADR-0018 no longer resolve. esbuild leaves
the unresolved calls inside their try blocks, so packaging passes while actual
diagram rendering fails. Version 1.x also introduces the ELK layout dependency.

## Decision

Supersede ADR-0018's module-loading choice: both SVG and ASCII paths use
`await import('beautiful-mermaid')`. Make the internal ASCII wrapper asynchronous;
its cache population already runs through an asynchronous rendering function.
Keep one module specifier and let esbuild bundle the ESM dependency into the
CommonJS extension, with initialization deferred until first rendering.

Retain ADR-0018's minified prepublish build. Test real SVG, ASCII and auto output
through the decoration module, with only the VS Code boundary mocked.

## Consequences

- Both render modes work without a CommonJS export or a runtime node_modules tree.
- ES module initialization is shared by both paths and bundled once.
- ELK increases package size; it provides the layout capabilities of Mermaid 1.x.
- The extension's public activation API and VS Code compatibility baseline stay unchanged.
