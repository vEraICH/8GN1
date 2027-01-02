<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/mark-on-dark.svg">
    <img alt="" src="assets/brand/mark.svg" width="88" height="88">
  </picture>
</p>

<h1 align="center">8GN1</h1>

<p align="center"><strong>What tomorrow is built on.</strong><br>An agent-first design system for React.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@8gn1/ui"><img alt="npm version" src="https://img.shields.io/npm/v/@8gn1/ui"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/github/license/vEraICH/8GN1"></a>
  <a href="design-system-manifesto.md"><img alt="Agent-first: read the manifesto" src="https://img.shields.io/badge/agent--first-manifesto-black"></a>
</p>

Interfaces are now built by agents, with people giving the intention and the approval. Most design systems still write for a developer reading docs. 8GN1 writes for the agent first: every component behaves exactly as its sample shows, carries its own instructions, and is strict by default.

8GN1 ships with its **design harness**: the instructions, checks and proofs that let an agent build a screen right the first time. [What a design harness is](https://8gn1.dev/harness/).

**See it:** [the catalogue](https://8gn1.dev), with every component drawn live.

## What you get

- **41 components** for work screens, in eight groups, with light and dark themes and one brand colour to set.
- **An instruction file for each**, shipped in the package and written for agents: what it is for, when to use it, when not to, its options and its rules.
- **Tested samples.** What the catalogue shows is what the tests run.
- **A checker.** One command reports code that breaks a component's rules, names the file and the rule, and says what is allowed.

Works with any React framework. Built and tested first with Next.js.

## Does it fit?

**It needs** React 18.3 or 19 and Tailwind CSS 4. The checker runs in oxlint 1.80 or later, or in ESLint 9.30 or later with TypeScript 5 or 6.0.

**It is for** apps for work, with lists, forms, settings and records, where agents write most of the screens.

**Use something else** for a marketing page, for a look of your own in every component, or for a part 8GN1 does not have, such as a calendar. [8GN1 or shadcn/ui?](https://8gn1.dev/why/#shadcn) compares the two.

## Start

```sh
npm install @8gn1/ui
```

In one of your CSS files, after Tailwind:

```css
@import "tailwindcss";
@import "@8gn1/ui/styles/theme.css";
```

Then point your agent at one file. It lists every component, where its instructions are and how to check the work:

```text
node_modules/@8gn1/ui/dist/components/index.md
```

The full steps, with the checker: [Get started](https://8gn1.dev/start/).

## Status

**Pre-alpha.** Names, options and looks can still change before version 1.0, and each release says what to check: [Upgrade Guide](https://8gn1.dev/upgrade/). The newest version is on [Releases](https://8gn1.dev/releases/).

It began as the component library of a product already in production, which now uses the package.

What is not there yet is written down: see [ACCESSIBILITY.md](ACCESSIBILITY.md) for the known gaps.

## Documents

- [Manifesto](design-system-manifesto.md): the north star for every choice here
- [Accessibility](ACCESSIBILITY.md): what is tested and what is missing
- [Contributing](CONTRIBUTING.md): issues are welcome; outside code is not taken yet
- [Security](SECURITY.md): how to report a fault in private
- [Design reference for the components](packages/ui/Design.md)
- [Third-party notices](THIRD-PARTY-NOTICES.md)

## Thanks

8GN1 stands on other people's work: [Tailwind CSS](https://tailwindcss.com), [Milkdown](https://milkdown.dev), [Lucide](https://lucide.dev) icons, and [`@shadcn/lint`](https://github.com/shadcn-ui/lint), which the checker is built on. Its density and its state and priority icons were modelled on the look of [Plane](https://plane.so), and its direction takes inspiration from Cloudflare's [Kumo](https://github.com/cloudflare/kumo). No code from Plane or Kumo is included. Licences are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Branches

- `main` holds released, reviewed content. It is protected and changes only through pull requests.
- `develop` is where planning and development happen.

## Licence

[MIT](LICENSE)
