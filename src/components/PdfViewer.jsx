import React, { useEffect, useState } from 'react';
import { AlertCircle, Download, ExternalLink, FileText, RefreshCw } from 'lucide-react';
import { resolvePdfUrl } from '../data/loadData';

function getDisplayFilename(rawUrl, fallbackTitle) {
  if (!rawUrl || typeof rawUrl !== 'string') return fallbackTitle || 'document.pdf';
  const clean = rawUrl.split('?')[0].split('#')[0];
  const segment = clean.split('/').filter(Boolean).pop();
  return segment || fallbackTitle || 'document.pdf';
}

function getExpectedPublicPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return 'public/pdfs/<file>.pdf';
  const trimmed = rawUrl.trim();
  if (/^(https?:)?\/\//i.test(trimmed)) return trimmed;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  let relative = trimmed;
  if (normalizedBase !== '/' && relative.startsWith(normalizedBase)) {
    relative = relative.slice(normalizedBase.length);
  }
  relative = relative.replace(/^\/+/, '');
  return `public/${relative}`;
}

export default function PdfViewer({ chapter, accent = '#38bdf8' }) {
  const rawUrl = chapter.pdfUrl || '';
  const resolvedUrl = resolvePdfUrl(rawUrl);
  const filename = getDisplayFilename(rawUrl, `${chapter.id || 'lecture'}.pdf`);
  const expectedPublicPath = getExpectedPublicPath(rawUrl);

  const [availability, setAvailability] = useState('checking'); // 'checking' | 'ready' | 'missing'
  const [checkNonce, setCheckNonce] = useState(0);

  useEffect(() => {
    if (!resolvedUrl) {
      setAvailability('missing');
      return undefined;
    }

    // External URLs may block HEAD via CORS; render directly in the iframe
    if (/^(https?:)?\/\//i.test(resolvedUrl)) {
      setAvailability('ready');
      return undefined;
    }

    const controller = new AbortController();
    setAvailability('checking');

    fetch(resolvedUrl, { method: 'HEAD', signal: controller.signal })
      .then((res) => {
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        // Vite dev/SPA fallback serves text/html (200 OK) for missing static files
        if (!res.ok || contentType.includes('text/html')) {
          setAvailability('missing');
        } else {
          setAvailability('ready');
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setAvailability('ready');
      });

    return () => controller.abort();
  }, [resolvedUrl, checkNonce]);

  if (!resolvedUrl) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#111319] p-8 text-center">
        <FileText className="mx-auto mb-3 h-7 w-7 text-zinc-500" />
        <p className="text-sm font-medium text-zinc-200">No PDF path configured</p>
        <p className="mt-1 text-xs text-zinc-500">
          Add a <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-zinc-300">pdfUrl</code>{' '}
          field to this item in <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-zinc-300">src/data/courses.json</code>.
        </p>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111319]">
      {/* Viewer Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0e1015] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]"
            style={{ color: accent }}
          >
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-mono text-xs font-medium text-zinc-200" title={filename}>
                {filename}
              </span>
              <span className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                PDF
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            <span>Open in new tab</span>
          </a>
          <a
            href={resolvedUrl}
            download={filename}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {/* Embedded PDF Frame or Missing-File State */}
      {availability === 'missing' ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-zinc-100">PDF file not found yet</p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400">
            Place the PDF file at{' '}
            <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-zinc-200">
              {expectedPublicPath}
            </code>{' '}
            so Vite can serve it cleanly, then retry.
          </p>
          <button
            type="button"
            onClick={() => setCheckNonce((n) => n + 1)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.1]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="relative bg-[#0b0d12]">
          <iframe
            key={`${resolvedUrl}-${checkNonce}`}
            src={resolvedUrl}
            title={chapter.title || filename}
            className="h-[76vh] min-h-[540px] w-full border-0 bg-[#141720]"
          />
        </div>
      )}
    </section>
  );
}
