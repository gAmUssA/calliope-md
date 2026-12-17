# 21. Review pull requests against coding-policy with Codex

- **Status:** Superseded by [ADR 0029](0029-run-policy-review-through-rex.md) for policy review. [ADR 0028](0028-install-coding-policy-with-acr.md) supersedes the local installation choice.
- **Date:** 2026-12-07

## Context

The release process expects a policy review, but Calliope's existing CI only
builds, tests and packages. The maintainer requested the Codex reviewer before
merging the trusted-publishing migration.

## Decision

Install `gamussa/coding-policy` through Tessl at `latest` and scaffold its Codex
review workflow. Fetch current policy rules from the public policy repository
for each same-repository pull request. Authenticate using the repository's
encrypted `CODEX_AUTH_JSON` Actions secret. Fork pull requests do not receive it.

Use the generated secret-masking and output-scanning helpers before posting a
structured review. A posted blocking finding prevents an agent-driven merge;
a successful workflow without a posted verdict is not approval.
Check out the event's head SHA, attach that SHA to the posted review, and refuse
to post if the live PR head has advanced.
Capture raw agent output in private runner files, publish only the scanned verdict,
and remove credentials and review output on success or failure.

## Consequences

Policy checks run on each PR update and can block releases. The subscription
credential must be renewed when it expires. The workflow has permission to post
reviews and is limited to same-repository PRs. Local agent instructions install
from `tessl.json`; generated files stay out of git and the published VSIX.
The local posting helper adds commit binding to the upstream scaffold; upgrades
must preserve it and pass the command-boundary tests.
