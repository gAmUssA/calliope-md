# 0031: Publish Calliope Paper to registries

- Status: superseded by [0032](0032-bootstrap-open-vsx-through-browser-publishing.md)
- Date: 2026-12-20

## Context

The user wants to release Calliope Paper through the marketplaces. ADR 0027 limited distribution to website downloads. The existing publisher trusts `publish.yml` in the `marketplace` environment. A separate workflow would need another trust registration and duplicate the current publishing jobs.

## Decision

Supersede ADR 0027's website-only distribution scope. Keep the theme standalone and independently versioned. Add an `extension` choice to the existing workflow, defaulting to `calliope-md`. The build produces separate `release-vsix` and `release-theme-vsix` artifacts. Both registry jobs select the matching artifact and package path from the same choice; existing Makefile commands and dispatches keep their current default.

Use the publisher's OIDC policy for VS Code Marketplace. Open VSX requires a token-based first release of a new extension, followed by a separate trusted publisher registration for `vikgamov.calliope-paper`. Do not add a PAT fallback or stored publishing secret to the workflow. Keep the website's versioned 1.0.0 files available; the registry release starts at 1.0.1 with the same palette.

## Consequences

Users can install and update the theme through their editor. The theme still contributes only colors and token styles, with no runtime code or dependencies. A release selects one package and one or both registries. Verify the selected artifact and each public registry version after publishing. The Open VSX bootstrap needs a maintainer credential outside the OIDC workflow.
