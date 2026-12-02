import type { HostToPanel, PanelToHost } from '../../src/contracts';
import { bootPanel } from '../../src/panel/boot';
import {
  createHostBridge,
  detectPanelMode,
  type VsCodeApi,
} from '../../src/panel/hostBridge';
import { fakeScan, fakeSnapshot } from '../../src/panel/fakes';

function createApi(messages: PanelToHost[]): VsCodeApi {
  return {
    postMessage: (message) => {
      messages.push(message);
    },
  };
}

function scanMessage(): HostToPanel {
  return {
    type: 'scan',
    snapshot: fakeSnapshot,
    result: fakeScan(fakeSnapshot),
    today: '2026-11-02',
  };
}

describe('host bridge', () => {
  it('detects host mode only when the webview API is available', () => {
    const api = createApi([]);

    expect(detectPanelMode(() => api)).toBe('host');
    expect(detectPanelMode(undefined)).toBe('web');
    expect(detectPanelMode(() => ({}))).toBe('web');
  });

  it('posts ready, rule selection, and exorcism requests as panel messages', () => {
    const messages: PanelToHost[] = [];
    const bridge = createHostBridge(createApi(messages));

    expect(bridge.ready().ok).toBe(true);
    expect(bridge.openRule('fake-dead-path').ok).toBe(true);
    expect(bridge.exorcise('fake-dead-path').ok).toBe(true);
    expect(messages).toEqual([
      { type: 'ready' },
      { type: 'openRule', ghostId: 'fake-dead-path' },
      { type: 'exorcise', ghostId: 'fake-dead-path' },
    ]);
  });

  it('accepts complete host messages and rejects malformed untrusted payloads', () => {
    const bridge = createHostBridge(createApi([]));

    expect(bridge.receive(scanMessage())).toEqual(scanMessage());
    expect(bridge.receive({ type: 'runs', runs: [{ state: 'working' }] })).toBeNull();
    expect(bridge.receive({ type: 'exorcised', ghostId: 4 })).toBeNull();
    expect(bridge.receive({ type: 'unknown' })).toBeNull();
  });

  it('boots host mode, signals readiness, forwards validated messages, and cleans up', () => {
    const messages: PanelToHost[] = [];
    const received: HostToPanel[] = [];
    let listener: ((payload: unknown) => void) | undefined;
    let stopped = false;

    const handle = bootPanel({
      acquireVsCodeApi: () => createApi(messages),
      listen: (nextListener) => {
        listener = nextListener;
        return () => {
          stopped = true;
        };
      },
      onHostMessage: (message) => {
        received.push(message);
      },
    });

    expect(handle.mode).toBe('host');
    expect(messages).toEqual([{ type: 'ready' }]);
    listener?.(scanMessage());
    listener?.({ type: 'exorcised', ghostId: 4 });
    expect(received).toEqual([scanMessage()]);

    handle.destroy();
    expect(stopped).toBe(true);
  });

  it('boots web mode without attaching a host listener', () => {
    let subscribed = false;

    const handle = bootPanel({
      listen: () => {
        subscribed = true;
        return () => undefined;
      },
    });

    expect(handle.mode).toBe('web');
    expect(handle.bridge).toBeNull();
    expect(subscribed).toBe(false);
  });
});
