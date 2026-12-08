/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert').strict;
const { parseMarkdown } = require('../out/parser/markdownParser');

// These cases were previously verified by hand via test-*.md fixtures and a
// debug-frontmatter.js script. They are now exercised as unit tests against
// detectFrontmatter (exposed through parseMarkdown's `metadata` output).

describe('parseMarkdown — YAML frontmatter detection', () => {
  it('detects valid frontmatter delimited by --- ... ---', () => {
    const text = [
      '---',
      'name: Test Document',
      'description: Testing YAML frontmatter rendering',
      'tags: [test, frontmatter, yaml]',
      '---',
      '',
      '# Test Header',
      '',
    ].join('\n');

    const parsed = parseMarkdown(text);

    assert.equal(parsed.metadata.length, 1, 'should detect one metadata block');
    const meta = parsed.metadata[0];
    assert.equal(meta.range.start.line, 1, 'frontmatter starts on line 1');
    assert.equal(meta.range.end.line, 5, 'frontmatter ends on the closing --- (line 5)');

    // The opening/closing delimiters must not be mistaken for horizontal rules.
    assert.equal(parsed.horizontalRules.length, 0, 'frontmatter delimiters are not horizontal rules');

    // The header after the frontmatter is still parsed.
    assert.equal(parsed.headers.length, 1);
    assert.equal(parsed.headers[0].range.start.line, 7);
  });

  it('detects empty frontmatter (--- immediately followed by ---)', () => {
    const text = ['---', '---', '', '# Empty Frontmatter Test', ''].join('\n');

    const parsed = parseMarkdown(text);

    assert.equal(parsed.metadata.length, 1, 'empty frontmatter should still be detected');
    assert.equal(parsed.metadata[0].range.end.line, 2, 'empty frontmatter ends on line 2');
    assert.equal(parsed.horizontalRules.length, 0, 'should not be treated as a horizontal rule');
  });

  it('does not treat a --- after body content as frontmatter', () => {
    const text = [
      '# Document Without Frontmatter',
      '',
      'Some content here.',
      '',
      '---',
      '',
      'This is a horizontal rule above, not frontmatter.',
      '',
    ].join('\n');

    const parsed = parseMarkdown(text);

    assert.equal(parsed.metadata.length, 0, 'frontmatter must start on line 1, not mid-document');
    assert.ok(parsed.horizontalRules.length >= 1, 'the --- after content is a horizontal rule');
  });

  it('treats a lone opening --- with no closing delimiter as a horizontal rule', () => {
    const text = [
      '---',
      '',
      '# Just a Horizontal Rule',
      '',
      'No closing delimiter, so this is not frontmatter.',
      '',
    ].join('\n');

    const parsed = parseMarkdown(text);

    assert.equal(parsed.metadata.length, 0, 'no closing --- means no frontmatter');
    assert.ok(parsed.horizontalRules.length >= 1, 'the opening --- falls back to a horizontal rule');
  });
});

describe('parseMarkdown — TOML frontmatter', () => {
  it('dims the whole block and preserves body positions without a blank separator', () => {
    const text = '+++\ntitle = "Hello"\n+++\n**Body**';
    const parsed = parseMarkdown(text);
    assert.equal(parsed.metadata.length, 1);
    assert.deepEqual(parsed.metadata[0].range, {
      start: { line: 1, column: 1, offset: 0 },
      end: { line: 3, column: 4, offset: 23 },
    });
    assert.equal(parsed.emphasis.length, 1);
    assert.equal(parsed.emphasis[0].range.start.offset, 24);
    assert.equal(parsed.emphasis[0].range.start.line, 4);
  });

  for (const newline of ['\n', '\r\n']) {
    it(`recognizes empty TOML blocks with ${JSON.stringify(newline)} line endings`, () => {
      const text = ['+++', '+++'].join(newline);
      const [meta] = parseMarkdown(text).metadata;
      assert.ok(meta);
      assert.equal(meta.range.end.line, 2);
      assert.equal(meta.range.end.column, 4);
      assert.equal(meta.range.end.offset, text.length);
    });
  }

  for (const text of [
    '+++\ntitle = "Unclosed"',
    '+++\ntitle = "Mixed"\n---',
    '---\ntitle: Mixed\n+++',
    '# Body\n+++\ntitle = "Late"\n+++',
    '\n+++\ntitle = "Late"\n+++',
    '+++text\ntitle = "Invalid"\n+++',
    '----\ntitle: Invalid\n---',
  ]) {
    it(`leaves invalid frontmatter as body text: ${JSON.stringify(text)}`, () => {
      assert.equal(parseMarkdown(text).metadata.length, 0);
    });
  }

  it('ignores a different delimiter inside TOML and ends at the matching delimiter', () => {
    const parsed = parseMarkdown('+++\nvalue = """\n---\n"""\n+++\n# Body');
    assert.equal(parsed.metadata[0].range.end.line, 5);
    assert.equal(parsed.horizontalRules.length, 0);
    assert.equal(parsed.headers[0].range.start.line, 6);
  });

  for (const delimiter of ['+++', '---']) {
    it(`keeps Markdown-looking metadata opaque in ${delimiter} blocks`, () => {
      const text = [delimiter, 'description = """', '# Heading', '**bold** `code`',
        '[link](https://example.com)', '![image](test.png)', '> quote', '- [x] task',
        '- item', '```mermaid', 'graph TD; A-->B', '```', '| a | b |',
        '| --- | --- |', '| c | d |', '"""', delimiter, '# Body'].join('\n');
      const parsed = parseMarkdown(text);
      assert.equal(parsed.metadata.length, 1);
      assert.equal(parsed.headers.length, 1);
      assert.equal(parsed.headers[0].range.start.line, 18);
      for (const kind of ['emphasis', 'inlineCodes', 'links', 'images', 'blockquotes',
        'taskLists', 'listItems', 'fencedCodes', 'tables', 'horizontalRules']) {
        assert.deepEqual(parsed[kind], [], kind);
      }
    });
  }
});
