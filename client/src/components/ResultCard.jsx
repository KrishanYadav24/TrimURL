import { useState } from 'react';
import { Check, Copy, ExternalLink, Hash, Clock } from 'lucide-react';
import { decodeBase62Id } from '../utils/base62Client';

export default function ResultCard({ result }) {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const decodedId = decodeBase62Id(result.shortCode);
  const isSevenCharBase62 = result.shortCode.length === 7 && decodedId !== null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-6 shadow-lg">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            Ready • HTTP 302 Redirect
          </span>
          <div className="mt-2 flex items-center gap-2">
            <a
              href={result.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate text-xl font-bold tracking-tight text-white hover:text-indigo-300"
            >
              {result.shortUrl}
            </a>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
          </div>
          <p className="mt-1 truncate text-xs text-slate-400">
            Destination: <span className="text-slate-300">{result.longUrl}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            copied
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy URL
            </>
          )}
        </button>
      </div>

      <div className="mt-4 grid gap-3 border-t border-emerald-500/20 pt-4 sm:grid-cols-2">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <Hash className="h-4 w-4 text-indigo-400" />
          <div>
            <span className="text-slate-400">Base62 Breakdown: </span>
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-indigo-300">
              {result.shortCode}
            </code>
            {decodedId !== null ? (
              <span className="ml-1.5 text-slate-400">
                → ID #{Number(decodedId).toLocaleString()}
                {isSevenCharBase62 ? ' (7-char)' : ''}
              </span>
            ) : (
              <span className="ml-1.5 text-slate-400">(custom alias)</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <Clock className="h-4 w-4 text-cyan-400" />
          <div>
            <span className="text-slate-400">Expires: </span>
            <span className="text-slate-200">
              {result.expiresAt
                ? new Date(result.expiresAt).toLocaleString()
                : 'Never (persistent)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
