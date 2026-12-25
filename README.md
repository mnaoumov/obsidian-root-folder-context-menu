# Root Folder Context Menu

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/mnaoumov) [![GitHub release](https://img.shields.io/github/v/release/mnaoumov/obsidian-root-folder-context-menu)](https://github.com/mnaoumov/obsidian-root-folder-context-menu/releases) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27root-folder-context-menu%27%5D.downloads&label=Obsidian%20downloads)](https://community.obsidian.md/plugins/root-folder-context-menu) [![Minimum Obsidian version](https://img.shields.io/github/manifest-json/minAppVersion/mnaoumov/obsidian-root-folder-context-menu?label=Obsidian)](https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/main/manifest.json) [![Coverage: 100%](https://img.shields.io/badge/coverage-100%25-brightgreen)](https://github.com/mnaoumov/obsidian-root-folder-context-menu)

Gives the vault root and the empty area below your files in the File Explorer the same right-click menu every other folder has.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/images/films/new-note-at-root.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mnaoumov/obsidian-root-folder-context-menu/HEAD/images/films/new-note-at-root.png"><img src="images/films/new-note-at-root.gif" alt="Right-clicking below the files opens a folder's menu for the vault root, and New note creates a note at the top of the vault" width="600"></picture></a>

<!-- markdownlint-enable MD033 -->

- The vault-name row gets the full folder menu: **New note**, **New folder**, **New canvas**, **Set as attachment folder** and the rest.
- The empty area below the last file opens that same menu, so there is no row to aim at.
- Entries that cannot apply to the vault itself, such as **Rename** and **Delete**, are left out.
- Works on desktop and mobile, with nothing to configure.

## Quick start

1. Install the plugin from [the official Community Plugins repository](https://community.obsidian.md/plugins/root-folder-context-menu) and enable it.
2. Right-click the empty area below your files in the File Explorer, or long-press it on mobile.
3. Pick **New note**: the note lands at the top of the vault.

The documentation is a demo vault, with a sample folder to create things next to. You can open it by:

1. [Browsing it online](https://mnaoumov.dev/obsidian-root-folder-context-menu/), with nothing installed.
2. Running the `Root Folder Context Menu: Open demo vault` command, on desktop.
3. Downloading `root-folder-context-menu-demo-vault.zip` from the [Releases](https://github.com/mnaoumov/obsidian-root-folder-context-menu/releases).

## Feature tour

### The vault-name row

Every folder in the File Explorer has a full right-click menu, except the vault root: the vault-name row, at the bottom of the left sidebar on desktop and at the top of the left drawer on mobile, gets only a short menu of its own. Acting on the top level then means picking some other folder and moving things afterwards. With this plugin that row opens the menu any folder gets, so **New note**, **New folder**, **New canvas** and **Set as attachment folder** work on the vault root directly.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/images/screenshots/screenshot-desktop-1.png"><img src="images/screenshots/screenshot-desktop-1.png" alt="The vault root gets the same menu any folder has" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Root folder context menu](https://mnaoumov.dev/obsidian-root-folder-context-menu/guides/root-folder-context-menu/)

### The empty area

The empty space below the last file in the `Files` pane opens the same menu, so you do not have to aim at the vault-name row. On mobile a long-press there does the same.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/images/screenshots/screenshot-mobile-1.png"><img src="images/screenshots/screenshot-mobile-1.png" alt="Long-press below your files: the root gets a folder's menu" width="270"></a>

<!-- markdownlint-enable MD033 -->

More: [Empty area context menu](https://mnaoumov.dev/obsidian-root-folder-context-menu/guides/empty-area-context-menu/)

### What is left out

Entries that make no sense for the vault itself are removed: **Rename**, **Delete**, **Move folder to...**, **Make a copy** and **Search in folder**. Without the plugin, Obsidian offers only a few entries there.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/images/screenshots/screenshot-desktop-2.png"><img src="images/screenshots/screenshot-desktop-2.png" alt="Without it: only the few entries Obsidian offers" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Root folder context menu](https://mnaoumov.dev/obsidian-root-folder-context-menu/guides/root-folder-context-menu/)

## Documentation

- [Documentation](https://mnaoumov.dev/obsidian-root-folder-context-menu/): the demo vault as a website, one guide per feature.
- [Root folder context menu](https://mnaoumov.dev/obsidian-root-folder-context-menu/guides/root-folder-context-menu/) and [Empty area context menu](https://mnaoumov.dev/obsidian-root-folder-context-menu/guides/empty-area-context-menu/): the two places the menu opens.
- [Debugging](https://mnaoumov.dev/obsidian-lib/guides/debugging/): debug messages for this plugin (id: `root-folder-context-menu`) are hidden by default.
- [Changelog](https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/CHANGELOG.md)
- [Contributing](https://github.com/mnaoumov/obsidian-root-folder-context-menu/blob/HEAD/CONTRIBUTING.md)
- [Beta versions](https://github.com/mnaoumov/obsidian-root-folder-context-menu/releases): install the latest beta with [BRAT](https://community.obsidian.md/plugins/obsidian42-brat), by clicking [Install via BRAT](https://intradeus.github.io/http-protocol-redirector?r=obsidian://brat?plugin=https://github.com/mnaoumov/obsidian-root-folder-context-menu).

## See also

[My other Obsidian resources](https://mnaoumov.dev/obsidian/)

No similar plugin was found when this was last searched for, on 2026-11-21.

## Support

<!-- markdownlint-disable MD033 -->

<a href="https://www.buymeacoffee.com/mnaoumov" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60" width="217"></a>

<!-- markdownlint-enable MD033 -->

### Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-root-folder-context-menu/issues/new/choose), not as blank issues.

To report a bug from inside Obsidian, run the `Root Folder Context Menu: Report a bug` command. It opens the bug form with the plugin version, the Obsidian version and your operating system already filled in. `Root Folder Context Menu: Request a feature` opens the feature request form with the plugin version filled in, and `Root Folder Context Menu: Start a discussion` opens a new question in the repository's Discussions.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-root-folder-context-menu/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## License

© [Michael Naumov](https://github.com/mnaoumov/)
