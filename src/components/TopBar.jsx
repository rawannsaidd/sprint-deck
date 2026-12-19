import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coffee,
  Flame,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
  Sun,
  X,
} from 'lucide-react';
import { allChapters, coursesById, isPdfChapter } from '../data/loadData';

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TopBar({
  searchQuery,
  onSearchChange,
  onNavigateDashboard,
  onSelectChapter,
  onToggleSidebar,
  showSidebarToggle,
  pomodoro,
  onPomodoroToggle,
  onPomodoroReset,
  onPomodoroSwitchMode,
  onPomodoroUpdateDurations,
  theme = 'dark',
  onToggleTheme,
}) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [focusInput, setFocusInput] = useState(String(pomodoro.focusMinutes || 25));
  const [breakInput, setBreakInput] = useState(String(pomodoro.breakMinutes || 5));

  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const timerMenuRef = useRef(null);

  useEffect(() => {
    setFocusInput(String(pomodoro.focusMinutes || 25));
    setBreakInput(String(pomodoro.breakMinutes || 5));
  }, [pomodoro.focusMinutes, pomodoro.breakMinutes]);

  // Global keyboard shortcut: "/" or Ctrl/Cmd+K focuses quick search
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable;

      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTyping)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setTimerMenuOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close popovers when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target)) {
        setTimerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Quick search matches across chapters, concepts, keywords, and flashcards
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results = [];
    for (const ch of allChapters) {
      const course = coursesById[ch.courseId];
      const titleMatch =
        ch.title?.toLowerCase().includes(q) ||
        ch.subtitle?.toLowerCase().includes(q) ||
        course?.title?.toLowerCase().includes(q) ||
        course?.titleAr?.toLowerCase().includes(q);

      if (titleMatch) {
        results.push({
          key: `${ch.id}-chapter`,
          chapterId: ch.id,
          tab: 'notes',
          label: ch.title,
          sublabel: course?.title || ch.courseId,
          accent: course?.accent || '#38bdf8',
          kind: isPdfChapter(ch) ? 'PDF' : 'Chapter',
        });
      }

      for (const concept of ch.concepts || []) {
        const keywordText = (concept.keywords || [])
          .map((k) => (typeof k === 'string' ? k : `${k.term} ${k.definition || ''}`))
          .join(' ')
          .toLowerCase();
        if (
          concept.title?.toLowerCase().includes(q) ||
          concept.explanation?.toLowerCase().includes(q) ||
          keywordText.includes(q)
        ) {
          results.push({
            key: `${ch.id}-${concept.id}`,
            chapterId: ch.id,
            tab: 'notes',
            label: concept.title,
            sublabel: `${course?.title || ''} · ${ch.title}`,
            accent: course?.accent || '#38bdf8',
            kind: 'Concept',
          });
        }
      }

      for (const card of ch.flashcards || []) {
        if (card.front?.toLowerCase().includes(q) || card.back?.toLowerCase().includes(q)) {
          results.push({
            key: `${ch.id}-${card.id}`,
            chapterId: ch.id,
            tab: 'flashcards',
            label: card.front,
            sublabel: `${course?.title || ''} · ${ch.title}`,
            accent: course?.accent || '#38bdf8',
            kind: 'Flashcard',
          });
        }
      }
    }
    return results.slice(0, 8);
  }, [searchQuery]);

  const isFocus = pomodoro.mode === 'focus';

  const handleSaveDurations = (e) => {
    e.preventDefault();
    const f = Math.min(90, Math.max(1, parseInt(focusInput, 10) || 25));
    const b = Math.min(30, Math.max(1, parseInt(breakInput, 10) || 5));
    onPomodoroUpdateDurations(f, b);
    setTimerMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D8E1EC] bg-[#F4F6FA]/90 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#090a0d]/90">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2.5 sm:h-14 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0">
        {/* Left: Mobile Sidebar Toggle + Brand */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          {showSidebarToggle && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D8E1EC] bg-white text-slate-600 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white lg:hidden"
              aria-label="Toggle chapter sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateDashboard}
            className="group flex items-center gap-2 rounded-lg py-1 pr-0 text-left transition hover:opacity-90 sm:gap-2.5 sm:pr-2"
          >
            <div className="flex shrink-0 items-center whitespace-nowrap">
              <span className="text-lg font-bold tracking-tight text-slate-900 transition-all duration-200 group-hover:text-sky-700 dark:text-zinc-100 dark:group-hover:text-sky-300 dark:group-hover:drop-shadow-[0_0_12px_rgba(56,189,248,0.85)]">SprintDeck</span>

              <span className="ml-2 hidden rounded border border-[#D8E1EC] bg-[#EBF0F7] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600 min-[440px]:inline-block dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                Exam Hub
              </span>
            </div>
          </button>
        </div>

        {/* Center: Quick Search Filter */}
        <div ref={searchBoxRef} className="relative order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1 sm:max-w-md">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Filter chapters, concepts, flashcards..."
              aria-label="Quick search filter"
              className="h-9 w-full rounded-lg border border-[#D8E1EC] bg-white pl-9 pr-14 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-sky-600/60 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-sky-500/50 dark:focus:bg-zinc-900"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 rounded p-0.5 text-slate-400 hover:bg-[#EBF0F7] hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-[#D8E1EC] bg-[#EBF0F7] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline-block dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-500">
                /
              </kbd>
            )}
          </div>

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-[#D8E1EC] bg-white shadow-xl dark:border-white/10 dark:bg-[#12141a] dark:shadow-2xl">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-600 dark:text-zinc-400">
                  No matching chapters or study items found.
                </div>
              ) : (
                <ul className="divide-y divide-[#EBF0F7] max-h-80 overflow-y-auto dark:divide-white/[0.06]">
                  {searchResults.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChapter(item.chapterId, item.tab);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-[#F4F6FA] dark:hover:bg-white/[0.04]"
                      >
                        <div className="min-w-0 flex-1">
                          <p dir="auto" className="bidi-content truncate text-xs font-medium text-slate-900 dark:text-zinc-100">
                            {item.label}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-500">{item.sublabel}</p>
                        </div>
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#D8E1EC] bg-[#F4F6FA] px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:border-white/10 dark:bg-transparent dark:text-zinc-300"
                          style={{ borderColor: `${item.accent}55` }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: item.accent }}
                          />
                          {item.kind}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: Theme Toggle + Minimalist 25/5 Pomodoro Focus Timer */}
        <div ref={timerMenuRef} className="relative flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-slate-600 shadow-xs transition hover:bg-[#EBF0F7] hover:text-sky-700 dark:border-white/10 dark:bg-zinc-900/90 dark:text-zinc-300 dark:shadow-none dark:hover:bg-white/[0.08] dark:hover:text-sky-300"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-[#D8E1EC] bg-white px-1.5 py-1 shadow-xs sm:gap-1.5 sm:px-2 dark:border-white/10 dark:bg-zinc-900/90 dark:shadow-none">
            <button
              type="button"
              onClick={() => onPomodoroSwitchMode(isFocus ? 'break' : 'focus')}
              title={isFocus ? 'Switch to 5m Break' : 'Switch to 25m Focus'}
              className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-medium transition sm:px-2 ${
                isFocus
                  ? 'bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25'
                  : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
              }`}
            >
              {isFocus ? <Flame className="h-3 w-3" /> : <Coffee className="h-3 w-3" />}
              <span className="hidden md:inline">{isFocus ? 'Focus' : 'Break'}</span>
            </button>

            <span className="min-w-[42px] text-center font-mono text-xs font-semibold tabular-nums text-slate-900 sm:min-w-[48px] dark:text-zinc-100">
              {formatClock(pomodoro.secondsLeft)}
            </span>

            <button
              type="button"
              onClick={onPomodoroToggle}
              aria-label={pomodoro.isRunning ? 'Pause timer' : 'Start timer'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF0F7] text-slate-700 transition hover:bg-[#DDE6F1] hover:text-slate-900 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12] dark:hover:text-white"
            >
              {pomodoro.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onPomodoroReset}
              aria-label="Reset timer"
              title="Reset timer"
              className="hidden h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#EBF0F7] hover:text-slate-900 sm:inline-flex dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setTimerMenuOpen((prev) => !prev)}
              aria-label="Timer settings"
              title="Timer settings"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {timerMenuOpen && (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-[#D8E1EC] bg-white p-4 shadow-xl dark:border-white/10 dark:bg-[#12141a] dark:shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">Pomodoro Timer</span>
                <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                  {pomodoro.sessionsCompleted || 0} sessions
                </span>
              </div>
              <form onSubmit={handleSaveDurations} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block text-[11px] text-slate-600 dark:text-zinc-400">
                    Focus (min)
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={focusInput}
                      onChange={(e) => setFocusInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8E1EC] bg-[#F4F6FA] px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600/60 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-sky-500/50"
                    />
                  </label>
                  <label className="block text-[11px] text-slate-600 dark:text-zinc-400">
                    Break (min)
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={breakInput}
                      onChange={(e) => setBreakInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8E1EC] bg-[#F4F6FA] px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600/60 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-sky-500/50"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onPomodoroReset();
                      setTimerMenuOpen(false);
                    }}
                    className="rounded-lg border border-[#D8E1EC] px-2.5 py-1.5 text-xs text-slate-700 hover:bg-[#EBF0F7] dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
                  >
                    Reset Clock
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-700 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400"
                  >
                    Apply
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
