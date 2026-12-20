const assert = require('node:assert/strict');
const mock = require('mock-require');
const { parseMarkdown } = require('../out/parser/markdownParser');
const { tokenizeInlineCode, MAX_INLINE_CODE_LENGTH, MAX_INLINE_TOKENS } = require('../out/reading/parser/inlineTokens');

function lex(source, language = 'ts') {
  return tokenizeInlineCode(source, language).map(t => [t.kind, source.slice(t.start, t.end)]);
}

describe('bounded inline code lexer', () => {
  it('colors keywords, numbers, strings and comments across supported aliases', () => {
    for (const language of ['ts', 'typescript', 'js', 'JAVASCRIPT']) {
      assert.deepEqual(lex('const total = 42; "hello" // note', language), [
        ['keyword', 'const'], ['number', '42'], ['string', '"hello"'], ['comment', '// note'],
      ]);
    }
    for (const language of ['py', 'PYTHON']) {
      assert.deepEqual(lex('if True: print(12) # note', language), [
        ['keyword', 'if'], ['keyword', 'True'], ['number', '12'], ['comment', '# note'],
      ]);
    }
    assert.deepEqual(lex('const x = 42', 'rust'), []);
  });

  it('keeps strings and comments opaque, including escapes and unfinished input', () => {
    for (const source of ['"const 1"', "'don\\'t'", '`value ${42}`', '/* const 2 */', '/* unfinished']) {
      assert.deepEqual(lex(source), [[source.startsWith('/*') ? 'comment' : 'string', source]]);
    }
    assert.deepEqual(lex('"""a\nb""" # end', 'py'), [['string', '"""a\nb"""'], ['comment', '# end']]);
    assert.deepEqual(lex('"unfinished'), [['string', '"unfinished']]);
    assert.deepEqual(lex('// x\r\ntrue'), [['comment', '// x'], ['keyword', 'true']]);
  });

  it('separates numeric literals from property access and identifiers', () => {
    assert.deepEqual(lex('0xff 0b10 0o17 1_000 1.25 2e-3 42n x42 42.foo'), [
      ['number', '0xff'], ['number', '0b10'], ['number', '0o17'], ['number', '1_000'],
      ['number', '1.25'], ['number', '2e-3'], ['number', '42n'], ['number', '42'],
    ]);
  });

  it('accepts limits and falls back entirely above either limit', () => {
    assert.equal(lex('"' + 'x'.repeat(MAX_INLINE_CODE_LENGTH - 2) + '"').length, 1);
    assert.deepEqual(lex('"' + 'x'.repeat(MAX_INLINE_CODE_LENGTH - 1) + '"'), []);
    assert.equal(lex('1 '.repeat(MAX_INLINE_TOKENS)).length, 256);
    assert.deepEqual(lex('1 '.repeat(MAX_INLINE_TOKENS + 1)), []);
  });
});

function editorFor(text, cursor = { line: 99, character: 0 }) {
  const lines = text.split('\n');
  const offsets = [0];
  for (let i = 1; i < lines.length; i++) offsets.push(offsets[i - 1] + lines[i - 1].length + 1);
  const editor = {
    selections: [{ active: cursor }], reads: 0,
    document: { getText(range) {
      editor.reads++;
      return text.slice(offsets[range.start.line] + range.start.character, offsets[range.end.line] + range.end.character);
    } },
  };
  return editor;
}

let code;
let headers;
describe('inline reading decorations', () => {
  before(() => {
    mock('vscode', { Range: class {
      constructor(a, b, c, d) { this.start = { line: a, character: b }; this.end = { line: c, character: d }; }
    } });
    code = mock.reRequire('../out/reading/decorations/elements/code');
    headers = mock.reRequire('../out/reading/decorations/elements/headers');
  });
  after(() => mock.stopAll());

  function editor(text, cursor) {
    return editorFor(text, cursor);
  }

  it('caches token ranges on parsed elements while keeping the whole code background', () => {
    const text = 'Use `ts:const n = 42`.';
    const parsed = parseMarkdown(text).inlineCodes;
    const view = editor(text);
    const first = code.createCodeDecorations(parsed, view);
    const second = code.createCodeDecorations(parsed, view);
    assert.equal(view.reads, 1);
    assert.equal(first.inlineCode.length, 1);
    assert.equal(first.inlineCodeKeyword.length, 1);
    assert.equal(first.inlineCodeNumber.length, 1);
    assert.equal(first.inlineCodeKeyword[0].range.start.character, text.indexOf('const'));
    assert.equal(first.inlineCodeKeyword[0].range, second.inlineCodeKeyword[0].range);
    code.createCodeDecorations(parseMarkdown(text).inlineCodes, view);
    assert.equal(view.reads, 2);
  });

  it('maps multiline UTF-16 and CRLF offsets to editor positions', () => {
    const text = '😀 `js:const x = 1;\r\n"😀"`';
    const result = code.createCodeDecorations(parseMarkdown(text).inlineCodes, editor(text));
    assert.deepEqual(result.inlineCodeString[0].range.start, { line: 1, character: 0 });
    assert.deepEqual(result.inlineCodeString[0].range.end, { line: 1, character: 4 });
  });
  it('respects multi-backtick delimiters and does not trim a prefix into existence', () => {
    const text = 'Use ``js:const title = `hello` `` and ` js:const x = 1 `.';
    const parsed = parseMarkdown(text).inlineCodes;
    const result = code.createCodeDecorations(parsed, editor(text));
    assert.equal(result.inlineCodeKeyword[0].range.start.character, text.indexOf('const'));
    assert.equal(result.inlineCodeString.length, 1);
    assert.equal(result.syntaxHidden[0].range.end.character - result.syntaxHidden[0].range.start.character, 2);
    assert.equal(parsed[1].language, undefined);
  });

  it('does not read untyped or oversized code and caps visible token decorations', () => {
    const text = '`plain`\n\n`ts:' + '1'.repeat(MAX_INLINE_CODE_LENGTH + 1) + '`';
    const view = editor(text);
    const result = code.createCodeDecorations(parseMarkdown(text).inlineCodes, view);
    assert.equal(view.reads, 0);
    assert.equal(result.inlineCode.length, 2);
    const dense = Array.from({ length: 20 }, () => '`ts:' + '1 '.repeat(MAX_INLINE_TOKENS) + '`').join('\n\n');
    const bounded = code.createCodeDecorations(parseMarkdown(dense).inlineCodes, editor(dense));
    assert.equal(bounded.inlineCode.length, 20);
    assert.equal(bounded.inlineCodeNumber.length, 2048);
  });

  it('clears all token types when applying an empty result', () => {
    const result = code.createCodeDecorations([], editor(''));
    const types = Object.fromEntries(Object.keys(result).map(key => [key, key]));
    const calls = [];
    code.applyCodeDecorations({ setDecorations: (type, values) => calls.push([type, values]) }, types, result);
    assert.equal(calls.length, 6);
    assert.ok(calls.every(([, values]) => values.length === 0));
  });

  it('hides, ghosts and reveals both HTML heading tags', () => {
    const text = '<h2>Heading</h2>';
    const parsed = parseMarkdown(text).headers;
    for (const [cursor, hidden, ghost] of [[{ line: 1, character: 0 }, 2, 0], [{ line: 0, character: 0 }, 0, 2], [{ line: 0, character: 5 }, 0, 0]]) {
      const result = headers.createHeaderDecorations(parsed, editor(text, cursor));
      assert.equal(result.h2Content.length, 1);
      assert.equal(result.syntaxHidden.length, hidden);
      assert.equal(result.syntaxGhost.length, ghost);
    }
  });
});
