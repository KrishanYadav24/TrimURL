/**
 * Base62 encoding/decoding using the exact 62-character alphabet: 0-9, a-z, A-Z.
 *
 * Capacity math:
 *   62^6 = 56,800,235,584  -> first 7-character Base62 code ("1000000")
 *   62^7 = 3,521,614,606,208 -> ~3.52 trillion total 7-character capacity
 *
 * Seeding the Redis atomic counter at 62^6 (56,800,235,584) ensures the very first
 * INCR returns 56,800,235,585 ("1000001"), immediately yielding 7-character short codes
 * with zero hash collisions and zero DB uniqueness retries.
 */
export const BASE62_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const BASE = 62;
export const COUNTER_KEY = 'global:url_counter';
export const COUNTER_SEED = 56800235584; // 62^6 -> guarantees 7-char codes up to 62^7 (~3.52T)

/**
 * Encode a non-negative integer (Number or BigInt) into a Base62 string.
 * @param {number|bigint} value
 * @returns {string}
 */
export function encodeBase62(value) {
  let num = typeof value === 'bigint' ? value : BigInt(value);
  if (num < 0n) {
    throw new RangeError('encodeBase62 requires a non-negative integer');
  }
  if (num === 0n) return BASE62_ALPHABET[0];

  const base = BigInt(BASE);
  let encoded = '';
  while (num > 0n) {
    const remainder = Number(num % base);
    encoded = BASE62_ALPHABET[remainder] + encoded;
    num = num / base;
  }
  return encoded;
}

/**
 * Decode a Base62 string back into its numeric ID (as a Number when safe, or BigInt).
 * @param {string} code
 * @returns {number}
 */
export function decodeBase62(code) {
  if (typeof code !== 'string' || code.length === 0) {
    throw new TypeError('decodeBase62 requires a non-empty string');
  }

  let result = 0n;
  const base = BigInt(BASE);

  for (const ch of code) {
    const idx = BASE62_ALPHABET.indexOf(ch);
    if (idx === -1) {
      throw new RangeError(`Invalid Base62 character: "${ch}"`);
    }
    result = result * base + BigInt(idx);
  }

  return result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : Number(result);
}
