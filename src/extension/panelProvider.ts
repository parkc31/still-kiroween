import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type * as vscode from 'vscode';
import type {
  HostToPanel,
  PanelToHost,
  RunStatus
} from '../contracts.js';

export const PANEL_VIEW_ID = 'stillKiroween.room';

type ScanMessage = Extract<HostToPanel, { type: 'scan' }>;

type PanelMessageHandler = {
  ready: () => void | Promise<void>;
  openRule: (ghostId: string) => void | Promise<void>;
  exorcise: (ghostId: string) => boolean | void | Promise<boolean | void>;
};

export interface PanelHtmlOptions {
  indexHtml: string;
  nonce: string;
  cspSource: string;
  assetUriForPath: (path: string) => string;
}

export interface PanelProviderVscodeApi {
  joinPath(base: vscode.Uri, ...pathSegments: string[]): vscode.Uri;
}

export interface PanelProviderOptions {
  context: vscode.ExtensionContext;
  vscodeApi: PanelProviderVscodeApi;
  getScan: () => ScanMessage;
  openRule: (ghostId: string) => void | Promise<void>;
  exorcise: (ghostId: string) => boolean | void | Promise<boolean | void>;
  /** Called when the sidebar view becomes visible (activity bar icon clicked). */
  onViewVisible?: () => void;
  readIndexHtml?: () => string;
  createNonce?: () => string;
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function rewriteAssetReferences(
  html: string,
  assetUriForPath: (path: string) => string
): string {
  return html.replace(
    /(\b(?:src|href)\s*=\s*)(["'])([^"']+)\2/gi,
    (match, prefix: string, quote: string, path: string) => {
      if (!path.startsWith('./') || path.includes('../')) return match;
      const assetUri = escapeAttribute(assetUriForPath(path));
      return `${prefix}${quote}${assetUri}${quote}`;
    }
  );
}

function addScriptNonces(html: string, nonce: string): string {
  const escapedNonce = escapeAttribute(nonce);
  return html.replace(/<script\b([^>]*)>/gi, (match, attributes: string) => {
    if (/\bnonce\s*=/i.test(attributes)) return match;
    return `<script${attributes} nonce="${escapedNonce}">`;
  });
}

function cspMetaTag(nonce: string, cspSource: string): string {
  const policy = [
    "default-src 'none'",
    `img-src ${cspSource} data:`,
    `style-src ${cspSource} 'unsafe-inline'`,
    `font-src ${cspSource} data:`,
    `script-src ${cspSource} 'nonce-${nonce}'`,
    "connect-src 'none'"
  ].join('; ');

  return `<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy)}">`;
}

/** Builds the extension HTML while keeping all asset URLs inside the webview CSP. */
export function buildPanelHtml({
  indexHtml,
  nonce,
  cspSource,
  assetUriForPath
}: PanelHtmlOptions): string {
  const withoutExistingCsp = indexHtml.replace(
    /<meta\b(?=[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'])[^>]*>/gi,
    ''
  );
  const rewrittenAssets = rewriteAssetReferences(withoutExistingCsp, assetUriForPath);
  const nonceHtml = addScriptNonces(rewrittenAssets, nonce);
  const csp = cspMetaTag(nonce, cspSource);

  if (!/<head\b[^>]*>/i.test(nonceHtml)) return `${csp}\n${nonceHtml}`;
  return nonceHtml.replace(/<head\b[^>]*>/i, (headTag) => `${headTag}\n    ${csp}`);
}

export const createWebviewHtml = buildPanelHtml;

function isGhostId(value: unknown): value is string {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 256
    && value === value.trim()
    && !/[\u0000-\u001f\u007f]/.test(value);
}

/** Validates untrusted webview messages before they reach host callbacks. */
export function parsePanelMessage(value: unknown): PanelToHost | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;

  const message = value as Record<string, unknown>;
  if (message.type === 'ready') return { type: 'ready' };
  if (message.type === 'openRule' && isGhostId(message.ghostId)) {
    return { type: 'openRule', ghostId: message.ghostId };
  }
  if (message.type === 'exorcise' && isGhostId(message.ghostId)) {
    return { type: 'exorcise', ghostId: message.ghostId };
  }
  return null;
}

/** Routes a validated message without requiring the VS Code runtime. */
export async function dispatchPanelMessage(
  value: unknown,
  handlers: PanelMessageHandler
): Promise<boolean> {
  const message = parsePanelMessage(value);
  if (message === null) return false;

  if (message.type === 'ready') {
    await handlers.ready();
    return true;
  }
  if (message.type === 'openRule') {
    await handlers.openRule(message.ghostId);
    return true;
  }

  const applied = await handlers.exorcise(message.ghostId);
  return applied !== false;
}

/** Marks the document so the panel app starts in scene-only mode. */
export function withDeclaredView(html: string, view: 'sidebar' | 'scene'): string {
  if (view !== 'scene') return html;
  return html.replace(/<html\b([^>]*)>/i, (_match, attributes: string) =>
    /\bdata-view\s*=/i.test(attributes)
      ? _match
      : `<html${attributes} data-view="scene">`
  );
}
function defaultIndexHtml(context: vscode.ExtensionContext): string {
  return readFileSync(context.asAbsolutePath('dist/index.html'), 'utf8');
}

function defaultNonce(): string {
  return randomBytes(16).toString('base64');
}

function assetPath(path: string): string | null {
  if (!path.startsWith('./')) return null;
  const relativePath = path.slice(2);
  if (relativePath.length === 0 || relativePath.startsWith('/') || relativePath.includes('../')) {
    return null;
  }
  return relativePath;
}

function createAssetUri(
  path: string,
  context: vscode.ExtensionContext,
  api: PanelProviderVscodeApi,
  webview: vscode.Webview
): string {
  const relativePath = assetPath(path);
  if (relativePath === null) return path;

  const segments = relativePath.split('/').filter((segment) => segment.length > 0);
  const fileUri = api.joinPath(context.extensionUri, 'dist', ...segments);
  return webview.asWebviewUri(fileUri).toString();
}

/** Webview host for the panel app. Host-specific edits stay behind callbacks. */
export class PanelProvider implements vscode.WebviewViewProvider {
  private readonly webviews = new Set<vscode.Webview>();

  public constructor(private readonly options: PanelProviderOptions) {}

  public resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.attachWebview(webviewView.webview, webviewView.onDidDispose);
    const notify = (): void => {
      if (webviewView.visible) this.options.onViewVisible?.();
    };
    webviewView.onDidChangeVisibility?.(notify);
    notify();
  }

  /** Wires a webview (sidebar view or editor tab) to this provider. */
  public attachWebview(
    webview: vscode.Webview,
    onDispose: vscode.Event<void>,
    view: 'sidebar' | 'scene' = 'sidebar'
  ): void {
    const { context, vscodeApi } = this.options;
    const distUri = vscodeApi.joinPath(context.extensionUri, 'dist');
    this.webviews.add(webview);
    webview.options = {
      enableScripts: true,
      localResourceRoots: [distUri]
    };
    webview.html = withDeclaredView(this.renderHtml(webview), view);
    webview.onDidReceiveMessage((message: unknown) => {
      void this.handleMessage(message);
    });
    onDispose(() => {
      this.webviews.delete(webview);
    });
  }

  public async sendRuns(runs: readonly RunStatus[]): Promise<void> {
    await this.post({ type: 'runs', runs: [...runs] });
  }

  public async sendScan(scan: ScanMessage): Promise<void> {
    await this.post(scan);
  }

  public async sendExorcised(ghostId: string): Promise<void> {
    if (!isGhostId(ghostId)) return;
    await this.post({ type: 'exorcised', ghostId });
  }

  private renderHtml(webview: vscode.Webview): string {
    const { context, vscodeApi, readIndexHtml, createNonce = defaultNonce } = this.options;
    const indexHtml = (readIndexHtml ?? (() => defaultIndexHtml(context)))();
    const nonce = createNonce();

    return buildPanelHtml({
      indexHtml,
      nonce,
      cspSource: webview.cspSource,
      assetUriForPath: (path) => createAssetUri(path, context, vscodeApi, webview)
    });
  }

  private async handleMessage(message: unknown): Promise<void> {
    const { getScan, openRule, exorcise } = this.options;
    await dispatchPanelMessage(message, {
      ready: async () => this.sendScan(getScan()),
      openRule,
      exorcise: async (ghostId) => {
        const applied = await exorcise(ghostId);
        if (applied !== false) await this.sendExorcised(ghostId);
        return applied;
      }
    });
  }

  private async post(message: HostToPanel): Promise<void> {
    await Promise.all([...this.webviews].map(async (webview) => {
      try {
        await webview.postMessage(message);
      } catch {
        this.webviews.delete(webview);
      }
    }));
  }
}
export function createPanelProvider(options: PanelProviderOptions): PanelProvider {
  return new PanelProvider(options);
}

export type PanelScanMessage = ScanMessage;
