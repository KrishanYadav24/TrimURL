import { useState } from 'react';
import { BarChart3, RefreshCw, Search, MousePointerClick, ExternalLink } from 'lucide-react';

export default function StatsLookup({ recentLinks, onFetchStats }) {
  const [codeInput, setCodeInput] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(code) {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await onFetchStats(code.trim());
      setStats(data);
      setCodeInput(data.shortCode);
    } catch (err) {
      setStats(null);
      setError(err.message || 'Could not load stats.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    lookup(codeInput);
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <BarChart3 className="h-5 w-5 text-indigo-400" />
            Live Click Analytics
          </h2>
          <p className="text-sm text-slate-400">
            Combines persisted MongoDB clicks with live pending Redis <code className="text-slate-300">302</code> hits.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Enter shortCode (e.g. 1000001)"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !codeInput.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      {stats && (
        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-indigo-300">/{stats.shortCode}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  302 Tracked
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-400">{stats.longUrl}</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs text-indigo-300">
                  <MousePointerClick className="h-3.5 w-3.5" />
                  Total Clicks
                </div>
                <div className="text-2xl font-bold text-white">
                  {stats.totalClicks.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
            <span>MongoDB persisted: <strong className="text-slate-200">{stats.mongoClicks}</strong></span>
            <span>Redis pending flush: <strong className="text-amber-300">{stats.pendingClicks}</strong></span>
            <span>Created: <strong className="text-slate-200">{new Date(stats.createdAt).toLocaleString()}</strong></span>
            <span>
              Expires:{' '}
              <strong className="text-slate-200">
                {stats.expiresAt ? new Date(stats.expiresAt).toLocaleString() : 'Never'}
              </strong>
            </span>
          </div>
        </div>
      )}

      {recentLinks.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Recent Links (This Session)
          </h3>
          <div className="divide-y divide-slate-800/80 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/50">
            {recentLinks.map((item) => (
              <div
                key={item.shortCode}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-300 hover:underline"
                    >
                      /{item.shortCode}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="truncate text-xs text-slate-400">{item.longUrl}</p>
                </div>

                <button
                  type="button"
                  onClick={() => lookup(item.shortCode)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh Stats
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
