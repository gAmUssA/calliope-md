const assert = require('assert').strict;
const mock = require('mock-require');
const { parseMarkdown } = require('../out/parser/markdownParser');

function Range(startLine, startChar, endLine, endChar) {
  this.start = { line: startLine, character: startChar };
  this.end = { line: endLine, character: endChar };
}

describe('frontmatter consumers', () => {
  let createMetadataDecorations;
  let formatOsplInDocument;

  before(() => {
    mock('vscode', { Range, TextEdit: { replace: (range, newText) => ({ range, newText }) } });
    ({ createMetadataDecorations } = mock.reRequire('../out/decorations/metadata'));
    ({ formatOsplInDocument } = mock.reRequire('../out/formatters/osplFormatter'));
  });

  after(() => mock.stopAll());

  for (const delimiter of ['---', '+++']) {
    const text = [delimiter, 'title = "First sentence. Second sentence."',
      'summary = "Another sentence. Last sentence."', delimiter,
      'Body sentence. Next sentence.'].join('\n');

    it(`dims the entire ${delimiter} block when the cursor is outside`, () => {
      const metadata = parseMarkdown(text).metadata;
      const decorations = createMetadataDecorations(metadata, {
        selections: [{ active: { line: 4, character: 0 } }],
      });
      assert.equal(decorations.metadataDim.length, 1);
      assert.deepEqual(decorations.metadataDim[0].range.start, { line: 0, character: 0 });
      assert.equal(decorations.metadataDim[0].range.end.line, 3);
    });

    for (const line of [1, 2]) {
      it(`reveals ${delimiter} content while editing line ${line + 1}`, () => {
        const decorations = createMetadataDecorations(parseMarkdown(text).metadata, {
          selections: [{ active: { line, character: 12 } }],
        });
        assert.deepEqual(decorations.metadataDim, []);
      });
    }

    for (const newline of ['\n', '\r\n']) {
      it(`preserves ${delimiter} metadata and formats adjacent body with ${JSON.stringify(newline)}`, () => {
        const source = text.replace(/\n/g, newline);
        const lines = source.split(newline);
        const edits = formatOsplInDocument({
          getText: () => source,
          lineAt: (line) => ({ text: lines[line] }),
        });
        assert.equal(edits.length, 1);
        assert.deepEqual(edits[0].range.start, { line: 4, character: 0 });
        assert.deepEqual(edits[0].range.end, { line: 4, character: 29 });
        assert.equal(edits[0].newText, 'Body sentence.\nNext sentence.');
      });
    }
  }
});
