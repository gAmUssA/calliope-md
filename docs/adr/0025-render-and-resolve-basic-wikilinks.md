# 25. Render and resolve basic Wikilinks through the link pipeline

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

Issue #5 requests `[[note]]` and `[[note|Label]]`, including `[[About]]` linking to
`about.md`. Existing link decorations, hovers and navigation consume `LinkElement`.
Remark does not recognize Wikilinks, and the sentence formatter can split their
names or aliases at periods.

## Decision

Scan single-line Wikilinks after remark identifies excluded source ranges: code,
HTML, Markdown links/images and reference definitions. Mask frontmatter first.
Reuse `LinkElement` with an optional `syntax` discriminator; its existing ranges
hide the target and separators around the label. Keep note labels literal.

Resolve note files with VS Code's filesystem API, supporting remote workspaces.
Try the document directory, then its workspace root. At each location prefer
exact spelling, then a unique case-insensitive match for each path segment.
Append `.md` when absent. Keep unresolved targets relative to the document,
without creating files or selecting ambiguous matches. Untitled documents have
no relative targets. Display the target as untrusted plain text in hovers.

Use the same scanner to mark Wikilinks atomic during sentence formatting.

## Consequences

- The existing link setting and cursor behavior apply without new dependencies.
- File resolution makes the document link provider asynchronous; cancellation is
  checked between links and unexpected filesystem errors propagate.
- Basic aliases and folder paths work. Embeds, heading/block references, completion
  and recursive vault-wide lookup remain outside this feature.
- The parser, decoration, hover, filesystem and formatter boundaries carry tests;
  packaged extension-host checks exercise actual file navigation.
