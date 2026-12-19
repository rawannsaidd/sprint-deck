import coursesConfig from './courses.json';

// Auto-discover all chapter JSON files under src/data/chapters/ (including subdirectories)
const chapterModules = import.meta.glob('./chapters/**/*.json', { eager: true });

const rawChapters = Object.entries(chapterModules).map(([filePath, mod]) => {
  const data = mod?.default ?? mod;
  return {
    ...data,
    _filePath: filePath,
  };
});

// Build lookup map of JSON chapters by ID
const jsonChaptersById = rawChapters.reduce((acc, chapter) => {
  if (chapter?.id) {
    acc[chapter.id] = chapter;
  }
  return acc;
}, {});

export function isPdfChapter(chapter) {
  return Boolean(chapter && (chapter.type === 'pdf' || chapter.pdfUrl));
}

export function resolvePdfUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (normalizedBase !== '/' && trimmed.startsWith(normalizedBase)) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

/**
 * Official Fall 2026 final exam schedule (single source of truth).
 * Keys must match course IDs in src/data/courses.json.
 * Dates use strict local YYYY-MM-DD strings.
 */
export const DEFAULT_EXAM_DATES = {
  govtech: '2026-12-28',
  'applied-stats': '2026-12-31',
  eis: '2027-01-04',
  'it-risk-security': '2027-01-11',
  ebusiness: '2027-01-14',
};

export const examPeriodFallbackDays =
  typeof coursesConfig.examPeriodFallbackDays === 'number' && coursesConfig.examPeriodFallbackDays > 0
    ? coursesConfig.examPeriodFallbackDays
    : 14;

// Attach chapters and inline PDF items to each course: honor explicit order in courses.json first,
// then append any newly added JSON files matching courseId sorted by order/id.
export const courses = (coursesConfig.courses || []).map((course) => {
  const explicitEntries = Array.isArray(course.chapters) ? course.chapters : [];
  const explicitChapters = [];
  const explicitSet = new Set();

  for (const entry of explicitEntries) {
    if (typeof entry === 'string') {
      const ch = jsonChaptersById[entry];
      if (ch && ch.courseId === course.id && !explicitSet.has(ch.id)) {
        explicitChapters.push(ch);
        explicitSet.add(ch.id);
      }
    } else if (entry && typeof entry === 'object' && entry.id && !explicitSet.has(entry.id)) {
      const normalizedItem = {
        ...entry,
        courseId: entry.courseId || course.id,
        type: entry.type || (entry.pdfUrl ? 'pdf' : undefined),
      };
      explicitChapters.push(normalizedItem);
      explicitSet.add(normalizedItem.id);
    }
  }

  const autoDiscoveredChapters = rawChapters
    .filter((ch) => ch?.courseId === course.id && !explicitSet.has(ch.id))
    .sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : 999;
      const orderB = typeof b.order === 'number' ? b.order : 999;
      if (orderA !== orderB) return orderA - orderB;
      return String(a.id).localeCompare(String(b.id));
    });

  return {
    ...course,
    examDate: DEFAULT_EXAM_DATES[course.id] ?? course.examDate ?? null,
    resolvedChapters: [...explicitChapters, ...autoDiscoveredChapters],
  };
});

export const coursesById = courses.reduce((acc, course) => {
  acc[course.id] = course;
  return acc;
}, {});

// Flat list of all chapters/items ordered by their parent course and chapter order
export const allChapters = courses.flatMap((course) => course.resolvedChapters);

// Unified lookup map including both JSON chapters and inline PDF items from courses.json
export const chaptersById = allChapters.reduce(
  (acc, chapter) => {
    if (chapter?.id) {
      acc[chapter.id] = chapter;
    }
    return acc;
  },
  { ...jsonChaptersById }
);
