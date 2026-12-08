const assert = require('assert').strict;
const mock = require('mock-require');
const { parseMarkdown } = require('../out/parser/markdownParser');
function Range(a,b,c,d) { this.start={line:a,character:b};this.end={line:c,character:d}; }
const text = '> [!WARNING]- Careful\n> First sentence. Second sentence.\n>\n> Last paragraph.';
function document(source) { const lines=source.split('\n'); return { version:1, languageId:'markdown', uri:{toString:()=> 'file:///callouts.md'}, lineCount:lines.length, lineAt:i=>({text:lines[i]}), getText:r=>r?lines[r.start.line].slice(r.start.character,r.end.character):source }; }
describe('callouts', () => {
  afterEach(()=>mock.stopAll());
  for(const kind of ['NOTE','TIP','IMPORTANT','WARNING','CAUTION']) {
    it(`recognizes ${kind}, title and collapse preference`,()=>{
      const b=parseMarkdown(`> [!${kind}]- Custom\n> Body`).blockquotes[0];
      assert.equal(b.callout.kind,kind.toLowerCase());assert.equal(b.callout.title,'Custom');assert.equal(b.callout.collapsed,true);
    });
  }
  it('recognizes only the inner header when a nested callout starts its parent', () => {
    const blocks = parseMarkdown('> > [!TIP]\n> > Body').blockquotes;
    assert.equal(blocks.filter(block => block.callout).length, 1);
    assert.equal(blocks[0].callout, undefined);
    assert.equal(blocks[1].callout.kind, 'tip');
  });
  it('accepts extra quote whitespace but excludes indented code', () => {
    assert.equal(parseMarkdown('>  [!NOTE]\n> Body').blockquotes[0].callout.kind, 'note');
    assert.equal(parseMarkdown('>     [!NOTE]\n>     Code').blockquotes[0].callout, undefined);
  });
  it('handles lowercase, default titles, expanded markers and CRLF',()=>{
    const b=parseMarkdown('> [!tip]+\r\n> Body').blockquotes[0];
    assert.equal(b.callout.title,'Tip');assert.equal(b.callout.collapsed,false);
  });
  for(const source of ['> [!UNKNOWN]\n> Body','> Ordinary\n> [!NOTE]','```\n> [!NOTE]\n```','---\nx: > [!NOTE]\n---','+++\nx = "> [!TIP]"\n+++']) {
    it(`ignores non-callouts ${JSON.stringify(source)}`,()=>assert.equal(parseMarkdown(source).blockquotes.filter(b=>b.callout).length,0));
  }
  function load(){
    mock('vscode',{Range,TextEdit:{replace:(range,newText)=>({range,newText})}});
    return mock.reRequire('../out/decorations/blockquotes');
  }
  it('styles a callout without ordinary quote italics and hides the header marker',()=>{
    const m=load(),d=document(text),r=m.createBlockquoteDecorations(parseMarkdown(text).blockquotes,{document:d,selections:[]});
    assert.equal(r.calloutBorders.Warning.length,4);assert.equal(r.blockquoteItalic.length,0);assert.equal(r.calloutTitle.length,1);
    assert.ok(r.syntaxHidden.some(x=>d.getText(x.range)==='[!WARNING]- '));
  });
  it('reveals the header marker on the cursor line',()=>{
    const m=load(),d=document(text),r=m.createBlockquoteDecorations(parseMarkdown(text).blockquotes,{document:d,selections:[{active:{line:0,character:5}}]});
    assert.ok(!r.syntaxHidden.some(x=>d.getText(x.range).includes('[!WARNING]')));
    assert.equal(r.calloutTitle[0].renderOptions,undefined);
  });
  it('falls back to ordinary quotes when callouts are disabled',()=>{
    const m=load(),d=document(text),r=m.createBlockquoteDecorations(parseMarkdown(text).blockquotes,{document:d,selections:[]},true,false);
    assert.equal(r.calloutBorders.Warning.length,0);assert.equal(r.blockquoteBorder.length,1);assert.equal(r.blockquoteItalic.length,1);
  });
  it('gives nested callouts their own style without overlapping borders',()=>{
    const source='> [!NOTE]\n> Outer\n>\n> > [!TIP]\n> > Inner';const m=load(),d=document(source);
    const r=m.createBlockquoteDecorations(parseMarkdown(source).blockquotes,{document:d,selections:[]});
    assert.equal(r.calloutBorders.Note.length,3);assert.equal(r.calloutBorders.Tip.length,2);
  });
  it('formats body sentences without changing header syntax or titles',()=>{
    load();const m=mock.reRequire('../out/formatters/osplFormatter');const edits=m.formatOsplInDocument(document(text));
    assert.equal(edits.length,1);assert.equal(edits[0].range.start.line,1);assert.equal(edits[0].newText,'First sentence.\n> Second sentence.');
  });
  it('provides body-only fold ranges and excludes single-line callouts',()=>{
    mock('vscode',{FoldingRange:function(start,end){this.start=start;this.end=end;},workspace:{getConfiguration:()=>({get:(k,v)=>v})}});
    const {CalloutFoldingProvider}=mock.reRequire('../out/providers/calloutFolding');
    assert.deepEqual(new CalloutFoldingProvider().provideFoldingRanges(document(text)).map(r=>[r.start,r.end]),[[0,3]]);
    assert.deepEqual(new CalloutFoldingProvider().provideFoldingRanges({...document('> [!TIP]'),version:2}),[]);
  });
});

describe('native callout folding lifecycle', () => {
  afterEach(() => mock.stopAll());

  function setup({ settings = {}, selection = 0, source = '> [!NOTE]-\n> Body\n\n> [!TIP]+\n> Body' } = {}) {
    const doc = document(source);
    const editor = { document: doc, selections: [{ start: { line: selection }, end: { line: selection } }] };
    const calls = [];
    const handlers = {};
    let provider;
    const api = {
      FoldingRange: function(start, end) { this.start = start; this.end = end; },
      EventEmitter: function() {
        this.event = () => ({ dispose() {} });
        this.fire = () => calls.push(['changed']);
        this.dispose = () => {};
      },
      workspace: {
        getConfiguration: section => ({ get: (key, fallback) => settings[`${section}.${key}`] ?? fallback }),
        onDidChangeConfiguration: cb => { handlers.config = cb; return { dispose() {} }; }
      },
      languages: {
        registerFoldingRangeProvider: (_selector, value) => { provider = value; return { dispose() {} }; }
      },
      commands: {
        executeCommand: async (name, args) => {
          calls.push([name, args]);
          if (name === 'vscode.executeFoldingRangeProvider') return provider.provideFoldingRanges(doc);
        }
      },
      window: {
        createOutputChannel: () => ({ error: message => calls.push(['error', message]) }),
        activeTextEditor: editor,
        onDidChangeActiveTextEditor: cb => { handlers.active = cb; return { dispose() {} }; }
      }
    };
    mock('vscode', api);
    const module = mock.reRequire('../out/providers/calloutFolding');
    const context = { subscriptions: [] };
    module.registerCalloutFolding(context);
    return { calls, handlers, api, doc, editor, module, context, provider };
  }

  const settle = () => new Promise(resolve => setImmediate(resolve));
  const folds = state => state.calls.filter(call => call[0] === 'editor.fold');

  it('collapses only minus callouts once and preserves later manual choices', async () => {
    const state = setup();
    await settle();
    assert.deepEqual(folds(state), [['editor.fold', { levels: 1, selectionLines: [0] }]]);
    state.handlers.active(state.editor);
    state.doc.version++;
    state.handlers.config();
    state.module.refreshCalloutFolding();
    state.handlers.active(state.editor);
    await settle();
    assert.equal(folds(state).length, 1);
    assert.equal(state.calls.filter(call => call[0] === 'changed').length, 2);
  });

  for (const settings of [
    { 'editor.folding': false },
    { 'editor.foldingStrategy': 'indentation' },
    { 'calliope.enabled': false },
    { 'calliope.renderCallouts': false },
    { 'calliope.renderBlockquotes': false }
  ]) {
    it(`respects disabled folding or rendering: ${JSON.stringify(settings)}`, async () => {
      const state = setup({ settings });
      await settle();
      assert.equal(folds(state).length, 0);
      assert.equal(state.calls.length, 0);
      if (Object.keys(settings)[0].startsWith('calliope.')) {
        assert.deepEqual(state.provider.provideFoldingRanges(state.doc), []);
      }
    });
  }

  it('reports a rejected fold command and permits retry on revisit', async () => {
    const state = setup();
    const execute = state.api.commands.executeCommand;
    state.api.commands.executeCommand = async (name, args) => {
      if (name === 'editor.fold') throw new Error('Command rejected');
      return execute(name, args);
    };
    await settle();
    assert.equal(folds(state).length, 0);
    assert.match(state.calls.find(call => call[0] === 'error')[1], /Command rejected.*Reopen/);
    state.api.commands.executeCommand = execute;
    state.handlers.active(state.editor);
    await settle();
    assert.equal(folds(state).length, 1);
  });

  it('leaves selected bodies open so the caret does not move', async () => {
    const state = setup({ selection: 1 });
    await settle();
    assert.equal(folds(state).length, 0);
  });

  it('leaves plus and unmarked callouts expanded', async () => {
    const state = setup({ source: '> [!NOTE]+\n> Body\n\n> [!TIP]\n> Body' });
    await settle();
    assert.equal(folds(state).length, 0);
    assert.equal(state.provider.provideFoldingRanges(state.doc).length, 2);
  });

  it('ignores stale asynchronous results after an editor switch', async () => {
    const state = setup();
    state.api.window.activeTextEditor = undefined;
    await settle();
    assert.equal(folds(state).length, 0);
    state.api.window.activeTextEditor = state.editor;
    state.handlers.active(state.editor);
    await settle();
    assert.equal(folds(state).length, 1);
  });

  it('does not apply stale ranges after an edit or duplicate concurrent initialization', async () => {
    const state = setup();
    state.handlers.active(state.editor);
    state.doc.version++;
    await settle();
    assert.equal(folds(state).length, 0);
    state.handlers.active(state.editor);
    state.handlers.active(state.editor);
    await settle();
    assert.equal(folds(state).length, 1);
  });
});
