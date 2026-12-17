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
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#111319] p-10 text-center">
        <p className="text-sm font-medium text-zinc-200">No quiz questions in this chapter</p>
        <p className="mt-1 text-xs text-zinc-500">
          Add multiple-choice items to the <code className="font-mono text-zinc-300">quiz</code> array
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111319] px-5 py-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-medium text-zinc-300">
              Answered{' '}
              <span className="font-mono font-semibold text-white">
                {answeredCount}/{questions.length}
              </span>
            </span>
          </div>

          <div className="h-4 w-px bg-white/10" />

          <div className="text-xs text-zinc-300">
            Score:{' '}
            <span className="font-mono font-semibold text-emerald-300">
              {correctCount}/{questions.length} ({percentage}%)
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onResetQuiz(chapter.id)}
          disabled={answeredCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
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
              className="rounded-2xl border border-white/[0.08] bg-[#111319] p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-400">
                  Question {qIdx + 1}
                </span>

                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      isCorrect
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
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

              <p dir="auto" className="bidi-content text-sm sm:text-base font-medium text-zinc-100">
                {q.question}
              </p>

              <div className="mt-4 space-y-2">
                {(q.options || []).map((option, optIdx) => {
                  const isThisSelected = selectedIdx === optIdx;
                  const isThisCorrect = optIdx === q.correctIndex;

                  let styleClass =
                    'border-white/[0.08] bg-zinc-950/60 text-zinc-300 hover:border-white/20 hover:bg-white/[0.04]';
                  if (isAnswered) {
                    if (isThisCorrect) {
                      styleClass = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100';
                    } else if (isThisSelected && !isThisCorrect) {
                      styleClass = 'border-rose-500/50 bg-rose-500/10 text-rose-100';
                    } else {
                      styleClass = 'border-white/[0.05] bg-zinc-950/30 text-zinc-500';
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
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] font-mono text-[11px] font-semibold">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span dir="auto" className="bidi-content flex-1">
                        {option}
                      </span>
                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && q.explanation && (
                <div
                  className={`mt-4 rounded-xl border p-3.5 text-xs ${
                    isCorrect
                      ? 'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-100'
                      : 'border-amber-500/25 bg-amber-500/[0.07] text-amber-100'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Explanation</span>
                  </div>
                  <p dir="auto" className="bidi-content leading-relaxed text-zinc-200">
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
