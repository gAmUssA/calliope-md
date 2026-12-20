export type TokenKind = 'keyword' | 'string' | 'number' | 'comment';
export interface InlineToken { start: number; end: number; kind: TokenKind }
export const MAX_INLINE_CODE_LENGTH = 4096;
export const MAX_INLINE_TOKENS = 256;

const javascript = new Set('as async await break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in instanceof interface let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield'.split(' '));
const python = new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield'.split(' '));
const identifier = /[a-zA-Z0-9_$]/;
const number = /(?:0[xX][\da-fA-F](?:[\da-fA-F_]*[\da-fA-F])?|0[bB][01](?:[01_]*[01])?|0[oO][0-7](?:[0-7_]*[0-7])?|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?)(?:n\b)?/y;

// A lexical accent pass, not a language parser. Oversized snippets stay plain
// so an inline example cannot monopolize an editor update.
export function tokenizeInlineCode(source: string, language: string): InlineToken[] {
  if (source.length > MAX_INLINE_CODE_LENGTH || !/^(ts|typescript|js|javascript|py|python)$/i.test(language)) return [];
  const py = /^(py|python)$/i.test(language);
  const keywords = py ? python : javascript;
  const tokens: InlineToken[] = [];
  let i = 0;
  while (i < source.length) {
    const start = i;
    const char = source[i];
    let kind: TokenKind | undefined;
    if ((py && char === '#') || (!py && source.startsWith('//', i))) {
      kind = 'comment';
      while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i++;
    } else if (!py && source.startsWith('/*', i)) {
      kind = 'comment';
      const end = source.indexOf('*/', i + 2);
      i = end < 0 ? source.length : end + 2;
    } else if (char === '"' || char === "'" || (!py && char === '`')) {
      kind = 'string';
      const delimiter = py && source.startsWith(char.repeat(3), i) ? char.repeat(3) : char;
      i += delimiter.length;
      while (i < source.length) {
        if (source[i] === '\\') { i = Math.min(source.length, i + 2); continue; }
        if (source.startsWith(delimiter, i)) { i += delimiter.length; break; }
        i++;
      }
    } else if (/[0-9]/.test(char)) {
      kind = 'number';
      number.lastIndex = i;
      i += number.exec(source)![0].length;
    } else if (/[a-zA-Z_$]/.test(char)) {
      i++;
      while (i < source.length && identifier.test(source[i])) i++;
      if (keywords.has(source.slice(start, i))) kind = 'keyword';
    } else i++;
    if (kind) {
      if (tokens.length === MAX_INLINE_TOKENS) return [];
      tokens.push({ start, end: i, kind });
    }
  }
  return tokens;
}
