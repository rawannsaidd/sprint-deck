import React, { useState } from 'react';
import { Calendar, RotateCcw, X } from 'lucide-react';
import { courses, examPeriodFallbackDays } from '../data/loadData';

export default function ExamSettingsModal({ examSettings, onSave, onClose }) {
  const [fallbackDays, setFallbackDays] = useState(
    String(examSettings?.fallbackDays || examPeriodFallbackDays)
  );
  const [courseDates, setCourseDates] = useState(() => {
    const initial = {};
    for (const c of courses) {
      const overrides = examSettings?.courseExamDates || {};
      const hasOverride = Object.prototype.hasOwnProperty.call(overrides, c.id);
      initial[c.id] = (hasOverride ? overrides[c.id] : c.examDate) || '';
    }
    return initial;
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedDays = Math.max(1, Math.min(365, parseInt(fallbackDays, 10) || examPeriodFallbackDays));
    const cleanedDates = {};
    for (const c of courses) {
      cleanedDates[c.id] = courseDates[c.id] ? courseDates[c.id] : null;
    }
    onSave({
      fallbackDays: parsedDays,
      courseExamDates: cleanedDates,
    });
    onClose();
  };

  const handleResetDefaults = () => {
    setFallbackDays(String(examPeriodFallbackDays));
    const reset = {};
    for (const c of courses) {
      reset[c.id] = c.examDate || '';
    }
    setCourseDates(reset);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#12141a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Exam & Sprint Countdown Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Fallback Sprint Window (days)
            </label>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Used for courses marked &ldquo;Date TBD&rdquo; (default from courses.json:{' '}
              {examPeriodFallbackDays} days).
            </p>
            <input
              type="number"
              min="1"
              max="365"
              value={fallbackDays}
              onChange={(e) => setFallbackDays(e.target.value)}
              className="mt-2 w-32 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-100 focus:border-sky-500/50 focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">Per-Course Exam Dates</span>
              <span className="text-[11px] text-zinc-500">Leave blank for Date TBD</span>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-900/60 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: course.accent }}
                    />
                    <span className="truncate text-xs font-medium text-zinc-200">{course.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={courseDates[course.id] || ''}
                      onChange={(e) =>
                        setCourseDates((prev) => ({ ...prev, [course.id]: e.target.value }))
                      }
                      className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-200 focus:border-sky-500/50 focus:outline-none"
                    />
                    {courseDates[course.id] && (
                      <button
                        type="button"
                        onClick={() => setCourseDates((prev) => ({ ...prev, [course.id]: '' }))}
                        className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"
                        title="Clear date (set TBD)"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.06]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-sky-400"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
