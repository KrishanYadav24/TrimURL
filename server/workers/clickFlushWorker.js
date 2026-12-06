import Url from '../models/Url.js';
import { getRedisClient } from '../config/redis.js';

const CLICK_KEY_PREFIX = 'clicks:';

/**
 * Scan Redis for all `clicks:<shortCode>` keys, atomically drain each via GETDEL,
 * and batch-update MongoDB using bulkWrite($inc).
 */
export async function flushPendingClicks() {
  const redis = getRedisClient();
  const keys = [];

  await new Promise((resolve, reject) => {
    const stream = redis.scanStream({
      match: `${CLICK_KEY_PREFIX}*`,
      count: 200,
    });
    stream.on('data', (batch) => {
      for (const key of batch) keys.push(key);
    });
    stream.on('end', resolve);
    stream.on('error', reject);
  });

  if (keys.length === 0) return { flushedKeys: 0, totalClicks: 0 };

  const bulkOps = [];
  let totalClicks = 0;

  for (const key of keys) {
    const rawCount = await redis.getdel(key);
    const count = parseInt(rawCount, 10);
    if (!Number.isFinite(count) || count <= 0) continue;

    const shortCode = key.slice(CLICK_KEY_PREFIX.length);
    totalClicks += count;
    bulkOps.push({
      updateOne: {
        filter: { shortCode },
        update: { $inc: { clicks: count } },
      },
    });
  }

  if (bulkOps.length > 0) {
    await Url.bulkWrite(bulkOps, { ordered: false });
    console.log(`[ClickWorker] Flushed ${totalClicks} clicks across ${bulkOps.length} URL(s)`);
  }

  return { flushedKeys: bulkOps.length, totalClicks };
}

/**
 * Start the background interval worker (default: every 15 seconds).
 * Returns the interval handle for clean shutdown.
 */
export function startClickFlushWorker() {
  const intervalMs = parseInt(process.env.CLICK_FLUSH_INTERVAL_MS || '15000', 10);

  const timer = setInterval(async () => {
    try {
      await flushPendingClicks();
    } catch (err) {
      console.error('[ClickWorker] Failed to flush clicks:', err.message);
    }
  }, intervalMs);

  // Allow Node process to exit cleanly if only this timer remains
  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  console.log(`[ClickWorker] Started (interval: ${intervalMs}ms)`);
  return timer;
}
