const assert = require('node:assert/strict');
const mock = require('mock-require');

describe('reading settings clear decorations', () => {
  let manager;
  let settings;
  let applied;
  let editor;
  beforeEach(() => {
    settings = {};
    applied = new Map();
    class Range {
      constructor(a, b, c, d) { this.start = { line: a, character: b }; this.end = { line: c, character: d }; }
    }
    mock('vscode', {
      Range, ThemeColor: class { constructor(id) { this.id = id; } },
      window: { createTextEditorDecorationType: options => ({ options, dispose() {} }), activeColorTheme: { kind: 1 } },
      workspace: { getConfiguration: () => ({ get: (key, fallback) => settings[key] ?? fallback }) },
      MarkdownString: class { appendMarkdown() { return this; } appendText() { return this; } },
      DecorationRangeBehavior: { ClosedClosed: 1 }, ColorThemeKind: { Dark: 2, Light: 1 },
    });
    manager = mock.reRequire('../out/reading/decorations/decorationManager');
    manager.initializeDecorations();
    const text = 'Use `js:const title = "hello"; // note` and <kbd>Ctrl</kbd>.';
    editor = {
      document: { version: 1, languageId: 'markdown', lineCount: 1,
        uri: { toString: () => 'file:///settings.md' }, lineAt: () => ({ text }),
        getText: range => range ? text.slice(range.start.character, range.end.character) : text },
      selections: [{ active: { line: 99, character: 0 } }], visibleRanges: [new Range(0, 0, 0, 0)],
      setDecorations: (type, values) => applied.set(type, values),
    };
  });
  afterEach(() => { manager.disposeDecorations(); mock.stopAll(); });

  it('bounds long table decorations to merged spans and preserves actual table edges', () => {
    settings.renderTables = true;
    const lines = ['intro', '', '| A | B |', '| --- | --- |', ...Array(1200).fill('| a | b |')];
    editor.document.lineCount = lines.length;
    editor.document.lineAt = i => ({ text: lines[i] });
    editor.document.getText = () => lines.join('\n');
    editor.selections[0].active.line = 0;
    const types = manager.getDecorationTypes();
    const rendered = key => applied.get(types[key]).map(d => d.range.start.line);
    const show = (...starts) => {
      editor.visibleRanges = starts.map(line => ({ start: { line }, end: { line: line + 10 } }));
      manager.updateDecorationsImmediate(editor);
    };

    show(0, 20);
    assert.equal(applied.get(types.tableLabel)[0].renderOptions.after.contentText.trim().endsWith('2 × 1201'), true);
    assert.deepEqual(rendered('tableHeaderBorder'), [2]);
    assert.deepEqual(rendered('syntaxHidden'), [3]);
    assert.equal(rendered('tableBodyCell').length, 2 * (230 - 3));
    assert.deepEqual(rendered('tableLastRowBorder'), []);

    editor.selections[0].active.line = 500;
    show(500, 1193);
    assert.deepEqual(rendered('tableLabel'), []);
    assert.deepEqual(rendered('tableHeaderBorder'), []);
    assert.deepEqual(rendered('syntaxGhost'), []);
    assert.deepEqual(rendered('tableLastRowBorder'), [1203]);
    assert.ok(rendered('tableRowLine').includes(501));
    assert.ok(rendered('tablePipeHidden').every(line => line !== 500 && line >= 300 && (line <= 710 || line >= 993)));
  });

  for (const setting of ['renderInlineCode', 'enabled']) {
    it(`clears token and prefix ranges when ${setting} is disabled`, () => {
      manager.updateDecorationsImmediate(editor);
      const keyword = [...applied].find(([type]) => type.options.color?.id === 'symbolIcon.keywordForeground');
      assert.equal(keyword[1].length, 1);
      settings[setting] = false;
      if (setting === 'enabled') manager.setEnabled(false);
      manager.updateDecorationsImmediate(editor);
      assert.equal(applied.get(keyword[0]).length, 0);
      const dimTypes = [...applied].filter(([type]) => type.options.opacity === '0.5');
      assert.ok(dimTypes.length > 0);
      assert.ok(dimTypes.every(([, ranges]) => ranges.length === 0));
      settings[setting] = true;
      if (setting === 'enabled') manager.setEnabled(true);
      manager.updateDecorationsImmediate(editor);
      assert.equal(applied.get(keyword[0]).length, 1);
    });
  }
});
