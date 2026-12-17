import { examPeriodFallbackDays } from '../data/loadData';

export const STORAGE_KEY = 'sprintdeck.state.v1';

export function getDefaultState() {
  return {
    completedChapters: {},
    quizResults: {},
    checklists: {},
    mistakes: [],
    examSettings: {
      fallbackDays: examPeriodFallbackDays,
      courseExamDates: {},
    },
    pomodoro: {
      mode: 'focus',
      focusMinutes: 25,
      breakMinutes: 5,
      secondsLeft: 25 * 60,
      isRunning: false,
      lastTickAt: null,
      sessionsCompleted: 0,
    },
  };
}

export function loadPersistedState() {
  const defaults = getDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);

    const pomodoro = {
      ...defaults.pomodoro,
      ...(parsed.pomodoro || {}),
    };

    // Reconcile elapsed time if timer was running before page reload
    if (pomodoro.isRunning && typeof pomodoro.lastTickAt === 'number') {
      const elapsedSeconds = Math.max(0, Math.floor((Date.now() - pomodoro.lastTickAt) / 1000));
      const remaining = Math.max(0, pomodoro.secondsLeft - elapsedSeconds);
      pomodoro.secondsLeft = remaining;
      pomodoro.lastTickAt = remaining > 0 ? Date.now() : null;
      if (remaining === 0) {
        pomodoro.isRunning = false;
      }
    }

    return {
      completedChapters: parsed.completedChapters || {},
      quizResults: parsed.quizResults || {},
      checklists: parsed.checklists || {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      examSettings: {
        fallbackDays:
          typeof parsed.examSettings?.fallbackDays === 'number' && parsed.examSettings.fallbackDays > 0
            ? parsed.examSettings.fallbackDays
            : defaults.examSettings.fallbackDays,
        courseExamDates: parsed.examSettings?.courseExamDates || {},
      },
      pomodoro,
    };
  } catch {
    return defaults;
  }
}

export function savePersistedState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restriction errors gracefully
  }
}

/**
 * Compute exam countdown details for a course.
 * Uses user override in examSettings first, then course.examDate from courses.json.
 * Falls back to "Date TBD" + examPeriodFallbackDays when null.
 */
export function getCourseExamInfo(course, examSettings) {
  const overrides = examSettings?.courseExamDates || {};
  const hasOverride = Object.prototype.hasOwnProperty.call(overrides, course.id);
  const effectiveDate = hasOverride ? overrides[course.id] : course.examDate;
  const fallbackDays = examSettings?.fallbackDays || examPeriodFallbackDays;

  if (!effectiveDate) {
    return {
      isTbd: true,
      dateLabel: 'Date TBD',
      daysLeft: fallbackDays,
      countdownText: `${fallbackDays}d window`,
      rawDate: '',
    };
  }

  const target = new Date(`${effectiveDate}T09:00:00`);
  if (Number.isNaN(target.getTime())) {
    return {
      isTbd: true,
      dateLabel: 'Date TBD',
      daysLeft: fallbackDays,
      countdownText: `${fallbackDays}d window`,
      rawDate: '',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDay = new Date(target);
  targetDay.setHours(0, 0, 0, 0);

  const diffDays = Math.round((targetDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = targetDay.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  let countdownText = '';
  if (diffDays > 0) {
    countdownText = `${diffDays}d left`;
  } else if (diffDays === 0) {
    countdownText = 'Today';
  } else {
    countdownText = `${Math.abs(diffDays)}d ago`;
  }

  return {
    isTbd: false,
    dateLabel: formatted,
    daysLeft: diffDays,
    countdownText,
    rawDate: effectiveDate,
  };
}
