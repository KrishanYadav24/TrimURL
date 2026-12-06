# SnipScale (TrimURL)

A production-grade, high-scale full-stack URL Shortener built around classic System Design principles: **zero-collision Base62 counter IDs**, **Redis cache-aside reads**, **HTTP `302` redirects**, and **non-blocking async click analytics**.

---

## System Design Highlights

- **Zero-Collision Base62 ID Generation (`62^7 ≈ 3.52 Trillion` Capacity)**
  - Uses the 62-character alphabet `0-9`, `a-z`, `A-Z` ([`server/utils/base62.js`](server/utils/base62.js)).
  - Seeds a global atomic counter in Redis (`global:url_counter`) at `56800235584` ($62^6$) via `SETNX` on startup so every auto-generated short code is immediately **7 characters long** (`1000001`, `1000002`, ...) with zero hash collisions or DB uniqueness retries.
- **100:1 Read-Heavy Cache-Aside Path**
  - `POST /api/shorten` pre-warms `url:<shortCode>` in Redis with TTL awareness.
  - `GET /:code` checks Redis first for sub-millisecond lookup, falling back to MongoDB only on a cache miss and repopulating Redis.
- **HTTP `302` Redirects & Non-Blocking Click Analytics**
  - Uses **`302 Found`** (Temporary Redirect) instead of `301` so browsers do not permanently cache redirects and every click hits the server.
  - Increments `clicks:<shortCode>` asynchronously in Redis during redirects.
  - A background worker ([`server/workers/clickFlushWorker.js`](server/workers/clickFlushWorker.js)) runs every 15 seconds, atomically drains pending counts using `GETDEL`, and batch-updates MongoDB with `Url.bulkWrite($inc)`.
- **Flat Data Model & Automatic Expiry**
  - Flat MongoDB document (`shortCode`, `longUrl`, `createdAt`, `expiresAt`, `clicks`) with a TTL index (`expireAfterSeconds: 0`) on `expiresAt`.

---

## Project Structure

```text
├── server/                 # Node.js (ESM), Express, Mongoose, ioredis
│   ├── config/             # MongoDB & Redis connection/counter setup
│   ├── controllers/        # Request handlers (shorten, redirect, stats, health)
│   ├── models/             # Flat Url schema with TTL index
│   ├── routes/             # Express routes
│   ├── utils/              # Base62 encode/decode utilities
│   ├── workers/            # 15s Redis -> MongoDB click flush worker
│   └── index.js
└── client/                 # React, Vite, Tailwind CSS dashboard
    └── src/
        ├── api/            # Backend API client
        ├── components/     # ShortenForm, ResultCard, StatsLookup, ArchitectureBanner
        └── utils/          # Client-side Base62 ID decoder
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/shorten` | Shortens `longUrl` with optional `customAlias` (3–20 chars) and `expiresInHours`. Returns `201 Created` or `409 Conflict` if alias is taken. |
| `GET` | `/:code` | Resolves `shortCode` (Redis → MongoDB), increments Redis click counter, and issues `302 Found` (`404` if missing, `410 Gone` if expired). |
| `GET` | `/api/stats/:code` | Returns `totalClicks` (MongoDB persisted + live pending Redis clicks), `createdAt`, and `expiresAt`. |
| `GET` | `/api/health` | Checks Express, MongoDB, and Redis connectivity. |

---

## Local Setup & Startup

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables
Copy the example templates:
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Update `server/.env` with your MongoDB and Redis connection strings:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/snipscale
REDIS_URL=redis://localhost:6379
BASE_URL=http://localhost:5000
CLIENT_ORIGIN=http://localhost:5173
CACHE_TTL_SECONDS=86400
CLICK_FLUSH_INTERVAL_MS=15000
```
*(If using Upstash Redis with TLS enabled, use `rediss://...`.)*

### 3. Run Server & Client
```powershell
# Terminal 1 (Backend on :5000)
cd server
npm run dev

# Terminal 2 (Frontend on :5173)
cd client
npm run dev
```

---

## Quick Verification (`curl.exe` on Windows PowerShell)

```powershell
# 1. Health check
curl.exe -s http://localhost:5000/api/health

# 2. Shorten a URL
curl.exe -s -X POST http://localhost:5000/api/shorten -H "Content-Type: application/json" -d '{\"longUrl\":\"https://example.com/system-design/url-shortener\",\"expiresInHours\":24}'

# 3. Verify HTTP 302 redirect
curl.exe -I http://localhost:5000/1000001

# 4. Check live click stats
curl.exe -s http://localhost:5000/api/stats/1000001
```
