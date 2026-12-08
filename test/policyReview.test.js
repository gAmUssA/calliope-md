const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

describe('policy review command boundaries', () => {
  let directory;
  let authPath;
  let resultPath;
  let capturePath;
  const credential = 'fixture-credential-for-testing-only';
  const summary = 'Policy loaded: 30 rule files from .coding-policy/rules. Checked.';

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'calliope-policy-'));
    authPath = path.join(directory, 'auth.json');
    resultPath = path.join(directory, 'result.json');
    capturePath = path.join(directory, 'request.json');
    fs.writeFileSync(authPath, JSON.stringify({ tokens: { access_token: credential } }));
    fs.writeFileSync(resultPath, JSON.stringify({ summary, findings: [] }));
    fs.writeFileSync(path.join(directory, 'gh'), '#!/bin/sh\ncat > "$REVIEW_TEST_CAPTURE"\n', { mode: 0o700 });
  });

  afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));

  function run(script, args) {
    const result = spawnSync('bash', [path.join(__dirname, '../.github/codex-review', script), ...args], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${directory}${path.delimiter}${process.env.PATH}`, REVIEW_TEST_CAPTURE: capturePath }
    });
    if (result.error) throw result.error;
    return result;
  }

  it('registers credential values for log masking', () => {
    const result = run('mask-secrets.sh', [authPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stdout, `::add-mask::${credential}\n`);
  });

  it('allows credential-free review output', () => {
    const result = run('assert-no-secret-leak.sh', [authPath, resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
  });

  it('rejects a JSON-escaped credential before posting', () => {
    fs.writeFileSync(resultPath, JSON.stringify({ summary: credential }).replace('fixture', '\\u0066ixture'));
    const result = run('assert-no-secret-leak.sh', [authPath, resultPath]);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /refusing to post/);
  });

  it('fails closed when the review output is missing', () => {
    fs.unlinkSync(resultPath);
    const result = run('assert-no-secret-leak.sh', [authPath, resultPath]);
    assert.strictEqual(result.status, 2);
  });

  it('posts an approval for a valid clean review', () => {
    const result = run('post-review.sh', ['owner', 'repo', '1', resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    const request = JSON.parse(fs.readFileSync(capturePath, 'utf8'));
    assert.strictEqual(request.event, 'APPROVE');
    assert.ok(request.body.includes(summary));
  });

  it('posts a change request for a blocking finding', () => {
    fs.writeFileSync(resultPath, JSON.stringify({ summary, findings: [{
      path: 'example.js', line: 1, rule: 'error-handling', severity: 'blocking', message: 'Handle the failure.'
    }] }));
    const result = run('post-review.sh', ['owner', 'repo', '1', resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(JSON.parse(fs.readFileSync(capturePath, 'utf8')).event, 'REQUEST_CHANGES');
  });

  it('rejects malformed results without calling GitHub', () => {
    fs.writeFileSync(resultPath, '{}');
    const result = run('post-review.sh', ['owner', 'repo', '1', resultPath]);
    assert.strictEqual(result.status, 1);
    assert.strictEqual(fs.existsSync(capturePath), false);
  });
});
