<h1 align="center">8GN1</h1>

<p align="center">An agent-first design system for React.</p>

<p align="center">
  <a href="#status"><img alt="Status: phase 1 in progress" src="https://img.shields.io/badge/status-phase%201%20in%20progress-orange"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/github/license/vEraICH/8GN1"></a>
  <a href="design-system-manifesto.md"><img alt="Agent-first: read the manifesto" src="https://img.shields.io/badge/agent--first-manifesto-black"></a>
</p>

Works with any React framework. Built and tested first with Next.js.

Interfaces are now built by agents, with people giving the intention and the approval. Most design systems still write for a developer reading docs. 8GN1 writes for the agent first: every building block behaves exactly as its sample shows, carries its own instructions, and is strict by default.

Read the [manifesto](design-system-manifesto.md). It is the north star for every design choice here.

## Status

Early. The components are in the repository and their tests pass. Nothing is published yet.

| Phase | What happens | State |
|---|---|---|
| 1 | Set up 8GN1 from the component library of a product already in production | In progress |
| 2 | That product becomes the first client, with no visible change | Not started |
| 3 | Improve 8GN1 toward the manifesto | Not started |

The package will be published on npm as `@8gn1/ui`. Until the first release, nothing here is ready to install.

## What it will be

- React components on a dense, neutral look made for work tools, with light and dark themes.
- Two ways to take it: a versioned npm package, and a copy path for people who want to own the source.
- A catalogue where every sample is tested on desktop and phone.
- Instructions for every component, written for agents: what it is for, when to use it and when not to.

## The checker

The package ships a checker, so an agent can check its own work: an ESLint config that reports code which breaks a component's rules and says what to do instead. It checks part of the rules: how components are styled, and six mistakes that are easy to miss. About half of all the rules are about meaning, and no linter sees those. It is in the repository now and comes with the first release. See [Check your work](packages/ui/src/components/index.md#check-your-work).

## Inspiration

8GN1's density and its state and priority icons were modelled on the look of [Plane](https://plane.so). Its direction from here takes inspiration from Cloudflare's [Kumo](https://github.com/cloudflare/kumo). No code from either is included. Icons from [Lucide](https://lucide.dev) are, and are credited in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Documents

- [Manifesto](design-system-manifesto.md)
- [How popular design systems ship](docs/research/2026-12-23-how-others-ship.md)
- [Source inventory](docs/research/2026-12-23-source-inventory.md)
- [Phase 1 rough design](docs/design/phase-1-rough-design.md)
- [Design reference for the components](packages/ui/Design.md)

## Branches

- `main` holds released, reviewed content. It is protected and changes only through pull requests.
- `develop` is where planning and development happen.

## Contributing

Contribution rules will be published with the first release. Until then, issues are welcome.

## Licence

[MIT](LICENSE)
