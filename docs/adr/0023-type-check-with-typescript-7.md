# 23. Type-check with TypeScript 7

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

Dependabot PR #8 upgrades TypeScript from 5.9 to 7. The new compiler defaults to
an empty set of ambient types, so the existing configuration loses Node globals.
The project bundles TypeScript with esbuild and runs compiled JavaScript tests;
the declared `ts-node` dependency has no callers.

## Decision

Use TypeScript 7 for diagnostics and explicitly select `node` in `compilerOptions.types`.
Keep Node 20 and VS Code 1.96 type definitions aligned with the minimum extension
host. Continue producing the CommonJS extension bundle with esbuild. Remove
unused `ts-node` rather than retain a dependency on the old compiler API.

## Consequences

- Local and CI type checks use the native TypeScript compiler.
- No production module format or minimum VS Code version changes.
- Tests still execute the compiled JavaScript; TypeScript runtime loaders are
  not part of the supported development workflow.
