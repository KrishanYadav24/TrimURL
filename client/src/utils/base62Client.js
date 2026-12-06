const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Decode a pure Base62 shortCode into its numeric counter value.
 * Returns null if the code contains non-Base62 characters (e.g. '-' or '_' in custom aliases).
 */
export function decodeBase62Id(code) {
  if (!code || typeof code !== 'string') return null;
  let value = 0n;
  for (const ch of code) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    value = value * 62n + BigInt(idx);
  }
  return value.toString();
}
