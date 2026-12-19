import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  Sparkles,
  Square,
  Table2,
  Tag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSpeechReader } from '../../hooks/useSpeechReader';

function buildConceptSpeechText(concept) {
  if (!concept) return '';
  const parts = [concept.title, concept.explanation];
  if (concept.analogy) {
    parts.push(concept.analogy);
  }
  if (Array.isArray(concept.keywords) && concept.keywords.length > 0) {
    const keywordsText = concept.keywords
      .map((kw) =>
        typeof kw === 'string'
          ? kw
          : kw.definition
            ? `${kw.term}: ${kw.definition}`
            : kw.term
      )
      .filter(Boolean)
      .join('. ');
    if (keywordsText) {
      parts.push(keywordsText);
    }
  }
  return parts.filter(Boolean).join('\n');
}

export default function NotesTab({ chapter }) {
  const concepts = chapter.concepts || [];
  const tables = chapter.tables || [];
  const workedExamples = chapter.workedExamples || [];

  // Open the first concept card by default for immediate readability
  const [expandedConcepts, setExpandedConcepts] = useState(() => {
    const initial = {};
    if (concepts.length > 0 && concepts[0]?.id) {
      initial[concepts[0].id] = true;
    }
    return initial;
  });

  const [solutionToggles, setSolutionToggles] = useState({});
  const [playbackMode, setPlaybackMode] = useState('sequence');
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [floatingNoticeOpen, setFloatingNoticeOpen] = useState(false);
  const hideSolutionsByDefault = Boolean(chapter.hideSolutionsByDefault);

  const overviewRef = useRef(null);
  const takeawaysRef = useRef(null);
  const conceptRefs = useRef({});
  const lastTriggerRef = useRef('overview');

  const {
    isSupported,
    isPlaying,
    isPaused,
    isActive,
    rate,
    currentItem,
    activeId,
    noArabicVoice,
    noArabicVoiceWarning,
    fallbackMessage,
    play,
    pause,
    resume,
    stop,
    cycleRate,
    clearWarning,
  } = useSpeechReader();

  // Build sequential reading queue: Chapter Overview -> Key Takeaways -> Core Concepts
  const chapterQueue = useMemo(() => {
    const items = [];
    if (chapter.overview?.summary) {
      items.push({
        id: 'overview',
        title: 'Chapter Overview',
        text: chapter.overview.summary,
      });
    }
    if (Array.isArray(chapter.overview?.takeaways) && chapter.overview.takeaways.length > 0) {
      items.push({
        id: 'takeaways',
        title: 'Key Takeaways',
        text: chapter.overview.takeaways.join('\n'),
      });
    }
    for (const concept of concepts) {
      const text = buildConceptSpeechText(concept);
      if (text) {
        items.push({
          id: `concept:${concept.id}`,
          title: concept.title,
          text,
        });
      }
    }
    return items;
  }, [chapter.overview, concepts]);

  // Stop speech and reset solution toggles automatically on chapter switch
  useEffect(() => {
    stop();
    setSolutionToggles({});
    setFloatingNoticeOpen(false);
  }, [chapter.id, stop]);

  // Surface floating fallback notice if an async voice check from a concept card fails
  useEffect(() => {
    if (noArabicVoiceWarning && lastTriggerRef.current === 'concept') {
      setFloatingNoticeOpen(true);
    }
  }, [noArabicVoiceWarning]);

  // Expand and scroll smoothly to the active section or concept card as it reads
  useEffect(() => {
    if (!isActive || !activeId) return undefined;

    if (activeId === 'overview') {
      overviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return undefined;
    }

    if (activeId === 'takeaways') {
      takeawaysRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return undefined;
    }

    if (activeId.startsWith('concept:')) {
      const conceptId = activeId.slice('concept:'.length);
      setExpandedConcepts((prev) => (prev[conceptId] ? prev : { ...prev, [conceptId]: true }));
      const frame = window.requestAnimationFrame(() => {
        conceptRefs.current[conceptId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
      return () => window.cancelAnimationFrame(frame);
    }

    return undefined;
  }, [activeId, isActive]);

  const isSequenceActive = isActive && playbackMode === 'sequence';

  const handleReadAllToggle = () => {
    if (!isSupported || chapterQueue.length === 0) return;
    if (isSequenceActive) {
      if (isPlaying) pause();
      else resume();
      return;
    }
    lastTriggerRef.current = 'overview';
    setNoticeDismissed(false);
    setFloatingNoticeOpen(false);
    const started = play(chapterQueue);
    if (started) {
      setPlaybackMode('sequence');
    }
  };

  const handleConceptSpeak = (concept) => {
    if (!isSupported || !concept) return;
    const targetId = `concept:${concept.id}`;
    if (isActive && activeId === targetId) {
      if (isPlaying) pause();
      else resume();
      return;
    }
    lastTriggerRef.current = 'concept';
    setNoticeDismissed(false);
    const started = play({
      id: targetId,
      title: concept.title,
      text: buildConceptSpeechText(concept),
    });
    if (started) {
      setFloatingNoticeOpen(false);
      setPlaybackMode('single');
    } else {
      setFloatingNoticeOpen(true);
    }
  };

  const handleDismissVoiceNotice = () => {
    setNoticeDismissed(true);
    setFloatingNoticeOpen(false);
    clearWarning();
  };

  const showFloatingVoiceNotice = !isActive && floatingNoticeOpen && noArabicVoiceWarning;
  const showInlineVoiceNotice =
    !isActive &&
    !showFloatingVoiceNotice &&
    ((noArabicVoice && !noticeDismissed) || noArabicVoiceWarning);

  const allExpanded =
    concepts.length > 0 && concepts.every((c) => Boolean(expandedConcepts[c.id]));

  const toggleConcept = (id) => {
    setExpandedConcepts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAllConcepts = () => {
    if (allExpanded) {
      setExpandedConcepts({});
    } else {
      const next = {};
      for (const c of concepts) {
        next[c.id] = true;
      }
      setExpandedConcepts(next);
    }
  };

  const isSolutionHidden = (id) =>
    hideSolutionsByDefault ? !solutionToggles[id] : !!solutionToggles[id];

  const toggleExampleSolution = (id) => {
    setSolutionToggles((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const allSolutionsHidden =
    workedExamples.length > 0 && workedExamples.every((ex) => isSolutionHidden(ex.id));

  const toggleAllExampleSolutions = () => {
    if (workedExamples.length === 0) return;
    if (allSolutionsHidden) {
      // Reveal all
      if (hideSolutionsByDefault) {
        const next = {};
        for (const ex of workedExamples) next[ex.id] = true;
        setSolutionToggles(next);
      } else {
        setSolutionToggles({});
      }
    } else {
      // Hide all
      if (hideSolutionsByDefault) {
        setSolutionToggles({});
      } else {
        const next = {};
        for (const ex of workedExamples) next[ex.id] = true;
        setSolutionToggles(next);
      }
    }
  };

  const isOverviewActive = isActive && activeId === 'overview';
  const isTakeawaysActive = isActive && activeId === 'takeaways';

  return (
    <div className={`space-y-8 ${isActive || showFloatingVoiceNotice ? 'pb-24' : ''}`}>
      {!chapter.overview && showInlineVoiceNotice && (
        <div
          dir="rtl"
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-400/25 dark:bg-amber-500/[0.08] dark:text-amber-100"
        >
          <div className="flex min-w-0 items-center gap-2">
            <VolumeX className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <span className="leading-relaxed">{fallbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissVoiceNotice}
            aria-label="إغلاق التنبيه"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-amber-800/80 transition hover:bg-amber-500/15 hover:text-amber-900 dark:text-amber-200/80 dark:hover:bg-amber-400/15 dark:hover:text-amber-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Overview Block */}
      {chapter.overview && (
        <section
          ref={overviewRef}
          style={
            isOverviewActive
              ? {
                  borderColor: 'var(--speech-accent-border)',
                  backgroundColor: 'var(--bg-card)',
                  boxShadow: '0 0 0 1px var(--speech-highlight-ring)',
                }
              : undefined
          }
          className={`scroll-mt-20 scroll-mb-24 rounded-2xl border p-5 transition sm:p-6 ${
            isOverviewActive
              ? ''
              : 'border-[#D8E1EC] bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none'
          }`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
              <BookMarked className="h-4 w-4 shrink-0" />
              <span className="truncate">Chapter Overview</span>
            </div>

            <button
              type="button"
              onClick={handleReadAllToggle}
              disabled={!isSupported || chapterQueue.length === 0}
              title={
                !isSupported
                  ? 'Read Aloud is not supported in this browser'
                  : noArabicVoice
                    ? fallbackMessage
                    : isSequenceActive
                      ? isPlaying
                        ? 'Pause reading chapter notes'
                        : 'Resume reading chapter notes'
                      : 'Read chapter notes aloud'
              }
              aria-label={
                !isSupported
                  ? 'Read Aloud unavailable in this browser'
                  : isSequenceActive
                    ? isPlaying
                      ? 'Pause reading chapter notes'
                      : 'Resume reading chapter notes'
                    : 'Read chapter notes aloud'
              }
              aria-pressed={isSequenceActive}
              style={
                isSequenceActive
                  ? {
                      borderColor: 'var(--speech-accent-border)',
                      backgroundColor: 'var(--speech-accent-bg)',
                      color: 'var(--speech-accent-text)',
                    }
                  : {
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                    }
              }
              className={`inline-flex min-h-[36px] flex-shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                !isSupported || chapterQueue.length === 0
                  ? 'cursor-not-allowed opacity-50'
                  : 'hover:opacity-90'
              }`}
            >
              {!isSupported ? (
                <VolumeX className="h-3.5 w-3.5 shrink-0" />
              ) : isSequenceActive && isPlaying ? (
                <Pause className="h-3.5 w-3.5 shrink-0" />
              ) : isSequenceActive && isPaused ? (
                <Play className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {isSequenceActive
                  ? isPlaying
                    ? 'Pause'
                    : 'Resume'
                  : 'Read Aloud'}
              </span>
            </button>
          </div>

          {showInlineVoiceNotice && (
            <div
              dir="rtl"
              role="status"
              className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-400/25 dark:bg-amber-500/[0.08] dark:text-amber-100"
            >
              <div className="flex min-w-0 items-center gap-2">
                <VolumeX className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
                <span className="leading-relaxed">{fallbackMessage}</span>
              </div>
              <button
                type="button"
                onClick={handleDismissVoiceNotice}
                aria-label="إغلاق التنبيه"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-amber-800/80 transition hover:bg-amber-500/15 hover:text-amber-900 dark:text-amber-200/80 dark:hover:bg-amber-400/15 dark:hover:text-amber-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {chapter.overview.summary && (
            <p
              dir="auto"
              style={
                isOverviewActive
                  ? { backgroundColor: 'var(--speech-highlight-bg)' }
                  : undefined
              }
              className={`bidi-content text-sm leading-relaxed text-slate-700 dark:text-zinc-200 ${
                isOverviewActive ? 'rounded-xl px-3 py-2 -mx-3 transition' : ''
              }`}
            >
              {chapter.overview.summary}
            </p>
          )}

          {Array.isArray(chapter.overview.takeaways) && chapter.overview.takeaways.length > 0 && (
            <div
              ref={takeawaysRef}
              style={
                isTakeawaysActive
                  ? {
                      borderColor: 'var(--speech-accent-border)',
                      backgroundColor: 'var(--speech-highlight-bg)',
                      boxShadow: '0 0 0 1px var(--speech-highlight-ring)',
                    }
                  : undefined
              }
              className={`mt-4 scroll-mt-20 scroll-mb-24 rounded-xl border p-4 transition ${
                isTakeawaysActive
                  ? ''
                  : 'border-[#D8E1EC] bg-[#F4F6FA] dark:border-white/[0.06] dark:bg-zinc-950/60'
              }`}
            >
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Key Takeaways
              </p>
              <ul className="space-y-2">
                {chapter.overview.takeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400" />
                    <span dir="auto" className="bidi-content flex-1">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Collapsible Concept Cards */}
      {concepts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Core Concepts <span className="ml-1 font-mono text-xs text-slate-500 dark:text-zinc-500">({concepts.length})</span>
            </h3>
            <button
              type="button"
              onClick={toggleAllConcepts}
              className="rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          </div>

          <div className="space-y-3">
            {concepts.map((concept) => {
              const isOpen = !!expandedConcepts[concept.id];
              const isConceptActive = isActive && activeId === `concept:${concept.id}`;
              const paragraphs = String(concept.explanation || '').split('\n').filter(Boolean);

              return (
                <div
                  key={concept.id}
                  ref={(el) => {
                    if (el) conceptRefs.current[concept.id] = el;
                    else delete conceptRefs.current[concept.id];
                  }}
                  style={
                    isConceptActive
                      ? {
                          borderColor: 'var(--speech-accent-border)',
                          backgroundColor: 'var(--bg-card)',
                          boxShadow: '0 0 0 1px var(--speech-highlight-ring)',
                        }
                      : undefined
                  }
                  className={`scroll-mt-20 scroll-mb-24 overflow-hidden rounded-2xl border transition ${
                    isConceptActive
                      ? ''
                      : 'border-[#D8E1EC] bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none'
                  }`}
                >
                  <div
                    style={
                      isConceptActive
                        ? { backgroundColor: 'var(--speech-highlight-bg)' }
                        : undefined
                    }
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 transition hover:bg-[#F4F6FA] sm:px-5 sm:py-3.5 dark:hover:bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleConcept(concept.id)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-2.5 py-1 text-left"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
                      )}
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span dir="auto" className="bidi-content text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          {concept.title}
                        </span>
                        {concept.tag && (
                          <span className="rounded-md border border-sky-600/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:border-sky-400/20 dark:text-sky-300">
                            {concept.tag}
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleConceptSpeak(concept)}
                      disabled={!isSupported}
                      title={
                        !isSupported
                          ? 'Read Aloud is not supported in this browser'
                          : noArabicVoice
                            ? fallbackMessage
                            : isConceptActive && isPlaying
                              ? 'Pause reading this concept'
                              : isConceptActive && isPaused
                                ? 'Resume reading this concept'
                                : 'Read this concept aloud'
                      }
                      aria-label={
                        !isSupported
                          ? `Read Aloud unavailable for ${concept.title}`
                          : isConceptActive && isPlaying
                            ? `Pause reading ${concept.title}`
                            : isConceptActive && isPaused
                              ? `Resume reading ${concept.title}`
                              : `Read aloud ${concept.title}`
                      }
                      aria-pressed={isConceptActive}
                      style={
                        isConceptActive
                          ? {
                              borderColor: 'var(--speech-accent-border)',
                              backgroundColor: 'var(--speech-accent-bg)',
                              color: 'var(--speech-accent-text)',
                            }
                          : {
                              borderColor: 'var(--border-subtle)',
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                        !isSupported
                          ? 'cursor-not-allowed opacity-50'
                          : 'hover:opacity-90'
                      }`}
                    >
                      {!isSupported ? (
                        <VolumeX className="h-4 w-4" />
                      ) : isConceptActive && isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : isConceptActive && isPaused ? (
                        <Play className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="space-y-4 border-t border-[#D8E1EC] px-5 py-4 dark:border-white/[0.06]">
                      {/* Explanation */}
                      <div className="space-y-2">
                        {paragraphs.map((para, i) => (
                          <p
                            key={i}
                            dir="auto"
                            className="bidi-content text-sm leading-relaxed text-slate-700 dark:text-zinc-300"
                          >
                            {para}
                          </p>
                        ))}
                      </div>

                      {/* Analogy Callout */}
                      {concept.analogy && (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-4 dark:border-amber-400/20 dark:bg-amber-500/[0.06]">
                          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            <Lightbulb className="h-3.5 w-3.5" />
                            <span>Analogy</span>
                          </div>
                          <p dir="auto" className="bidi-content text-xs sm:text-sm text-amber-950/90 dark:text-amber-100/90">
                            {concept.analogy}
                          </p>
                        </div>
                      )}

                      {/* Keywords */}
                      {Array.isArray(concept.keywords) && concept.keywords.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                            <Tag className="h-3.5 w-3.5" />
                            <span>Keywords</span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {concept.keywords.map((kw, idx) => {
                              const term = typeof kw === 'string' ? kw : kw.term;
                              const def = typeof kw === 'string' ? null : kw.definition;
                              return (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-[#D8E1EC] bg-[#F4F6FA] px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-zinc-950/70"
                                >
                                  <p dir="auto" className="bidi-content text-xs font-semibold text-sky-700 dark:text-sky-300">
                                    {term}
                                  </p>
                                  {def && (
                                    <p dir="auto" className="bidi-content mt-1 text-xs text-slate-600 dark:text-zinc-400">
                                      {def}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Comparison & Reference Tables */}
      {tables.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Table2 className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">Reference Tables</h3>
          </div>

          {tables.map((table) => (
            <div
              key={table.id}
              className="overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none"
            >
              <div className="border-b border-[#D8E1EC] px-5 py-3.5 dark:border-white/[0.06]">
                <h4 dir="auto" className="bidi-content text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {table.title}
                </h4>
                {table.caption && (
                  <p dir="auto" className="bidi-content mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                    {table.caption}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#D8E1EC] bg-[#EBF0F7]/70 dark:border-white/[0.08] dark:bg-white/[0.03]">
                      {(table.headers || []).map((header, idx) => (
                        <th
                          key={idx}
                          dir="auto"
                          className="bidi-content px-4 py-3 font-semibold text-slate-800 whitespace-nowrap dark:text-zinc-200"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8E1EC] dark:divide-white/[0.06]">
                    {(table.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className="transition hover:bg-[#F4F6FA] dark:hover:bg-white/[0.02]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            dir="auto"
                            className={`bidi-content px-4 py-3 text-slate-700 dark:text-zinc-300 ${
                              cIdx === 0 ? 'font-medium text-slate-900 dark:text-zinc-100' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Worked Examples / Question Bank */}
      {workedExamples.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                {chapter.examplesTitle || 'Worked Examples'}{' '}
                <span className="ml-1 font-mono text-xs text-slate-500 dark:text-zinc-500">({workedExamples.length})</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={toggleAllExampleSolutions}
              className="rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              {allSolutionsHidden ? 'Show All Solutions' : 'Hide All Solutions'}
            </button>
          </div>

          {workedExamples.map((ex, idx) => {
            const isHidden = isSolutionHidden(ex.id);
            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {ex.label || (hideSolutionsByDefault ? `Question ${idx + 1}` : `Example ${idx + 1}`)}
                    </span>
                    <h4 dir="auto" className="bidi-content text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {ex.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExampleSolution(ex.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-[#F4F6FA] px-2.5 py-1 text-[11px] text-slate-700 transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08]"
                  >
                    {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{isHidden ? 'Show Solution' : 'Hide Solution'}</span>
                  </button>
                </div>

                <div className="rounded-xl border border-[#D8E1EC] bg-[#F4F6FA] p-4 dark:border-white/[0.06] dark:bg-zinc-950/70">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                    {hideSolutionsByDefault ? 'Question' : 'Problem'}
                  </p>
                  <p dir="auto" className="bidi-content whitespace-pre-line text-sm text-slate-800 dark:text-zinc-200">
                    {ex.problem}
                  </p>
                </div>

                {!isHidden && (
                  <div className="mt-4 space-y-3">
                    {Array.isArray(ex.steps) && ex.steps.length > 0 && (
                      <ol className="space-y-2">
                        {ex.steps.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#D8E1EC] bg-[#EBF0F7] font-mono text-[10px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300">
                              {sIdx + 1}
                            </span>
                            <span dir="auto" className="bidi-content flex-1">
                              {step}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {ex.answer && (
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] px-4 py-3 dark:border-emerald-500/25 dark:bg-emerald-500/[0.07]">
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Final Answer
                        </p>
                        <p dir="auto" className="bidi-content text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-100">
                          {ex.answer}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
      {/* Arabic Voice Fallback Notice (when triggered from scrolled concept card) */}
      {showFloatingVoiceNotice && (
        <div
          role="status"
          dir="rtl"
          className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2"
        >
          <div
            style={{
              backgroundColor: 'var(--bg-elevated)',
              boxShadow: 'var(--floating-shadow)',
            }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 px-4 py-2.5 text-xs text-amber-900 backdrop-blur-md sm:text-sm dark:border-amber-400/35 dark:text-amber-100"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <VolumeX className="h-4 w-4" />
              </span>
              <span className="leading-relaxed">{fallbackMessage}</span>
            </div>
            <button
              type="button"
              onClick={handleDismissVoiceNotice}
              aria-label="إغلاق التنبيه"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-amber-800/80 transition hover:bg-amber-500/15 hover:text-amber-900 dark:text-amber-200/80 dark:hover:bg-amber-400/15 dark:hover:text-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Slim Floating Mini-Player Bar */}
      {isActive && (
        <div
          role="region"
          aria-label="Read Aloud player"
          className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2"
        >
          <div
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--speech-accent-border)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--floating-shadow)',
            }}
            className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 backdrop-blur-md sm:gap-3 sm:px-4"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                style={{
                  backgroundColor: 'var(--speech-accent-bg)',
                  color: 'var(--speech-accent-text)',
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                aria-hidden="true"
              >
                <Volume2 className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} />
              </span>
              <p
                dir="auto"
                className="bidi-content min-w-0 flex-1 truncate text-xs font-medium sm:text-sm"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentItem?.title || 'Reading notes'}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={cycleRate}
                aria-label={`Playback speed ${rate}x, click to change`}
                title="Change playback speed"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="inline-flex h-9 min-w-[46px] items-center justify-center rounded-lg border px-2 font-mono text-xs font-semibold transition hover:opacity-85"
              >
                {rate}x
              </button>

              <button
                type="button"
                onClick={isPlaying ? pause : resume}
                aria-label={isPlaying ? 'Pause reading' : 'Resume reading'}
                title={isPlaying ? 'Pause' : 'Resume'}
                style={{
                  borderColor: 'var(--speech-accent-border)',
                  backgroundColor: 'var(--speech-accent-bg)',
                  color: 'var(--speech-accent-text)',
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border transition hover:opacity-90"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={stop}
                aria-label="Stop reading"
                title="Stop"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border transition hover:opacity-90"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
