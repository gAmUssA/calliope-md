---
# vscode-calliope-md-1sfx
title: Install the Codex policy reviewer
status: in-progress
type: task
priority: normal
created_at: 2026-12-08T03:52:49Z
updated_at: 2026-12-08T03:59:36Z
---

Install gamussa/coding-policy at latest, scaffold its GitHub Actions reviewer, configure the repository secret, and ship the setup before PR #6.

- [x] Run onboarding preflight and install the plugin
- [x] Scaffold and validate reviewer configuration
- [x] Configure CODEX_AUTH_JSON without exposing credentials
- [ ] Obtain the policy review and merge the setup PR

Validation: 135 Mocha tests passed, including seven command-boundary tests for masking, leak rejection, fail-closed inputs and review verdicts. The three scaffolded helpers also passed 40 upstream fixture tests and match their installed templates. actionlint, shellcheck, bash -n, tsc --noEmit, and eight-file VSIX packaging passed. CODEX_AUTH_JSON was set through gh stdin without logging the credential. See ADR-0021.

PR #7 review found that the upstream post-review helper did not bind verdicts to the reviewed commit. The local helper now requires a full head SHA, refuses posting after a head change or failed GitHub lookup, and sets commit_id even on the APPROVE-to-COMMENT fallback. The workflow checks out the event head explicitly. Regression coverage includes a test shown failing with the stale-head check disabled, then passing after restoration. The comment-length advisory was fixed in the same round.
