import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectMongo } from './config/db.js';
import { initRedisCounter, getRedisClient } from './config/redis.js';
import { startClickFlushWorker, flushPendingClicks } from './workers/clickFlushWorker.js';
import urlRoutes from './routes/urlRoutes.js';

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
    methods: ['GET', 'POST', 'OPTIONS'],
  })
);
app.use(express.json({ limit: '16kb' }));

app.use('/', urlRoutes);

// Fallback 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

let flushTimer = null;
let server = null;

async function startServer() {
  try {
    await connectMongo();
    await initRedisCounter();
    flushTimer = startClickFlushWorker();

    server = app.listen(PORT, () => {
      console.log(`[Server] SnipScale running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
  if (flushTimer) clearInterval(flushTimer);

  try {
    await flushPendingClicks();
  } catch (err) {
    console.error('[Shutdown] Error flushing clicks:', err.message);
  }

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  try {
    const redis = getRedisClient();
    await redis.quit();
  } catch {
    // Ignore if already closed
  }

  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
