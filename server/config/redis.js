import Redis from 'ioredis';
import { COUNTER_KEY, COUNTER_SEED } from '../utils/base62.js';

let redisClient = null;

/**
 * Create and configure a singleton ioredis client.
 */
export function getRedisClient() {
  if (redisClient) return redisClient;

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  redisClient = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy(times) {
      return Math.min(times * 100, 3000);
    },
  });

  redisClient.on('connect', () => {
    console.log('[Redis] Connected');
  });

  redisClient.on('error', (err) => {
    console.error('[Redis] Connection error:', err.message);
  });

  return redisClient;
}

/**
 * Seed the global atomic counter in Redis using SETNX so every auto-generated
 * Base62 shortCode is immediately 7 characters long (62^6 = 56,800,235,584).
 * Uses SETNX so existing production counters are never overwritten on restart.
 */
export async function initRedisCounter() {
  const redis = getRedisClient();
  const initialized = await redis.setnx(COUNTER_KEY, String(COUNTER_SEED));
  if (initialized === 1) {
    console.log(`[Redis] Seeded ${COUNTER_KEY} at ${COUNTER_SEED} (62^6)`);
  } else {
    const current = await redis.get(COUNTER_KEY);
    console.log(`[Redis] Existing ${COUNTER_KEY} = ${current}`);
  }
  return redis;
}
