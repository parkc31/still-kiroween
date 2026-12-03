const UNKNOWN_MODEL = 'Unknown';

/** Returns the final model-name token used by compact on-screen badges. */
export function displayModel(model: string): string {
  const normalized = model.trim().replace(/\s+/gu, ' ');
  if (normalized === '') return UNKNOWN_MODEL;
  return normalized.split(' ').at(-1) ?? UNKNOWN_MODEL;
}
