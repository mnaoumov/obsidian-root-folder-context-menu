# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-root-folder-context-menu/issues/new/choose), not as blank issues.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-root-folder-context-menu/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## Overview

`Root Folder Context Menu` enables the right-click context menu for the vault root folder in Obsidian's File Explorer, which Obsidian normally only offers for non-root folders. It is built on `@mnaoumov/obsidian-lib`, with `@mnaoumov/obsidian-dev-toolkit` for its tooling.

## Commands

| Task              | Command                    |
|-------------------|----------------------------|
| TypeScript check  | `npm run build:compile`    |
| Build             | `npm run build`            |
| Dev (watch)       | `npm run dev`              |
| Lint              | `npm run lint`             |
| Lint (fix)        | `npm run lint:fix`         |
| Format            | `npm run format`           |
| Format (check)    | `npm run format:check`     |
| Spellcheck        | `npm run spellcheck`       |
| Markdown lint     | `npm run lint:md`          |
| Markdown lint fix | `npm run lint:md:fix`      |
| Unit tests        | `npm test`                 |
| Coverage          | `npm run test:coverage`    |
| Integration tests | `npm run test:integration` |
| Branch gate       | `npm run gate`             |
| Docs site build   | `npm run docs:build`       |
| Commit (wizard)   | `npm run commit`           |
| Release (local)   | `npm run release`          |

## Architecture

- **Root config files** are thin re-exports — actual logic lives in `scripts/` (`eslint.config.mts` → `scripts/eslint-config.ts`, etc.).
- **`src/`** — plugin source:
  - `main.ts` — Obsidian entry point (default export of `Plugin`).
  - `plugin.ts` — `Plugin` extends `PluginBase`; its `onloadImpl` adds the `RootFolderContextMenuComponent` child.
  - `root-folder-context-menu-component.ts` — `LayoutReadyComponent` that disables this plugin if File Explorer is off, then subscribes to `obsidian-lib`'s `FileExplorerRootMenuComponent` with `shouldPresentRootAsFolder: true`. The shared component owns menu interception, unsafe-root-item filtering and cross-plugin installation sharing; no File Explorer reload is needed.
    - **The root anchor is per-platform** — the shared component handles `.workspace-drawer-vault-switcher` on desktop and `.workspace-drawer-header-name` on mobile, plus the empty area below the file list. Both platforms have end-to-end suites in `plugin.desktop.integration.test.ts` / `plugin.android.integration.test.ts`.
- **`main` field** points to `src/main.ts` (Obsidian plugin source entry; built artifact is `dist/build/main.js`, not published to `npm`).

## The documentation site

- **`https://mnaoumov.dev/obsidian-root-folder-context-menu/` is the demo vault, built by `npm run docs:build`** (`@mnaoumov/obsidian-dev-toolkit`'s `buildPluginDocsSite`, configured in `scripts/docs-site-config.ts`). `00 Start.md` is the index and every other root note a guide page, so the README's `More:` and Documentation links point at `guides/<slug>/`, the slug being the note name without its number. Rename a note and those links break.
- **`.github/workflows/ci.yml` runs the gate, then `npm run docs:build`, on every push to `main` and every pull request**, so a documentation page that does not build fails there and not after a release. It calls the toolkit's `obsidian-plugin-ci.yml`.
- **`.github/workflows/build-pages.yml` deploys it** on a published release and on a manual dispatch from `main` (`gh workflow run build-pages.yml --ref main`). Pages takes its source from `GitHub Actions`. The build owns `docs/src/content/docs/index.md`, `guides/`, `vault/`, `docs/public/vault-files/` and `docs/public/og/`, all gitignored.

## Releasing

- **A release is cut on CI by `.github/workflows/release.yml`**, a `workflow_dispatch` caller of `@mnaoumov/obsidian-dev-toolkit`'s `obsidian-plugin-release.yml`: `gh workflow run release.yml -f bump=<major|minor|patch|x.y.z>`, with `-f dry-run=true` to stop after the release script's dry run. It runs the gate and the desktop integration suite (`npm run test:integration:desktop`, which downloads Obsidian on the Linux runner), then the Android integration suite on an emulator on the head of `main`, pushes the tag, publishes and attests the release, and only then fast-forwards `main`. The local entry is `npm run release`; the toolkit's release preflight refuses a `version` script.
- **The reusable-workflow pins follow the toolkit devDependency.** `release.yml` and `attest-release-assets.yml` call `obsidian-dev-toolkit` workflows at a tag, so whenever a dependency sweep floats `@mnaoumov/obsidian-dev-toolkit`, run `npx update-workflow-pins` in the same sitting: the `workflow-pin-version-mismatch` check fails otherwise.
