import { useEffect, useState } from 'react';
import { Activity, Scissors } from 'lucide-react';
import { getHealth, getUrlStats, shortenUrl } from './api/client';
import ArchitectureBanner from './components/ArchitectureBanner';
import ShortenForm from './components/ShortenForm';
import ResultCard from './components/ResultCard';
import StatsLookup from './components/StatsLookup';

export default function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [latestResult, setLatestResult] = useState(null);
  const [recentLinks, setRecentLinks] = useState([]);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'degraded' }));
  }, []);

  async function handleShorten(payload) {
    setLoading(true);
    try {
      const created = await shortenUrl(payload);
      setLatestResult(created);
      setRecentLinks((prev) =>
        [created, ...prev.filter((item) => item.shortCode !== created.shortCode)].slice(0, 8)
      );
      return created;
    } finally {
      setLoading(false);
    }
  }

  const isHealthy = health?.status === 'ok';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Clean single-row navigation bar */}
      <header className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F172A] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0F172A]">
              SnipScale
            </span>
          </div>

          <nav className="flex items-center gap-4">
            <a
              href="#analytics"
              className="hidden text-xs font-medium text-slate-600 transition hover:text-[#0F172A] sm:inline"
            >
              Analytics
            </a>
            <a
              href="#architecture"
              className="hidden text-xs font-medium text-slate-600 transition hover:text-[#0F172A] sm:inline"
            >
              Architecture
            </a>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                health === null
                  ? 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-500'
                  : isHealthy
                    ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-amber-300 bg-amber-50 text-amber-700'
              }`}
            >
              <Activity className="h-3 w-3" />
              {health === null ? 'Checking' : isHealthy ? 'Systems Online' : 'Degraded'}
            </span>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        {/* Minimalist Hero & Command Bar */}
        <section className="py-16 text-center">
          <div className="mx-auto max-w-2xl">
            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-3 py-1 font-mono text-[11px] font-medium text-slate-600">
              62⁷ ≈ 3.52T IDs • Redis Cache-Aside • HTTP 302
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl">
              Shorten links at scale.
            </h1>
            <p className="mt-3 text-sm text-slate-500 sm:text-base">
              Collision-free 7-character Base62 URLs backed by Redis atomic counters and non-blocking click analytics.
            </p>
          </div>

          <div className="mt-8">
            <ShortenForm onShorten={handleShorten} loading={loading} />
            <ResultCard result={latestResult} />
          </div>
        </section>

        {/* Asymmetric 3-column Bento Grid */}
        <section id="analytics" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <StatsLookup recentLinks={recentLinks} onFetchStats={getUrlStats} />
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-slate-300">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Scale Spec
                </span>
                <h2 className="mt-1 text-base font-semibold tracking-tight text-[#0F172A]">
                  System Capacity
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Designed for high-throughput read-heavy workloads with zero database lock contention.
                </p>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">ID Space</span>
                  <span className="font-mono text-sm font-bold text-[#0F172A]">62⁷ (3.52T)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Read / Write Ratio</span>
                  <span className="font-mono text-sm font-bold text-[#4F46E5]">100 : 1</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Click Flush Window</span>
                  <span className="font-mono text-sm font-bold text-[#0F172A]">15s batch</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Redirect Status</span>
                  <span className="font-mono text-sm font-bold text-[#10B981]">302 Found</span>
                </div>
              </div>
            </div>
          </div>

          <ArchitectureBanner />
        </section>
      </main>
    </div>
  );
}
