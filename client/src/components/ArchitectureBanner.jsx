import { Cpu, Database, Gauge } from 'lucide-react';

export default function ArchitectureBanner() {
  return (
    <div id="architecture" className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-slate-300">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5]">
          <Cpu className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
          Zero-Collision Base62
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Redis <code className="font-mono text-[#0F172A]">INCR global:url_counter</code> seeded at{' '}
          <code className="font-mono text-[#0F172A]">62⁶</code> guarantees immediate 7-char codes
          across <span className="font-mono font-semibold text-[#0F172A]">3.52T</span> IDs.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-slate-300">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5]">
          <Database className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
          100:1 Read Cache-Aside
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          <code className="font-mono text-[#0F172A]">POST /api/shorten</code> pre-warms{' '}
          <code className="font-mono text-[#0F172A]">url:&lt;code&gt;</code> in Redis for
          sub-millisecond redirects before MongoDB fallback.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-slate-300">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981]/10 text-[#10B981]">
          <Gauge className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
          302 + Async Click Flush
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          <code className="font-mono text-[#0F172A]">302 Found</code> prevents browser caching while
          a 15s worker drains Redis via <code className="font-mono text-[#0F172A]">GETDEL</code>{' '}
          into MongoDB.
        </p>
      </div>
    </div>
  );
}
