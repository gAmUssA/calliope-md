# 22. Share YAML and TOML frontmatter detection

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Issue #4 requests TOML frontmatter dimming. ADR-0010 handles only YAML, and the
One Sentence Per Line formatter duplicates that check. Parsing metadata as
Markdown can create decorations inside it or merge TOML with the following body
paragraph.

## Decision

Supersede ADR-0010 with a shared text scanner in `src/parser/frontmatter.ts`.
Accept an opening `---` or `+++` on the first line, allowing trailing whitespace,
and a later matching delimiter on its own line. Preserve the existing tolerance
for surrounding whitespace on the closing line. Treat contents as opaque text;
do not validate YAML or TOML values.

Before Markdown parsing in both the renderer and the paragraph formatter, replace
frontmatter characters with spaces while preserving line endings and UTF-16
offsets. Keep the existing metadata element and dimming setting for both formats.

## Consequences

- Both consumers agree on the frontmatter boundary without a new dependency.
- Markdown-looking values cannot create decorations or absorb adjacent body text.
- Incomplete or mismatched blocks remain ordinary Markdown. JSON frontmatter and
  delimiter lines embedded in multiline values are not specially parsed.
- YAML detection now requires the entire opening line to be a delimiter; a prefix
  such as `---text` no longer starts frontmatter.
