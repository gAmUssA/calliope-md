const assert = require('assert').strict;
const path = require('path').posix;
const mock = require('mock-require');
const { parseMarkdown } = require('../out/parser/markdownParser');

class Uri {
  constructor(value) { const url = new URL(value); this.scheme = url.protocol.slice(0, -1); this.path = decodeURIComponent(url.pathname); }
  static parse(value) { return new Uri(value); }
  static joinPath(base, ...parts) { return new Uri(`${base.scheme}://${encodeURI(path.join(base.path, ...parts))}`); }
  toString() { return `${this.scheme}://${encodeURI(this.path)}`; }
}
class FileSystemError extends Error { constructor(code) { super(code); this.code = code; } }
class Range {
  constructor(a, b, c, d) { this.start = { line: a, character: b }; this.end = { line: c, character: d }; }
  contains(p) { return p.line === this.start.line && p.character >= this.start.character && p.character <= this.end.character; }
}

describe('Wikilink consumers', () => {
  let provider;
  let hoverProvider;
  let decorate;
  let formatOspl;
  let files;
  let stats;
  let listings;
  let fsFailure;
  let listingFailure;
  let uriFailure;
  let revision = 0;

  beforeEach(() => {
    stats = listings = 0;
    files = { '/vault/note-1.md': 1, '/vault/about.md': 1, '/vault/folder': 2, '/vault/folder/Nested.md': 1 };
    fsFailure = undefined;
    listingFailure = undefined;
    uriFailure = undefined;
    mock('vscode', {
      Uri: { parse: value => { if (uriFailure) throw uriFailure; return Uri.parse(value); }, joinPath: Uri.joinPath },
      Range, FileSystemError, FileType: { File: 1, Directory: 2 },
      DocumentLink: function DocumentLink(range, target) { this.range = range; this.target = target; },
      MarkdownString: function MarkdownString() {
        this.value = '';
        this.appendText = text => { this.value += text; };
        this.appendMarkdown = text => { this.value += text; };
      },
      Hover: function Hover(contents) { this.contents = contents; },
      TextEdit: { replace: (range, newText) => ({ range, newText }) },
      workspace: {
        getWorkspaceFolder: () => ({ uri: Uri.parse('file:///vault') }),
        fs: {
          stat: async uri => {
            stats++;
            if (fsFailure) throw fsFailure;
            if (!files[uri.path]) throw new FileSystemError('FileNotFound');
            return { type: files[uri.path] };
          },
          readDirectory: async uri => {
            listings++;
            if (listingFailure) throw listingFailure;
            if (fsFailure) throw fsFailure;
            if (uri.path !== '/vault' && files[uri.path] !== 2) throw new FileSystemError('FileNotFound');
            return Object.entries(files).filter(([p]) => path.dirname(p) === uri.path).map(([p, type]) => [path.basename(p), type]);
          },
        },
      },
    });
    provider = new (mock.reRequire('../out/providers/linkProvider').MarkdownLinkProvider)();
    hoverProvider = new (mock.reRequire('../out/providers/hoverProvider').MarkdownHoverProvider)();
    decorate = mock.reRequire('../out/decorations/links').createLinkDecorations;
    formatOspl = mock.reRequire('../out/formatters/osplFormatter').formatOsplInDocument;
  });
  afterEach(() => mock.stopAll());

  function document(text, uri = 'file:///vault/current.md') {
    return { uri: Uri.parse(uri), version: ++revision, getText: () => text };
  }

  it('hides the target and brackets while preserving the alias', () => {
    const text = '[[note-1|First Note]]';
    const result = decorate(parseMarkdown(text).links, { selections: [{ active: { line: 1, character: 0 } }] });
    assert.deepEqual(result.linkText[0].range.start, { line: 0, character: 9 });
    assert.deepEqual(result.linkText[0].range.end, { line: 0, character: 19 });
    assert.deepEqual(result.syntaxHidden.map(d => text.slice(d.range.start.character, d.range.end.character)), ['[[note-1|', ']]']);
  });

  it('reveals the whole syntax while editing the label', () => {
    const result = decorate(parseMarkdown('[[About]]').links, { selections: [{ active: { line: 0, character: 4 } }] });
    assert.deepEqual(result.syntaxHidden, []);
    assert.deepEqual(result.syntaxGhost, []);
  });

  it('opens the relative Markdown file over the alias range', async () => {
    const [link] = await provider.provideDocumentLinks(document('[[note-1|First Note]]'), {});
    assert.equal(link.target.toString(), 'file:///vault/note-1.md');
    assert.equal(link.range.start.character, 9);
    assert.equal(link.range.end.character, 19);
  });

  it('finds a unique case-insensitive filename for the issue example', async () => {
    const [link] = await provider.provideDocumentLinks(document('[[About]]'), {});
    assert.equal(link.target.toString(), 'file:///vault/about.md');
  });

  it('finds a root-relative folder link from a nested document', async () => {
    const [link] = await provider.provideDocumentLinks(document('[[folder/nested]]', 'file:///vault/sub/current.md'), {});
    assert.equal(link.target.toString(), 'file:///vault/folder/Nested.md');
  });

  it('prefers exact spelling and does not guess between ambiguous case matches', async () => {
    files['/vault/About.md'] = 1;
    const links = await provider.provideDocumentLinks(document('[[About]] [[ABOUT]]'), {});
    assert.equal(links[0].target.toString(), 'file:///vault/About.md');
    assert.equal(links[1].target.toString(), 'file:///vault/ABOUT.md');
  });

  it('keeps spaces and percent characters in filenames', async () => {
    files['/vault/100% Ready.md'] = 1;
    const [link] = await provider.provideDocumentLinks(document('[[100% Ready]]'), {});
    assert.equal(link.target.path, '/vault/100% Ready.md');
  });

  it('shares lookups only within one request and preserves each alias range', async () => {
    const doc = document(Array(100).fill('[[Missing]]').join(' ') + ' [[Missing|Alias]] [[Other]]');
    const links = await provider.provideDocumentLinks(doc, {});
    assert.equal(links.length, 102);
    assert.notEqual(links[0].range.start.character, links[100].range.start.character);
    assert.equal(stats, 2);
    assert.equal(listings, 1);
    files['/vault/missing.md'] = 1;
    const updated = await provider.provideDocumentLinks(doc, {});
    assert.equal(updated[0].target.path, '/vault/missing.md');
    assert.equal(listings, 2);
  });

  it('stops after a cancelled stat before requesting a directory', async () => {
    const token = { get isCancellationRequested() { return stats > 0; } };
    assert.deepEqual(await provider.provideDocumentLinks(document('[[Missing]] [[Other]]'), token), []);
    assert.equal(stats, 1);
    assert.equal(listings, 0);
  });

  it('shares a missing directory result and propagates unexpected listing errors', async () => {
    listingFailure = new FileSystemError('FileNotFound');
    const doc = document('[[Missing]] [[Other]]');
    const links = await provider.provideDocumentLinks(doc, {});
    assert.deepEqual(links.map(link => link.target.path), ['/vault/Missing.md', '/vault/Other.md']);
    assert.equal(listings, 1);
    listingFailure = new Error('directory unavailable');
    await assert.rejects(() => provider.provideDocumentLinks(doc, {}), /directory unavailable/);
  });

  it('keeps unresolved notes as predictable relative paths', async () => {
    const [link] = await provider.provideDocumentLinks(document('[[Missing]]'), {});
    assert.equal(link.target.toString(), 'file:///vault/Missing.md');
  });

  it('does not resolve relative files from unsaved documents', async () => {
    const links = await provider.provideDocumentLinks(document('[[About]]', 'untitled:///Untitled-1'), {});
    assert.deepEqual(links, []);
  });

  it('honors cancellation before doing filesystem work', async () => {
    fsFailure = new Error('filesystem must not be called');
    assert.deepEqual(await provider.provideDocumentLinks(document('[[About]]'), { isCancellationRequested: true }), []);
  });

  it('propagates unexpected filesystem failures', async () => {
    fsFailure = new Error('provider unavailable');
    await assert.rejects(async () => provider.provideDocumentLinks(document('[[About]]'), {}), /provider unavailable/);
  });

  it('shows the note target as untrusted plain text in the hover', () => {
    const hover = hoverProvider.provideHover(document('[[note-1|First Note]]'), { line: 0, character: 12 }, {});
    assert.equal(hover.contents.value, 'Note: note-1.md');
    assert.notEqual(hover.contents.isTrusted, true);
  });

  it('preserves ordinary HTTPS link navigation', async () => {
    const [link] = await provider.provideDocumentLinks(document('[Web](https://example.com)'), {});
    assert.equal(link.target.scheme, 'https');
  });

  it('skips known URI validation errors', async () => {
    uriFailure = new Error('[UriError]: invalid URI');
    assert.deepEqual(await provider.provideDocumentLinks(document('[Web](https://example.com)'), {}), []);
  });

  it('propagates unexpected URI errors', async () => {
    uriFailure = new Error('unexpected URI failure');
    await assert.rejects(() => provider.provideDocumentLinks(document('[Web](https://example.com)'), {}), /unexpected URI failure/);
  });

  for (const wiki of ['[[note|First sentence. Second sentence.]]', '[[First sentence. Second sentence.]]', '[[note|First **sentence**. Second sentence.]]']) {
    it(`does not split inside ${wiki} during OSPL formatting`, () => {
      const source = `${wiki} is here. Next sentence.`;
      const edits = formatOspl({ getText: () => source, lineAt: () => ({ text: source }) });
      assert.equal(edits.length, 1);
      assert.equal(edits[0].newText, `${wiki} is here.\nNext sentence.`);
    });
  }
});
