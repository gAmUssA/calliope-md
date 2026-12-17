# 0029. Run policy review through Rex

- Status: Accepted
- Date: 2026-12-17

## Context

The hosted Codex policy workflow depends on renewing subscription credentials in Actions. The maintainer wants to use signed-in local reviewers while keeping the CI build, tests and packaging checks.

## Decision

Supersede the review choice in [ADR 0021](0021-review-pull-requests-with-codex-policy.md). Keep the ACR installation from [ADR 0028](0028-install-coding-policy-with-acr.md). Enroll the repository in the release watcher with `.github/workflows/rex-policy.md`. Before merging a same-repository PR, run one independent Claude or Grok review through Rex on the current revision.

## Consequences

The watcher requires a fresh PASS and green checks. GitHub has no local review check for merges outside the watcher. The selected CLI may send committed changes and policy to its provider. No Actions credential is needed for policy review. Keep the historical review helpers covered by their existing tests.
