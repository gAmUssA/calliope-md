const assert = require('assert').strict;
const mock = require('mock-require');
const { parseMarkdown } = require('../out/parser/markdownParser');

function Range(a, b, c, d) {
  this.start = typeof a === 'number' ? { line: a, character: b } : a;
  this.end = typeof a === 'number' ? { line: c, character: d } : b;
}

async function render(mode, code = 'graph TD\nAlpha --> Beta', theme = 2) {
  let rendered;
  const ready = new Promise(resolve => { rendered = resolve; });
  const errors = [];
  mock('vscode', {
    Range,
    ThemeColor: function ThemeColor(id) { this.id = id; },
    ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3 },
    Uri: { parse: value => ({ toString: () => value }) },
    window: {
      activeColorTheme: { kind: theme },
      createOutputChannel: () => ({ warn() {}, error: message => errors.push(message) }),
    },
    workspace: { getConfiguration: () => ({ get: (key, fallback) => key === 'mermaidRenderMode' ? mode : fallback }) },
    commands: { executeCommand: () => { rendered(); return Promise.resolve(); } },
    MarkdownString: function MarkdownString() {
      this.value = '';
      this.appendCodeblock = code => { this.value += code; };
      this.appendMarkdown = text => { this.value += text; };
    },
    Hover: function Hover(contents) { this.contents = contents; },
  });
  const mod = mock.reRequire('../out/decorations/mermaidDiagrams');
  const source = `Intro\n\n\`\`\`mermaid\n${code}\n\`\`\`\n`;
  const lines = source.split('\n');
  const document = {
    uri: { toString: () => 'file:///diagram.md' },
    lineCount: lines.length,
    lineAt: n => ({ text: lines[n] }),
  };
  const editor = { document, selections: [{ active: { line: 0, character: 0 } }] };
  const blocks = parseMarkdown(source).fencedCodes;
  mod.createMermaidDiagramDecorations(blocks, editor);
  await ready;
  return {
    decorations: mod.createMermaidDiagramDecorations(blocks, editor),
    hover: new mod.MermaidHoverProvider().provideHover(document, { line: 2 }),
    errors,
  };
}

describe('bundled Mermaid renderer', () => {
  afterEach(() => mock.stopAll());

  for (const mode of ['svg', 'auto']) {
    for (const theme of [1, 2]) {
      it(`renders a real SVG in ${mode} mode with theme ${theme}`, async () => {
        const { decorations, errors } = await render(mode, undefined, theme);
        assert.deepEqual(errors, []);
        const image = decorations.mermaidRendered.find(d => d.renderOptions?.before?.contentIconPath);
        assert.ok(image, 'diagram should have an SVG decoration');
        const svg = decodeURIComponent(image.renderOptions.before.contentIconPath.toString());
        assert.match(svg, /<svg/);
        assert.match(svg, /Alpha/);
        assert.match(svg, /Beta/);
        assert.match(svg, theme === 2 ? /#d4d4d4/ : /#333333/);
      });
    }
  }

  it('renders real ASCII art in the hover', async () => {
    const { decorations, hover, errors } = await render('ascii');
    assert.deepEqual(errors, []);
    assert.equal(decorations.mermaidRendered.length, 1);
    assert.match(hover.contents.value, /Alpha/);
    assert.match(hover.contents.value, /Beta/);
    assert.match(hover.contents.value, /[┌┐└┘]/);
  });

  it('leaves invalid diagram source visible and logs the rendering failure', async () => {
    const { decorations, errors } = await render('auto', 'this is not a diagram');
    assert.deepEqual(decorations.mermaidRendered, []);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /Mermaid rendering/);
  });
});
