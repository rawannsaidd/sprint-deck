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

    const datedUpcoming = infos
      .filter((item) => !item.info.isTbd && item.info.daysLeft >= 0)
      .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

    if (datedUpcoming.length > 0) {
      const nearest = datedUpcoming[0];
      return {
        isTbd: false,
        headline: `${nearest.info.daysLeft === 0 ? 'Today' : `${nearest.info.daysLeft} Days`} until ${nearest.course.title}`,
        subline: `Next scheduled exam: ${nearest.info.dateLabel}`,
        infos,
      };
    }

    const fallbackDays = examSettings?.fallbackDays || 14;
    return {
      isTbd: true,
      headline: `${fallbackDays} Days · Exam Sprint Window`,
      subline: 'Exam dates are currently Date TBD — countdown uses your fallback sprint window.',
      infos,
    };
  }, [examSettings]);

  const filteredCourses = useMemo(() => {
    if (!q) return courses;
    return courses.filter((course) => {
      const courseMatch =
        course.title.toLowerCase().includes(q) || course.titleAr?.toLowerCase().includes(q);
      const chapterMatch = course.resolvedChapters.some(
        (ch) => ch.title?.toLowerCase().includes(q) || ch.subtitle?.toLowerCase().includes(q)
      );
      return courseMatch || chapterMatch;
    });
  }, [q]);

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
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Exam Countdown Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#12151e] via-[#0f1117] to-[#0b0d12] p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-300">
              <Calendar className="h-3.5 w-3.5" />
              <span>{bannerCountdown.isTbd ? 'Date TBD · Fallback Countdown' : 'Upcoming Exam Countdown'}</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {bannerCountdown.headline}
            </h1>
            <p className="text-xs text-zinc-400 sm:text-sm">{bannerCountdown.subline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-black/30 px-4 py-2.5">
              <div>
                <p className="text-[11px] text-zinc-500">Chapters Done</p>
                <p className="font-mono text-sm font-semibold text-zinc-100">
                  {completedChaptersCount}/{totalChaptersCount}
                </p>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <p className="text-[11px] text-zinc-500">Avg Quiz</p>
                <p className="font-mono text-sm font-semibold text-zinc-100">
                  {overallQuizAvg !== null ? `${overallQuizAvg}%` : '--'}
                </p>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <p className="text-[11px] text-zinc-500">Focus Blocks</p>
                <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-sky-300">
                  <Flame className="h-3.5 w-3.5" />
                  {pomodoroSessions}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenExamSettings}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.1] hover:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-zinc-400" />
              <span>Exam Settings</span>
            </button>
          </div>
        </div>

        {/* Per-course countdown strip */}
        <div className="relative mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
          {bannerCountdown.infos.map(({ course, info }) => (
            <div
              key={course.id}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5 text-[11px]"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: course.accent }}
              />
              <span className="font-medium text-zinc-300">{course.title}</span>
              <span className="text-zinc-600">·</span>
              <span className="font-mono text-zinc-400">
                {info.isTbd ? `Date TBD (${info.daysLeft}d)` : `${info.dateLabel} (${info.countdownText})`}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Course Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-zinc-100">Courses</h2>
            <p className="text-xs text-zinc-500">
              Select a course to study chapters, or drop new JSON files into{' '}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                src/data/chapters/
              </code>
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500">{filteredCourses.length} courses</span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-zinc-900/30 p-8 text-center text-xs text-zinc-400">
            No courses match your search filter.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111319] p-5 transition ${
                    hasChapters
                      ? 'cursor-pointer hover:border-white/20 hover:bg-[#151820]'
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
                          <h3 className="truncate text-sm font-semibold text-zinc-100">
                            {course.title}
                          </h3>
                        </div>
                        {course.titleAr && (
                          <p
                            dir="auto"
                            className="bidi-content mt-1 text-xs text-zinc-400"
                          >
                            {course.titleAr}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                          <Clock className="h-3 w-3 text-zinc-400" />
                          {examInfo.dateLabel}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-zinc-500">
                          {examInfo.countdownText}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400">Progress</span>
                        <span className="font-mono text-zinc-300">{progressPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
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
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5 text-zinc-400">
                        <CheckCircle2 className="h-3.5 w-3.5 text-zinc-500" />
                        <span className="font-mono text-zinc-200">
                          {completed}/{total}
                        </span>
                        <span className="text-[11px]">chapters</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-zinc-400">
                        <Trophy className="h-3.5 w-3.5 text-zinc-500" />
                        <span className="font-mono text-zinc-200">
                          {avgQuiz !== null ? `${avgQuiz}%` : '--'}
                        </span>
                        <span className="text-[11px]">avg quiz</span>
                      </span>
                    </div>

                    {hasChapters ? (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium transition group-hover:translate-x-0.5"
                        style={{ color: course.accent }}
                      >
                        Study
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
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
      <section className="rounded-2xl border border-white/[0.08] bg-[#111319] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-zinc-100">Mistake Vault</h2>
                <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                  {mistakes.length} saved
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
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
                  className="rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-sky-500/50 focus:outline-none"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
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
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-zinc-200">
              {mistakes.length === 0 ? 'Mistake Vault is clean' : 'No mistakes match this filter'}
            </p>
            <p className="mt-1 max-w-md text-xs text-zinc-500">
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
                  className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          borderColor: `${course?.accent || '#38bdf8'}40`,
                          color: course?.accent || '#38bdf8',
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
                          className="inline-flex items-center gap-1 text-xs text-zinc-400 transition hover:text-sky-300"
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
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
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
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {retryCorrect ? 'Mastered · Clear' : 'Clear'}
                      </button>
                    </div>
                  </div>

                  <p dir="auto" className="bidi-content text-sm font-medium text-zinc-100">
                    {mistake.question}
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(mistake.options || []).map((option, idx) => {
                      const isSelectedRetry = retryChoice === idx;
                      const isCorrectOption = idx === mistake.correctIndex;
                      const wasOriginalWrong = !hasRetried && idx === mistake.selectedIndex;

                      let btnStyle =
                        'border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/20 hover:bg-white/[0.05]';
                      if (hasRetried) {
                        if (isCorrectOption) {
                          btnStyle = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
                        } else if (isSelectedRetry && !isCorrectOption) {
                          btnStyle = 'border-rose-500/50 bg-rose-500/10 text-rose-200';
                        } else {
                          btnStyle = 'border-white/[0.05] bg-white/[0.01] text-zinc-500';
                        }
                      } else if (wasOriginalWrong) {
                        btnStyle = 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300';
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
                            <span className="shrink-0 text-[10px] font-medium text-rose-400">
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
                          ? 'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-200'
                          : 'border-rose-500/25 bg-rose-500/[0.07] text-rose-200'
                      }`}
                    >
                      <p className="mb-1 font-semibold">
                        {retryCorrect ? 'Correct! You can clear this item from the vault.' : 'Still incorrect — review the explanation:'}
                      </p>
                      <p dir="auto" className="bidi-content text-zinc-200">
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
