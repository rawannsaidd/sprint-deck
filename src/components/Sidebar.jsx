import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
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
  const [collapsedCourses, setCollapsedCourses] = useState({});

  const q = searchQuery.trim().toLowerCase();

  const toggleCourse = (courseId) => {
    setCollapsedCourses((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }));
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0c0e13]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-3">
        <button
          type="button"
          onClick={() => {
            onSelectDashboard();
            onCloseMobile();
          }}
          className="flex flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.06] hover:text-white"
        >
          <LayoutDashboard className="h-4 w-4 text-sky-400" />
          <span>Dashboard Overview</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="ml-1 rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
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
          const isCollapsed = q ? false : !!collapsedCourses[course.id];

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
              className="bidi-content mx-2 my-1 border-s border-white/10 ps-2.5 py-0.5 text-[11px] text-zinc-500"
            >
              {note.text}
            </div>
          );

          return (
            <div key={course.id} className="rounded-xl border border-white/[0.05] bg-white/[0.015]">
              <button
                type="button"
                onClick={() => toggleCourse(course.id)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: course.accent }}
                  />
                  <span className="truncate text-xs font-semibold text-zinc-200">{course.title}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[10px] text-zinc-500">
                    {completedCount}/{course.resolvedChapters.length}
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                  )}
                </div>
              </button>

              {!isCollapsed && (
                <div className="border-t border-white/[0.05] px-1.5 py-1.5 space-y-1">
                  {filteredChapters.length === 0 ? (
                    <p className="px-2.5 py-2 text-[11px] text-zinc-500">No chapters added yet</p>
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
                                ? 'bg-white/[0.08] text-white'
                                : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-600 group-hover:text-zinc-400"
                                style={isActive ? { color: course.accent } : undefined}
                              />
                            )}
                            {isPdf && (
                              <span
                                dir="ltr"
                                className="mt-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400"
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
                                  <span className="inline-block rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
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
      <aside className="hidden w-72 shrink-0 border-r border-white/[0.08] lg:block">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-72 border-r border-white/10 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
