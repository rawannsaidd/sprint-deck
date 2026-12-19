import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  FolderOpen,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react';
import { allChapters, chaptersById, courses, coursesById } from '../data/loadData';
import { getCourseExamInfo } from '../utils/storage';

export default function Dashboard({
  completedChapters,
  quizResults,
  mistakes,
  examSettings,
  pomodoroSessions,
  searchQuery,
  onSelectChapter,
  onOpenExamSettings,
  onClearMistake,
  onClearAllMistakes,
}) {
  const [vaultFilterCourse, setVaultFilterCourse] = useState('all');
  const [vaultRetryAnswers, setVaultRetryAnswers] = useState({});

  const q = searchQuery.trim().toLowerCase();

  // Compute global sprint stats
  const totalChaptersCount = allChapters.length;
  const completedChaptersCount = allChapters.filter((ch) => completedChapters[ch.id]).length;

  const overallQuizAvg = useMemo(() => {
    const scored = Object.values(quizResults).filter((r) => r && r.total > 0);
    if (scored.length === 0) return null;
    const sum = scored.reduce((acc, r) => acc + r.percentage, 0);
    return Math.round(sum / scored.length);
  }, [quizResults]);

  // Compute nearest exam across courses for the top banner
  const bannerCountdown = useMemo(() => {
    const infos = courses.map((c) => ({
      course: c,
      info: getCourseExamInfo(c, examSettings),
    }));

    const datedAll = infos
      .filter((item) => !item.info.isTbd && typeof item.info.daysLeft === 'number')
      .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

    const datedUpcoming = datedAll.filter((item) => item.info.daysLeft >= 0);

    if (datedUpcoming.length > 0) {
      const nearest = datedUpcoming[0];
      const { daysLeft, fullDateLabel } = nearest.info;

      let headline;
      let subline;
      if (daysLeft === 0) {
        headline = `Today · ${nearest.course.title}`;
        subline = `Scheduled exam: ${fullDateLabel}`;
      } else if (daysLeft === 1) {
        headline = `1 Day until ${nearest.course.title}`;
        subline = `Next scheduled exam: ${fullDateLabel}`;
      } else {
        headline = `${daysLeft} Days until ${nearest.course.title}`;
        subline = `Next scheduled exam: ${fullDateLabel}`;
      }

      return {
        state: 'upcoming',
        headline,
        subline,
        infos,
      };
    }

    if (datedAll.length > 0) {
      const lastExam = datedAll[datedAll.length - 1];
      return {
        state: 'completed',
        headline: 'All exams completed',
        subline: `Last scheduled exam was ${lastExam.info.fullDateLabel}`,
        infos,
      };
    }

    return {
      state: 'empty',
      headline: 'No exam dates scheduled',
      subline: 'Open Exam Settings to configure your final exam dates',
      infos,
    };
  }, [examSettings]);

  const filteredCourses = useMemo(() => {
    const base = !q
      ? courses
      : courses.filter((course) => {
          const courseMatch =
            course.title.toLowerCase().includes(q) || course.titleAr?.toLowerCase().includes(q);
          const chapterMatch = course.resolvedChapters.some(
            (ch) => ch.title?.toLowerCase().includes(q) || ch.subtitle?.toLowerCase().includes(q)
          );
          return courseMatch || chapterMatch;
        });

    const examByCourseId = new Map(
      bannerCountdown.infos.map((item, index) => [item.course.id, { info: item.info, index }])
    );

    return [...base].sort((a, b) => {
      const entryA = examByCourseId.get(a.id);
      const entryB = examByCourseId.get(b.id);
      const infoA = entryA?.info;
      const infoB = entryB?.info;

      const hasDateA = infoA && !infoA.isTbd && typeof infoA.daysLeft === 'number';
      const hasDateB = infoB && !infoB.isTbd && typeof infoB.daysLeft === 'number';

      if (!hasDateA && !hasDateB) return (entryA?.index ?? 0) - (entryB?.index ?? 0);
      if (!hasDateA) return 1;
      if (!hasDateB) return -1;

      const upcomingA = infoA.daysLeft >= 0;
      const upcomingB = infoB.daysLeft >= 0;

      if (upcomingA !== upcomingB) return upcomingA ? -1 : 1;
      if (infoA.daysLeft !== infoB.daysLeft) return infoA.daysLeft - infoB.daysLeft;
      return (entryA?.index ?? 0) - (entryB?.index ?? 0);
    });
  }, [q, bannerCountdown]);

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      const matchesCourse = vaultFilterCourse === 'all' || m.courseId === vaultFilterCourse;
      if (!matchesCourse) return false;
      if (!q) return true;
      return (
        m.question?.toLowerCase().includes(q) ||
        m.explanation?.toLowerCase().includes(q) ||
        coursesById[m.courseId]?.title?.toLowerCase().includes(q)
      );
    });
  }, [mistakes, vaultFilterCourse, q]);

  const handleOpenCourse = (course) => {
    if (course.resolvedChapters.length === 0) return;
    const firstIncomplete = course.resolvedChapters.find((ch) => !completedChapters[ch.id]);
    const target = firstIncomplete || course.resolvedChapters[0];
    onSelectChapter(target.id, 'notes');
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1320px] space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Exam Countdown Banner */}
      <section className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-[#D8E1EC] bg-gradient-to-br from-white via-white to-[#EBF0F7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:from-[#12151e] dark:via-[#0f1117] dark:to-[#0b0d12] dark:shadow-none">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="break-words text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {bannerCountdown.headline}
            </h1>
            <p className="break-words text-xs text-slate-600 sm:text-sm dark:text-zinc-400">{bannerCountdown.subline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#D8E1EC] bg-[#F4F6FA]/90 px-4 py-2.5 dark:border-white/[0.08] dark:bg-black/30">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-500">Lectures Done</p>
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {completedChaptersCount}/{totalChaptersCount}
                </p>
              </div>
              <div className="h-7 w-px bg-[#D8E1EC] dark:bg-white/10" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-500">Avg Quiz</p>
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {overallQuizAvg !== null ? `${overallQuizAvg}%` : '--'}
                </p>
              </div>
              <div className="h-7 w-px bg-[#D8E1EC] dark:bg-white/10" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-500">Focus Blocks</p>
                <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-sky-700 dark:text-sky-300">
                  <Flame className="h-3.5 w-3.5" />
                  {pomodoroSessions}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenExamSettings}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8E1EC] bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:shadow-none dark:hover:bg-white/[0.1] dark:hover:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Exam Settings</span>
            </button>
          </div>
        </div>
      </section>

      {/* Course Cards Grid */}
      <section className="w-full min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">Courses</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-500">
              Select a course to study chapters
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-zinc-500">{filteredCourses.length} courses</span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8E1EC] bg-white/70 p-8 text-center text-xs text-slate-600 dark:border-white/10 dark:bg-zinc-900/30 dark:text-zinc-400">
            No courses match your search filter.
          </div>
        ) : (
          <div className="grid w-full min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const total = course.resolvedChapters.length;
              const completed = course.resolvedChapters.filter((ch) => completedChapters[ch.id]).length;
              const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

              const courseQuizzes = course.resolvedChapters
                .map((ch) => quizResults[ch.id])
                .filter((r) => r && r.total > 0);
              const avgQuiz =
                courseQuizzes.length > 0
                  ? Math.round(
                      courseQuizzes.reduce((acc, r) => acc + r.percentage, 0) / courseQuizzes.length
                    )
                  : null;

              const examInfo = getCourseExamInfo(course, examSettings);
              const hasChapters = total > 0;

              return (
                <div
                  key={course.id}
                  onClick={() => hasChapters && handleOpenCourse(course)}
                  role={hasChapters ? 'button' : undefined}
                  tabIndex={hasChapters ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (hasChapters && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleOpenCourse(course);
                    }
                  }}
                  className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm transition dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none ${
                    hasChapters
                      ? 'cursor-pointer hover:border-[#C3D0E0] hover:bg-[#F8FAFC] dark:hover:border-white/20 dark:hover:bg-[#151820]'
                      : 'opacity-85'
                  }`}
                >
                  {/* Subtle top accent stripe */}
                  <div
                    className="absolute inset-x-0 top-0 h-[2px] opacity-80"
                    style={{ backgroundColor: course.accent }}
                  />

                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: course.accent }}
                          />
                          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                            {course.title}
                          </h3>
                        </div>
                        {course.titleAr && (
                          <p
                            dir="auto"
                            className="bidi-content mt-1 text-xs text-slate-600 dark:text-zinc-400"
                          >
                            {course.titleAr}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#D8E1EC] bg-[#EBF0F7] px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
                          <Clock className="h-3 w-3 text-slate-500 dark:text-zinc-400" />
                          {examInfo.dateLabel}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                          {examInfo.countdownText}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-zinc-400">Progress</span>
                        <span className="font-mono text-slate-700 dark:text-zinc-300">{progressPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBF0F7] dark:bg-white/[0.07]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progressPct}%`,
                            backgroundColor: course.accent,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Stats */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[#D8E1EC] pt-3.5 text-xs dark:border-white/[0.06]">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                        <CheckCircle2 className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                        <span className="font-mono text-slate-800 dark:text-zinc-200">
                          {completed}/{total}
                        </span>
                        <span className="text-[11px]">chapters</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                        <Trophy className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                        <span className="font-mono text-slate-800 dark:text-zinc-200">
                          {avgQuiz !== null ? `${avgQuiz}%` : '--'}
                        </span>
                        <span className="text-[11px]">avg quiz</span>
                      </span>
                    </div>

                    {hasChapters ? (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 transition group-hover:translate-x-0.5 dark:text-[var(--course-accent)]"
                        style={{ '--course-accent': course.accent }}
                      >
                        Study
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-zinc-500">
                        <FolderOpen className="h-3.5 w-3.5" />
                        Empty
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Mistake Vault Card */}
      <section className="w-full min-w-0 rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm sm:p-6 dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none">
        <div className="flex flex-col gap-3 border-b border-[#D8E1EC] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.07]">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">Mistake Vault</h2>
                <span className="rounded-full border border-[#D8E1EC] bg-[#EBF0F7] px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300">
                  {mistakes.length} saved
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                Wrong quiz answers are collected here automatically so you can retry and clear them.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mistakes.length > 0 && (
              <>
                <select
                  value={vaultFilterCourse}
                  onChange={(e) => setVaultFilterCourse(e.target.value)}
                  aria-label="Filter Mistake Vault by course"
                  className="rounded-lg border border-[#D8E1EC] bg-[#F4F6FA] px-2.5 py-1.5 text-xs text-slate-800 focus:border-sky-600/60 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-sky-500/50"
                >
                  <option value="all">All Courses</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setVaultRetryAnswers({});
                    onClearAllMistakes();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/15 dark:border-rose-500/25 dark:text-rose-300 dark:hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>

        {filteredMistakes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/20 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">
              {mistakes.length === 0 ? 'Mistake Vault is clean' : 'No mistakes match this filter'}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-zinc-500">
              {mistakes.length === 0
                ? 'Any wrong answer you pick during a chapter quiz will appear here for targeted review.'
                : 'Try clearing the course or search filter to see other saved items.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {filteredMistakes.map((mistake) => {
              const course = coursesById[mistake.courseId];
              const chapter = chaptersById[mistake.chapterId];
              const retryChoice = vaultRetryAnswers[mistake.id];
              const hasRetried = typeof retryChoice === 'number';
              const retryCorrect = hasRetried && retryChoice === mistake.correctIndex;

              return (
                <div
                  key={mistake.id}
                  className="rounded-xl border border-[#D8E1EC] bg-[#F4F6FA]/70 p-4 dark:border-white/[0.07] dark:bg-zinc-950/60"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md border bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-transparent dark:text-[var(--course-accent)]"
                        style={{
                          borderColor: `${course?.accent || '#38bdf8'}55`,
                          '--course-accent': course?.accent || '#38bdf8',
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: course?.accent || '#38bdf8' }}
                        />
                        {course?.title || mistake.courseId}
                      </span>
                      {chapter && (
                        <button
                          type="button"
                          onClick={() => onSelectChapter(chapter.id, 'quiz')}
                          className="inline-flex items-center gap-1 text-xs text-slate-600 transition hover:text-sky-700 dark:text-zinc-400 dark:hover:text-sky-300"
                        >
                          <span dir="auto" className="bidi-content">
                            {chapter.title}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {hasRetried && (
                        <button
                          type="button"
                          onClick={() =>
                            setVaultRetryAnswers((prev) => {
                              const next = { ...prev };
                              delete next[mistake.id];
                              return next;
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] bg-white px-2 py-1 text-[11px] text-slate-600 hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setVaultRetryAnswers((prev) => {
                            const next = { ...prev };
                            delete next[mistake.id];
                            return next;
                          });
                          onClearMistake(mistake.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-white/10 dark:bg-transparent dark:text-zinc-300 dark:hover:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {retryCorrect ? 'Mastered · Clear' : 'Clear'}
                      </button>
                    </div>
                  </div>

                  <p dir="auto" className="bidi-content text-sm font-medium text-slate-900 dark:text-zinc-100">
                    {mistake.question}
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(mistake.options || []).map((option, idx) => {
                      const isSelectedRetry = retryChoice === idx;
                      const isCorrectOption = idx === mistake.correctIndex;
                      const wasOriginalWrong = !hasRetried && idx === mistake.selectedIndex;

                      let btnStyle =
                        'border-[#D8E1EC] bg-white text-slate-700 hover:border-[#C3D0E0] hover:bg-[#EBF0F7]/70 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.05]';
                      if (hasRetried) {
                        if (isCorrectOption) {
                          btnStyle = 'border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:border-emerald-500/50 dark:text-emerald-200';
                        } else if (isSelectedRetry && !isCorrectOption) {
                          btnStyle = 'border-rose-500/45 bg-rose-500/10 text-rose-800 dark:border-rose-500/50 dark:text-rose-200';
                        } else {
                          btnStyle = 'border-[#D8E1EC] bg-white/60 text-slate-400 dark:border-white/[0.05] dark:bg-white/[0.01] dark:text-zinc-500';
                        }
                      } else if (wasOriginalWrong) {
                        btnStyle = 'border-rose-500/35 bg-rose-500/[0.07] text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/[0.06] dark:text-rose-300';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={hasRetried}
                          onClick={() =>
                            setVaultRetryAnswers((prev) => ({
                              ...prev,
                              [mistake.id]: idx,
                            }))
                          }
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${btnStyle}`}
                        >
                          <span dir="auto" className="bidi-content flex-1">
                            {option}
                          </span>
                          {wasOriginalWrong && (
                            <span className="shrink-0 text-[10px] font-medium text-rose-700 dark:text-rose-400">
                              Previous pick
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {hasRetried && mistake.explanation && (
                    <div
                      className={`mt-3 rounded-lg border px-3 py-2.5 text-xs ${
                        retryCorrect
                          ? 'border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/[0.07] dark:text-emerald-200'
                          : 'border-rose-500/30 bg-rose-500/[0.08] text-rose-800 dark:border-rose-500/25 dark:bg-rose-500/[0.07] dark:text-rose-200'
                      }`}
                    >
                      <p className="mb-1 font-semibold">
                        {retryCorrect ? 'Correct! You can clear this item from the vault.' : 'Still incorrect — review the explanation:'}
                      </p>
                      <p dir="auto" className="bidi-content text-slate-800 dark:text-zinc-200">
                        {mistake.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
