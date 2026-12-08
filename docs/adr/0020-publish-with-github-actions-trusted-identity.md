# 20. Publish one VSIX through GitHub Actions trusted identity

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

CI already tests and packages Calliope, but the Makefile publishes locally with
global tools and personal access tokens. Microsoft retired global Azure DevOps
PATs on December 1, 2026. Both destination registries support GitHub Actions OIDC.
Azure Pipelines with Entra ID would introduce another CI system and identity setup.

## Decision

Keep GitHub Actions and add a manually dispatched `publish.yml`. Build and test
once, upload one VSIX, then publish that artifact in separate registry jobs with
locked `vsce` and `ovsx` CLIs. Use OIDC with the `marketplace` environment and
grant token permission only to publishing jobs. Registry policies bind that
environment and workflow; the environment should allow only branch `main`.

Validation is the default. An explicit publish dispatch on `main` selects one or
both registries. Version and changelog changes remain reviewed commits, rather
than side effects of a publish command. Makefile publish targets dispatch this
workflow. See [the publishing runbook](../publishing.md) for setup and recovery.

## Consequences

Publishing no longer requires stored PATs or global CLI installs. Independent
publish jobs can retry a failed destination using the original artifact.
Registry trust registrations and the GitHub environment must be configured once;
they are not created by the workflow. A local successful build cannot verify those
registrations. Workflow or environment renames require updating the trust policies.
The workflow does not automatically tag releases or choose version bumps.
