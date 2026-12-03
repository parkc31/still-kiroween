import type * as vscode from 'vscode';
import { describe, expect, it } from 'vitest';
import type { HostToPanel } from '../../src/contracts.js';
import {
  PanelProvider,
  buildPanelHtml,
  withDeclaredView,
  dispatchPanelMessage,
  parsePanelMessage
} from '../../src/extension/panelProvider.js';

const scanMessage: Extract<HostToPanel, { type: 'scan' }> = {
  type: 'scan',
  snapshot: {
    name: 'workspace',
    source: 'workspace',
    isDemo: false,
    scannedAt: '2026-12-01',
    files: [],
    contents: {},
    lastModified: {}
  },
  result: {
    repo: 'workspace',
    isDemo: false,
    scannedAt: '2026-12-01',
    agents: [],
    ghosts: [],
    healthyRules: []
  },
  today: '2026-12-01'
};

function createWebviewHarness() {
  let receive: ((message: unknown) => void) | undefined;
  const posted: HostToPanel[] = [];
  const webview = {
    cspSource: 'vscode-webview-resource:',
    html: '',
    options: {},
    asWebviewUri: (uri: { path: string }) => ({
      toString: () => `webview://${uri.path}`
    }),
    postMessage: async (message: HostToPanel) => {
      posted.push(message);
      return true;
    },
    onDidReceiveMessage: (listener: (message: unknown) => void) => {
      receive = listener;
      return { dispose: () => undefined };
    }
  } as unknown as vscode.Webview;
  const disposeListeners: Array<() => void> = [];
  const onDidDispose = ((listener: () => void) => {
    disposeListeners.push(listener);
    return { dispose: () => undefined };
  }) as vscode.Event<void>;
  const view = { webview, onDidDispose } as unknown as vscode.WebviewView;

  return {
    webview,
    view,
    posted,
    onDidDispose,
    dispose: () => disposeListeners.forEach((listener) => listener()),
    send: (message: unknown) => receive?.(message)
  };
}

describe('buildPanelHtml', () => {
  it('rewrites local assets, adds a script nonce, and installs CSP', () => {
    const html = buildPanelHtml({
      indexHtml: '<html><head></head><body><script type="module" src="./assets/app.js"></script></body></html>',
      nonce: 'nonce-123',
      cspSource: 'vscode-webview-resource:',
      assetUriForPath: (path) => `vscode-resource://${path.slice(2)}`
    });

    expect(html).toContain('src="vscode-resource://assets/app.js"');
    expect(html).toContain('nonce="nonce-123"');
    expect(html).toContain('Content-Security-Policy');
    expect(html).toContain("'nonce-nonce-123'");
  });

  it('leaves remote assets untouched and replaces an existing CSP', () => {
    const html = buildPanelHtml({
      indexHtml: '<head><meta http-equiv="Content-Security-Policy" content="unsafe"></head><script src="https://example.test/app.js"></script>',
      nonce: 'fixed',
      cspSource: 'webview:',
      assetUriForPath: () => 'should-not-be-used'
    });

    expect(html).toContain('src="https://example.test/app.js"');
    expect(html).not.toContain('content="unsafe"');
    expect(html.match(/Content-Security-Policy/g)).toHaveLength(1);
  });
});

describe('parsePanelMessage and dispatchPanelMessage', () => {
  it('accepts the three host messages and rejects malformed identifiers', () => {
    expect(parsePanelMessage({ type: 'ready' })).toEqual({ type: 'ready' });
    expect(parsePanelMessage({ type: 'openRule', ghostId: 'ghost-1' }))
      .toEqual({ type: 'openRule', ghostId: 'ghost-1' });
    expect(parsePanelMessage({ type: 'exorcise', ghostId: 'ghost-1' }))
      .toEqual({ type: 'exorcise', ghostId: 'ghost-1' });
    expect(parsePanelMessage({ type: 'openRule', ghostId: ' ghost-1' })).toBeNull();
    expect(parsePanelMessage({ type: 'unknown', ghostId: 'ghost-1' })).toBeNull();
    expect(parsePanelMessage(null)).toBeNull();
  });

  it('routes messages in order without invoking handlers for malformed input', async () => {
    const calls: string[] = [];
    const handlers = {
      ready: () => {
        calls.push('ready');
      },
      openRule: (ghostId: string) => {
        calls.push(`open:${ghostId}`);
      },
      exorcise: (ghostId: string) => {
        calls.push(`exorcise:${ghostId}`);
      }
    };

    expect(await dispatchPanelMessage({ type: 'ready' }, handlers)).toBe(true);
    expect(await dispatchPanelMessage({ type: 'openRule', ghostId: 'ghost-1' }, handlers)).toBe(true);
    expect(await dispatchPanelMessage({ type: 'exorcise', ghostId: 'ghost-1' }, handlers)).toBe(true);
    expect(await dispatchPanelMessage({ type: 'ready', extra: true }, handlers)).toBe(true);
    expect(await dispatchPanelMessage({ type: 'openRule', ghostId: '' }, handlers)).toBe(false);
    expect(calls).toEqual(['ready', 'open:ghost-1', 'exorcise:ghost-1', 'ready']);
  });
});

describe('PanelProvider', () => {
  it('posts the current scan after ready and forwards panel actions', async () => {
    const harness = createWebviewHarness();
    const opened: string[] = [];
    const exorcised: string[] = [];
    const context = {
      extensionUri: { path: '/extension' },
      asAbsolutePath: (path: string) => `/extension/${path}`
    } as unknown as vscode.ExtensionContext;
    const provider = new PanelProvider({
      context,
      vscodeApi: {
        joinPath: (base, ...segments) => ({
          path: [base.path, ...segments].join('/')
        }) as vscode.Uri
      },
      getScan: () => scanMessage,
      openRule: (ghostId) => {
        opened.push(ghostId);
      },
      exorcise: (ghostId) => {
        exorcised.push(ghostId);
      },
      readIndexHtml: () => '<head></head><script src="./assets/app.js"></script>',
      createNonce: () => 'test-nonce'
    });

    provider.resolveWebviewView(harness.view);
    harness.send({ type: 'ready' });
    await Promise.resolve();
    harness.send({ type: 'openRule', ghostId: 'ghost-1' });
    harness.send({ type: 'exorcise', ghostId: 'ghost-1' });
    await Promise.resolve();

    expect(harness.webview.html).toContain('nonce="test-nonce"');
    expect(harness.webview.html).toContain('webview:///extension/dist/assets/app.js');
    expect(harness.posted).toEqual([
      scanMessage,
      { type: 'exorcised', ghostId: 'ghost-1' }
    ]);
    expect(opened).toEqual(['ghost-1']);
    expect(exorcised).toEqual(['ghost-1']);
  });

  it('does not announce an exorcism when the host declines it', async () => {
    const harness = createWebviewHarness();
    const context = {
      extensionUri: { path: '/extension' },
      asAbsolutePath: (path: string) => `/extension/${path}`
    } as unknown as vscode.ExtensionContext;
    const provider = new PanelProvider({
      context,
      vscodeApi: { joinPath: (base) => base },
      getScan: () => scanMessage,
      openRule: () => undefined,
      exorcise: () => false,
      readIndexHtml: () => '<head></head>'
    });

    provider.resolveWebviewView(harness.view);
    harness.send({ type: 'exorcise', ghostId: 'ghost-1' });
    await Promise.resolve();

    expect(harness.posted).toEqual([]);
  });

  it('broadcasts to sidebar and editor webviews until one is disposed', async () => {
    const sidebar = createWebviewHarness();
    const tab = createWebviewHarness();
    const context = {
      extensionUri: { path: '/extension' },
      asAbsolutePath: (path: string) => `/extension/${path}`
    } as unknown as vscode.ExtensionContext;
    const provider = new PanelProvider({
      context,
      vscodeApi: { joinPath: (base) => base },
      getScan: () => scanMessage,
      openRule: () => undefined,
      exorcise: () => undefined,
      readIndexHtml: () => '<head></head>'
    });
    provider.resolveWebviewView(sidebar.view);
    provider.attachWebview(tab.webview, tab.onDidDispose);
    await provider.sendExorcised('ghost-1');
    expect(sidebar.posted).toEqual([{ type: 'exorcised', ghostId: 'ghost-1' }]);
    expect(tab.posted).toEqual([{ type: 'exorcised', ghostId: 'ghost-1' }]);
    tab.dispose();
    await provider.sendExorcised('ghost-2');
    expect(sidebar.posted).toHaveLength(2);
    expect(tab.posted).toHaveLength(1);
  });
});
describe('withDeclaredView', () => {
  it('adds data-view only for the scene view and never twice', () => {
    const html = '<!doctype html><html lang="en"><head></head></html>';
    expect(withDeclaredView(html, 'sidebar')).toBe(html);
    const scene = withDeclaredView(html, 'scene');
    expect(scene).toContain('<html lang="en" data-view="scene">');
    expect(withDeclaredView(scene, 'scene')).toBe(scene);
  });
});
describe('PanelProvider onViewVisible', () => {
  it('notifies when the sidebar view is visible at resolve and when it becomes visible again', () => {
    const harness = createWebviewHarness();
    let visible = true;
    let changeVisibility: (() => void) | undefined;
    const view = {
      webview: harness.webview,
      onDidDispose: harness.onDidDispose,
      get visible() {
        return visible;
      },
      onDidChangeVisibility: (listener: () => void) => {
        changeVisibility = listener;
        return { dispose: () => undefined };
      }
    } as unknown as vscode.WebviewView;
    let calls = 0;
    const provider = new PanelProvider({
      context: { extensionUri: { path: '/e' } } as unknown as vscode.ExtensionContext,
      vscodeApi: { joinPath: (base) => base },
      getScan: () => scanMessage,
      openRule: () => undefined,
      exorcise: () => undefined,
      onViewVisible: () => {
        calls += 1;
      },
      readIndexHtml: () => '<head></head>'
    });
    provider.resolveWebviewView(view);
    expect(calls).toBe(1);
    visible = false;
    changeVisibility?.();
    expect(calls).toBe(1);
    visible = true;
    changeVisibility?.();
    expect(calls).toBe(2);
  });
});
