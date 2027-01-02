# The release ritual

What happens at every release, in order. An agent prepares and cleans up; the owner merges into `main`, publishes and tags. Each release also gets its own page here, such as [0.1.0](0.1.0.md), with its figures and what happened.

## Before

1. **The release candidate** (lead agent). Changesets sets the version and writes the change notes. Every check is run once on the result and the numbers go into the pull request: tests, type-check, build, options tables, the strict screenshots, lint, the privacy scan, the exam's self-test, the catalogue's build. The tests are also run on React 18.3 (`pnpm test:react18` in `packages/ui`), because the package says it supports it.
2. **The exam** (on the Mac), when the instructions or the components changed. Its report is merged before the release. It is a measurement, not a gate.
3. **The upgrade note** (lead agent), on the release's page: what changed, what a project on the last version must check, and what it may change if it likes. A client treats a new version as its own piece of work, with its own picture comparison, so this note is what it plans from. It also states which of our own pictures changed since the last version, and why.
4. **The release pull request**, `develop` into `main` (lead agent opens it).

To try what is coming in a client project first, without releasing: run `git fetch` first, since a local `develop` may be old, then `node scripts/pack-candidate.mjs --commit origin/develop --rc 1 --out <empty folder outside the repository>`. It packs `@8gn1/ui` and both plug-ins from that commit as `0.2.0-rc.1`, prints the commit and checksums, and publishes nothing. Stopped with Ctrl-C it removes its temporary copy; stopped with `kill -9` it cannot, and leaves a folder `8gn1-candidate-…` in the temporary folder.

## The release (owner, on the Mac)

There are three packages: `@8gn1/ui` in `packages/ui`, `@8gn1/plugin-markdown` in `packages/plugin-markdown` and `@8gn1/plugin-chart` in `packages/plugin-chart`. **`@8gn1/ui` is published first.** The plug-ins ask for its new version, so they follow only when npm serves it. A release that leaves a package's version as it was skips that package.

Publish with `pnpm publish`, never with `npm publish`: pnpm writes the real version of `@8gn1/ui` into a plug-in, and adds the licence.

1. Merge the release pull request with "Create a merge commit". The catalogue publishes itself; watch the run under the Actions tab.
2. Get `main`, and build:

   ```sh
   git checkout main
   git pull
   corepack enable
   pnpm install --frozen-lockfile
   pnpm -C packages/ui build
   pnpm build:plugins
   git status -sb
   ```

   The last command must answer with one line, `## main...origin/main`, and nothing under it. If it says more, stop, and give the lead agent the answer: `pnpm publish` would refuse.

3. Look at what will be published, without publishing. In each of the three folders:

   ```sh
   cd packages/ui
   npm pack --dry-run
   cd ../plugin-markdown
   npm pack --dry-run
   cd ../plugin-chart
   npm pack --dry-run
   cd ../..
   ```

   | Package | Only these may be listed |
   |---|---|
   | `@8gn1/ui` | `LICENSE`, `README.md`, `package.json`, `oxlint.json`, `dist` |
   | `@8gn1/plugin-markdown` | `README.md`, `package.json`, `manifest.json`, `planted.tsx`, `dist` |
   | `@8gn1/plugin-chart` | `README.md`, `package.json`, `manifest.json`, `planted.tsx`, `dist` |

   The version at the top of each list is the one you mean to publish. If anything else is listed, stop. The two plug-ins show no `LICENSE` here: `pnpm publish` adds the one from the top of the repository.

4. Sign in (`npm whoami`, or `npm login`) and publish `@8gn1/ui`:

   ```sh
   cd packages/ui
   pnpm publish
   ```

   The password and the code are typed on npm's own page or prompt, never pasted into a chat. A published version cannot be replaced.

   Two answers of `pnpm publish` mean that nothing was published. "Unclean working tree": a file here was changed or added. Stop, and give the lead agent what `git status --short` says. Do not use `--no-git-checks`, although the message names it. "You're on branch …": answer `N`, go to the top folder with `cd ../..`, and begin again at step 2.

5. **Wait until npm serves it.** npm checks a version before it serves it. For some minutes its page shows the version as "Validating". That is not a failure. Do not publish again. Ask until the answer is the new version:

   ```sh
   npm view @8gn1/ui version
   ```

6. Publish the plug-ins, one at a time:

   ```sh
   cd ../plugin-markdown
   pnpm publish
   cd ../plugin-chart
   pnpm publish
   cd ../..
   ```

   A plug-in's first publish makes its name on npm. `publishConfig` in its `package.json` already says the package is public.

   **If one of them fails,** nothing has to be undone: `@8gn1/ui` is out and stays, and it is not published again. Do not change a version or a file by hand. Ask `npm view @8gn1/plugin-chart version` (or `…/plugin-markdown`):

   - it answers with the new version: it is out after all;
   - it does not, or says not found: wait some minutes and ask again, since npm may still be checking it;
   - still not, and the message was about signing in, the code or the network: repair that and run `pnpm publish` again in the same folder;
   - anything else: stop, and give the lead agent the message.

   The other plug-in does not depend on the one that failed.

7. When npm serves all three, tag and write the release on GitHub. One tag, with the version of `@8gn1/ui` in place of `<version>`, such as `v0.2.0`:

   ```sh
   git tag v<version>
   git push origin v<version>
   ```

   The release's text is the part of `packages/ui/CHANGELOG.md` under that version, copied as it is. Under it, add the two plug-ins' parts of their own `CHANGELOG.md`, each under a line with its name and version.

8. Tell the lead agent "released".

## After

1. **Check the release** (lead agent). Wait until the registry lists each version and its package file downloads; at 0.1.1 that took about eleven minutes. Then the packages install from the registry into a fresh project, which type-checks, passes the checker and builds a styled page. The catalogue answers at its address.
2. **Close the release's issues** (lead agent), and write what happened on the release's page here.
3. **Remove the branches that are no longer used.** Agents leave one branch for each task, and they pile up: 47 after 0.1.0.

   A branch is removed when **its pull request is merged**. These are never removed:

   - `main` and `develop`;
   - a branch whose pull request is still open, or on hold;
   - a branch with no pull request. Ask its owner first: it may be work in progress.

   Nothing is lost by it. The work is in `develop`, and GitHub keeps a "Restore branch" button on each merged pull request.

   The owner does this, on the Mac. To list them:

   ```sh
   git fetch --prune
   git branch -r --merged origin/develop | grep -v -e 'origin/main$' -e 'origin/develop$' -e 'HEAD'
   ```

   Read the list before removing anything. Then remove them all in one go:

   ```sh
   git branch -r --merged origin/develop | grep -v -e 'origin/main$' -e 'origin/develop$' -e 'HEAD' | sed 's|^ *origin/||' | xargs -n 20 git push origin --delete
   ```

   This is done by hand at each release, on purpose. GitHub's setting that removes branches by itself stays off (owner's choice, 25 December 2026).

4. **Clean up at home** (each environment): `git fetch --prune`, and remove local branches that are gone.
