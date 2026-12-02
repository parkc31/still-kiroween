import type { HostToPanel } from '../contracts';
import {
  acquireVsCodeApi,
  createHostBridge,
  type HostBridge,
  type HostPostResult,
  type PanelMode,
} from './hostBridge';

export type HostMessageListener = (listener: (payload: unknown) => void) => () => void;

export interface BootOptions {
  acquireVsCodeApi?: unknown;
  listen?: HostMessageListener;
  onHostMessage?: (message: HostToPanel) => void;
}

export interface PanelBoot {
  mode: PanelMode;
  bridge: HostBridge | null;
  ready: HostPostResult | null;
  destroy(): void;
}

/**
 * Starts the host transport before the UI binds its renderer.
 * Web mode deliberately has no listener because it only uses local demo data.
 */
export function bootPanel(options: BootOptions = {}): PanelBoot {
  const api = acquireVsCodeApi(options.acquireVsCodeApi);
  if (api === null) return createWebBoot();

  const bridge = createHostBridge(api);
  const stopListening = (options.listen ?? listenToWindow)((payload) => {
    const message = bridge.receive(payload);
    if (message !== null) options.onHostMessage?.(message);
  });

  return {
    mode: 'host',
    bridge,
    ready: bridge.ready(),
    destroy: stopListening,
  };
}

function createWebBoot(): PanelBoot {
  return {
    mode: 'web',
    bridge: null,
    ready: null,
    destroy: () => undefined,
  };
}

function listenToWindow(listener: (payload: unknown) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const onMessage = (event: MessageEvent<unknown>) => listener(event.data);
  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

export { mountPanel, type MountedPanel } from './app';
