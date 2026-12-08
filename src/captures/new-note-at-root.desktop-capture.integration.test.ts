/**
 * @file
 *
 * Records the README's hero film: a right-click on the empty area below the file list opens the vault root's
 * full folder menu, and its `New note` creates the note at the top level of the vault.
 *
 * It writes PNG frames and a manifest into `demo-films/new-note-at-root/` through `startFilm()`, and
 * `npm run capture:films` then encodes them into `images/films/` with `encode-demo-films`. The frames are
 * ignored by git; the GIF, the MP4 and the poster are committed.
 *
 * **The film ends on the frame it began with**, so the GIF does not jump when it repeats: the last step
 * deletes the new note and reopens the first note in a fresh tab, as the film's first step did, so no tab
 * carries a history whose lit back arrow would differ between the two frames.
 *
 * Excluded from `npm run test:integration` by its file name, and routed by file to the
 * `capture-films:desktop` project in `scripts/vitest-config.ts`.
 */

import { startFilm } from '@mnaoumov/obsidian-dev-toolkit/demo-films/film-recorder';
import { join } from 'node:path';
import process from 'node:process';
// Renamed on purpose: a module-scope `sleep` would shadow the Obsidian runtime global the closures call.
import { setTimeout as sleepInNode } from 'node:timers/promises';
import {
  applyObsidianTheme,
  captureObsidianScreenshot,
  evalInObsidian,
  pollInObsidian,
  readPngDimensions
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

/**
 * The README film shape: 1200x720 CSS pixels, shown at width 600.
 */
const WIDTH_IN_PIXELS = 1200;
const HEIGHT_IN_PIXELS = 720;

const FILMS_DIRECTORY = join(process.cwd(), 'demo-films');
const FILM_NAME = 'new-note-at-root';

const WAIT_TIMEOUT_IN_MILLISECONDS = 60_000;
const TEST_TIMEOUT_IN_MILLISECONDS = 600_000;

/**
 * A render settle: a poll can say the state behind a frame has arrived, never that its pixels have.
 */
const SETTLE_DELAY_IN_MILLISECONDS = 1500;

const EXPLORER_WIDTH_IN_PIXELS = 300;

const NOTE_PATH = 'Reading list.md';

/**
 * The note Obsidian's `New note` creates in a folder with no `Untitled` note yet.
 */
const NEW_NOTE_PATH = 'Untitled.md';

const NEW_NOTE_MENU_ENTRY = 'New note';

/**
 * An entry only this plugin puts on the root menu; Obsidian's own short menu there lacks it.
 */
const PLUGIN_ONLY_MENU_ENTRY = 'Copy path';

beforeAll(async () => {
  const vault = getTemporaryVault();

  vault.populate({
    'Daily/2026-12-07.md': '# 2026-12-07\n',
    [NOTE_PATH]: '# Reading list\n\n- The Pragmatic Programmer\n- A Philosophy of Software Design\n',
    'Projects/Alpha.md': '# Alpha\n',
    'Projects/Beta.md': '# Beta\n'
  });
  await vault.syncToDevice();

  await applyObsidianTheme({ theme: 'dark', vaultPath: vaultPath() });

  await pollInObsidian({
    input: { explorerWidthInPixels: EXPLORER_WIDTH_IN_PIXELS, notePath: NOTE_PATH },
    poll({ app, notePath }): boolean {
      return Boolean(app.vault.getFileByPath(notePath)) && document.querySelectorAll('.nav-files-container .nav-file').length > 0;
    },
    async start({ app, explorerWidthInPixels, lib: { useVaultConfig } }): Promise<void> {
      // The capture vault is thrown away after the run, so the override is never restored.
      await useVaultConfig({ values: { showInlineTitle: false } });
      app.updateInlineTitleDisplay();

      // The vault switcher would show the harness's generated `temp-vault-XXXXXX` name.
      const style = createEl('style');
      style.textContent = '.workspace-drawer-vault-switcher, .workspace-drawer-header-switcher, .workspace-sidedock-vault-profile { visibility: hidden; }';
      document.head.append(style);

      const { leftSplit, rightSplit } = app.workspace;
      rightSplit.collapse();
      leftSplit.expand();
      if ('setSize' in leftSplit) {
        leftSplit.setSize(explorerWidthInPixels);
      }
      const fileExplorerLeaf = app.workspace.getLeavesOfType('file-explorer')[0];
      if (fileExplorerLeaf) {
        await app.workspace.revealLeaf(fileExplorerLeaf);
      }
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the staged notes never reached the File Explorer',
    until: (isReady: boolean): boolean => isReady,
    vaultPath: vaultPath()
  });

  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
}, TEST_TIMEOUT_IN_MILLISECONDS);

describe('desktop demo film', () => {
  it('new-note-at-root - the empty area below the files opens the root folder menu', async () => {
    await openNoteInFreshTab();
    expect(await hasRootNote()).toBe(false);

    const film = await startFilm({ filmsFolder: FILMS_DIRECTORY, name: FILM_NAME, theme: 'dark' });

    await film.shot(await shoot(), { caption: 'Folders get a full menu; the vault root does not', hold: 2 });

    const menuEntries = await rightClickBelowTheFiles();
    expect(menuEntries).toContain(NEW_NOTE_MENU_ENTRY);
    expect(menuEntries).toContain(PLUGIN_ONLY_MENU_ENTRY);
    await film.shot(await shoot(), { caption: 'Right-click below your files: the root gets a folder\'s menu', hold: 3 });

    await clickMenuEntry(NEW_NOTE_MENU_ENTRY);
    expect(await hasRootNote()).toBe(true);
    await film.shot(await shoot(), { caption: 'New note lands at the top of the vault', hold: 3 });

    await deleteRootNote();
    await openNoteInFreshTab();
    expect(await hasRootNote()).toBe(false);
    await film.shot(await shoot(), { caption: 'Folders get a full menu; the vault root does not', hold: 0.5 });

    const manifest = await film.finish();
    expect(manifest.frames).toHaveLength(4);
  }, TEST_TIMEOUT_IN_MILLISECONDS);
});

/**
 * Takes the focus out of the editor, so no caret blink differs between two frames of the same note.
 */
async function blurEditor(): Promise<void> {
  await evalInObsidian({
    callback() {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    vaultPath: vaultPath()
  });
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
}

/**
 * Clicks an entry of the open menu with a trusted click, and waits for the note it creates to open.
 *
 * @param entry - The entry's title.
 */
async function clickMenuEntry(entry: string): Promise<void> {
  await pollInObsidian({
    input: { entry, newNotePath: NEW_NOTE_PATH },
    poll({ app, newNotePath }): boolean {
      return !document.body.querySelector('.menu') && app.workspace.getActiveFile()?.path === newNotePath;
    },
    async start({ entry: entryTitle, lib: { clickMouse } }): Promise<void> {
      const item = [...document.body.querySelectorAll(':scope .menu .menu-item')].find((menuItem) => menuItem.querySelector('.menu-item-title')?.textContent === entryTitle);
      if (!item) {
        throw new Error(`The menu has no entry: ${entryTitle}`);
      }
      const rect = item.getBoundingClientRect();
      await clickMouse({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `the menu entry never created ${NEW_NOTE_PATH}`,
    until: (isOpen: boolean): boolean => isOpen,
    vaultPath: vaultPath()
  });
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
  await blurEditor();
}

/**
 * Deletes the note the menu created, so the last frame matches the first.
 */
async function deleteRootNote(): Promise<void> {
  await pollInObsidian({
    input: { newNotePath: NEW_NOTE_PATH },
    poll({ app, newNotePath }): boolean {
      return !app.vault.getAbstractFileByPath(newNotePath);
    },
    async start({ app, newNotePath }): Promise<void> {
      const file = app.vault.getFileByPath(newNotePath);
      if (file) {
        await app.vault.delete(file);
      }
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `the note was never deleted: ${NEW_NOTE_PATH}`,
    until: (isDeleted: boolean): boolean => isDeleted,
    vaultPath: vaultPath()
  });
}

/**
 * Says whether the note the menu creates is in the vault root.
 *
 * @returns Whether the vault holds it.
 */
async function hasRootNote(): Promise<boolean> {
  return await evalInObsidian({
    callback({ app, newNotePath }) {
      return Boolean(app.vault.getFileByPath(newNotePath));
    },
    input: { newNotePath: NEW_NOTE_PATH },
    vaultPath: vaultPath()
  });
}

/**
 * Opens the note in a fresh tab in Live Preview and closes every other tab, so no tab carries a history whose
 * lit back arrow would differ between the first and the last frame.
 */
async function openNoteInFreshTab(): Promise<void> {
  await pollInObsidian({
    input: { notePath: NOTE_PATH },
    poll({ app, notePath }): boolean {
      return app.workspace.getActiveFile()?.path === notePath && Boolean(document.querySelector('.markdown-source-view .cm-content'))
        && app.workspace.getLeavesOfType('markdown').length === 1 && app.workspace.getLeavesOfType('empty').length === 0;
    },
    async start({ app, notePath }): Promise<void> {
      const file = app.vault.getFileByPath(notePath);
      if (!file) {
        throw new Error(`The note is missing: ${notePath}`);
      }

      const previousLeaves = [...app.workspace.getLeavesOfType('markdown'), ...app.workspace.getLeavesOfType('empty')];
      const leaf = app.workspace.getLeaf('tab');
      await leaf.openFile(file, { active: true, state: { mode: 'source', source: false } });
      for (const previousLeaf of previousLeaves) {
        if (previousLeaf !== leaf) {
          previousLeaf.detach();
        }
      }
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `the note never opened alone: ${NOTE_PATH}`,
    until: (isOpen: boolean): boolean => isOpen,
    vaultPath: vaultPath()
  });
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
  await blurEditor();
}

/**
 * Right-clicks the empty area below the file list with a trusted click, and waits for the menu.
 *
 * @returns The titles of the menu's entries.
 */
async function rightClickBelowTheFiles(): Promise<string[]> {
  const entries = await pollInObsidian({
    poll(): string[] {
      return [...document.body.querySelectorAll(':scope .menu .menu-item-title')].map((title) => title.textContent);
    },
    async start({ lib: { clickMouse } }): Promise<void> {
      const BELOW_LAST_FILE_OFFSET_IN_PIXELS = 40;

      const container = document.querySelector('.nav-files-container');
      if (!(container instanceof HTMLElement)) {
        throw new TypeError('The file explorer is not on screen.');
      }

      const lastFile = [...container.querySelectorAll('.nav-file')].at(-1);
      const containerRect = container.getBoundingClientRect();
      const clientY = (lastFile?.getBoundingClientRect().bottom ?? containerRect.top) + BELOW_LAST_FILE_OFFSET_IN_PIXELS;

      await clickMouse({
        button: 'right',
        x: containerRect.left + containerRect.width / 2,
        y: clientY
      });
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the root context menu never opened',
    until: (titles: string[]): boolean => titles.length > 0,
    vaultPath: vaultPath()
  });
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
  return entries;
}

async function shoot(): Promise<Uint8Array> {
  const bytes = await captureObsidianScreenshot({
    heightInPixels: HEIGHT_IN_PIXELS,
    vaultPath: vaultPath(),
    widthInPixels: WIDTH_IN_PIXELS
  });

  expect(readPngDimensions(bytes)).toStrictEqual({
    heightInPixels: HEIGHT_IN_PIXELS,
    widthInPixels: WIDTH_IN_PIXELS
  });

  return bytes;
}

function vaultPath(): string {
  return getTemporaryVault().path;
}
