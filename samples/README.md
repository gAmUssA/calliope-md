# Sample documents

Markdown files for exercising the extension by hand in the Extension Development
Host. They are not used by the automated suite — `npm test` runs entirely on
inline fixtures — and they are excluded from the packaged `.vsix`.

| File | What it exercises |
|---|---|
| `test-calliope.md` | General inline rendering across every element type |
| `test-blockquotes.md` | Blockquotes: single and multi-paragraph, blank quoted lines, markup inside a quote, nesting, and a quote glued to the paragraph above it |
| `test-mermaid.md` | Mermaid diagram rendering and the ASCII fallback |
| `test-tables.md` | GFM tables, alignment and the save-time column formatter |
| `test-typescript-highlighting.md` | Fenced code blocks and the copy-code hover |
| `broken-readme.md` | The v0.8.3 repro: a bare URL followed later by a real link, which used to collapse everything between them to zero width |

### Callouts

Open `callouts.md` with Calliope enabled and `editor.foldingStrategy: auto`.
Check light and dark themes: five type borders, bold default/custom titles,
upright bodies, nested indentation and ordinary quote italics. Move the caret
onto and off a header to reveal and hide its syntax. Use a gutter arrow and the
Fold/Unfold commands; the title stays visible and document text is unchanged.
The IMPORTANT body initially collapses. Unfold it, switch editors, and return:
it must stay open. Disable `calliope.renderCallouts` for ordinary quote styling.
Run One Sentence Per Line: split the WARNING body's sentences, preserving all
headers, titles and collapse markers.
