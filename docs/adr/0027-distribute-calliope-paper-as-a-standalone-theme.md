# 0027: Distribute Calliope Paper as a standalone theme

- Status: Superseded in distribution scope by [ADR 0031](0031-publish-calliope-paper-to-registries.md)
- Date: 2026-12-08

## Context

The Calliope marketing page uses warm paper, dark ink, terracotta, and forest green. Readers should be able to download that appearance for VS Code without installing a Markdown renderer or changing their editor fonts.

## Decision

Keep a declarative color-theme extension in `themes/calliope-paper`, versioned independently from Calliope. Its initial version is 1.0.0. Root tooling packages it with the existing pinned vsce dependency; CI builds and uploads a separate artifact. The Calliope renderer's VSIX excludes the theme sources, and its version stays unchanged.

Host the versioned VSIX and an exact copy of the editable theme JSON under `gamov.io/calliope/downloads/`. The website uses the artifact built from the merged source and records its checksum. Theme releases update the theme manifest and changelog, then the website downloads and install instructions. Registry publishing is outside this distribution path.

## Consequences

The theme works independently of Calliope and introduces no runtime dependencies. Users install the VSIX and select Calliope Paper. JSON is a customization source, not a substitute for installing the extension. Website and theme releases need an explicit artifact handoff; existing versioned URLs remain available.

The theme changes colors and token emphasis only. Font choice stays with the user. Automated contrast tests cover the declared text palette; visual validation in VS Code covers surfaces and token contexts that depend on the host and installed language extensions.
