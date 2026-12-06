import { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';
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
      setRecentLinks((prev) => [
        created,
        ...prev.filter((item) => item.shortCode !== created.shortCode),
      ].slice(0, 8));
      return created;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <Scissors className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">SnipScale</h1>
              <p className="text-xs text-slate-400">
                High-Scale URL Shortener • 100k+ Redirects/sec Architecture
              </p>
            </div>
          </div>
        </header>

        <ArchitectureBanner health={health} />

        <ShortenForm onShorten={handleShorten} loading={loading} />

        <ResultCard result={latestResult} />

        <StatsLookup recentLinks={recentLinks} onFetchStats={getUrlStats} />
      </div>
    </div>
  );
}
