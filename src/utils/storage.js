import { DEFAULT_EXAM_DATES, examPeriodFallbackDays } from '../data/loadData';

export const STORAGE_KEY = 'sprintdeck.state.v1';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parse a strict YYYY-MM-DD string as local midnight (avoids UTC off-by-one shifts).
 * Returns null for empty, null, 'TBD', malformed, or calendar-invalid values.
 */
export function parseLocalDate(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Keep only valid personal overrides that differ from DEFAULT_EXAM_DATES.
 * Drops legacy placeholders such as '', null, undefined, 'TBD', or invalid strings.
 */
export function sanitizeExamOverrides(rawOverrides) {
  if (!rawOverrides || typeof rawOverrides !== 'object' || Array.isArray(rawOverrides)) {
    return {};
  }

  const cleaned = {};
  for (const [courseId, rawValue] of Object.entries(rawOverrides)) {
    if (typeof rawValue !== 'string') continue;
    const trimmed = rawValue.trim();
    if (!parseLocalDate(trimmed)) continue;

    const officialDefault = DEFAULT_EXAM_DATES[courseId];
    if (officialDefault && trimmed === officialDefault) continue;

    cleaned[courseId] = trimmed;
  }
  return cleaned;
}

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
        courseExamDates: sanitizeExamOverrides(parsed.examSettings?.courseExamDates),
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
 * Resolve the effective YYYY-MM-DD exam date for a course.
 * Valid personal override takes priority; empty / null / 'TBD' / invalid values
 * fall back cleanly to DEFAULT_EXAM_DATES (then course.examDate if present).
 */
export function resolveCourseExamDate(course, examSettings) {
  const overrides = sanitizeExamOverrides(examSettings?.courseExamDates);
  const officialDefault = DEFAULT_EXAM_DATES[course.id] || (parseLocalDate(course.examDate) ? course.examDate.trim() : '');

  if (Object.prototype.hasOwnProperty.call(overrides, course.id)) {
    return {
      date: overrides[course.id],
      defaultDate: officialDefault,
      isCustom: true,
    };
  }

  return {
    date: officialDefault || '',
    defaultDate: officialDefault || '',
    isCustom: false,
  };
}

/**
 * Compute exam countdown details for a course using local midnight dates.
 */
export function getCourseExamInfo(course, examSettings) {
  const { date: effectiveDate, defaultDate, isCustom } = resolveCourseExamDate(course, examSettings);
  const targetDay = parseLocalDate(effectiveDate);

  if (!targetDay) {
    return {
      isTbd: true,
      isCustom: false,
      dateLabel: 'Unscheduled',
      fullDateLabel: 'No date set',
      daysLeft: null,
      countdownText: 'Not set',
      rawDate: '',
      defaultDate: defaultDate || '',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round((targetDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = targetDay.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const fullFormatted = targetDay.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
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
    isCustom,
    dateLabel: formatted,
    fullDateLabel: fullFormatted,
    daysLeft: diffDays,
    countdownText,
    rawDate: effectiveDate,
    defaultDate: defaultDate || '',
  };
}
