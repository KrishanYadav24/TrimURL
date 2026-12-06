import { useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, Database, Gauge, Layers } from 'lucide-react';

export default function ArchitectureBanner({ health }) {
  const [open, setOpen] = useState(false);

  const isHealthy = health?.status === 'ok';

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-800/40 rounded-xl"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Layers className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">
                System Architecture
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                  health === null
                    ? 'bg-slate-800 text-slate-400'
                    : isHealthy
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health === null
                      ? 'bg-slate-400'
                      : isHealthy
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                  }`}
                />
                {health === null ? 'Checking...' : isHealthy ? 'Redis + MongoDB Online' : 'Degraded'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Base62 Atomic Counter (62⁷ ≈ 3.52T) • Redis Cache-Aside • HTTP 302 Non-Blocking Analytics
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="grid gap-3 border-t border-slate-800 p-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <Cpu className="h-3.5 w-3.5" />
              Zero-Collision Base62 IDs
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Redis <code className="text-slate-200">INCR global:url_counter</code> seeded at{' '}
              <code className="text-slate-200">62⁶</code> guarantees immediate 7-char codes with{' '}
              <strong className="text-slate-200">3.52 trillion</strong> unique IDs and zero hash retries.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-cyan-400">
              <Database className="h-3.5 w-3.5" />
              100:1 Read Cache-Aside
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              <code className="text-slate-200">POST /api/shorten</code> pre-warms{' '}
              <code className="text-slate-200">url:&lt;code&gt;</code> in Redis. Redirects resolve
              in sub-millisecond memory reads before falling back to MongoDB.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Gauge className="h-3.5 w-3.5" />
              302 + Async Click Batching
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Uses <code className="text-slate-200">302 Found</code> so browsers never cache
              redirects. Clicks increment in Redis and flush via{' '}
              <code className="text-slate-200">GETDEL</code> +{' '}
              <code className="text-slate-200">bulkWrite</code> every 15s.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
