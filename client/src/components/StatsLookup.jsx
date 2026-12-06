import { useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  MousePointerClick,
  RefreshCw,
  Search,
} from 'lucide-react';

export default function StatsLookup({ recentLinks, onFetchStats }) {
  const [codeInput, setCodeInput] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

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

  async function handleCopyRow(shortUrl, shortCode) {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedCode(shortCode);
      setTimeout(() => setCopiedCode(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-slate-300">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-[#0F172A]">
            <BarChart3 className="h-4 w-4 text-[#4F46E5]" />
            Live Click Analytics
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Persisted MongoDB clicks + live pending Redis <span className="font-mono">302</span> hits.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Lookup shortCode (e.g. 1000001)"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-10 pr-4 font-mono text-xs text-[#0F172A] placeholder-slate-400 outline-none transition focus:border-[#4F46E5] focus:bg-white focus:ring-2 focus:ring-[#4F46E5]/15"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !codeInput.trim()}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition hover:border-slate-300 hover:bg-[#F8FAFC] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </form>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#0F172A]">
                  /{stats.shortCode}
                </span>
                <span className="rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  302 Tracked
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">{stats.longUrl}</p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2">
              <MousePointerClick className="h-4 w-4 text-[#4F46E5]" />
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Total Clicks
                </div>
                <div className="font-mono text-lg font-bold leading-tight text-[#0F172A]">
                  {stats.totalClicks.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-[#E2E8F0] pt-3 text-[11px] text-slate-500">
            <span>
              MongoDB:{' '}
              <strong className="font-mono text-[#0F172A]">{stats.mongoClicks}</strong>
            </span>
            <span>
              Redis pending:{' '}
              <strong className="font-mono text-[#4F46E5]">{stats.pendingClicks}</strong>
            </span>
            <span>
              Created:{' '}
              <strong className="text-[#0F172A]">
                {new Date(stats.createdAt).toLocaleString()}
              </strong>
            </span>
            <span>
              Expires:{' '}
              <strong className="text-[#0F172A]">
                {stats.expiresAt ? new Date(stats.expiresAt).toLocaleString() : 'Never'}
              </strong>
            </span>
          </div>
        </div>
      )}

      {recentLinks.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Recent Links
            </h3>
            <span className="font-mono text-[11px] text-slate-400">
              {recentLinks.length} {recentLinks.length === 1 ? 'link' : 'links'}
            </span>
          </div>

          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
            {recentLinks.map((item) => {
              const isSelected = stats?.shortCode === item.shortCode;
              const isCopied = copiedCode === item.shortCode;

              return (
                <div
                  key={item.shortCode}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#F8FAFC]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <a
                        href={item.shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-sm font-bold text-[#0F172A] hover:text-[#4F46E5]"
                      >
                        /{item.shortCode}
                      </a>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#4F46E5]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4F46E5]">
                          {stats.totalClicks} clicks
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{item.longUrl}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyRow(item.shortUrl, item.shortCode)}
                      title="Copy short URL"
                      aria-label={`Copy ${item.shortCode}`}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                        isCopied
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : 'border-[#E2E8F0] bg-white text-slate-500 hover:border-slate-300 hover:text-[#0F172A]'
                      }`}
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => lookup(item.shortCode)}
                      title="Refresh stats"
                      aria-label={`Refresh stats for ${item.shortCode}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-slate-500 transition hover:border-slate-300 hover:text-[#0F172A]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>

                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open short URL"
                      aria-label={`Open ${item.shortCode}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-slate-500 transition hover:border-slate-300 hover:text-[#0F172A]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
