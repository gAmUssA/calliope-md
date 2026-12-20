import * as vscode from 'vscode';
import type { InlineCodeElement } from '../../parser/types';
import type { DecorationTypes } from '../decorationTypes';
import { getVisibilityState, getCursorPositions } from '../visibilityState';
import { tokenizeInlineCode, MAX_INLINE_CODE_LENGTH, type TokenKind } from '../../parser/inlineTokens';

const tokenCache = new WeakMap<InlineCodeElement, { kind: TokenKind; range: vscode.Range }[]>();
const tokenKeys = { keyword: 'inlineCodeKeyword', string: 'inlineCodeString', number: 'inlineCodeNumber', comment: 'inlineCodeComment' } as const;
export const MAX_VISIBLE_INLINE_TOKENS = 2048;

function tokensFor(code: InlineCodeElement, editor: vscode.TextEditor): { kind: TokenKind; range: vscode.Range }[] {
  const cached = tokenCache.get(code);
  if (cached) return cached;
  const result: { kind: TokenKind; range: vscode.Range }[] = [];
  const content = code.contentRange;
  if (code.language && content.end.offset - content.start.offset <= MAX_INLINE_CODE_LENGTH) {
    const source = editor.document.getText(new vscode.Range(content.start.line - 1, content.start.column - 1, content.end.line - 1, content.end.column - 1));
    let at = 0;
    let line = content.start.line - 1;
    let column = content.start.column - 1;
    const position = (offset: number): [number, number] => {
      while (at < offset) {
        if (source[at++] === '\n') { line++; column = 0; } else column++;
      }
      return [line, column];
    };
    for (const token of tokenizeInlineCode(source, code.language)) {
      const start = position(token.start);
      const end = position(token.end);
      result.push({ kind: token.kind, range: new vscode.Range(start[0], start[1], end[0], end[1]) });
    }
  }
  tokenCache.set(code, result);
  return result;
}

export interface CodeDecorations {
  inlineCode: vscode.DecorationOptions[];
  inlineCodeKeyword: vscode.DecorationOptions[];
  inlineCodeString: vscode.DecorationOptions[];
  inlineCodeNumber: vscode.DecorationOptions[];
  inlineCodeComment: vscode.DecorationOptions[];
  inlineCodeLanguagePrefix: vscode.DecorationOptions[];
  syntaxHidden: vscode.DecorationOptions[];
  syntaxGhost: vscode.DecorationOptions[];
}

export function createCodeDecorations(
  inlineCodes: InlineCodeElement[],
  editor: vscode.TextEditor
): CodeDecorations {
  const result: CodeDecorations = {
    inlineCode: [],
    inlineCodeKeyword: [],
    inlineCodeString: [],
    inlineCodeNumber: [],
    inlineCodeComment: [],
    inlineCodeLanguagePrefix: [],
    syntaxHidden: [],
    syntaxGhost: [],
  };

  const cursorPositions = getCursorPositions(editor);
  let tokenCount = 0;

  for (const code of inlineCodes) {
    const visibility = getVisibilityState(cursorPositions, code.range, code.contentRange);

    // Content decoration (the code text with background)
    const contentRange = new vscode.Range(
      code.contentRange.start.line - 1,
      code.contentRange.start.column - 1,
      code.contentRange.end.line - 1,
      code.contentRange.end.column - 1
    );

    result.inlineCode.push({ range: contentRange });
    if (code.language) {
      if (tokenCount < MAX_VISIBLE_INLINE_TOKENS) {
        const tokens = tokensFor(code, editor);
        if (tokenCount + tokens.length <= MAX_VISIBLE_INLINE_TOKENS) {
          for (const token of tokens) result[tokenKeys[token.kind]].push({ range: token.range });
          tokenCount += tokens.length;
        }
      }
      const prefixRange = new vscode.Range(
        code.range.start.line - 1,
        code.openMarkerRange.end.column - 1,
        code.range.start.line - 1,
        code.contentRange.start.column - 1
      );
      result.inlineCodeLanguagePrefix.push({ range: prefixRange });
    }

    // Opening backtick decoration
    const openRange = new vscode.Range(
      code.openMarkerRange.start.line - 1,
      code.openMarkerRange.start.column - 1,
      code.openMarkerRange.end.line - 1,
      code.openMarkerRange.end.column - 1
    );

    // Closing backtick decoration
    const closeRange = new vscode.Range(
      code.closeMarkerRange.start.line - 1,
      code.closeMarkerRange.start.column - 1,
      code.closeMarkerRange.end.line - 1,
      code.closeMarkerRange.end.column - 1
    );

    if (visibility === 'rendered') {
      result.syntaxHidden.push({ range: openRange }, { range: closeRange });
    } else if (visibility === 'ghost') {
      result.syntaxGhost.push({ range: openRange }, { range: closeRange });
    }
    // 'raw' state: no decoration on syntax
  }

  return result;
}

export function applyCodeDecorations(
  editor: vscode.TextEditor,
  types: DecorationTypes,
  decorations: CodeDecorations
): void {
  editor.setDecorations(types.inlineCode, decorations.inlineCode);
  for (const key of Object.values(tokenKeys)) editor.setDecorations(types[key], decorations[key]);
  editor.setDecorations(types.inlineCodeLanguagePrefix, decorations.inlineCodeLanguagePrefix);
  // Note: syntaxHidden and syntaxGhost are combined with other element types in the manager
}
