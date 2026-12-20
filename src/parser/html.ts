import type { ParsedDocument, SourceRange } from './types';

type Tag = { name: string; closing: boolean; start: number; end: number; attributes: Map<string, string> };
type Elements = Pick<ParsedDocument, 'emphasis' | 'inlineCodes' | 'headers' | 'links' | 'images'>;
const names = new Set(['b', 'strong', 'i', 'em', 's', 'del', 'strike', 'code', 'kbd', 'a', 'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

function attributeValue(value: string): string {
  return value.replace(/&(amp|quot|apos|lt|gt);/g, (_, entity: string) =>
    ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' })[entity]!);
}

function readTag(source: string, start: number): Tag | undefined {
  const match = /^<(\/)?([a-z][a-z0-9]*)([\s\S]*?)\/?\s*>$/i.exec(source);
  if (!match) return;
  const name = match[2].toLowerCase();
  if (!names.has(name)) return;
  const attributes = new Map<string, string>();
  const rest = match[3];
  const pattern = /\s+([a-z]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/igy;
  let at = 0;
  while (at < rest.length && rest.slice(at).trim()) {
    pattern.lastIndex = at;
    const attribute = pattern.exec(rest);
    if (!attribute) return;
    const key = attribute[1].toLowerCase();
    const allowed = name === 'a' ? ['href', 'title'] : name === 'img' ? ['src', 'alt', 'title'] : [];
    if (!allowed.includes(key) || attributes.has(key)) return;
    attributes.set(key, attributeValue(attribute[2] ?? attribute[3]));
    at = pattern.lastIndex;
  }
  if (match[1] && (attributes.size || name === 'img')) return;
  if (name !== 'img' && /\/\s*>$/.test(source)) return;
  return { name, closing: !!match[1], start, end: start + source.length, attributes };
}

// Only remark-recognized, single-line HTML is eligible. Bounded groups leave
// unsupported or malformed lines literal, including all their nested markup.
export function parseHtml(text: string, ranges: SourceRange[]): Elements {
  const result: Elements = { emphasis: [], inlineCodes: [], headers: [], links: [], images: [] };
  const groups = new Map<number, { base: number; tags: Tag[]; invalid: boolean }>();
  for (const range of ranges) {
    if (range.start.line !== range.end.line) continue;
    let group = groups.get(range.start.line);
    if (!group) {
      group = { base: range.start.offset - range.start.column + 1, tags: [], invalid: false };
      groups.set(range.start.line, group);
    }
    if (group.invalid) continue;
    if (range.end.column > 8192 || group.tags.length >= 64) { group.invalid = true; continue; }
    const source = text.slice(range.start.offset, range.end.offset);
    const pattern = /<[^>\r\n]{0,512}>/g;
    let end = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source))) {
      if (source.slice(end, match.index).includes('<')) { group.invalid = true; break; }
      const tag = readTag(match[0], range.start.offset + match.index);
      if (!tag || group.tags.length >= 64) { group.invalid = true; break; }
      group.tags.push(tag);
      end = pattern.lastIndex;
    }
    if (!end || source.slice(end).includes('<')) group.invalid = true;
  }

  for (const [line, group] of groups) {
    if (group.invalid) continue;
    const stack: Tag[] = [];
    const pairs: [Tag, Tag][] = [];
    const images: Tag[] = [];
    const range = (start: number, end: number): SourceRange => ({
      start: { line, column: start - group.base + 1, offset: start },
      end: { line, column: end - group.base + 1, offset: end },
    });
    for (const tag of group.tags) {
      if (stack.some(open => open.name === 'code' || open.name === 'kbd')) {
        if (!tag.closing || stack[stack.length - 1].name !== tag.name) { group.invalid = true; break; }
      }
      if (tag.name === 'img') { images.push(tag); continue; }
      if (!tag.closing) {
        if (stack.length >= 8) { group.invalid = true; break; }
        stack.push(tag);
      } else {
        const open = stack.pop();
        if (!open || open.name !== tag.name) { group.invalid = true; break; }
        pairs.push([open, tag]);
      }
    }
    if (group.invalid || stack.length) continue;
    for (const [open, close] of pairs) {
      const full = range(open.start, close.end);
      const content = range(open.end, close.start);
      const before = range(open.start, open.end);
      const after = range(close.start, close.end);
      if (open.name === 'code' || open.name === 'kbd') {
        result.inlineCodes.push({ type: 'inlineCode', range: full, contentRange: content, openMarkerRange: before, closeMarkerRange: after });
      } else if (/^h[1-6]$/.test(open.name)) {
        result.headers.push({ type: 'header', level: Number(open.name[1]) as 1 | 2 | 3 | 4 | 5 | 6, style: 'html', range: full, contentRange: content, syntaxRange: before, closeSyntaxRange: after });
      } else if (open.name === 'a') {
        const url = open.attributes.get('href');
        if (!url || !/^(https?:\/\/|mailto:)[^\s<>]+$/i.test(url)) continue;
        result.links.push({ type: 'link', range: full, url, textRange: content, openBracketRange: before, closeBracketRange: after, urlPartRange: range(close.end, close.end) });
      } else {
        const variant = ['b', 'strong'].includes(open.name) ? 'bold' : ['i', 'em'].includes(open.name) ? 'italic' : 'strikethrough';
        result.emphasis.push({ type: 'emphasis', variant, range: full, contentRange: content, openMarkerRange: before, closeMarkerRange: after });
      }
    }
    for (const image of images) {
      const url = image.attributes.get('src');
      if (!url || /[\s<>]|&(?:#|[a-z]+;)/i.test(url) || (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:\/\//i.test(url))) continue;
      const full = range(image.start, image.end);
      result.images.push({ type: 'image', range: full, syntaxRange: full, url, alt: image.attributes.get('alt') ?? '' });
    }
  }
  return result;
}
