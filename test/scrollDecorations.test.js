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

  it('refills the latest viewport during a continuous scroll without touching the other split', () => {
    const doc = document();
    const target = editor(doc, 0, 20);
    const other = editor(doc, 0, 20);
    manager.updateDecorationsImmediate(target);
    target.setDecorations.resetHistory();
    for (let line = 300; line <= 750; line += 150) {
      target.visibleRanges = [new Range(line, 0, line + 20, 0)];
      manager.triggerUpdateDecorationsIfViewportChanged(target);
      clock.tick(4);
    }
    const hidden = target.setDecorations.getCalls().filter(c => c.args[0] === types.syntaxHidden);
    assert.equal(hidden.length, 1);
    assert.ok(hidden[0].args[1].some(d => d.range.start.line === 600));
    assert.equal(other.setDecorations.called, false);
  });

  it('decorates both sides of a fold without filling the hidden gap', () => {
    const target = editor(document(), 0, 20);
    manager.updateDecorationsImmediate(target);
    target.setDecorations.resetHistory();
    target.visibleRanges = [new Range(0, 0, 0, 0), new Range(800, 0, 823, 0)];
    manager.triggerUpdateDecorationsIfViewportChanged(target);
    clock.tick(16);
    const hidden = target.setDecorations.getCalls().find(c => c.args[0] === types.syntaxHidden);
    const lines = hidden.args[1].map(d => d.range.start.line);
    assert.ok(lines.includes(1) && lines.includes(823));
    assert.ok(!lines.includes(400));
    target.setDecorations.resetHistory();
    manager.triggerUpdateDecorationsIfViewportChanged(target);
    clock.tick(200);
    assert.equal(target.setDecorations.called, false);
  });

  for (const reason of ['close', 'dispose', 'hidden', 'switch']) {
    it(`drops a queued viewport refresh on ${reason}`, () => {
      const target = editor(document(), 0, 20);
      manager.triggerUpdateDecorationsIfViewportChanged(target);
      if (reason === 'close') manager.cancelUpdatesForDocument(target.document.uri.toString());
      if (reason === 'dispose') manager.disposeDecorations();
      if (reason === 'hidden') editors = [];
      if (reason === 'switch') target.document = document(10, 'file:///next.md');
      clock.tick(200);
      assert.equal(target.setDecorations.called, false);
    });
  }

  it('keeps newly typed text outside hidden marker edges during the debounce', () => {
    assert.equal(types.syntaxHidden.options.rangeBehavior, 1);
  });

  it('leaves a pending edit intact when one pane jumps outside coverage', () => {
    const doc = document();
    const first = editor(doc, 0, 25);
    const other = editor(doc, 0, 25);
    manager.updateDecorationsImmediate(first);
    first.setDecorations.resetHistory();
    doc.version++;
    manager.triggerUpdateDecorationsForDocument(doc);
    first.visibleRanges = [new Range(700, 0, 725, 0)];
    manager.triggerUpdateDecorationsIfViewportChanged(first);
    clock.tick(16);
    assert.ok(first.setDecorations.called);
    assert.equal(other.setDecorations.called, false);
    clock.tick(150);
    assert.ok(other.setDecorations.called);
  });

  it('waits for a visible span before a viewport refresh', () => {
    const target = editor(document(), 0, 20);
    target.visibleRanges = [];
    manager.triggerUpdateDecorationsIfViewportChanged(target);
    clock.tick(200);
    assert.equal(target.setDecorations.called, false);
    scroll(target, 10, 30);
    assert.ok(target.setDecorations.called);
  });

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
