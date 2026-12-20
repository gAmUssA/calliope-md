# Calliope Paper

A light VS Code theme drawn from the writing room at [gamov.io/calliope](https://gamov.io/calliope/): warm paper, dark ink, terracotta headings, and forest-green controls.

## Install

Search for **Calliope Paper** by **vikgamov** in VS Code's Extensions view, or run:

```sh
code --install-extension vikgamov.calliope-paper
```

Then run **Preferences: Color Theme** and select **Calliope Paper**.
The [Marketplace listing](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-paper)
provides the current registry release.

For a direct download with the same colors:

1. Download **Calliope Paper 1.0.0 (.vsix)** from [the Calliope website](https://gamov.io/calliope/#theme).
2. In VS Code, run **Extensions: Install from VSIX...** from the Command Palette and select the downloaded file.
3. Run **Preferences: Color Theme** and choose **Calliope Paper**.

Requires VS Code 1.96 or later. The theme works on its own or with [Calliope](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-md). It styles the editor, workbench, terminal, Markdown, and source code. Your font and editor settings stay yours; the website's serif font is not installed by this color theme.

## Customize and build

The editable source is [calliope-paper-color-theme.json](https://github.com/gAmUssA/calliope-md/blob/main/themes/calliope-paper/themes/calliope-paper-color-theme.json). The website also offers that JSON for customization; install the VSIX to use the theme directly.

From the repository root, using Node 22:

```sh
npm ci
npm run package:theme
```

The output is `calliope-paper.vsix`. This package contains only declarative theme colors and documentation; it has no extension runtime or dependencies. Distribution and versioning are described in [ADR 0027](https://github.com/gAmUssA/calliope-md/blob/main/docs/adr/0027-distribute-calliope-paper-as-a-standalone-theme.md).

## Validation

`npm test` checks syntax and workbench text contrast and the declarative theme registration. CI also packages the theme as the `calliope-paper-vsix` artifact.

For a visual check, install the built VSIX into a separate VS Code profile. Select Calliope Paper, open Markdown and TypeScript files, and inspect the Explorer, tabs, Command Palette, Find, terminal, selections, and diagnostics. Text should remain readable across those surfaces. Confirm that switching to another theme restores its colors and that opening or switching themes does not modify the document.

## Publishing

The theme has its own version. The shared workflow publishes it when dispatched
with `extension=calliope-paper`; see the [publishing guide](https://github.com/gAmUssA/calliope-md/blob/main/docs/publishing.md#calliope-paper).
For the first Open VSX release, upload the verified VSIX through its signed-in
Publish page. Register a trusted publisher for `vikgamov.calliope-paper` afterward
so later versions use OIDC.

MIT licensed.
