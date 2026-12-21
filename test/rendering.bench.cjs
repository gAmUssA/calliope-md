const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { buildSync } = require('esbuild');
const mock = require('mock-require');
const sinon = require('sinon');

function main() {
  const root = path.resolve(__dirname, '..');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'calliope-bench-'));
  class Range {
    constructor(a, b, c, d) { this.start = { line: a, character: b }; this.end = { line: c, character: d }; }
  }
  const visibleTextEditors = [];
  mock('vscode', {
    Range, ThemeColor: class { constructor(id) { this.id = id; } },
    window: { visibleTextEditors, createTextEditorDecorationType: () => ({ dispose() {} }), activeColorTheme: { kind: 1 } },
    workspace: { getConfiguration: () => ({ get: (key, fallback) => key === 'renderTables' ? true : fallback }) },
    MarkdownString: class { appendMarkdown() { return this; } appendText() { return this; } },
    DecorationRangeBehavior: { ClosedClosed: 1 },
    ColorThemeKind: { Dark: 2, Light: 1 },
  });
  try {
    buildSync({ entryPoints: [path.join(root, 'src/decorations/decorationManager.ts')], outfile: path.join(temp, 'manager.cjs'), bundle: true, platform: 'node', format: 'cjs', external: ['vscode'], logLevel: 'silent' });
    const manager = require(path.join(temp, 'manager.cjs'));
    manager.initializeDecorations();
    const rows = [
      '# A reading list', '', 'A **short** note with [a link](https://example.com).',
      '- [ ] Review the draft', 'Use `ts:const count = 42; // items` here.',
      'Try `py:print("hello", 12)` next.', '<b>Remember</b> to press <kbd>Ctrl</kbd>.', '',
    ];
    const results = [];
    for (const lines of [100, 1000, 5000, 2504]) {
      const table = lines === 2504;
      const content = table
        ? ['outside text', '', '| Name | State | ID |', '| --- | --- | --- |', ...Array.from({ length: 2500 }, (_, i) => '| Item | Done | ' + i + ' |')]
        : Array.from({ length: lines }, (_, i) => rows[i % rows.length]);
      const text = content.join('\n');
      let fullReads = 0;
      let ranges = 0;
      const offsets = [0];
      for (let i = 0; i < content.length - 1; i++) offsets.push(offsets[i] + content[i].length + 1);
      function readDocument() { fullReads++; return text; }
      const doc = {
        version: 1, languageId: 'markdown', lineCount: lines,
        uri: { toString: () => `file:///bench-${lines}.md` },
        getText: range => range ? text.slice(offsets[range.start.line] + range.start.character, offsets[range.end.line] + range.end.character) : readDocument(),
        lineAt: i => ({ text: content[i] }),
      };
      const editor = { document: doc, selections: [{ active: { line: 0, character: 0 } }], visibleRanges: [new Range(0, 0, 40, 0)], setDecorations(_type, values) { ranges += values.length; } };
      visibleTextEditors[0] = editor;
      for (const mode of table ? ['tableCursor'] : ['edit', 'cursor']) {
        const trials = [];
        for (let trial = 0; trial < 3; trial++) {
          const samples = [];
          for (let i = 0; i < 35; i++) {
            if (mode === 'edit') doc.version++;
            ranges = 0;
            if (table) editor.selections[0].active.character = i % 2;
            else editor.selections[0].active.line = i % 40;
            const start = performance.now();
            manager.updateDecorationsImmediate(editor);
            const elapsed = performance.now() - start;
            if (i >= 5) samples.push(elapsed);
          }
          samples.sort((a, b) => a - b);
          trials.push({ medianMs: +samples[15].toFixed(3), p95Ms: +samples[28].toFixed(3) });
        }
        results.push({ lines, mode, trials, ranges });
      }
      if (table) continue;
      const clock = sinon.useFakeTimers();
      try {
        fullReads = 0;
        for (let i = 0; i < 12; i++) {
          doc.version++;
          manager.triggerUpdateDecorationsForDocument(doc);
          manager.updateDecorationsForSelection(editor);
          clock.tick(45);
        }
        clock.tick(200);
        results.push({ lines, mode: 'typing', edits: 12, fullReads });
      } finally {
        clock.restore();
      }
    }
    manager.disposeDecorations();
    process.stdout.write(JSON.stringify({ node: process.version, platform: `${os.platform()} ${os.arch()}`, cpu: os.cpus()[0].model, scope: 'parse + decoration construction; VS Code IPC and painting excluded', results }, null, 2) + '\n');
  } finally {
    mock.stopAll();
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

if (require.main === module) main();
