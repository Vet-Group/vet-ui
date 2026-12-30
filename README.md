# @vet/ui

The shared UI library of the VET Workspace: components, hooks, the boot/session contract, test support and the design
tokens (`tokens.css`, `theme.css`). It ships as TypeScript source; the app that imports it compiles it.

The first commit of this repository is a copy (no history) of `frontend/packages/ui` of the VET ERP repository at
`133b37f2898a3f7b3dbcc1f83182b41f87507c9f`, plus the configuration and guards listed below.

## Install (consumers)

Each release is a tarball attached to an immutable GitHub release of this repository. No token is needed:

```json
{
  "dependencies": {
    "@vet/ui": "https://github.com/Vet-Group/vet-ui/releases/download/v0.1.0/vet-ui-0.1.0.tgz"
  }
}
```

`npm install` records `resolved` and `integrity` in `package-lock.json`; a release asset never changes under a pin.

npm 12 refuses a dependency fetched from a URL unless the project allows it (`EALLOWREMOTE`). Commit an `.npmrc` next to
the consumer's `package.json` with the line below; it allows only the URLs the project itself declares. npm 11 (the one
that ships with Node 24 images) needs nothing.

```ini
allow-remote=root
```

The package declares its runtime libraries as peer dependencies (React, React Router, nuqs, SWR, the Frappe SDK, Radix,
TanStack Table, lucide-react, class-variance-authority, clsx, tailwind-merge, Tailwind). Install them in the app; the
library always runs on the app's copy, so there is one React. `vitest` and `@testing-library/react` are optional peers,
needed only for `@vet/ui/test-support`.

Because the source is not built:

- TypeScript: the app's `tsc` checks the package under the app's own strict flags.
- Vitest: `test.server.deps.inline: [/@vet\/ui/]`, so Vite transforms the package source instead of loading it as a
  dependency.
- Tailwind: import `@vet/ui/theme.css`; it contains `@source "../"`, which makes Tailwind scan the package's classes
  although it lives under `node_modules`.
- Vite: add `@vet/ui` to `resolve.dedupe`.

Entry points: `@vet/ui`, `@vet/ui/test-support`, `@vet/ui/theme.css`, `@vet/ui/eslint-rule` (the `no-hardcoded-colors`
ESLint rule, with `COLOR_PATTERN`) and `@vet/ui/package.json`.

## Versions

Semver 0.x. A patch adds or fixes without removing an export or changing the peer set; anything else is a 0.minor.
`release.yml` enforces the patch rule against the previous tag.

## Develop

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

`npm test` includes the guards of the library, which run on every pull request in the `ci` job:

- `src/role-gates.test.ts`: no gate on a list of roles in a component; a screen asks for a feature, not a role.
- `src/lib/display-words.test.ts`: words people read (a line of an order is never called by its English name).
- `src/styles/tokens.test.ts`: design token values, WCAG contrast of every text/background pair in both themes, no colour
  literal outside `tokens.css`, the colour ESLint rule, and Tailwind colour names that `theme.css` defines.
- `src/styles/table-heads.test.ts`: which cell of a table with frozen columns is on top while it scrolls, in the Chrome that
  is installed on the machine (nothing is downloaded).

The library imports only its own files (relative) and npm packages; it has no `@/` path, so reaching into an app is a
`tsc` error.

## Release

1. Raise `version` in `package.json` and merge to `main` through a pull request (`ci` must be green).
2. Tag the merge commit: `git tag vX.Y.Z && git push origin vX.Y.Z`.
3. `release.yml` checks the tag, lints, typechecks, tests, runs `npm pack` and publishes the tarball on an immutable
   release.

To undo a bad release, publish the next patch and point consumers at it; an immutable release is never edited.
