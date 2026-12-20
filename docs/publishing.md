# Publish Calliope with GitHub Actions

Calliope's release workflow is `.github/workflows/publish.yml`. It installs the
lockfile, type-checks, runs tests and packages the renderer and theme separately.
The `extension` input selects `calliope-md` by default or `calliope-paper`.
Separate publishing jobs upload the selected artifact to Visual Studio Marketplace
and Open VSX. Pull requests and manual runs with `publish=false` only validate and
retain both VSIX files for 14 days.
Publishing runs only for an explicit dispatch from `main`.

## Why replace the local publish commands?

Microsoft schedules global Azure DevOps PAT retirement for January 27, 2027. Its recommended
GitHub Actions flow uses trusted publishing: Marketplace exchanges GitHub's OIDC
identity for a short-lived publishing credential. `vsce publish --oidc` performs
the exchange; no `VSCE_PAT` secret or Azure app registration is needed for this
flow. Azure Pipelines with Entra ID is an alternative, but Calliope already uses
GitHub Actions. See [Microsoft's publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing)
and its [source](https://github.com/microsoft/vscode-docs/blob/main/api/working-with-extensions/publishing-extension.md).

## One-time account setup

Merge the workflow before attempting to dispatch it from `main`.

In [GitHub Environments](https://github.com/gAmUssA/calliope-md/settings/environments),
create `marketplace`. Under deployment branches and tags, choose selected branches
and tags and allow **branch `main` only**. This binds registry access to the release
branch as well as the workflow's own conditions.

In [Marketplace publisher management](https://marketplace.visualstudio.com/manage),
open publisher `vikgamov`, select **Trusted Publishing**, then **Create**:

| Field | Value |
|---|---|
| Policy name | `Calliope GitHub release` |
| Repository owner | `gAmUssA` |
| Repository | `calliope-md` |
| Workflow | `publish.yml` |
| Environment | `marketplace` |

The workflow grants `id-token: write` only to publishing jobs. Copy the workflow
filename and environment exactly; renaming either requires updating the policy.

For Open VSX, open [Trusted Publishers](https://open-vsx.org/user-settings/trusted-publishers),
choose namespace `vikgamov`, extension `calliope-md`, and provider GitHub Actions.
Use the same owner, repository, workflow filename and environment from the table.
Registration requires namespace ownership, a signed publisher agreement and an
existing active extension. Calliope already had an active 0.10.0 version when this
workflow was prepared; account permissions still need checking in the UI.
The CLI uses `--trusted-publishing`; do not provide `OVSX_PAT`, which takes
precedence over OIDC. See [Open VSX trusted publishing](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing).

Both registrations are account-side configuration. Committing this workflow does
not create them. There are no required publishing secrets in this workflow.

## Validate, then publish

Use Node 22.12 or newer for local tooling; CI uses Node 22. The extension still
supports VS Code 1.96.0, so its API and Node type definitions stay on that baseline.

```sh
npm ci
npx --no-install tsc --noEmit
npm test
npm run package
```

Once merged, run a validation-only build:

```sh
gh workflow run publish.yml --ref main -f publish=false
```

Open the resulting run in Actions and confirm the build succeeded and both publish
jobs were skipped. Download `release-vsix` and smoke-test it in VS Code: activate
on Markdown, edit headings and links, and enable Mermaid to check SVG and ASCII.

Before a release, bump `package.json` and its lockfile together with
`npm version patch --no-git-tag-version`, update CHANGELOG, and merge those changes.
The release version is recorded in `package.json` and its lockfile. Do not bump
it again just to dispatch the workflow. Confirm it is unused on each selected registry.

After registering Marketplace trust, the first publish can target it alone:

```sh
gh workflow run publish.yml --ref main -f publish=true -f registry=vscode
```

After both registrations are ready, choose `registry=both`. The Makefile shortcuts
are `make publish-vscode`, `make publish-ovsx`, and `make publish-all`. They dispatch
the version on remote `main`, not local edits, and return before publishing finishes.
The old combined bump-and-publish targets are removed: version changes go through
review first.

## Calliope Paper

The theme's manifest and changelog are under `themes/calliope-paper/`. Bump that
version for a theme release; the root renderer version stays separate. Run
`npm test` and `npm run package:theme` to validate and build `calliope-paper.vsix`.
The website's 1.0.0 download retains the same palette as registry version 1.0.1.

Publish the theme to VS Code Marketplace through the existing publisher policy:

```sh
gh workflow run publish.yml --repo github.com/gAmUssA/calliope-md --ref main \
  -f extension=calliope-paper -f publish=true -f registry=vscode
```

The theme artifact is `release-theme-vsix`. A manual validation run can use the
same command with `publish=false`. Dispatches that omit `extension` continue to
select Calliope MD, including the existing Makefile shortcuts.

Open VSX requires an existing active version before accepting a trusted publisher
registration. For the theme's first publication, download the verified
`release-theme-vsix` artifact from the exact merged workflow run. From the
repository root with its locked dependencies installed, publish that VSIX in a
terminal where the maintainer has set `OVSX_PAT` securely:

```sh
npx --no-install ovsx publish /path/to/calliope-paper.vsix
```

Keep that token out of source, logs and workflow secrets. After confirming the
public version, revoke the bootstrap token and unset `OVSX_PAT`. Register a new
Open VSX trusted publisher for namespace `vikgamov`, extension `calliope-paper`,
GitHub owner `gAmUssA`, repository `calliope-md`, workflow `publish.yml`, environment
`marketplace`. The renderer's registration does not cover the theme. Subsequent
theme versions can use `registry=both` with no PAT. See the
[Open VSX prerequisites](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing#before-you-start).

## Verify and recover

Watch the specific dispatched run and verify its commit before treating it as a
release. Confirm the new version on [Marketplace](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-md)
and, when selected, [Open VSX](https://open-vsx.org/extension/vikgamov/calliope-md).
For Calliope Paper, check its [Marketplace](https://marketplace.visualstudio.com/items?itemName=vikgamov.calliope-paper)
and [Open VSX](https://open-vsx.org/extension/vikgamov/calliope-paper) listings instead.

If one registry fails, use **Re-run failed jobs** on that same run within the
artifact retention window. It reuses the original VSIX while leaving the successful
publish job alone. A new dispatch rebuilds from current `main`; it is not an
artifact-preserving retry. Duplicate-version failures are surfaced, not silently
skipped.

For an authentication failure, compare the registered owner, repository, filename
and environment against the table, and confirm the publishing job received
`id-token: write`. Open VSX compares the workflow path case-sensitively: enter
the owner as **`gAmUssA`**, not `gamussa`, even though both spellings resolve on
GitHub. A registration with the wrong capitalization can be saved but fails with
"No trusted publisher matches the presented token." Recreate that registration
with the exact spelling, then re-run only the failed job. See the
[Open VSX identity matcher](https://github.com/eclipse-openvsx/openvsx/blob/main/server/src/main/java/org/eclipse/openvsx/trustedpublishing/github/GitHubTrustedPublishingProviderSupport.java).

Do not fall back to a retired PAT. After a successful OIDC
release, remove obsolete publishing secrets and revoke unused tokens in their
issuer account. Correct a defective release with a new patch version.

## Dependency maintenance

Dependabot checks npm dependencies and GitHub Actions weekly. VS Code and Node
types require a deliberate baseline change. Mermaid 1.x is bundled from its ESM
entry for both render modes (ADR-0024). TypeScript 7 now checks
types with explicit Node globals; esbuild still creates the CommonJS bundle.
With CI's npm 10, five moderate audit findings remain in development-only
glob/minimatch paths through Mocha, vsce and ovsx; the production audit is clean.
These are tracked in bean
`vscode-calliope-md-3bcs`, rather than forcing incompatible transitive versions.
