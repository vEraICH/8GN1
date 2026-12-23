# How popular design systems ship

Research note, 23 December 2026. Status: input for the 8GN1 design, not a decision.

## Question

8GN1 will be taken by clients in two ways: as a versioned npm package and as source copied into the client. How do well-known design systems handle distribution, versions and change notes, and what should 8GN1 take from them?

## Method and limits

- Read from public documentation and search results on 23 December 2026.
- The projects' repositories were not opened file by file.
- Nothing here was tested hands-on.
- This is not legal advice and does not cover licences.

## Findings

| System | How clients take it | Versions and change notes |
|---|---|---|
| shadcn/ui | A CLI copies component source into the client from a "registry" | No per-component versions. Clients re-pull and review the difference |
| Radix Themes | npm package `@radix-ui/themes` (MIT) | Changelog published on its documentation site |
| Primer (GitHub) | npm package `@primer/react`, built in an npm-workspaces monorepo | Changesets. A pull request that changes public API or runtime behaviour carries a changeset file |
| Polaris (Shopify) | Was an npm React package | The React library is deprecated and closed to contributions. Shopify moved to web components in October 2025 |

### Points that matter for supporting both paths

1. **A public GitHub repository can act as a registry.** Since June 2026 the shadcn CLI can install items straight from a public repository that has a `registry.json` at its root. No registry build and no registry server are needed.
2. **One registry item can carry a whole system.** The registry schema includes a `registry:base` item type intended for entire design systems, so tokens and theme can travel with the components.
3. **There is a working example of both paths together.** OUI, from Open Government Products (Singapore), publishes an npm package and a registry. It recommends the package by default, releases through Changesets, keeps one changelog that follows the package, and points copy users to `shadcn diff` to compare a local copy with upstream.
4. **Primer's release flow keeps a person in control.** A bot maintains a "Version Packages" pull request with the version bumps and changelog. Merging it publishes to npm and creates a GitHub Release.
5. **The trade-off is stated plainly by registry advocates themselves.** With a package, a fix reaches every client on upgrade. With a registry, it reaches whoever runs `add` again.

## What 8GN1 could take (proposal)

1. The npm package is the source of truth and the path the first client uses.
2. The copy path is a `registry.json` in the same repository, generated from the same source, so the two cannot drift apart at the origin.
3. Changesets for versions and change notes, with one release pull request that the owner merges.
4. Polaris is a reference for guidelines and documentation only, not for code structure.

## Gaps

- Radix Themes' release tooling is not confirmed. Its GitHub releases page is empty; the changelog is on the documentation site.
- Not yet compared across these systems: catalogue sites, accessibility statements, contribution rules, licences, token formats, theming and testing approach.
- The GitHub-registry feature was about six months old at the time of writing and has not been tried here.

## Sources

- shadcn/ui registry: https://ui.shadcn.com/docs/registry
- shadcn/ui GitHub registries: https://ui.shadcn.com/docs/registry/github and https://ui.shadcn.com/docs/changelog/2026-06-github-registries
- shadcn/ui registry item types: https://ui.shadcn.com/docs/registry/registry-item-json
- Radix Themes package: https://npmjs.com/package/@radix-ui/themes
- Radix Themes releases: https://www.radix-ui.com/themes/docs/overview/releases
- Primer React overview: https://deepwiki.com/primer/react
- Primer React changesets guidance: https://tessl.io/registry/skills/github/primer/react/changesets
- Polaris React README: https://github.com/Shopify/polaris
- OUI registry guidance: https://oui.open.gov.sg/docs/getting-started/registry
- Registry versus package trade-off: https://21st.dev/blog/private-component-registry
