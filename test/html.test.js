const assert = require('node:assert/strict');
const { parseMarkdown } = require(process.env.CALLIOPE_PARSER_BUNDLE || '../out/parser/markdownParser');

describe('bounded HTML rendering', () => {
  const contents = (text, elements) => elements.map(e => text.slice(e.contentRange.start.offset, e.contentRange.end.offset));
  it('maps single-line formatting and keyboard hints to existing elements', () => {
    const text = 'Use <b>bold</b>, <em>emphasis</em>, <del>old</del>, <kbd>Ctrl</kbd>.';
    const parsed = parseMarkdown(text);
    assert.deepEqual(contents(text, parsed.emphasis), ['bold', 'emphasis', 'old']);
    assert.deepEqual(parsed.emphasis.map(e => e.variant), ['bold', 'italic', 'strikethrough']);
    assert.deepEqual(contents(text, parsed.inlineCodes), ['Ctrl']);
  });
  it('keeps both heading delimiters available for reveal', () => {
    const text = '<h2>Reading list</h2>';
    const [heading] = parseMarkdown(text).headers;
    assert.equal(heading.level, 2);
    assert.equal(text.slice(heading.syntaxRange.start.offset, heading.syntaxRange.end.offset), '<h2>');
    assert.equal(text.slice(heading.closeSyntaxRange.start.offset, heading.closeSyntaxRange.end.offset), '</h2>');
  });
  it('keeps Markdown link positions correct far into a CRLF document', () => {
    const text = 'Earlier prose.\r\n'.repeat(1000) + '😀 [first\r\nsecond](https://example.com)';
    const [link] = parseMarkdown(text).links;
    assert.equal(link.openBracketRange.start.line, 1001);
    assert.equal(link.openBracketRange.start.column, 4);
    assert.equal(link.closeBracketRange.start.line, 1002);
    assert.equal(link.closeBracketRange.start.column, 7);
    assert.equal(text.slice(link.textRange.start.offset, link.textRange.end.offset), 'first\r\nsecond');
  });
  it('supports nested formatting and preserves UTF-16/CRLF positions', () => {
    const text = 'First\r\n😀 <strong>bold <i>and italic</i></strong>';
    const parsed = parseMarkdown(text);
    assert.deepEqual(contents(text, parsed.emphasis), ['and italic', 'bold <i>and italic</i>']);
    const bold = parsed.emphasis[1];
    assert.equal(bold.range.start.line, 2);
    assert.equal(bold.range.start.column, 4);
    assert.equal(text.slice(bold.range.start.offset, bold.range.end.offset), '<strong>bold <i>and italic</i></strong>');
  });
  it('extracts safe web links and image paths without evaluating HTML', () => {
    const parsed = parseMarkdown('<a href="https://example.com/?a=1&amp;b=2">Read</a> <img src="./logo.svg" alt="Logo"/>');
    assert.equal(parsed.links[0].url, 'https://example.com/?a=1&b=2');
    assert.equal(parsed.images[0].url, './logo.svg');
    assert.equal(parsed.images[0].alt, 'Logo');
  });
  it('does not render unsupported, malformed or active HTML', () => {
    for (const text of [
      '<script><b>bad</b></script>', '<div align="center"><b>bad</b></div>',
      '<b style="color:red">bad</b>', '<b onclick="x()">bad</b>',
      '<b><i>bad</b></i>', '<b>unclosed', '<b />bad</b>',
      '<!-- <b>comment</b> -->', '<code><b>literal</b></code>',
      '<div>\n<b>block</b>\n</div>',
      '<h2><b>bold</b><img src="' + 'x'.repeat(513) + '"></h2>',
    ]) assert.equal(parseMarkdown(text).emphasis.length, 0, text);
    for (const url of ['javascript:alert(1)', 'command:workbench.action.closeWindow', 'data:text/html,hello', '&#106;avascript:alert(1)']) {
      assert.equal(parseMarkdown(`<a href="${url}">link</a>`).links.length, 0, url);
      assert.equal(parseMarkdown(`<img src="${url}"/>`).images.length, 0, url);
    }
  });
  it('keeps code examples and frontmatter literal', () => {
    for (const text of ['`<b>literal</b>`', '```html\n<b>literal</b>\n```', '---\nhtml: <b>literal</b>\n---']) {
      assert.equal(parseMarkdown(text).emphasis.length, 0);
    }
    const parsed = parseMarkdown('Use <code>**literal** [link](https://example.com)</code>.');
    assert.equal(parsed.emphasis.length, 0);
    assert.equal(parsed.links.length, 0);
    assert.equal(parsed.inlineCodes.length, 1);
  });
  it('leaves excessive nesting, tag counts and long lines raw', () => {
    for (const text of ['<b>'.repeat(9) + 'deep' + '</b>'.repeat(9), '<b>x</b>'.repeat(33), '<b>' + 'x'.repeat(8192) + '</b>']) {
      assert.equal(parseMarkdown(text).emphasis.length, 0);
    }
    assert.equal(parseMarkdown('<b>'.repeat(8) + 'ok' + '</b>'.repeat(8)).emphasis.length, 8);
    assert.equal(parseMarkdown('<b>x</b>'.repeat(32)).emphasis.length, 32);
  });
});
