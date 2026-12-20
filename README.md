# Calliope - Hybrid Markdown Editor

Visit [the Calliope writing room](https://gamov.io/calliope/) or bring its paper-and-ink palette into VS Code with the standalone [Calliope Paper theme](themes/calliope-paper/README.md).

[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/v/vikgamov.calliope-md?style=flat-square&label=VS%20Code&color=6366f1)](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-md)
[![Open VSX](https://img.shields.io/open-vsx/v/vikgamov/calliope-md?style=flat-square&label=Open%20VSX&color=6366f1)](https://open-vsx.org/extension/vikgamov/calliope-md)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/vikgamov.calliope-md?style=flat-square&color=6366f1)](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-md)
[![License](https://img.shields.io/github/license/gAmUssA/calliope-md?style=flat-square&color=6366f1)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/gAmUssA/calliope-md?style=flat-square&color=6366f1)](https://github.com/gAmUssA/calliope-md)

*Named after Calliope (Καλλιόπη), the Greek Muse of eloquence and epic poetry — "she of the beautiful voice."*

Calliope brings Ulysses-style hybrid WYSIWYG editing to VS Code. Write in Markdown, see it rendered inline — syntax markers hide until you need them.

![Calliope Demo](https://raw.githubusercontent.com/gAmUssA/calliope-md/main/images/demo.gif)

## Features

### Distraction-Free Writing

- **Inline rendering** — Headers, bold, italic render in place, not in a separate preview
- **Three-state visibility** — Syntax hides when reading, ghosts when nearby, shows when editing
- **Zero document modification** — Pure visual decorations preserve your source perfectly

### What Gets Rendered

| Element              | Rendered As                            |
|----------------------|----------------------------------------|
| `# Heading`          | **Heading** (larger, bold)             |
| `**bold**`           | **bold**                               |
| `*italic*`           | *italic*                               |
| `~~strike~~`         | ~~strike~~                             |
| `` `code` ``         | `code` with background                 |
| `` `ts:code` `` / `` `js:code` `` / `` `py:code` `` | Colored keywords, strings, numbers and comments |
| `[link](url)`        | [link](#) (clickable, URL hidden)      |
| `[[note]]` / `[[note\|Label]]` | Clickable note name or label, brackets hidden |
| `- [ ] task`         | ☐ task (clickable checkbox)            |
| `- [x] done`         | ☑ ~~done~~ (strikethrough)             |
| `> blockquote`       | Italic prose behind a bar, `>` hidden  |
| `---`                | Visual horizontal separator            |
| `` ```lang ``        | Dimmed fence markers, preserved syntax |
| `![alt](img)`        | Inline thumbnail preview (200px)       |
| `- item` / `1. item` | Styled bullets (•) and numbers         |
| `---`/YAML/`---` or `+++`/TOML/`+++` | Dimmed frontmatter block |
| `` ```mermaid ``     | Inline diagram (SVG or ASCII art)      |

### Three-State Visibility

1. **Rendered** — Cursor elsewhere: syntax completely hidden
2. **Ghost** — Cursor on line: syntax at 30% opacity (hint it exists)
3. **Raw** — Cursor inside: full syntax visible for editing

### HTML and inline code

Calliope styles single-line `<b>`, `<strong>`, `<i>`, `<em>`, `<s>`, `<del>`,
`<strike>`, `<code>`, `<kbd>` and `<h1>` through `<h6>` elements. It also handles
`<a href="https://example.com">` links and `<img src="./image.png" alt="Description">`
images. Existing rendering settings apply; images remain off by default.

HTML links accept HTTP, HTTPS and mailto targets. Images accept HTTP, HTTPS and
relative paths. Only quoted `href`/`title` attributes on links and `src`/`alt`/`title`
attributes on images are supported. Multiline blocks, layout attributes, styles,
scripts and malformed tag groups stay visible as source.

Prefix inline code with `ts:`, `js:` or `py:` for token colors. The long names
`typescript:`, `javascript:` and `python:` work too. Snippets over 4096 characters
or 256 tokens keep their code background without added token colors. Calliope
caps colored tokens at 2048 per visible update and reuses them while the cursor
moves. See [rendering measurements and limits](docs/rendering-performance.md).

### Wikilinks

Use `[[note-1|First Note]]` to display **First Note** and open `note-1.md`, or
`[[About]]` to display **About**. Ctrl/Cmd-click the label to open the note.
The existing `calliope.renderLinks` setting controls styling and syntax hiding.

Notes resolve relative to the current file, then the current workspace root.
Include folders for other locations: `[[notes/My Note]]`. The `.md` extension
is optional. Exact filenames win; a unique case-insensitive match lets
`[[About]]` find `about.md`. Ambiguous matches are not guessed. Missing notes
retain their relative target path; Calliope does not create files automatically.
Save an untitled document before following relative note links.

Wikilinks stay intact during One Sentence Per Line formatting. Code, frontmatter,
HTML, existing Markdown links and image embeds are excluded. This release supports
basic note links and aliases; Obsidian embeds, heading/block references, automatic
completion and recursive vault-wide lookup are not implemented.

### Callouts

Start a quote with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, or
`[!CAUTION]` (case-insensitive). Each type gets an icon, bold title, colored
border and theme-aware background. Add a title after the marker or use the
default type name. The header syntax reappears when you edit its line.

```markdown
> [!WARNING]- Check before deploying
> Keep a rollback ready.
>
> > [!TIP]+ Details
> > Test the package locally first.
```

Use VS Code's gutter arrows or **Fold / Unfold** commands to collapse the body
while keeping the title visible. A `-` marker starts collapsed once per document
per editor session; `+` and unmarked callouts start expanded. Later edits and
revisits preserve your manual fold choices. A selected body stays open so the
caret does not move. Native folding must be enabled with the automatic strategy.
Calliope never changes your folding settings or Markdown to fold a callout.

Set `calliope.renderCallouts` to `false` for ordinary blockquote rendering.
Disabling blockquotes or inline rendering also disables callout styling and its
folding provider. Unknown types remain ordinary quotes; code and frontmatter
are excluded. One Sentence Per Line preserves callout headers and formats their
bodies separately. Custom types and inline collapse buttons are not supported.

## Installation

### From VS Code Marketplace

1. Open VS Code
2. Press `Cmd+Shift+X` (Extensions)
3. Search for "Calliope"
4. Click Install

### From VSIX

```bash
code --install-extension calliope-md-0.14.0.vsix
```

## Commands

| Command                              | Description                     |
|--------------------------------------|---------------------------------|
| `Calliope: Toggle Inline Rendering`  | Enable/disable all rendering    |
| `Calliope: Toggle Task Checkbox`     | Toggle checkbox at cursor       |
| `Calliope: Toggle Presentation Mode` | Distraction-free mode for demos |

## Settings

| Setting                          | Default | Description                                       |
|----------------------------------|---------|---------------------------------------------------|
| `calliope.enabled`               | `true`  | Enable inline rendering                           |
| `calliope.ghostOpacity`          | `0.3`   | Opacity for ghost state (0-1)                     |
| `calliope.renderHeaders`         | `true`  | Render headers with styling                       |
| `calliope.renderEmphasis`        | `true`  | Render bold/italic/strikethrough                  |
| `calliope.renderTaskLists`       | `true`  | Render task checkboxes                            |
| `calliope.renderLinks`           | `true`  | Render links with hidden URLs                     |
| `calliope.renderInlineCode`      | `true`  | Render inline code with background                |
| `calliope.renderBlockquotes`     | `true`  | Render blockquotes with left border               |
| `calliope.renderCallouts`        | `true`  | Style callouts and provide native folding          |
| `calliope.italicBlockquotes`     | `true`  | Set quoted text in italics                        |
| `calliope.renderHorizontalRules` | `true`  | Render horizontal rules as separators             |
| `calliope.renderCodeBlocks`      | `true`  | Style fenced code block delimiters                |
| `calliope.renderImages`          | `false` | Render inline image previews (opt-in — resolves files from disk and fetches remote URLs) |
| `calliope.renderLists`           | `true`  | Render list markers with bullet styling           |
| `calliope.renderMetadata`        | `true`  | Dim YAML and TOML frontmatter blocks                       |
| `calliope.renderTables`          | `false` | **Experimental.** Render tables with styled headers, hidden pipes and alignment indicators |
| `calliope.codeBlockCopyButton`   | `true`  | Show a "Copy code" link when hovering a fenced code block |
| `calliope.renderMermaidDiagrams` | `false` | **[EXPERIMENTAL]** Render mermaid diagrams inline |
| `calliope.mermaidRenderMode`     | `auto`  | Diagram mode: `svg`, `ascii`, or `auto`           |

## Tips

- **Click checkboxes** to toggle task completion
- **Ctrl+click links** to open URLs in browser
- **Hover links** to see the URL tooltip
- **Hover images** to see full-size preview
- **Hover mermaid code blocks** in ASCII mode to view the ASCII diagram
- **Presentation mode** — Increases font size, hides UI chrome, applies clean background for demos
- Use `Calliope: Toggle` to quickly switch between rendered and raw view
- **Inline token colors**: Add a language prefix to color keywords, strings, numbers and comments, for example `` `ts:const x: number = 5` ``.
  - Supported prefixes: `ts:`, `typescript:`, `js:`, `javascript:`, `py:`, `python:`

**Note on ASCII mode**: Due to VS Code decoration API limitations, ASCII diagrams cannot be rendered inline. They appear as an indicator with hover tooltip support.

## Requirements

- VS Code 1.96.0 or later (April 2025+)

## Philosophy

> Never modify the document. All rendering is purely visual via decorations.

Calliope preserves:

- Undo/redo history
- Git diffs
- Compatibility with other extensions
- Your exact Markdown source

## Contributing

Issues and PRs welcome at [GitHub](https://github.com/gAmUssA/calliope-md).

Run `npm ci` and `npm test` to validate changes. The policy-review command tests
also require Bash and jq, which are available on the GitHub Ubuntu runner.
For same-repository PRs, use the Coding Policy release watcher with
`--rex-review claude` or `--rex-review grok`. The watcher requires an independent
local policy review and passing CI before merge. See
[ADR 0029](docs/adr/0029-run-policy-review-through-rex.md).

For development requirements, release validation, and publishing without personal
access tokens, see the [publishing runbook](docs/publishing.md).

## License

MIT

---

*Inspired by [Ulysses](https://ulysses.app) for Mac*
