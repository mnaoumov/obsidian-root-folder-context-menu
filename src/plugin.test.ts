import type {
  App as AppType,
  PluginManifest
} from 'obsidian';

import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { App } from 'obsidian-test-mocks/obsidian';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { Plugin } from './plugin.ts';
import { RootFolderContextMenuComponent } from './root-folder-context-menu-component.ts';

vi.mock('./root-folder-context-menu-component.ts', async () => {
  const { Component } = await vi.importActual<ObsidianModule>('obsidian');
  return {
    // eslint-disable-next-line prefer-arrow-callback -- A `function` form is required so vitest can `new` the stub (an arrow throws), and the body must return a fresh real Component.
    RootFolderContextMenuComponent: vi.fn(function rootFolderContextMenuComponentStub() {
      return new Component();
    })
  };
});

const PLUGIN_ID = 'root-folder-context-menu';
const STRICT_PROXY_TARGET_SYMBOL = Symbol.for('strictProxyTarget');

interface AppGlobal {
  // eslint-disable-next-line typescript-dev-toolkit/readonly-interface-members -- Test setup replaces the global app and teardown restores it.
  app: AppType;
}

interface LoadedFlagHolder {
  // eslint-disable-next-line typescript-dev-toolkit/readonly-interface-members -- Tests set the mock lifecycle flag so unload performs cleanup.
  loaded__: boolean;
}

interface ObsidianModule {
  readonly Component: new () => object;
}

interface RootFolderContextMenuComponentConstructorParams {
  readonly app: AppType;
  readonly plugin: Plugin;
}

const manifest = castTo<PluginManifest>({
  id: PLUGIN_ID,
  name: 'Root Folder Context Menu',
  version: '1.0.0'
});

let app: AppType;
let appMock: App;
let savedGlobalApp: AppType;

describe('Plugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appMock = App.createConfigured__();
    app = appMock.asOriginalType__();

    seedOnRawTarget(app.workspace, 'onLayoutReady', () => {
      // The wrapper test never fires layout-ready; the child component is a stub.
    });

    savedGlobalApp = castTo<AppGlobal>(window).app;
    castTo<AppGlobal>(window).app = app;
  });

  afterEach(() => {
    castTo<AppGlobal>(window).app = savedGlobalApp;
  });

  it('should add the root folder context menu component with the app and plugin', async () => {
    const plugin = new Plugin(app, manifest);
    // PluginBase.onload is async; driving it directly runs onloadImpl and eager-loads the child.
    await plugin.onload();

    const calls = vi.mocked(RootFolderContextMenuComponent).mock.calls;
    expect(calls).toHaveLength(1);

    const params = castTo<RootFolderContextMenuComponentConstructorParams>(calls[0]?.[0]);
    expect(params.app).toBe(plugin.app);
    expect(params.plugin).toBe(plugin);

    castTo<LoadedFlagHolder>(plugin).loaded__ = true;
    plugin.unload();
  });

  it('should register the report bug and open demo vault commands', async () => {
    const plugin = new Plugin(app, manifest);
    const addCommandSpy = vi.spyOn(plugin, 'addCommand');
    // PluginBase.onload is async; driving it directly runs onloadImpl and registers the command handlers.
    await plugin.onload();

    expect(addCommandSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'report-bug' }));
    expect(addCommandSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'request-feature' }));
    expect(addCommandSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'start-discussion' }));
    expect(addCommandSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'open-demo-vault' }));

    castTo<LoadedFlagHolder>(plugin).loaded__ = true;
    plugin.unload();
  });
});

function seedOnRawTarget(strictProxiedObject: object, key: string, value: unknown): void {
  const rawTarget = castTo<object | undefined>(Reflect.get(strictProxiedObject, STRICT_PROXY_TARGET_SYMBOL)) ?? strictProxiedObject;
  Reflect.set(rawTarget, key, value);
}
