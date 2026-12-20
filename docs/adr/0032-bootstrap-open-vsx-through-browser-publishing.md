# 0032: Bootstrap Open VSX through browser publishing

- Status: Accepted
- Date: 2026-12-20

## Context

ADR 0031 describes a token-based first Open VSX publication because the trusted-publishing guide requires an existing active version. The live signed-in Publish page also accepts VSIX uploads. The user prefers publishing without handling a PAT.

## Decision

Supersede ADR 0031's first-publication procedure with a browser upload of the verified theme artifact from the merged workflow run. Keep its independent versioning, artifact selection, OIDC workflow and immutable website download decisions. After the initial upload becomes active, register `vikgamov.calliope-paper` for the existing repository, workflow and environment. Use trusted publishing for subsequent versions.

## Consequences

The first Open VSX release needs a signed-in browser session but no manually created publishing token. Future releases use the shared OIDC workflow. Verify the uploaded version and palette against the build artifact before registering trust. The token-based CLI remains an upstream alternative, not the project's release procedure.
