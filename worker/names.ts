/** The table is public, so obvious abuse is turned away. This is a light filter, not a complete one. */
const BLOCKED = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'rapist', 'bitch', 'wank', 'penis', 'pussy', 'porn', 'hitler', 'nazi', 'whore', 'slut', 'retard', 'kike', 'tranny'];
const LOOKALIKES: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

/** Returns a tidy name, or null when it can't be used. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFKC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
  if (!/[\p{L}\p{N}]/u.test(name)) return null;
  const plain = name.toLowerCase().replace(/[013457]/g, d => LOOKALIKES[d]).replace(/[^\p{L}]/gu, '');
  return BLOCKED.some(word => plain.includes(word)) ? null : name;
}
