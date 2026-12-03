import type { PanelView } from './sceneMode';

export interface DemoUrlParams {
  sample?: string;
  rot?: boolean;
  seconds?: number;
  replay?: string;
  select?: string;
  haunt?: number;
  view?: PanelView;
  /** Recording mode: only the scene fills the window. */
  record?: boolean;
}

const SAFE_IDENTIFIER = /^[a-z0-9][a-z0-9-]*$/i;
const MAX_RECORDING_SECONDS = 120;

/** Parses only the recording controls supported by the static web demo. */
export function parseDemoUrlParams(search: string): DemoUrlParams {
  const params = new URLSearchParams(search);

  return {
    ...readIdentifier(params, 'sample', 'sample'),
    ...readRot(params),
    ...readSeconds(params),
    ...readIdentifier(params, 'replay', 'replay'),
    ...readIdentifier(params, 'select', 'select'),
    ...readHaunt(params),
    ...readView(params),
    ...readRecord(params),
  };
}

function readIdentifier(
  params: URLSearchParams,
  key: 'sample' | 'replay' | 'select',
  property: 'sample' | 'replay' | 'select',
): Partial<DemoUrlParams> {
  const value = readSingle(params, key);
  return value !== null && SAFE_IDENTIFIER.test(value) ? { [property]: value } : {};
}

function readRot(params: URLSearchParams): Partial<DemoUrlParams> {
  const value = readSingle(params, 'rot');
  if (value === '1') return { rot: true };
  if (value === '0') return { rot: false };
  return {};
}

function readSeconds(params: URLSearchParams): Partial<DemoUrlParams> {
  const value = readSingle(params, 'seconds');
  if (value === null || !/^\d+$/.test(value)) return {};

  return { seconds: Math.min(MAX_RECORDING_SECONDS, Number(value)) };
}

function readHaunt(params: URLSearchParams): Partial<DemoUrlParams> {
  const value = readSingle(params, 'haunt');
  if (value === null || !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(value)) return {};
  return { haunt: Number(value) };
}

function readView(params: URLSearchParams): Partial<DemoUrlParams> {
  const value = readSingle(params, 'view');
  return value === 'scene' || value === 'sidebar' ? { view: value } : {};
}

function readRecord(params: URLSearchParams): Partial<DemoUrlParams> {
  return readSingle(params, 'record') === '1' ? { record: true } : {};
}

function readSingle(params: URLSearchParams, key: string): string | null {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] ?? null : null;
}
