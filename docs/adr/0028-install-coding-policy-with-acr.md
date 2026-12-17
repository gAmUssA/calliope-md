# 0028. Install coding policy with Agentic Context Registry

- Status: Accepted
- Date: 2026-12-17

## Context

[ADR 0021](0021-review-pull-requests-with-codex-policy.md) chose Tessl for local
instructions and Codex for pull request review. Coding Policy now publishes
through Agentic Context Registry (ACR). Contributors need to reproduce the
same guidance when working on the same commit.

## Decision

This supersedes only the local installation choice in ADR 0021. Keep the
existing pull request reviewer, its credentials and its merge rules unchanged.

Use ACR to resolve the dependency in `agents.yaml`. Review and commit
`.agents/registry.lock` and the managed instructions in `AGENTS.md` together.
Regenerate local skills and Cursor rules with `acr realize`.

## Consequences

Run `acr check` to verify a checkout. Review future changes from
`acr update github:gamussa/coding-policy` before committing them. After
merging competing updates, check that the lock still matches the manifest.
The extension package excludes this development configuration.
