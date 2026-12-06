import mongoose from 'mongoose';
import Url from '../models/Url.js';
import { getRedisClient } from '../config/redis.js';
import { COUNTER_KEY, encodeBase62 } from '../utils/base62.js';

const URL_CACHE_PREFIX = 'url:';
const CLICK_KEY_PREFIX = 'clicks:';
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
const RESERVED_ALIASES = new Set(['api', 'health']);

function getDefaultCacheTtl() {
  const parsed = parseInt(process.env.CACHE_TTL_SECONDS || '86400', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 86400;
}

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function computeCacheTtl(expiresAt) {
  const defaultTtl = getDefaultCacheTtl();
  if (!expiresAt) return defaultTtl;
  const remainingSec = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
  if (remainingSec <= 0) return 0;
  return Math.min(defaultTtl, remainingSec);
}

async function warmUrlCache(redis, shortCode, longUrl, expiresAt) {
  const ttl = computeCacheTtl(expiresAt);
  if (ttl <= 0) return;
  const payload = JSON.stringify({
    longUrl,
    expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
  });
  await redis.set(`${URL_CACHE_PREFIX}${shortCode}`, payload, 'EX', ttl);
}

function incrementClicksAsync(redis, shortCode) {
  redis.incr(`${CLICK_KEY_PREFIX}${shortCode}`).catch((err) => {
    console.error(`[Redis] Failed to increment clicks for ${shortCode}:`, err.message);
  });
}

/**
 * POST /api/shorten
 */
export async function shortenUrl(req, res) {
  try {
    const { longUrl, customAlias, expiresInHours } = req.body || {};

    if (!isValidHttpUrl(longUrl)) {
      return res.status(400).json({
        error: 'Invalid URL. Please provide a valid http:// or https:// URL.',
      });
    }

    const normalizedUrl = longUrl.trim();
    const redis = getRedisClient();

    let expiresAt = null;
    if (expiresInHours !== undefined && expiresInHours !== null && expiresInHours !== '') {
      const hours = Number(expiresInHours);
      if (!Number.isFinite(hours) || hours <= 0) {
        return res.status(400).json({
          error: 'expiresInHours must be a positive number.',
        });
      }
      expiresAt = new Date(Date.now() + hours * 3600 * 1000);
    }

    let shortCode;
    const trimmedAlias = typeof customAlias === 'string' ? customAlias.trim() : '';

    if (trimmedAlias) {
      if (!ALIAS_REGEX.test(trimmedAlias) || RESERVED_ALIASES.has(trimmedAlias.toLowerCase())) {
        return res.status(400).json({
          error: 'customAlias must be 3-20 alphanumeric, hyphen, or underscore characters.',
        });
      }

      const existing = await Url.findOne({ shortCode: trimmedAlias }).lean();
      if (existing) {
        if (existing.expiresAt && new Date(existing.expiresAt) <= new Date()) {
          await Url.deleteOne({ _id: existing._id });
          await redis.del(`${URL_CACHE_PREFIX}${trimmedAlias}`);
        } else {
          return res.status(409).json({
            error: `Custom alias "${trimmedAlias}" is already taken.`,
          });
        }
      }
      shortCode = trimmedAlias;
    } else {
      const nextId = await redis.incr(COUNTER_KEY);
      shortCode = encodeBase62(nextId);
    }

    const doc = await Url.create({
      shortCode,
      longUrl: normalizedUrl,
      expiresAt,
    });

    await warmUrlCache(redis, doc.shortCode, doc.longUrl, doc.expiresAt);

    const baseUrl = (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    return res.status(201).json({
      shortCode: doc.shortCode,
      shortUrl: `${baseUrl}/${doc.shortCode}`,
      longUrl: doc.longUrl,
      expiresAt: doc.expiresAt,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        error: 'Short code or custom alias already exists.',
      });
    }
    console.error('[shortenUrl] Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /:code
 * Cache-aside lookup: Redis -> MongoDB fallback -> repopulate Redis -> 302 redirect.
 */
export async function redirectUrl(req, res) {
  try {
    const { code } = req.params;
    const redis = getRedisClient();
    const cacheKey = `${URL_CACHE_PREFIX}${code}`;

    const cachedRaw = await redis.get(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached.expiresAt && new Date(cached.expiresAt) <= new Date()) {
        await Promise.all([
          redis.del(cacheKey, `${CLICK_KEY_PREFIX}${code}`),
          Url.deleteOne({ shortCode: code }),
        ]);
        return res.status(410).json({ error: 'This short link has expired.' });
      }

      incrementClicksAsync(redis, code);
      return res.redirect(302, cached.longUrl);
    }

    // Cache miss -> query MongoDB
    const doc = await Url.findOne({ shortCode: code }).lean();
    if (!doc) {
      return res.status(404).json({ error: 'Short link not found.' });
    }

    if (doc.expiresAt && new Date(doc.expiresAt) <= new Date()) {
      await Promise.all([
        redis.del(cacheKey, `${CLICK_KEY_PREFIX}${code}`),
        Url.deleteOne({ _id: doc._id }),
      ]);
      return res.status(410).json({ error: 'This short link has expired.' });
    }

    // Repopulate Redis cache-aside
    await warmUrlCache(redis, doc.shortCode, doc.longUrl, doc.expiresAt);
    incrementClicksAsync(redis, code);

    return res.redirect(302, doc.longUrl);
  } catch (err) {
    console.error('[redirectUrl] Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /api/stats/:code
 * Returns MongoDB persisted clicks + live pending Redis clicks.
 */
export async function getUrlStats(req, res) {
  try {
    const { code } = req.params;
    const redis = getRedisClient();

    const doc = await Url.findOne({ shortCode: code }).lean();
    if (!doc) {
      return res.status(404).json({ error: 'Short link not found.' });
    }

    if (doc.expiresAt && new Date(doc.expiresAt) <= new Date()) {
      await Promise.all([
        redis.del(`${URL_CACHE_PREFIX}${code}`, `${CLICK_KEY_PREFIX}${code}`),
        Url.deleteOne({ _id: doc._id }),
      ]);
      return res.status(410).json({ error: 'This short link has expired.' });
    }

    const pendingRaw = await redis.get(`${CLICK_KEY_PREFIX}${code}`);
    const pendingClicks = parseInt(pendingRaw || '0', 10) || 0;
    const mongoClicks = doc.clicks || 0;

    return res.json({
      shortCode: doc.shortCode,
      longUrl: doc.longUrl,
      totalClicks: mongoClicks + pendingClicks,
      mongoClicks,
      pendingClicks,
      createdAt: doc.createdAt,
      expiresAt: doc.expiresAt,
    });
  } catch (err) {
    console.error('[getUrlStats] Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /api/health
 * Verifies Express, MongoDB, and Redis connectivity.
 */
export async function healthCheck(req, res) {
  const status = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      express: 'up',
      mongodb: 'down',
      redis: 'down',
    },
  };

  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      status.services.mongodb = 'up';
    }
  } catch (err) {
    status.services.mongodb = `error: ${err.message}`;
  }

  try {
    const redis = getRedisClient();
    const pong = await redis.ping();
    if (pong === 'PONG') {
      status.services.redis = 'up';
    }
  } catch (err) {
    status.services.redis = `error: ${err.message}`;
  }

  const healthy = status.services.mongodb === 'up' && status.services.redis === 'up';
  if (!healthy) status.status = 'degraded';

  return res.status(healthy ? 200 : 503).json(status);
}
