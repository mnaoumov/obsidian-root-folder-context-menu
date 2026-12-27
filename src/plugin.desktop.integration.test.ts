/**
 * @file
 *
 * Drives the plugin's actual behavior in a real desktop Obsidian: the vault
 * root, which Obsidian gives only a short menu of its own, gets the full folder
 * menu on both of the spots this plugin hooks.
 *
 * The suite exists because the desktop hook can break exactly as silently as
 * the mobile one did: the anchor is resolved by a `querySelector`
 * that returns `null` the moment Obsidian renames or moves the element, and
 * nothing else in the repo would notice.
 */

import { evalInObsidian } from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

/**
 * What a right-click produced: whether a menu opened, and the entries on it.
 */
interface MenuProbe {
  readonly hasMenu: boolean;
  readonly items: string[];
}

interface Point {
  readonly x: number;
  readonly y: number;
}

const PLUGIN_ID = 'root-folder-context-menu';

/**
 * The vault-name row at the bottom of the left sidebar. Obsidian builds it
 * inside `if (isDesktopApp)`, which is why the mobile half needs its own anchor.
 */
const ROOT_ANCHOR_SELECTOR = '.workspace-drawer-vault-switcher';

const NAV_FILES_CONTAINER_SELECTOR = '.nav-files-container';

/**
 * The entries only this plugin puts on the root menu. Obsidian offers four of
 * its own there (`New note`, `New folder`, `New canvas`, `New base`), so the
 * plugin's contribution is these rather than the menu's existence.
 */
const PLUGIN_ONLY_ENTRIES = ['Bookmark...', 'Copy path', 'Show in system explorer'];

/**
 * The one of those that is unambiguously the plugin's ON THE VAULT-NAME ROW.
 * Obsidian gives that row a two-entry menu of its own — `Copy path` and
 * `Show in system explorer` — so their presence there proves nothing. The empty
 * area below the file list is the opposite: Obsidian offers only its four
 * `New ...` entries, so all three above are the plugin's doing.
 */
const PLUGIN_ONLY_ANCHOR_ENTRY = 'Bookmark...';

/**
 * The entries the plugin deliberately strips back out of the root menu, because
 * they make no sense for the vault root — it cannot be renamed, moved, copied
 * or deleted. Named by localization key rather than by English title, exactly as
 * the implementation does, so the assertion holds whatever locale the host runs
 * in.
 *
 * Each entry lists every key its title has had: Obsidian `1.16.2` moved
 * `Make a copy` to the shared menu keys.
 */
const FILTERED_ENTRY_KEYS = [
  ['plugins.file-explorer.action-move-folder'],
  ['plugins.file-explorer.menu-opt-delete'],
  ['plugins.file-explorer.menu-opt-make-copy', 'interface.menu.make-copy'],
  ['plugins.file-explorer.menu-opt-rename'],
  ['plugins.search.menu-opt-search-in-folder']
];

/**
 * An ordinary folder, used as the control: whatever the root's menu is missing
 * has to be present here, or the assertion proves nothing.
 */
const STAGED_FOLDER_PATH = 'Projects';

const STAGED_FILES = {
  'Daily/2026-08-14.md': '# 2026-08-14\n',
  'Projects/Alpha.md': '# Alpha\n',
  'Projects/Beta.md': '# Beta\n',
  'Reading list.md': '# Reading list\n'
};

beforeAll(async () => {
  const vault = getTemporaryVault();
  vault.populate(STAGED_FILES);
  await vault.syncToDevice();

  await evalInObsidian({
    async callback({ app, lib: { waitUntil } }) {
      /*
       * Under the transport's ~30s per-closure cap, not at it. At 30_000 this ceiling was unreachable: the
       * whole eval is killed at the cap first, and reported as a bare transport timeout naming the harness
       * rather than the wait that overran — and the settle below shares the same budget, so the closure was
       * already over it before the wait began. What is waited on here lands in well under a second.
       */
      const SETTLE_TIMEOUT_IN_MILLISECONDS = 20_000;
      const SETTLE_DELAY_IN_MILLISECONDS = 1000;

      // The file explorer IS the subject here, so it is the one thing that must
      // be open.
      app.workspace.leftSplit.expand();
      const fileExplorerLeaf = app.workspace.getLeavesOfType('file-explorer')[0];
      if (fileExplorerLeaf) {
        await app.workspace.revealLeaf(fileExplorerLeaf);
      }

      await waitUntil({
        message: 'the file explorer to list the staged files',
        predicate: () => document.querySelectorAll('.nav-files-container .nav-file').length > 0,
        timeoutInMilliseconds: SETTLE_TIMEOUT_IN_MILLISECONDS
      });

      await sleep(SETTLE_DELAY_IN_MILLISECONDS);
    },
    vaultPath: vaultPath()
  });
});

describe('root context menu on desktop', () => {
  it('should give the vault name the full folder menu', async () => {
    const result = await openContextMenuOn(ROOT_ANCHOR_SELECTOR);

    expect(result.hasMenu).toBe(true);
    for (const entry of PLUGIN_ONLY_ENTRIES) {
      expect(result.items).toContain(entry);
    }
  });

  it('should give the root the same menu an ordinary folder has, minus what makes no sense for it', async () => {
    const filteredTitles = await localizedTitles(FILTERED_ENTRY_KEYS);
    const folderMenu = await openContextMenuOn(`.nav-folder-title[data-path="${STAGED_FOLDER_PATH}"]`);
    const rootMenu = await openContextMenuOn(ROOT_ANCHOR_SELECTOR);

    // An ordinary folder's menu really does carry every one of them, which is
    // what makes their absence from the root's menu mean something rather than
    // being vacuously true of titles this Obsidian never renders.
    for (const title of filteredTitles) {
      expect(folderMenu.items).toContain(title);
      expect(rootMenu.items).not.toContain(title);
    }

    // And everything else that folder offers is on the root's menu too. That is
    // the plugin's whole claim, asserted as the README states it rather than as
    // A hand-listed set of entries that would drift from it.
    const survivingTitles = folderMenu.items.filter((item) => !filteredTitles.includes(item));
    for (const title of survivingTitles) {
      expect(rootMenu.items).toContain(title);
    }
  });

  it('should give the empty area below the file list the same menu', async () => {
    const result = await openContextMenuOn(NAV_FILES_CONTAINER_SELECTOR);

    expect(result.hasMenu).toBe(true);
    for (const entry of PLUGIN_ONLY_ENTRIES) {
      expect(result.items).toContain(entry);
    }
  });

  it('should contribute nothing once disabled', async () => {
    await setPluginEnabled(false);

    try {
      // The assertion is on the plugin's OWN entries, not on the menu being
      // absent: Obsidian offers a few of its own at both spots either way, so
      // "no menu" would be the wrong thing to demand.
      const anchorMenu = await openContextMenuOn(ROOT_ANCHOR_SELECTOR);
      expect(anchorMenu.items).not.toContain(PLUGIN_ONLY_ANCHOR_ENTRY);

      const containerMenu = await openContextMenuOn(NAV_FILES_CONTAINER_SELECTOR);
      for (const entry of PLUGIN_ONLY_ENTRIES) {
        expect(containerMenu.items).not.toContain(entry);
      }
    } finally {
      await setPluginEnabled(true);
    }
  });
});

/**
 * Closes any menu left open by a previous test.
 */
async function dismissMenu(): Promise<void> {
  await evalInObsidian({
    async callback({ lib: { pressKey, waitUntil } }) {
      const MENU_TIMEOUT_IN_MILLISECONDS = 15_000;
      const SETTLE_DELAY_IN_MILLISECONDS = 600;

      // A trusted Escape: Obsidian acts on real key input, so a dispatched one can be
      // ignored outright while this still looked like it had dismissed the menu.
      await pressKey({ key: 'Escape' });
      document.body.click();

      await waitUntil({
        message: 'the menu to close',
        predicate: () => !document.body.querySelector('.menu'),
        timeoutInMilliseconds: MENU_TIMEOUT_IN_MILLISECONDS
      });

      await sleep(SETTLE_DELAY_IN_MILLISECONDS);
    },
    vaultPath: vaultPath()
  });
}

/**
 * Resolves localization keys to the titles this Obsidian actually renders.
 *
 * @param keys - For each title, the localization keys it has had across Obsidian versions.
 * @returns The localized titles, in the same order.
 */
async function localizedTitles(keys: string[][]): Promise<string[]> {
  return await evalInObsidian({
    callback({ keys: keyAlternatives }) {
      return keyAlternatives.map((alternatives) => {
        // A key this Obsidian version does not have resolves to itself.
        const title = alternatives.map((key) => activeWindow.i18next.t(key)).find((candidate) => !alternatives.includes(candidate));
        if (title === undefined) {
          throw new Error(`No localization key resolves: ${alternatives.join(', ')}`);
        }
        return title;
      });
    },
    input: { keys },
    vaultPath: vaultPath()
  });
}

/**
 * Right-clicks the element the given selector matches and reports the menu it
 * raised.
 *
 * @param selector - The element to right-click.
 * @returns Whether a menu opened, and the entries it carried.
 */
async function openContextMenuOn(selector: string): Promise<MenuProbe> {
  await dismissMenu();

  return await evalInObsidian({
    async callback({ lib: { clickMouse, waitUntil }, selector: targetSelector }) {
      const MENU_TIMEOUT_IN_MILLISECONDS = 5000;
      const SETTLE_DELAY_IN_MILLISECONDS = 900;

      const element = document.querySelector(targetSelector);
      if (!(element instanceof HTMLElement)) {
        throw new TypeError(`No element matched ${targetSelector}.`);
      }

      /*
       * A TRUSTED right-click — the gesture a user actually performs.
       *
       * Measured rather than assumed: the file explorer's `contextmenu` path is NOT one of the ones
       * Obsidian gates on `event.isTrusted`, so the dispatched version this replaces did reach the code
       * under test and did pass. The markdown viewport's menu IS gated — a dispatched `contextmenu` there
       * reaches nothing — so "a dispatched contextmenu works" is a property of this particular listener, not of
       * Obsidian — and it is not one worth depending on.
       *
       * A trusted click also hit-tests for real, so the point matters. The file-explorer container is
       * mostly covered by its own file rows, and the strip the plugin gives a menu to is the empty space
       * below them — which is precisely where a user right-clicks, and where a dispatch aimed at the
       * container's centre never had to land.
       */
      const point = findOwnPoint(element);
      await clickMouse({ button: 'right', x: point.x, y: point.y });

      // A short wait either way: this is used BOTH to show a menu appearing and
      // to show one not appearing, so a timeout here is a legitimate outcome
      // rather than a failure.
      try {
        await waitUntil({
          message: 'the root context menu to open',
          predicate: () => Boolean(document.body.querySelector('.menu')),
          timeoutInMilliseconds: MENU_TIMEOUT_IN_MILLISECONDS
        });
      } catch {
        // Left deliberately empty — see above.
      }

      await sleep(SETTLE_DELAY_IN_MILLISECONDS);

      const menu = document.body.querySelector('.menu');
      return {
        hasMenu: Boolean(menu),
        items: [...(menu?.querySelectorAll('.menu-item-title') ?? [])].map((item) => item.textContent)
      };

      /*
       * Finds a point the element itself owns — no child of it on top there. `elementFromPoint` is the
       * same hit test a trusted click performs. An element entirely covered by its own children (a title
       * row, say) has no such point, and its centre is used instead: the click lands on the child and
       * bubbles up, which is what a user's does too.
       *
       * @param targetEl - The element to find a point of.
       * @returns The viewport coordinates to click.
       */
      function findOwnPoint(targetEl: HTMLElement): Point {
        const STEPS = 10;
        const rect = targetEl.getBoundingClientRect();
        // Bottom-up, so the empty strip below the last file row is found before the rows themselves.
        for (let yIndex = STEPS - 1; yIndex >= 1; yIndex--) {
          for (let xIndex = 1; xIndex < STEPS; xIndex++) {
            const x = rect.left + rect.width * xIndex / STEPS;
            const y = rect.top + rect.height * yIndex / STEPS;
            if (document.elementFromPoint(x, y) === targetEl) {
              return { x, y };
            }
          }
        }
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    },
    input: { selector },
    vaultPath: vaultPath()
  });
}

/**
 * Enables or disables the plugin.
 *
 * @param isEnabled - Whether the plugin should be on.
 */
async function setPluginEnabled(isEnabled: boolean): Promise<void> {
  await evalInObsidian({
    async callback({ app, isEnabled: shouldEnable, pluginId }) {
      const SETTLE_DELAY_IN_MILLISECONDS = 1500;

      if (shouldEnable) {
        await app.plugins.enablePlugin(pluginId);
      } else {
        await app.plugins.disablePlugin(pluginId);
      }

      // The plugin wires its listener once the layout is ready, so a plugin
      // re-enabled mid-session needs the event to arrive again or it sits there
      // inert.
      app.workspace.trigger('layout-change');

      await sleep(SETTLE_DELAY_IN_MILLISECONDS);
    },
    input: { isEnabled, pluginId: PLUGIN_ID },
    vaultPath: vaultPath()
  });
}

function vaultPath(): string {
  return getTemporaryVault().path;
}
