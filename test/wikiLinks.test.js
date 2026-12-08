const assert = require('assert').strict;
const { parseMarkdown } = require('../out/parser/markdownParser');

describe('Wikilink parsing', () => {
  it('parses the issue examples with exact label and syntax ranges', () => {
    const text = '[[note-1|First Note]] and [[About]]';
    const links = parseMarkdown(text).links;
    assert.equal(links.length, 2);
    assert.deepEqual(links.map(link => [link.syntax, link.url]), [
      ['wiki', 'note-1.md'], ['wiki', 'About.md'],
    ]);
    for (const [i, label] of ['First Note', 'About'].entries()) {
      const link = links[i];
      assert.equal(text.slice(link.textRange.start.offset, link.textRange.end.offset), label);
      assert.equal(text.slice(link.range.start.offset, link.range.end.offset), i === 0 ? '[[note-1|First Note]]' : '[[About]]');
    }
    assert.equal(text.slice(links[0].openBracketRange.start.offset, links[0].openBracketRange.end.offset), '[[note-1|');
    assert.equal(text.slice(links[0].closeBracketRange.start.offset, links[0].urlPartRange.end.offset), ']]');
  });

  it('preserves spaces, explicit extensions and relative folders', () => {
    const links = parseMarkdown('[[My Note]] [[notes/First.md| One ]] [[../Other]]').links;
    assert.deepEqual(links.map(link => link.url), ['My Note.md', 'notes/First.md', '../Other.md']);
  });

  it('keeps positions correct after Unicode and CRLF', () => {
    const text = '😀 intro\r\n[[About]]';
    const [link] = parseMarkdown(text).links;
    assert.ok(link);
    assert.deepEqual(link.range.start, { line: 2, column: 1, offset: 10 });
    assert.deepEqual(link.textRange.start, { line: 2, column: 3, offset: 12 });
  });

  it('treats label markup as literal text rather than overlapping emphasis', () => {
    const parsed = parseMarkdown('[[note|First **bold** note]]');
    assert.equal(parsed.links.length, 1);
    assert.deepEqual(parsed.emphasis, []);
  });

  it('preserves ordinary links and surrounding Markdown', () => {
    const parsed = parseMarkdown('# [[About]]\n\n**Before** [[note]] [Web](https://example.com)');
    assert.equal(parsed.headers.length, 1);
    assert.equal(parsed.emphasis.length, 1);
    assert.deepEqual(parsed.links.map(link => link.url), ['About.md', 'note.md', 'https://example.com']);
  });

  for (const text of [
    '`[[code]]`', '```md\n[[code]]\n```', '    [[code]]',
    '---\ntitle: [[metadata]]\n---', '+++\ntitle = "[[metadata]]"\n+++',
    '[label [[nested]]](https://example.com)', '![alt [[nested]]](image.png)',
    '<!-- [[comment]] -->', '<div>\n[[html]]\n</div>',
    '\\[[escaped]]', '![[embed]]', '[[[nested]]]', '[[unfinished',
    '[[]]', '[[note|]]', '[[|label]]', '[[a|b|c]]', '[[multi\nline]]',
    '[[https://example.com]]', '[[command:evil]]', '[[note#Heading]]', '[[#^block]]',
  ]) {
    it(`does not create Wikilinks for ${JSON.stringify(text)}`, () => {
      assert.equal(parseMarkdown(text).links.filter(link => link.syntax === 'wiki').length, 0);
    });
  }
});
