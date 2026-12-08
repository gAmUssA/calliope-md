import type { MetadataElement } from './types';

/** Detect an opaque YAML or TOML block beginning on the first line. */
export function detectFrontmatter(text: string): MetadataElement | null {
  const lines = text.split('\n');
  const delimiter = lines[0].trimEnd();
  if (delimiter !== '---' && delimiter !== '+++') return null;

  let closingLine = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === delimiter) {
      closingLine = i;
      break;
    }
  }
  if (closingLine === -1) return null;

  const contentStart = lines[0].length + 1;
  let closingOffset = contentStart;
  for (let i = 1; i < closingLine; i++) closingOffset += lines[i].length + 1;
  const closingLength = lines[closingLine].replace(/\r$/, '').length;
  const contentLastLine = Math.max(1, closingLine - 1);
  const contentLastLength = closingLine === 1 ? 0 : lines[contentLastLine].replace(/\r$/, '').length;
  const contentEnd = closingLine === 1
    ? contentStart
    : closingOffset - 1 - (lines[closingLine - 1].endsWith('\r') ? 1 : 0);

  return {
    type: 'metadata',
    range: {
      start: { line: 1, column: 1, offset: 0 },
      end: { line: closingLine + 1, column: closingLength + 1, offset: closingOffset + closingLength },
    },
    contentRange: {
      start: { line: 2, column: 1, offset: contentStart },
      end: { line: contentLastLine + 1, column: contentLastLength + 1, offset: contentEnd },
    },
  };
}

/** Keep Markdown positions intact while excluding metadata from the AST. */
export function maskFrontmatter(text: string, frontmatter: MetadataElement | null): string {
  if (!frontmatter) return text;
  const end = frontmatter.range.end.offset;
  return text.slice(0, end).replace(/[^\r\n]/g, ' ') + text.slice(end);
}
