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
  let liveHead;
  let rejectApproval;
  const reviewedHead = '1234567890abcdef1234567890abcdef12345678';
  const credential = 'fixture-credential-for-testing-only';
  const summary = 'Policy loaded: 30 rule files from .coding-policy/rules. Checked.';

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'calliope-policy-'));
    authPath = path.join(directory, 'auth.json');
    resultPath = path.join(directory, 'result.json');
    capturePath = path.join(directory, 'request.json');
    liveHead = reviewedHead;
    rejectApproval = false;
    fs.writeFileSync(authPath, JSON.stringify({ tokens: { access_token: credential } }));
    fs.writeFileSync(resultPath, JSON.stringify({ summary, findings: [] }));
    fs.writeFileSync(path.join(directory, 'gh'), `#!/bin/sh
case "$*" in
  *--method*POST*)
    payload=$(cat)
    if [ "$REVIEW_TEST_REJECT_APPROVAL" = true ] && [ "$(printf '%s' "$payload" | jq -r .event)" = APPROVE ]; then
      echo 'HTTP 422' >&2
      exit 1
    fi
    printf '%s' "$payload" > "$REVIEW_TEST_CAPTURE"
    ;;
  *) printf '%s\\n' "$REVIEW_TEST_HEAD" ;;
esac
`, { mode: 0o700 });
  });

  afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));

  function run(script, args, cwd) {
    const result = spawnSync('bash', [path.join(__dirname, '../.github/codex-review', script), ...args], {
      encoding: 'utf8',
      cwd,
      env: { ...process.env, PATH: `${directory}${path.delimiter}${process.env.PATH}`, REVIEW_TEST_CAPTURE: capturePath, REVIEW_TEST_HEAD: liveHead, REVIEW_TEST_REJECT_APPROVAL: String(rejectApproval) }
    });
    if (result.error) throw result.error;
    return result;
  }

  it('registers credential values for log masking', () => {
    const result = run('mask-secrets.sh', [authPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stdout, `::add-mask::${credential}\n`);
  });

  for (const exitCode of [0, 1]) {
    it(`withholds raw agent output when Codex exits ${exitCode}`, () => {
      const reviewDir = path.join(__dirname, '../.github/codex-review');
      const outputDir = path.join(directory, 'output');
      fs.writeFileSync(path.join(directory, 'git'), '#!/bin/sh\nexit 0\n', { mode: 0o700 });
      fs.writeFileSync(path.join(directory, 'codex'), `#!/bin/sh
cat >/dev/null
printf '%s\\n' '${credential}'
printf '%s\\n' '${credential}' >&2
exit ${exitCode}
`, { mode: 0o700 });
      const result = run('run-review.sh', ['main', 'rules', reviewDir, outputDir]);
      assert.strictEqual(result.status, exitCode, result.stderr);
      assert.strictEqual(result.stdout.includes(credential), false);
      assert.strictEqual(result.stderr.includes(credential), false);
      const logPath = path.join(outputDir, 'process.log');
      assert.ok(fs.readFileSync(logPath, 'utf8').includes(credential));
      assert.strictEqual(fs.statSync(logPath).mode & 0o777, 0o600);
      if (exitCode !== 0) assert.match(result.stderr, /raw output is withheld/);
    });
  }

  it('can review a branch after its base has advanced', () => {
    const upstream = path.join(directory, 'upstream');
    const checkout = path.join(directory, 'checkout');
    fs.mkdirSync(upstream);
    function git(args, cwd) {
      const result = spawnSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
        '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd, encoding: 'utf8' });
      assert.strictEqual(result.status, 0, result.stderr);
    }
    git(['init', '--initial-branch=main'], upstream);
    git(['commit', '--allow-empty', '-m', 'base'], upstream);
    git(['checkout', '-b', 'feature'], upstream);
    git(['commit', '--allow-empty', '-m', 'feature'], upstream);
    git(['checkout', 'main'], upstream);
    git(['commit', '--allow-empty', '-m', 'advanced base'], upstream);
    git(['clone', '--branch', 'feature', upstream, checkout], directory);
    fs.writeFileSync(path.join(directory, 'codex'), '#!/bin/sh\nset -eu\ncat >/dev/null\ngit diff origin/main...HEAD >/dev/null\n', { mode: 0o700 });
    const result = run('run-review.sh', ['main', 'rules', path.join(__dirname, '../.github/codex-review'), path.join(directory, 'output')], checkout);
    assert.strictEqual(result.status, 0, result.stderr);
  });

  it('does not invoke Codex when the merge base is unavailable', () => {
    fs.writeFileSync(path.join(directory, 'git'), '#!/bin/sh\ncase "$1" in fetch) exit 0 ;; *) exit 1 ;; esac\n', { mode: 0o700 });
    fs.writeFileSync(path.join(directory, 'codex'), '#!/bin/sh\ncat > "$REVIEW_TEST_CAPTURE"\n', { mode: 0o700 });
    const result = run('run-review.sh', ['main', 'rules', path.join(__dirname, '../.github/codex-review'), path.join(directory, 'output')]);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /common ancestor/);
    assert.strictEqual(fs.existsSync(capturePath), false);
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
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    const request = JSON.parse(fs.readFileSync(capturePath, 'utf8'));
    assert.strictEqual(request.event, 'APPROVE');
    assert.strictEqual(request.commit_id, reviewedHead);
    assert.ok(request.body.includes(summary));
  });

  it('posts a change request for a blocking finding', () => {
    fs.writeFileSync(resultPath, JSON.stringify({ summary, findings: [{
      path: 'example.js', line: 1, rule: 'error-handling', severity: 'blocking', message: 'Handle the failure.'
    }] }));
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(JSON.parse(fs.readFileSync(capturePath, 'utf8')).event, 'REQUEST_CHANGES');
  });

  it('keeps the reviewed commit attached when approval falls back to a comment', () => {
    rejectApproval = true;
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 0, result.stderr);
    const request = JSON.parse(fs.readFileSync(capturePath, 'utf8'));
    assert.strictEqual(request.event, 'COMMENT');
    assert.strictEqual(request.commit_id, reviewedHead);
  });

  it('rejects malformed results without calling GitHub', () => {
    fs.writeFileSync(resultPath, '{}');
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 1);
    assert.strictEqual(fs.existsSync(capturePath), false);
  });

  it('rejects a review when the live PR head has advanced', () => {
    liveHead = 'abcdef1234567890abcdef1234567890abcdef12';
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /head changed/);
    assert.strictEqual(fs.existsSync(capturePath), false);
  });

  it('fails closed when GitHub cannot confirm the live head', () => {
    fs.writeFileSync(path.join(directory, 'gh'), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
    const result = run('post-review.sh', ['owner', 'repo', '1', reviewedHead, resultPath]);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /could not read/);
    assert.strictEqual(fs.existsSync(capturePath), false);
  });

  it('rejects an invalid reviewed commit without posting', () => {
    const result = run('post-review.sh', ['owner', 'repo', '1', 'main', resultPath]);
    assert.strictEqual(result.status, 2);
    assert.strictEqual(fs.existsSync(capturePath), false);
  });
});
