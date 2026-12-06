import { useState } from 'react';
import { ArrowRight, Clock, Link2, Sparkles } from 'lucide-react';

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
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-3">
      {/* Unified high-contrast command bar */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2 transition focus-within:border-[#4F46E5] focus-within:ring-2 focus-within:ring-[#4F46E5]/15 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="longUrl"
            type="url"
            required
            placeholder="Paste a long URL to shorten (https://...)"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm text-[#0F172A] placeholder-slate-400 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Shortening...' : 'Shorten'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Optional controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative">
          <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="customAlias"
            type="text"
            placeholder="Custom alias (optional, 3–20 chars)"
            maxLength={20}
            value={customAlias}
            onChange={(e) => setCustomAlias(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 font-mono text-xs text-[#0F172A] placeholder-slate-400 outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
          />
        </div>

        <div className="relative">
          <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            id="expiration"
            value={expiresInHours}
            onChange={(e) => setExpiresInHours(e.target.value)}
            aria-label="Expiration TTL"
            className="w-full appearance-none rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-[#0F172A] outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
          >
            {EXPIRATION_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                Expires: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-left text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
    </form>
  );
}
