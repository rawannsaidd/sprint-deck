import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { courses, isPdfChapter } from '../data/loadData';

export default function Sidebar({
  activeChapterId,
  completedChapters,
  quizResults,
  searchQuery,
  onSelectDashboard,
  onSelectChapter,
  mobileOpen,
  onCloseMobile,
}) {
  const activeCourseId = useMemo(() => {
    if (!activeChapterId) return null;
    const match = courses.find((course) =>
      course.resolvedChapters.some((ch) => ch.id === activeChapterId)
    );
    return match ? match.id : null;
  }, [activeChapterId]);

  const [expandedCourses, setExpandedCourses] = useState(() =>
    activeCourseId ? { [activeCourseId]: true } : {}
  );

  const prevActiveCourseIdRef = useRef(activeCourseId);
  const prevMobileOpenRef = useRef(mobileOpen);

  useEffect(() => {
    const courseChanged = prevActiveCourseIdRef.current !== activeCourseId;
    const drawerJustOpened = !prevMobileOpenRef.current && mobileOpen;

    prevActiveCourseIdRef.current = activeCourseId;
    prevMobileOpenRef.current = mobileOpen;

    if (!courseChanged && !(drawerJustOpened && activeCourseId)) return;

    setExpandedCourses((prev) => {
      if (!activeCourseId) {
        return Object.keys(prev).length === 0 ? prev : {};
      }
      const hasOnlyActive =
        prev[activeCourseId] === true &&
        Object.keys(prev).every((key) => (key === activeCourseId ? prev[key] : !prev[key]));
      return hasOnlyActive ? prev : { [activeCourseId]: true };
    });
  }, [activeCourseId, mobileOpen]);

  const q = searchQuery.trim().toLowerCase();

  const toggleCourse = (courseId) => {
    setExpandedCourses((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }));
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0c0e13]">
      <div className="flex items-center justify-between border-b border-[#D8E1EC] px-3 py-3 dark:border-white/[0.07]">
        <button
          type="button"
          onClick={() => {
            onSelectDashboard();
            onCloseMobile();
          }}
          className="flex flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-800 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white"
        >
          <LayoutDashboard className="h-4 w-4 text-sky-700 dark:text-sky-400" />
          <span>Dashboard Overview</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="ml-1 rounded-lg p-1.5 text-slate-500 hover:bg-[#EBF0F7] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2">
        {courses.map((course) => {
          const filteredChapters = q
            ? course.resolvedChapters.filter(
                (ch) =>
                  ch.title?.toLowerCase().includes(q) ||
                  ch.subtitle?.toLowerCase().includes(q) ||
                  course.title?.toLowerCase().includes(q)
              )
            : course.resolvedChapters;

          if (q && filteredChapters.length === 0 && !course.title.toLowerCase().includes(q)) {
            return null;
          }

          const completedCount = course.resolvedChapters.filter(
            (ch) => completedChapters[ch.id]
          ).length;
          const isExpanded = q ? true : !!expandedCourses[course.id];
          const hasActiveChapter = course.resolvedChapters.some((ch) => ch.id === activeChapterId);

          const courseNotes = Array.isArray(course.chapterNotes) ? course.chapterNotes : [];
          const resolvedChapterIds = new Set(course.resolvedChapters.map((ch) => ch.id));
          const fallbackNotes =
            !q || course.title?.toLowerCase().includes(q)
              ? courseNotes.filter(
                  (note) =>
                    note?.text &&
                    (!note.beforeChapterId || !resolvedChapterIds.has(note.beforeChapterId))
                )
              : [];

          const renderSidebarNote = (note, key) => (
            <div
              key={key}
              dir="auto"
              className="bidi-content mx-2 my-1 border-s border-[#D8E1EC] ps-2.5 py-0.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-zinc-500"
            >
              {note.text}
            </div>
          );

          return (
            <div
              key={course.id}
              className={`rounded-xl border transition ${
                hasActiveChapter
                  ? 'border-[#C3D0E0] bg-[#EBF0F7]/75 dark:border-white/[0.14] dark:bg-white/[0.04]'
                  : 'border-[#D8E1EC] bg-[#F4F6FA]/70 dark:border-white/[0.05] dark:bg-white/[0.015]'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleCourse(course.id)}
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${course.title}`}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#EBF0F7]/70 dark:hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: course.accent }}
                  />
                  <span
                    className={`truncate text-xs font-semibold ${
                      hasActiveChapter
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-800 dark:text-zinc-200'
                    }`}
                  >
                    {course.title}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                    {completedCount}/{course.resolvedChapters.length}
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-zinc-500 ${
                      isExpanded ? 'rotate-90' : ''
                    }`}
                  />
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-[#D8E1EC] px-1.5 py-1.5 space-y-1 dark:border-white/[0.05]">
                  {filteredChapters.length === 0 ? (
                    <p className="px-2.5 py-2 text-[11px] text-slate-500 dark:text-zinc-500">No chapters added yet</p>
                  ) : (
                    filteredChapters.map((ch) => {
                      const isActive = ch.id === activeChapterId;
                      const isDone = !!completedChapters[ch.id];
                      const isPdf = isPdfChapter(ch);
                      const quiz = quizResults[ch.id];
                      const beforeNotes = courseNotes.filter(
                        (note) => note?.text && note.beforeChapterId === ch.id
                      );

                      return (
                        <React.Fragment key={ch.id}>
                          {beforeNotes.map((note, idx) =>
                            renderSidebarNote(note, `${ch.id}-note-${idx}`)
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChapter(ch.id);
                              onCloseMobile();
                            }}
                            className={`group flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                              isActive
                                ? 'bg-[#EBF0F7] text-slate-900 dark:bg-white/[0.08] dark:text-white'
                                : 'text-slate-600 hover:bg-[#EBF0F7]/70 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-200'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            ) : (
                              <Circle
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-slate-600 dark:text-zinc-600 dark:group-hover:text-zinc-400"
                                style={isActive ? { color: course.accent } : undefined}
                              />
                            )}
                            {isPdf && (
                              <span
                                dir="ltr"
                                className="mt-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 border border-[#D8E1EC] dark:border-transparent dark:bg-white/[0.05] dark:text-zinc-400"
                              >
                                <FileText className="h-2.5 w-2.5" />
                                PDF
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p dir="auto" className="bidi-content line-clamp-2 text-xs font-medium">
                                {ch.title}
                              </p>
                              {quiz && quiz.total > 0 && (
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  <span className="inline-block rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-transparent dark:bg-white/[0.05] dark:text-zinc-400">
                                    Quiz {quiz.percentage}%
                                  </span>
                                </div>
                              )}
                            </div>
                          </button>
                        </React.Fragment>
                      );
                    })
                  )}
                  {fallbackNotes.map((note, idx) =>
                    renderSidebarNote(note, `${course.id}-fallback-note-${idx}`)
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed-width sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-[#D8E1EC] dark:border-white/[0.08] lg:block">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/70" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-72 border-r border-[#D8E1EC] shadow-2xl dark:border-white/10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
