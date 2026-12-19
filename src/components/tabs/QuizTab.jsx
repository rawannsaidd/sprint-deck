import React from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';

export default function QuizTab({
  chapter,
  quizResult,
  onSelectAnswer,
  onResetQuiz,
}) {
  const questions = chapter.quiz || [];
  const answers = quizResult?.answers || {};

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8E1EC] bg-white p-10 text-center shadow-sm dark:border-white/10 dark:bg-[#111319] dark:shadow-none">
        <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">No quiz questions in this chapter</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
          Add multiple-choice items to the <code className="font-mono text-slate-700 dark:text-zinc-300">quiz</code> array
          in the chapter JSON file.
        </p>
      </div>
    );
  }

  const answeredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const percentage =
    answeredCount > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Quiz Score Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8E1EC] bg-white px-5 py-4 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              Answered{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {answeredCount}/{questions.length}
              </span>
            </span>
          </div>

          <div className="h-4 w-px bg-[#D8E1EC] dark:bg-white/10" />

          <div className="text-xs text-slate-600 dark:text-zinc-300">
            Score:{' '}
            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
              {correctCount}/{questions.length} ({percentage}%)
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onResetQuiz(chapter.id)}
          disabled={answeredCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-[#EBF0F7] px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#DDE6F1] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Retry Quiz
        </button>
      </div>

      {/* Question Cards */}
      <div className="space-y-4">
        {questions.map((q, qIdx) => {
          const selectedIdx = answers[q.id];
          const isAnswered = typeof selectedIdx === 'number';
          const isCorrect = isAnswered && selectedIdx === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#EBF0F7] px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-white/[0.05] dark:text-zinc-400">
                  Question {qIdx + 1}
                </span>

                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      isCorrect
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        Saved to Mistake Vault
                      </>
                    )}
                  </span>
                )}
              </div>

              <p dir="auto" className="bidi-content text-sm sm:text-base font-medium text-slate-900 dark:text-zinc-100">
                {q.question}
              </p>

              <div className="mt-4 space-y-2">
                {(q.options || []).map((option, optIdx) => {
                  const isThisSelected = selectedIdx === optIdx;
                  const isThisCorrect = optIdx === q.correctIndex;

                  let styleClass =
                    'border-[#D8E1EC] bg-[#F4F6FA]/70 text-slate-700 hover:border-[#C3D0E0] hover:bg-[#EBF0F7] dark:border-white/[0.08] dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.04]';
                  if (isAnswered) {
                    if (isThisCorrect) {
                      styleClass = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100';
                    } else if (isThisSelected && !isThisCorrect) {
                      styleClass = 'border-rose-500/50 bg-rose-500/10 text-rose-900 dark:text-rose-100';
                    } else {
                      styleClass = 'border-[#D8E1EC] bg-[#F4F6FA]/40 text-slate-400 dark:border-white/[0.05] dark:bg-zinc-950/30 dark:text-zinc-500';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => onSelectAnswer(chapter, q, optIdx)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition ${styleClass}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#D8E1EC] bg-white font-mono text-[11px] font-semibold dark:border-white/10 dark:bg-white/[0.04]">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span dir="auto" className="bidi-content flex-1">
                        {option}
                      </span>
                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && q.explanation && (
                <div
                  className={`mt-4 rounded-xl border p-3.5 text-xs ${
                    isCorrect
                      ? 'border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/[0.07] dark:text-emerald-100'
                      : 'border-amber-500/30 bg-amber-500/[0.08] text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/[0.07] dark:text-amber-100'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Explanation</span>
                  </div>
                  <p dir="auto" className="bidi-content leading-relaxed text-slate-800 dark:text-zinc-200">
                    {q.explanation}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
