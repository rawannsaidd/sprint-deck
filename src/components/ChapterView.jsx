import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  FileText,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { coursesById, isPdfChapter } from '../data/loadData';
import PdfViewer from './PdfViewer';
import NotesTab from './tabs/NotesTab';
import FlashcardsTab from './tabs/FlashcardsTab';
import QuizTab from './tabs/QuizTab';
import ChecklistTab from './tabs/ChecklistTab';

export default function ChapterView({
  chapter,
  activeTab,
  onChangeTab,
  isCompleted,
  onToggleComplete,
  quizResult,
  onSelectQuizAnswer,
  onResetQuiz,
  chapterChecklist,
  onToggleChecklistItem,
  onSetAllChecklistItems,
  onNavigateDashboard,
  onSelectChapter,
}) {
  const course = coursesById[chapter.courseId];
  const courseChapters = course?.resolvedChapters || [];
  const currentIdx = courseChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIdx > 0 ? courseChapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < courseChapters.length - 1
      ? courseChapters[currentIdx + 1]
      : null;

  const isPdf = isPdfChapter(chapter);
  const flashcardsCount = (chapter.flashcards || []).length;
  const quizCount = (chapter.quiz || []).length;
  const checklistItems = chapter.checklist || [];
  const checkedCount = checklistItems.filter((i) => !!chapterChecklist[i.id]).length;

  const tabs = [
    { id: 'notes', label: 'Notes', icon: BookOpen, badge: null },
    {
      id: 'flashcards',
      label: 'Flashcards',
      icon: Layers,
      badge: flashcardsCount > 0 ? String(flashcardsCount) : null,
    },
    {
      id: 'quiz',
      label: 'Quiz',
      icon: HelpCircle,
      badge:
        quizResult && quizResult.total > 0
          ? `${quizResult.percentage}%`
          : quizCount > 0
            ? String(quizCount)
            : null,
    },
    {
      id: 'checklist',
      label: 'Checklist',
      icon: CheckSquare,
      badge:
        checklistItems.length > 0 ? `${checkedCount}/${checklistItems.length}` : null,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Breadcrumb & Mark Complete Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </button>
            <span className="text-slate-400 dark:text-zinc-600">/</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: course?.accent || '#38bdf8' }}
              />
              {course?.title || chapter.courseId}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(chapter.id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              isCompleted
                ? 'border-emerald-600/35 bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/15 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25'
                : 'border-[#D8E1EC] bg-white text-slate-700 shadow-xs hover:border-[#C3D0E0] hover:bg-[#EBF0F7] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:shadow-none dark:hover:border-white/25 dark:hover:bg-white/[0.08]'
            }`}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <Circle className="h-4 w-4 text-slate-500 dark:text-zinc-400" />
                <span>Mark as Complete</span>
              </>
            )}
          </button>
        </div>

        {/* Title Block */}
        <div className="space-y-2">
          <h1 dir="auto" className="bidi-content text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            {chapter.title}
          </h1>
          {chapter.subtitle && (
            <p dir="auto" className="bidi-content text-sm text-slate-600 dark:text-zinc-400">
              {chapter.subtitle}
            </p>
          )}

          {(chapter.sourceRef || chapter.estimatedMinutes) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {chapter.sourceRef && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 text-[11px] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400">
                  <FileText className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                  <span dir="auto" className="bidi-content">
                    {chapter.sourceRef}
                  </span>
                </span>
              )}
              {chapter.estimatedMinutes && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400">
                  <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                  ~{chapter.estimatedMinutes} min
                </span>
              )}
            </div>
          )}
        </div>

        {!isPdf && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#D8E1EC] bg-white p-1.5 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`flex flex-1 min-w-[100px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    active
                      ? 'bg-[#EBF0F7] text-slate-900 shadow-xs dark:bg-white/[0.1] dark:text-white dark:shadow-sm'
                      : 'text-slate-600 hover:bg-[#F4F6FA] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? 'text-sky-700 dark:text-[var(--course-accent)]' : ''}`}
                    style={active ? { '--course-accent': course?.accent || '#38bdf8' } : undefined}
                  />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                        active
                          ? 'bg-white text-slate-800 dark:bg-white/10 dark:text-zinc-100'
                          : 'bg-[#F4F6FA] text-slate-500 dark:bg-white/[0.04] dark:text-zinc-500'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content: Embedded PDF Viewer or JSON Study Tabs */}
      {isPdf ? (
        <PdfViewer chapter={chapter} accent={course?.accent || '#38bdf8'} />
      ) : (
        <div>
          {activeTab === 'notes' && <NotesTab chapter={chapter} />}
          {activeTab === 'flashcards' && <FlashcardsTab chapter={chapter} />}
          {activeTab === 'quiz' && (
            <QuizTab
              chapter={chapter}
              quizResult={quizResult}
              onSelectAnswer={onSelectQuizAnswer}
              onResetQuiz={onResetQuiz}
            />
          )}
          {activeTab === 'checklist' && (
            <ChecklistTab
              chapter={chapter}
              chapterChecklist={chapterChecklist}
              onToggleItem={onToggleChecklistItem}
              onSetAllItems={onSetAllChecklistItems}
            />
          )}
        </div>
      )}

      {/* Chapter Sequence Navigation Footer */}
      {(prevChapter || nextChapter) && (
        <div className="flex items-center justify-between gap-4 border-t border-[#D8E1EC] pt-6 dark:border-white/[0.08]">
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.id, activeTab)}
              className="flex max-w-[48%] items-center gap-2.5 rounded-xl border border-[#D8E1EC] bg-white px-4 py-2.5 text-left shadow-xs transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none dark:hover:bg-white/[0.07]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500 dark:text-zinc-400" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">Previous</p>
                <p dir="auto" className="bidi-content truncate text-xs font-medium text-slate-800 dark:text-zinc-200">
                  {prevChapter.title}
                </p>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextChapter && (
            <button
              type="button"
              onClick={() => onSelectChapter(nextChapter.id, activeTab)}
              className="flex max-w-[48%] items-center gap-2.5 rounded-xl border border-[#D8E1EC] bg-white px-4 py-2.5 text-right shadow-xs transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none dark:hover:bg-white/[0.07]"
            >
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">Next</p>
                <p dir="auto" className="bidi-content truncate text-xs font-medium text-slate-800 dark:text-zinc-200">
                  {nextChapter.title}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 dark:text-zinc-400" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
