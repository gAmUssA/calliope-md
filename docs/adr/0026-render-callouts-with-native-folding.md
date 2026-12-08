# 0026: Render callouts with native folding

## Status

accepted

## Date

2026-12-08

## Context

Callouts need distinct styling and collapsible bodies without changing Markdown.
Custom clickable decorations cannot reliably participate in VS Code folding or
preserve editor state. Ordinary blockquotes and existing formatting must keep
working.

## Decision

Extend parsed blockquotes with optional callout metadata for five built-in types.
Decorations, folding and OSPL consume that shared detection. Select the innermost
quote's border on each line to avoid overlapping nested callout styles. Mask
callout headers only in the formatter's parsing copy, preserving source offsets.

Register a Markdown FoldingRangeProvider and use native editor.fold once per
URI per session for minus-marked callouts. Apply only current ranges in the
active editor; skip selected bodies to preserve the caret. Plus and unmarked
callouts remain expanded initially. Refresh ranges when rendering is toggled,
without reapplying initial collapse. Respect editor folding settings.

## Consequences

The gutter, keyboard commands and manual folding remain VS Code's responsibility.
Source text and editor settings are never changed by folding. Existing parsed
quotes remain compatible because metadata is optional. Tests exercise parsing,
decorations, formatting and folding through real collaborators and VS Code API
boundary mocks; packaged extension smoke checks validate the native commands.
Initial preferences reset on an extension-host restart, not on edits or revisits.
