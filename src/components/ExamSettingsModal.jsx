import React, { useMemo, useState } from 'react';
import { Calendar, Check, RotateCcw, X } from 'lucide-react';
import { DEFAULT_EXAM_DATES, courses, examPeriodFallbackDays } from '../data/loadData';
import { resolveCourseExamDate, sanitizeExamOverrides } from '../utils/storage';

export default function ExamSettingsModal({ examSettings, onSave, onClose }) {
  const [courseDates, setCourseDates] = useState(() => {
    const initial = {};
    for (const c of courses) {
      initial[c.id] = resolveCourseExamDate(c, examSettings).date;
    }
    return initial;
  });
  const [resetNotice, setResetNotice] = useState(false);

  const savedOverrides = useMemo(
    () => sanitizeExamOverrides(examSettings?.courseExamDates),
    [examSettings]
  );

  const hasSavedOverrides = Object.keys(savedOverrides).length > 0;
  const hasDraftDiffFromDefault = courses.some((c) => {
    const official = DEFAULT_EXAM_DATES[c.id] || '';
    return (courseDates[c.id] || '') !== official;
  });
  const canResetToDefault = hasSavedOverrides || hasDraftDiffFromDefault;

  const fallbackDays =
    typeof examSettings?.fallbackDays === 'number' && examSettings.fallbackDays > 0
      ? examSettings.fallbackDays
      : examPeriodFallbackDays;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedOverrides = sanitizeExamOverrides(courseDates);
    onSave({
      fallbackDays,
      courseExamDates: cleanedOverrides,
    });
    onClose();
  };

  const handleResetDefaults = () => {
    const reset = {};
    for (const c of courses) {
      reset[c.id] = DEFAULT_EXAM_DATES[c.id] || '';
    }
    setCourseDates(reset);
    setResetNotice(true);
    onSave({
      fallbackDays: examPeriodFallbackDays,
      courseExamDates: {},
    });
  };

  const handleDateChange = (courseId, value) => {
    setResetNotice(false);
    setCourseDates((prev) => ({ ...prev, [courseId]: value }));
  };

  const handleResetSingleCourse = (courseId) => {
    setResetNotice(false);
    setCourseDates((prev) => ({
      ...prev,
      [courseId]: DEFAULT_EXAM_DATES[courseId] || '',
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4 dark:bg-black/70">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white shadow-2xl dark:border-white/10 dark:bg-[#12141a]">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D8E1EC] px-4 py-3.5 sm:px-5 sm:py-4 dark:border-white/[0.08]">
          <div className="flex min-w-0 items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
            <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">Exam Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1 text-slate-500 hover:bg-[#EBF0F7] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:gap-5 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              Official Fall 2026 final exam dates are loaded by default. Custom edits are saved
              locally on your device without modifying the official schedule.
            </p>
            {resetNotice && (
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                <Check className="h-3.5 w-3.5 shrink-0" />
                Official schedule restored.
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className="text-xs font-medium text-slate-800 dark:text-zinc-300">Per-Course Exam Dates</span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500">
                {hasSavedOverrides
                  ? `${Object.keys(savedOverrides).length} custom override${Object.keys(savedOverrides).length > 1 ? 's' : ''}`
                  : 'Using official schedule'}
              </span>
            </div>

            <div className="space-y-2">
              {courses.map((course) => {
                const officialDate = DEFAULT_EXAM_DATES[course.id] || '';
                const currentValue = courseDates[course.id] || '';
                const isModified = currentValue !== '' && currentValue !== officialDate;
                const isCleared = currentValue === '' && officialDate !== '';

                return (
                  <div
                    key={course.id}
                    className="flex flex-col gap-2 rounded-xl border border-[#D8E1EC] bg-[#F4F6FA] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:border-white/[0.06] dark:bg-zinc-900/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: course.accent }}
                      />
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-zinc-200">
                        {course.title}
                      </span>
                      {isModified && (
                        <span className="shrink-0 rounded border border-sky-600/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:border-sky-500/30 dark:text-sky-300">
                          Custom
                        </span>
                      )}
                    </div>

                    <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:shrink-0">
                      <input
                        type="date"
                        value={currentValue}
                        onChange={(e) => handleDateChange(course.id, e.target.value)}
                        aria-label={`Exam date for ${course.title}`}
                        className="min-w-0 flex-1 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600/60 focus:outline-none sm:flex-initial sm:py-1 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200 dark:focus:border-sky-500/50"
                      />
                      {(isModified || isCleared) && (
                        <button
                          type="button"
                          onClick={() => handleResetSingleCourse(course.id)}
                          className="shrink-0 rounded-lg p-1.5 text-sky-700 transition hover:bg-sky-500/10 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
                          title={`Restore official date (${officialDate})`}
                          aria-label={`Restore official date for ${course.title}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#D8E1EC] pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={!canResetToDefault}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-600/30 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-700 transition hover:border-sky-600/50 hover:bg-sky-500/15 hover:text-sky-800 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-sky-600/30 disabled:hover:bg-sky-500/10 disabled:hover:text-sky-700 sm:w-auto sm:py-1.5 dark:border-sky-500/30 dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-sky-500/20 dark:hover:text-sky-200 dark:disabled:hover:border-sky-500/30 dark:disabled:hover:bg-sky-500/10 dark:disabled:hover:text-sky-300"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Reset to Official Schedule</span>
            </button>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-2 text-xs text-slate-600 transition hover:text-slate-900 sm:py-1.5 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 sm:py-1.5 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400"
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
