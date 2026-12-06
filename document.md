# SnipScale — System Architecture & Technical Documentation

This document describes the system design, data flows, database schema, Redis keyspace, and core implementation logic of **SnipScale** (`TrimURL`), a high-scale URL shortener built for a **100:1 read-to-write ratio**, **zero-collision ID generation**, and **non-blocking click analytics**.

---

## 1. High-Level System Architecture

SnipScale separates **hot-path reads** (sub-millisecond redirects) from **persistent writes** (MongoDB) using Redis as both an atomic ID generator, a cache-aside lookup layer, and a write-behind click buffer.

```mermaid
flowchart LR
    Client["Client / Browser"] -->|POST /api/shorten| API["Express API (server/index.js)"]
    Client -->|GET /:code| API
    Client -->|GET /api/stats/:code| API

    API -->|1. INCR global:url_counter| Redis[("Redis (ioredis)")]
    API -->|2. SET url:code EX ttl| Redis
    API -->|3. GET url:code / INCR clicks:code| Redis

    API -->|Persist / Fallback Read| Mongo[("MongoDB (Mongoose)")]
    Worker["Click Flush Worker (15s interval)"] -->|SCAN clicks:* + GETDEL| Redis
    Worker -->|bulkWrite $inc clicks| Mongo
```

### Deployed Topology
- **Frontend (`/client`):** React + Vite + Tailwind CSS (Vercel)
- **Backend (`/server`):** Node.js (ES Modules) + Express (Render)
- **Primary Store:** MongoDB Atlas (`snipscale` database)
- **Cache & Atomic Counter:** Upstash Redis (TLS `rediss://`)

---

## 2. Architecture Flows

### A. Write Path (`POST /api/shorten`)
1. **Input Validation:** Validates `longUrl` with `new URL(...)` ensuring `http:` or `https:` protocol, and validates optional `expiresInHours` (> 0).
2. **Short Code Assignment:**
   - **Auto-generated (default):** Atomically increments `global:url_counter` in Redis via `INCR` and encodes the integer to a 7-character Base62 string (`encodeBase62`). Zero hash collisions and zero database uniqueness retries.
   - **Custom Alias (optional):** Validates against `/^[a-zA-Z0-9_-]{3,20}$/` (excluding reserved paths `api` and `health`). Checks MongoDB for an existing active record and returns `409 Conflict` if taken (expired records with the same alias are evicted and replaced).
3. **Persistence & Cache Pre-Warming:** Inserts the document into MongoDB (`Url.create`) and immediately pre-warms Redis (`SET url:<shortCode> <json> EX <ttl>`) so the first redirect hits memory.
4. **Response:** Returns `201 Created` with `{ shortCode, shortUrl, longUrl, expiresAt }`.

```mermaid
sequenceDiagram
    participant U as Client
    participant S as Express API
    participant R as Redis
    participant M as MongoDB

    U->>S: POST /api/shorten { longUrl, customAlias?, expiresInHours? }
    alt No customAlias
        S->>R: INCR global:url_counter
        R-->>S: 56800235585
        S->>S: encodeBase62(56800235585) -> "1000001"
    else Has customAlias
        S->>M: findOne({ shortCode: customAlias })
        M-->>S: null (or 409 Conflict if active)
    end
    S->>M: Url.create({ shortCode, longUrl, expiresAt })
    S->>R: SET url:<shortCode> { longUrl, expiresAt } EX <ttl>
    S-->>U: 201 Created { shortCode, shortUrl, longUrl, expiresAt }
```

### B. Read & Redirect Path (`GET /:code`) — Cache-Aside + HTTP `302`
1. **Redis Lookup:** Reads `url:<shortCode>` from Redis.
   - **Cache Hit:** Parses `{ longUrl, expiresAt }`. If expired, deletes `url:<shortCode>`, `clicks:<shortCode>`, and the MongoDB document, returning `410 Gone`. Otherwise triggers async `INCR clicks:<shortCode>` and responds with `302 Found`.
   - **Cache Miss:** Queries MongoDB `Url.findOne({ shortCode }).lean()`. Returns `404 Not Found` if missing, or `410 Gone` (with cleanup) if expired. Otherwise repopulates Redis (`SET url:<shortCode> ... EX <ttl>`), increments `clicks:<shortCode>` asynchronously, and responds with `302 Found`.
2. **Why `302 Found` instead of `301`:** Browsers aggressively cache `301 Moved Permanently` locally and bypass the server on subsequent clicks. Using `302` ensures every redirect reaches the server for accurate analytics.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Express API
    participant R as Redis
    participant M as MongoDB

    B->>S: GET /:code
    S->>R: GET url:<code >
    alt Cache Hit
        R-->>S: { longUrl, expiresAt }
    else Cache Miss
        S->>M: Url.findOne({ shortCode })
        M-->>S: doc (or 404 / 410)
        S->>R: SET url:<code> { longUrl, expiresAt } EX <ttl>
    end
    S--)R: INCR clicks:<code> (non-blocking)
    S-->>B: HTTP/1.1 302 Found (Location: longUrl)
```

### C. Async Click Analytics & Background Flush Worker
- **Non-blocking Redirects:** `GET /:code` never waits on a MongoDB write. It fires `redis.incr('clicks:' + shortCode)` asynchronously.
- **15-Second Batch Worker ([`server/workers/clickFlushWorker.js`](server/workers/clickFlushWorker.js)):**
  1. Uses `redis.scanStream({ match: 'clicks:*', count: 200 })` (non-blocking cursor scan).
  2. Atomically reads and deletes each key via `redis.getdel(key)` so no clicks are lost or double-counted under concurrent traffic.
  3. Aggregates all non-zero counts into a single `Url.bulkWrite` (`$inc: { clicks: count }`, `{ ordered: false }`).
  4. Also runs `flushPendingClicks()` during graceful `SIGINT`/`SIGTERM` shutdown.
- **Live Stats (`GET /api/stats/:code`):** Combines `doc.clicks` (persisted in MongoDB) + `GET clicks:<shortCode>` (live un-flushed Redis clicks) so the dashboard always reflects real-time counts.

---

## 3. Database Schema & Redis Keyspace

### MongoDB Collection: `urls` ([`server/models/Url.js`](server/models/Url.js))
Flat document model with **zero joins or relations** (`versionKey: false`):

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `shortCode` | `String` | `required`, `unique`, `index`, `trim` | 7-char Base62 ID or 3–20 char custom alias |
| `longUrl` | `String` | `required`, `trim`, HTTP/HTTPS validated | Destination URL |
| `createdAt` | `Date` | `default: Date.now` | Creation timestamp |
| `expiresAt` | `Date` | `default: null` | Optional expiration timestamp |
| `clicks` | `Number` | `default: 0`, `min: 0` | Persisted click count (batch-updated by worker) |

#### Indexes
- `{ shortCode: 1 }` — Unique index for O(log N) fallback lookups.
- `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` — MongoDB TTL index that automatically purges expired documents (`expiresAt: null` documents never expire).

### Redis Keyspace

| Key Pattern | Value Type | TTL | Purpose |
| :--- | :--- | :--- | :--- |
| `global:url_counter` | Integer string | Persistent | Atomic counter seeded at `56800235584` ($62^6$) via `SETNX` |
| `url:<shortCode>` | JSON `{ longUrl, expiresAt }` | `min(CACHE_TTL_SECONDS, remainingExpirySec)` | Cache-aside lookup for `GET /:code` |
| `clicks:<shortCode>` | Integer string | Drained every 15s | Write-behind click buffer drained via `GETDEL` |

---

## 4. Core Logic Details

### A. Base62 Counter ID Generation ([`server/utils/base62.js`](server/utils/base62.js))
- **Alphabet (62 chars):** `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ`
- **Why seeded at `56,800,235,584` ($62^6$):**
  - $62^6 = 56,800,235,584$ encodes to `"1000000"` (7 characters).
  - On startup, [`initRedisCounter()`](server/config/redis.js) executes `SETNX global:url_counter 56800235584`.
  - The first `INCR` returns `56800235585` (`"1000001"`), guaranteeing every auto-generated code is **immediately 7 characters long**.
  - `SETNX` ensures restarts never reset an existing production counter.
  - **Capacity:** $62^7 = 3,521,614,606,208$ (~3.52 trillion unique URLs; at 100M writes/day this lasts ~96 years).

### B. Cache TTL Calculation ([`server/controllers/urlController.js`](server/controllers/urlController.js))
- Default TTL is `CACHE_TTL_SECONDS` (`86400` seconds / 24 hours).
- If `expiresAt` is set, `computeCacheTtl(expiresAt)` computes `Math.min(defaultTtl, remainingSeconds)` so expired links naturally evict from Redis and never outlive their expiration window.
- If a cached entry's `expiresAt` passes before Redis evicts it, `GET /:code` and `GET /api/stats/:code` still enforce `expiresAt <= now`, delete the stale Redis keys and MongoDB document, and return `410 Gone`.

### C. Health Check (`GET /api/health`)
- Checks Express responsiveness, MongoDB (`mongoose.connection.readyState === 1` + `db.admin().ping()`), and Redis (`redis.ping() === 'PONG'`).
- Returns `200 OK` when both MongoDB and Redis are `up`, or `503 Service Unavailable` (`status: "degraded"`) if either dependency is unreachable.
