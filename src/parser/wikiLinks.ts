import type { LinkElement } from './types';

export interface OffsetRange {
  start: number;
  end: number;
}

/** Scan single-line note links, leaving excluded Markdown contexts untouched. */
export function parseWikiLinks(text: string, excluded: OffsetRange[] = []): LinkElement[] {
  const links: LinkElement[] = [];
  const pattern = /\[\[([^\[\]\r\n]+)\]\]/g;
  let scanned = 0;
  let line = 1;
  let lineStart = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    const end = start + match[0].length;
    if (text[start - 1] === '!' || text[start - 1] === '[' || text[end] === ']') continue;
    let escapes = 0;
    for (let i = start - 1; i >= 0 && text[i] === '\\'; i--) escapes++;
    if (escapes % 2 !== 0 || excluded.some(range => start < range.end && end > range.start)) continue;

    const parts = match[1].split('|');
    if (parts.length > 2) continue;
    const target = parts[0].trim();
    const label = (parts[1] ?? parts[0]).trim();
    // This form links Markdown notes, not URI schemes, embeds or heading/block references.
    if (!target || !label || /[:#?\\\x00-\x1f]/.test(target) || target.startsWith('/') || target.endsWith('/')) continue;

    while (scanned < start) {
      if (text[scanned] === '\n') {
        line++;
        lineStart = scanned + 1;
      }
      scanned++;
    }
    const point = (offset: number) => ({ line, column: offset - lineStart + 1, offset });
    const labelPart = parts[1] ?? parts[0];
    const labelOffset = parts.length === 2 ? parts[0].length + 1 : 0;
    const labelStart = start + 2 + labelOffset + labelPart.indexOf(label);
    const labelEnd = labelStart + label.length;

    links.push({
      type: 'link',
      syntax: 'wiki',
      url: /\.md$/i.test(target) ? target : `${target}.md`,
      range: { start: point(start), end: point(end) },
      textRange: { start: point(labelStart), end: point(labelEnd) },
      openBracketRange: { start: point(start), end: point(labelStart) },
      closeBracketRange: { start: point(labelEnd), end: point(end) },
      urlPartRange: { start: point(end), end: point(end) },
    });
  }
  return links;
}
