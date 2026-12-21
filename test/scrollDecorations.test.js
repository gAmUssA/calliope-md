const assert = require('node:assert/strict');
const mock = require('mock-require');
const sinon = require('sinon');

class Range {
  constructor(a, b, c, d) {
    this.start = { line: a, character: b };
    this.end = { line: c, character: d };
  }
}

describe('scroll decoration coverage', () => {
  let manager;
  let types;
  let clock;
  let editors;

  function document(lineCount = 1000, uri = 'file:///scroll.md') {
    const lines = Array.from({ length: lineCount }, (_, i) => `**Line ${i}**`);
    lines[0] = '# Heading';
    return {
      version: 1, languageId: 'markdown', lineCount,
      uri: { toString: () => uri },
      getText: () => lines.join('\n'),
      lineAt: i => ({ text: lines[i] }),
    };
  }

  function editor(doc, start, end) {
    const result = {
      document: doc,
      selections: [{ active: { line: 0, character: 0 } }],
      visibleRanges: [new Range(start, 0, end, 0)],
      setDecorations: sinon.spy(),
    };
    editors.push(result);
    return result;
  }

  function scroll(target, start, end) {
    target.setDecorations.resetHistory();
    target.visibleRanges = [new Range(start, 0, end, 0)];
    manager.triggerUpdateDecorationsIfViewportChanged(target);
    clock.tick(200);
  }

  beforeEach(() => {
    editors = [];
    clock = sinon.useFakeTimers();
    mock('vscode', {
      Range, ThemeColor: class { constructor(id) { this.id = id; } },
      window: {
        get visibleTextEditors() { return editors; },
        createTextEditorDecorationType: options => ({ options, dispose() {} }),
        activeColorTheme: { kind: 1 },
      },
      workspace: { getConfiguration: () => ({ get: (_key, fallback) => fallback }) },
      MarkdownString: class { appendMarkdown() { return this; } appendText() { return this; } },
      DecorationRangeBehavior: { ClosedClosed: 1 }, ColorThemeKind: { Dark: 2, Light: 1 },
    });
    manager = mock.reRequire('../out/reading/decorations/decorationManager');
    types = manager.initializeDecorations();
  });

  afterEach(() => {
    manager.disposeDecorations();
    clock.restore();
    mock.stopAll();
  });

  for (const [name, start, end, nextStart, nextEnd] of [
    ['top', 0, 20, 2, 22],
    ['bottom', 970, 999, 975, 999],
    ['interior', 400, 420, 410, 430],
  ]) {
    it(`does not rewrite decorations on a covered ${name} scroll`, () => {
      const target = editor(document(), start, end);
      manager.updateDecorationsImmediate(target);
      scroll(target, nextStart, nextEnd);
      assert.equal(target.setDecorations.callCount, 0);
    });
  }

  it('does not rewrite a short document already covered in full', () => {
    const target = editor(document(6), 0, 5);
    manager.updateDecorationsImmediate(target);
    scroll(target, 0, 5);
    assert.equal(target.setDecorations.callCount, 0);
  });

  for (const [name, start, end] of [['above', 205, 225], ['below', 595, 615], ['outside', 700, 720]]) {
    it(`refills when scrolling ${name} the safe buffered interior`, () => {
      const target = editor(document(), 400, 420);
      manager.updateDecorationsImmediate(target);
      scroll(target, start, end);
      const hidden = target.setDecorations.getCalls().filter(c => c.args[0] === types.syntaxHidden);
      assert.ok(hidden.length > 0);
      assert.ok(hidden.at(-1).args[1].some(d => d.range.start.line === start));
    });
  }

  it('does not borrow coverage from another split showing the same document', () => {
    const doc = document();
    const left = editor(doc, 0, 20);
    const right = editor(doc, 600, 620);
    manager.updateDecorationsImmediate(left);
    manager.updateDecorationsImmediate(right);
    scroll(left, 600, 620);
    const hidden = left.setDecorations.getCalls().filter(c => c.args[0] === types.syntaxHidden);
    assert.ok(hidden.length > 0, 'the left split has never decorated the destination');
    assert.ok(hidden.at(-1).args[1].some(d => d.range.start.line === 600));
  });

  it('keeps each split coverage after another editor renders', () => {
    const doc = document();
    const left = editor(doc, 100, 120);
    const right = editor(doc, 600, 620);
    manager.updateDecorationsImmediate(left);
    manager.updateDecorationsImmediate(right);
    scroll(left, 110, 130);
    assert.equal(left.setDecorations.callCount, 0);
  });

  it('refreshes a new editor even when another split covers its viewport', () => {
    const doc = document();
    const first = editor(doc, 400, 420);
    manager.updateDecorationsImmediate(first);
    const second = editor(doc, 400, 420);
    scroll(second, 400, 420);
    assert.ok(second.setDecorations.called);
  });

  it('refreshes when the editor document version changes', () => {
    const target = editor(document(), 400, 420);
    manager.updateDecorationsImmediate(target);
    target.document.version++;
    scroll(target, 400, 420);
    assert.ok(target.setDecorations.called);
  });

  it('refreshes when an editor switches documents', () => {
    const target = editor(document(), 400, 420);
    manager.updateDecorationsImmediate(target);
    target.document = document(1000, 'file:///other.md');
    scroll(target, 400, 420);
    assert.ok(target.setDecorations.called);
  });

  it('forgets coverage when decorations are cleared or disposed', () => {
    const target = editor(document(), 400, 420);
    manager.updateDecorationsImmediate(target);
    manager.setEnabled(false);
    manager.updateDecorationsImmediate(target);
    manager.setEnabled(true);
    scroll(target, 400, 420);
    assert.ok(target.setDecorations.called);
    manager.disposeDecorations();
    manager.initializeDecorations();
    scroll(target, 400, 420);
    assert.ok(target.setDecorations.called);
  });

  it('writes shared marker sets once, preserving both headings and body markers', () => {
    const target = editor(document(6), 0, 5);
    for (const cursorLine of [5, 0]) {
      target.selections[0].active.line = cursorLine;
      target.setDecorations.resetHistory();
      manager.updateDecorationsImmediate(target);
      const calls = type => target.setDecorations.getCalls().filter(c => c.args[0] === type);
      assert.equal(calls(types.syntaxHidden).length, 1);
      assert.equal(calls(types.syntaxGhost).length, 1);
      assert.ok(calls(types.syntaxHidden)[0].args[1].some(d => d.range.start.line === 1));
      const headingType = cursorLine === 0 ? types.syntaxGhost : types.syntaxHidden;
      assert.ok(calls(headingType)[0].args[1].some(d => d.range.start.line === 0));
    }
  });
});
