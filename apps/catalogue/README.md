# 8GN1 catalogue

The site that shows every component, drawn live from its tested samples, beside its instructions for agents. Design: [docs/design/phase-1-catalogue-design.md](../../docs/design/phase-1-catalogue-design.md).

It is an Astro site: a real page for the landing page, each component, each group, Get started and the manifesto.

```
pnpm --filter @8gn1/catalogue dev            work on it
pnpm --filter @8gn1/catalogue build          build the site into apps/catalogue/dist
pnpm --filter @8gn1/catalogue build:single   the same site as one page, into apps/catalogue/dist-single
```

## Nothing here names a component

- A component appears as soon as its folder in `packages/ui/src/components/` has a `<name>.samples.tsx` and a `<name>.md`.
- Its group comes from `packages/ui/src/components/index.md`. Add it there.
- The Get started page takes its checker text from that same file, and the manifesto page shows `design-system-manifesto.md`.

## Where things are

| | |
|---|---|
| `src/pages/` | The addresses. Each page is a few lines that mount the site on one route |
| `src/site/` | The site's parts, as React, and its stylesheet `site.css` |
| `src/components.ts` | Finds the components, their samples and their instructions |
| `src/single.tsx`, `index.html` | The one-page build, for a private preview that can show only a single page |

## The shell and the checker

The shell (top bar, bands, stages, large headlines) has its own stylesheet, because 8GN1 does not have those parts yet. One check, the one that reports class names Tailwind does not know, is off for `src/site/`. Every other check runs. See [decision 5](../../docs/decisions/0005-catalogue-site.md).

Samples are always shown at their true size on a component's page. On the landing page some are enlarged for show.

## Publishing

`.github/workflows/catalogue.yml` builds the site and puts it on GitHub Pages whenever `main` changes, which is at a release. It can also be started by hand from the repository's Actions tab. Nothing is published from `develop`.

## Address

The site is built for the top of `8gn1.dev`, its own domain. GitHub Pages hosts it, and the domain is set in the repository's Pages settings. Set `CATALOGUE_BASE` to build for another place, such as `/8GN1`.
