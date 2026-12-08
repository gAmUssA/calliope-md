---
# vscode-calliope-md-1sfx
title: Install the Codex policy reviewer
status: completed
type: task
priority: normal
created_at: 2026-12-08T03:52:49Z
updated_at: 2026-12-08T04:12:11Z
---

Install gamussa/coding-policy at latest, scaffold its GitHub Actions reviewer, configure the repository secret, and ship the setup before PR #6.

- [x] Run onboarding preflight and install the plugin
- [x] Scaffold and validate reviewer configuration
- [x] Configure CODEX_AUTH_JSON without exposing credentials
- [x] Obtain the policy review and merge the setup PR

Validation: 135 Mocha tests passed, including seven command-boundary tests for masking, leak rejection, fail-closed inputs and review verdicts. The three scaffolded helpers also passed 40 upstream fixture tests and match their installed templates. actionlint, shellcheck, bash -n, tsc --noEmit, and eight-file VSIX packaging passed. CODEX_AUTH_JSON was set through gh stdin without logging the credential. See ADR-0021.

PR #7 review found that the upstream post-review helper did not bind verdicts to the reviewed commit. The local helper now requires a full head SHA, refuses posting after a head change or failed GitHub lookup, and sets commit_id even on the APPROVE-to-COMMENT fallback. The workflow checks out the event head explicitly. Regression coverage includes a test shown failing with the stale-head check disabled, then passing after restoration. The comment-length advisory was fixed in the same round.

The second review identified raw Codex JSON streaming into public logs before scanning. Added a private-output wrapper with success/failure tests, kept raw stdout/stderr off public logs, and added always-run cleanup. Both output-protection tests were shown failing without capture and passing with capture. The review-body comment advisory was condensed in the same round.

The third review found that the scaffold shallow-fetched main after a full checkout. Removed the depth limit and added a merge-base check before invoking Codex. A real Git fixture reproduces a feature branch whose base advanced, and a failure fixture verifies Codex is never invoked without a merge base; both tests failed before the fix and passed after it. Remaining comment-length advisories were condensed.

The fourth review requested a deterministic ShellCheck gate. CI now runs tsc --noEmit and ShellCheck on all reviewer helpers before running the test suite. Both checks pass locally. The remaining inline comment advisory was condensed.

## Summary of Changes

Installed the policy reviewer and CODEX_AUTH_JSON; added CI diagnostics and 15 command-boundary tests. Fixed commit binding, private output handling and merge-base preservation in the generated scaffold. PR #7 merged as ec3135f after a clean posted verdict and 143 passing CI tests. Main CI run 47984555243 passed. The onboarding worktree and branch were removed.
