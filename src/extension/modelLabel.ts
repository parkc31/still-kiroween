/**
 * Short on-screen model label. Drops a vendor/product prefix such as "GPT-5.6"
 * so screens show "Sol" instead of "GPT-5.6 Sol". Data keeps the full name.
 */
export function displayModel(model: string): string {
  const trimmed = model.trim();
  const words = trimmed.split(/\s+/u).filter((word) => word.length > 0);
  if (words.length < 2) return trimmed;
  return words[words.length - 1] ?? trimmed;
}
