import { useState } from 'react';
import { Link2, Sparkles, Clock, ArrowRight } from 'lucide-react';

const EXPIRATION_OPTIONS = [
  { label: 'Never', value: '' },
  { label: '1 Hour', value: '1' },
  { label: '24 Hours', value: '24' },
  { label: '7 Days', value: '168' },
  { label: '30 Days', value: '720' },
];

export default function ShortenForm({ onShorten, loading }) {
  const [longUrl, setLongUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresInHours, setExpiresInHours] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!longUrl.trim()) {
      setError('Please enter a destination URL.');
      return;
    }

    try {
      await onShorten({
        longUrl: longUrl.trim(),
        customAlias: customAlias.trim(),
        expiresInHours,
      });
      setLongUrl('');
      setCustomAlias('');
    } catch (err) {
      setError(err.message || 'Failed to shorten URL.');
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20"
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">Create Short Link</h2>
        <p className="text-sm text-slate-400">
          Generate a collision-free 7-character Base62 URL or reserve a custom alias.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="longUrl" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Destination URL
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="longUrl"
              type="url"
              required
              placeholder="https://example.com/very/long/path?utm_source=snipscale"
              value={longUrl}
              onChange={(e) => setLongUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950 py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="customAlias" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Custom Alias <span className="normal-case text-slate-500">(optional, 3-20 chars)</span>
            </label>
            <div className="relative">
              <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="customAlias"
                type="text"
                placeholder="my-launch-link"
                maxLength={20}
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="expiration" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Expiration TTL
            </label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <select
                id="expiration"
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-700/80 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                {EXPIRATION_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Shortening...' : 'Shorten URL'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
