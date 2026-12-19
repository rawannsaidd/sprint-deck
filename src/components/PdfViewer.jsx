import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { resolvePdfUrl } from '../data/loadData';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.25;
const MAX_DPR = 2.5;
const MAX_CANVAS_PIXELS = 16_000_000;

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

function clampZoom(value) {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, rounded));
}

function PdfPageCanvas({ pdfDoc, pageNumber, numPages, containerWidth, zoom, defaultAspectRatio }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [isRendered, setIsRendered] = useState(false);
  const [renderFailed, setRenderFailed] = useState(false);
  const [dimensions, setDimensions] = useState(() => {
    const width = Math.max(240, containerWidth || 320);
    return {
      width: Math.floor(width * zoom),
      height: Math.floor(width * zoom * defaultAspectRatio),
    };
  });

  useEffect(() => {
    if (shouldRender) return undefined;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { root: null, rootMargin: '900px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldRender]);

  useEffect(() => {
    const width = Math.max(180, containerWidth || 0);
    if (width > 0 && !isRendered) {
      setDimensions({
        width: Math.floor(width * zoom),
        height: Math.floor(width * zoom * defaultAspectRatio),
      });
    }
  }, [containerWidth, zoom, defaultAspectRatio, isRendered]);

  useEffect(() => {
    if (!pdfDoc || !shouldRender || containerWidth <= 0) return undefined;

    let cancelled = false;
    let renderTask = null;

    setRenderFailed(false);

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = containerWidth / baseViewport.width;
        const targetScale = fitScale * zoom;
        const viewport = page.getViewport({ scale: targetScale });

        const cssWidth = Math.max(1, Math.floor(viewport.width));
        const cssHeight = Math.max(1, Math.floor(viewport.height));

        const rawDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const rawPixels = viewport.width * rawDpr * viewport.height * rawDpr;
        const outputScale =
          rawPixels > MAX_CANVAS_PIXELS
            ? Math.max(1, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, viewport.width * viewport.height)))
            : rawDpr;

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext('2d', { alpha: false });
        if (!context) return;

        canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
        canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;
        setDimensions({ width: cssWidth, height: cssHeight });

        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;
        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform,
        });

        await renderTask.promise;
        if (cancelled) return;

        setIsRendered(true);
      } catch (err) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        setRenderFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancellation errors during cleanup
        }
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, shouldRender]);

  return (
    <div
      ref={wrapperRef}
      aria-label={`Page ${pageNumber} of ${numPages}`}
      className="relative mx-auto overflow-hidden rounded-lg border border-[#D8E1EC] bg-white shadow-sm dark:border-white/10 dark:shadow-black/40"
      style={{
        width: `${dimensions.width}px`,
        minHeight: isRendered ? undefined : `${dimensions.height}px`,
      }}
    >
      <canvas
        ref={canvasRef}
        className={`block bg-white transition-opacity duration-150 ${
          isRendered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {!isRendered && !renderFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="font-mono text-[11px]">Page {pageNumber}</span>
        </div>
      )}

      {renderFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white px-4 text-center text-xs text-slate-600">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <span>Unable to render page {pageNumber}.</span>
        </div>
      )}
    </div>
  );
}

export default function PdfViewer({ chapter, accent = '#38bdf8' }) {
  const rawUrl = chapter.pdfUrl || '';
  const resolvedUrl = resolvePdfUrl(rawUrl);
  const filename = getDisplayFilename(rawUrl, `${chapter.id || 'lecture'}.pdf`);
  const expectedPublicPath = getExpectedPublicPath(rawUrl);

  const measureRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'missing' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [defaultAspectRatio, setDefaultAspectRatio] = useState(1.414);
  const [zoom, setZoom] = useState(1);
  const [retryNonce, setRetryNonce] = useState(0);

  // Reset zoom when switching to a different PDF
  useEffect(() => {
    setZoom(1);
  }, [resolvedUrl]);

  // Measure available content width responsively (excluding card borders)
  useEffect(() => {
    const node = measureRef.current;
    if (!node) return undefined;

    let timerId = null;

    const commitWidth = () => {
      const measured = Math.floor(node.getBoundingClientRect().width) - 2;
      if (measured > 0) {
        setContainerWidth((prev) => (Math.abs(prev - measured) > 1 ? measured : prev));
      }
    };

    commitWidth();

    if (typeof ResizeObserver === 'undefined') {
      const handleResize = () => {
        window.clearTimeout(timerId);
        timerId = window.setTimeout(commitWidth, 120);
      };
      window.addEventListener('resize', handleResize);
      return () => {
        window.clearTimeout(timerId);
        window.removeEventListener('resize', handleResize);
      };
    }

    const observer = new ResizeObserver(() => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(commitWidth, 120);
    });
    observer.observe(node);

    return () => {
      window.clearTimeout(timerId);
      observer.disconnect();
    };
  }, [status, resolvedUrl]);

  // Load PDF document via PDF.js with proper cleanup/cancellation
  useEffect(() => {
    if (!resolvedUrl) {
      setStatus('missing');
      setErrorMessage('');
      setPdfDoc(null);
      setNumPages(0);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    let loadingTask = null;
    let loadedDoc = null;

    setStatus('loading');
    setErrorMessage('');
    setPdfDoc(null);
    setNumPages(0);

    (async () => {
      try {
        // Pre-check local/same-origin files so Vite/SPA HTML fallbacks show a clean missing-file state
        if (!/^(https?:)?\/\//i.test(resolvedUrl)) {
          try {
            const res = await fetch(resolvedUrl, { method: 'HEAD', signal: controller.signal });
            const contentType = (res.headers.get('content-type') || '').toLowerCase();
            if (!res.ok || contentType.includes('text/html')) {
              if (!cancelled) setStatus('missing');
              return;
            }
          } catch (headErr) {
            if (cancelled || headErr?.name === 'AbortError') return;
            // Fall through to PDF.js loader if HEAD is blocked or unsupported
          }
        }

        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({ url: resolvedUrl });
        loadedDoc = await loadingTask.promise;

        if (cancelled) {
          loadedDoc.destroy().catch(() => {});
          return;
        }

        try {
          const firstPage = await loadedDoc.getPage(1);
          if (!cancelled) {
            const vp = firstPage.getViewport({ scale: 1 });
            if (vp.width > 0 && vp.height > 0) {
              setDefaultAspectRatio(vp.height / vp.width);
            }
          }
        } catch {
          // Keep default A4 aspect ratio estimate if probing page 1 fails
        }

        if (cancelled) {
          loadedDoc.destroy().catch(() => {});
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setStatus('ready');
      } catch (err) {
        if (cancelled || err?.name === 'AbortError') return;

        const isMissing =
          err?.name === 'MissingPDFException' ||
          err?.status === 404 ||
          /\b404\b/.test(err?.message || '');

        if (isMissing) {
          setStatus('missing');
          setErrorMessage('');
        } else {
          setStatus('error');
          setErrorMessage(err?.message || 'Unable to load this PDF file.');
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
if (typeof loadedDoc?.destroy === 'function') {
        loadedDoc.destroy()?.catch?.(() => {});
      }
    };
  }, [resolvedUrl, retryNonce]);

  if (!resolvedUrl) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8E1EC] bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#111319] dark:shadow-none">
        <FileText className="mx-auto mb-3 h-7 w-7 text-slate-400 dark:text-zinc-500" />
        <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">No PDF path configured</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
          Add a{' '}
          <code className="rounded bg-[#EBF0F7] px-1.5 py-0.5 font-mono text-slate-800 dark:bg-white/[0.06] dark:text-zinc-300">
            pdfUrl
          </code>{' '}
          field to this item in{' '}
          <code className="rounded bg-[#EBF0F7] px-1.5 py-0.5 font-mono text-slate-800 dark:bg-white/[0.06] dark:text-zinc-300">
            src/data/courses.json
          </code>
          .
        </p>
      </div>
    );
  }

  const pageLabel = numPages === 1 ? '1 page' : `${numPages} pages`;
  const zoomPercent = `${Math.round(zoom * 100)}%`;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none">
      {/* Viewer Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#D8E1EC] bg-[#F4F6FA] px-3 py-2.5 sm:px-4 sm:py-3 dark:border-white/[0.07] dark:bg-[#0e1015]">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D8E1EC] bg-white dark:border-white/10 dark:bg-white/[0.04]"
            style={{ color: accent }}
          >
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span
                className="max-w-[180px] truncate font-mono text-xs font-medium text-slate-800 sm:max-w-[300px] dark:text-zinc-200"
                title={filename}
              >
                {filename}
              </span>
              <span className="shrink-0 rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                PDF
              </span>
              {status === 'ready' && numPages > 0 && (
                <span className="shrink-0 rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                  {pageLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {status === 'ready' && numPages > 0 && (
            <div
              className="inline-flex items-center rounded-lg border border-[#D8E1EC] bg-white p-0.5 dark:border-white/10 dark:bg-white/[0.04]"
              role="group"
              aria-label="Zoom controls"
            >
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition hover:bg-[#EBF0F7] hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset zoom to fit width"
                aria-label={`Zoom ${zoomPercent}, click to fit width`}
                className="min-w-[44px] px-1.5 font-mono text-[11px] font-medium text-slate-700 transition hover:text-slate-900 dark:text-zinc-200 dark:hover:text-white"
              >
                {zoomPercent}
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition hover:bg-[#EBF0F7] hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#C3D0E0] hover:bg-[#EBF0F7] hover:text-slate-900 sm:px-3 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/[0.09] dark:hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
            <span>Open in new tab</span>
          </a>
          <a
            href={resolvedUrl}
            download={filename}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#C3D0E0] hover:bg-[#EBF0F7] hover:text-slate-900 sm:px-3 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/[0.09] dark:hover:text-white"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {/* Viewer Body */}
      {status === 'missing' || status === 'error' ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-500/25 dark:text-amber-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
            {status === 'missing' ? 'PDF file not found yet' : 'Could not display PDF'}
          </p>
          {status === 'missing' ? (
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              Place the PDF file at{' '}
              <code className="rounded bg-[#EBF0F7] px-1.5 py-0.5 font-mono text-slate-800 dark:bg-white/[0.06] dark:text-zinc-200">
                {expectedPublicPath}
              </code>{' '}
              so Vite can serve it cleanly, then retry.
            </p>
          ) : (
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              {errorMessage || 'An unexpected error occurred while rendering this document.'}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-[#EBF0F7] px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-[#DDE6F1] dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#C3D0E0] hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/[0.09] dark:hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Open in new tab</span>
            </a>
            <a
              href={resolvedUrl}
              download={filename}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#C3D0E0] hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/[0.09] dark:hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Download</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="relative max-h-[78vh] min-h-[380px] overflow-auto overscroll-contain bg-[#EBF0F7] px-2.5 py-3 sm:px-5 sm:py-5 dark:bg-[#0b0d12]">
          {/* Dedicated width probe unaffected by zoomed-in page horizontal overflow */}
          <div ref={measureRef} className="w-full" aria-hidden="true" />

          {status === 'loading' ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center gap-2.5 text-slate-600 dark:text-zinc-400">
              <Loader2 className="h-6 w-6 animate-spin" style={{ color: accent }} />
              <p className="text-xs font-medium">Loading PDF…</p>
            </div>
          ) : (
            <div className="flex w-max min-w-full flex-col gap-3 sm:gap-4">
              {Array.from({ length: numPages }, (_, index) => {
                const pageNumber = index + 1;
                return (
                  <PdfPageCanvas
                    key={`${resolvedUrl}-${retryNonce}-p${pageNumber}`}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNumber}
                    numPages={numPages}
                    containerWidth={containerWidth}
                    zoom={zoom}
                    defaultAspectRatio={defaultAspectRatio}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
