import { useState } from 'react';
import { Check, Copy, ExternalLink, QrCode, Share2, Hash, Clock } from 'lucide-react';
import { decodeBase62Id } from '../utils/base62Client';

export default function ResultCard({ result }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  if (!result) return null;

  const decodedId = decodeBase62Id(result.shortCode);
  const isSevenCharBase62 = result.shortCode.length === 7 && decodedId !== null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked fallback
    }
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SnipScale Short URL',
          url: result.shortUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    handleCopy();
  }

  return (
    <div className="mx-auto mt-4 max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              HTTP 302 Ready
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {isSevenCharBase62 ? '7-char Base62' : 'Custom slug'}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <a
              href={result.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate font-mono text-lg font-bold tracking-tight text-[#0F172A] transition hover:text-[#4F46E5]"
            >
              {result.shortUrl}
            </a>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
          </div>

          <p className="mt-1 truncate text-xs text-slate-500">
            {result.longUrl}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQr((prev) => !prev)}
            title="Toggle QR Preview"
            aria-label="Toggle QR Preview"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              showQr
                ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5]'
                : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
            }`}
          >
            <QrCode className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Share Link"
            aria-label="Share Link"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A]"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
              copied
                ? 'bg-[#10B981] text-white'
                : 'bg-[#0F172A] text-white hover:bg-slate-800'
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
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {showQr && (
        <div className="mt-4 flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=${encodeURIComponent(result.shortUrl)}`}
            alt={`QR code for ${result.shortUrl}`}
            className="h-20 w-20 rounded-lg border border-[#E2E8F0] bg-white p-1"
          />
          <div className="text-xs text-slate-600">
            <p className="font-semibold text-[#0F172A]">Scannable QR Code</p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">{result.shortUrl}</p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Hash className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>Slug:</span>
          <code className="rounded-md bg-[#F8FAFC] px-1.5 py-0.5 font-mono font-semibold text-[#0F172A] border border-[#E2E8F0]">
            {result.shortCode}
          </code>
          {decodedId !== null ? (
            <span className="font-mono text-[11px] text-slate-500">
              ID #{Number(decodedId).toLocaleString()}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">custom alias</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>
            {result.expiresAt
              ? `Expires ${new Date(result.expiresAt).toLocaleString()}`
              : 'Persistent (never expires)'}
          </span>
        </div>
      </div>
    </div>
  );
}
