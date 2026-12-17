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

// Build lookup map of chapters by ID
export const chaptersById = rawChapters.reduce((acc, chapter) => {
  if (chapter?.id) {
    acc[chapter.id] = chapter;
  }
  return acc;
}, {});

export const examPeriodFallbackDays =
  typeof coursesConfig.examPeriodFallbackDays === 'number' && coursesConfig.examPeriodFallbackDays > 0
    ? coursesConfig.examPeriodFallbackDays
    : 14;

// Attach chapters to each course: honor explicit order in courses.json first,
// then append any newly added JSON files matching courseId sorted by order/id.
export const courses = (coursesConfig.courses || []).map((course) => {
  const explicitIds = Array.isArray(course.chapters) ? course.chapters : [];
  const explicitChapters = explicitIds
    .map((id) => chaptersById[id])
    .filter((ch) => ch && ch.courseId === course.id);

  const explicitSet = new Set(explicitChapters.map((ch) => ch.id));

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
    resolvedChapters: [...explicitChapters, ...autoDiscoveredChapters],
  };
});

export const coursesById = courses.reduce((acc, course) => {
  acc[course.id] = course;
  return acc;
}, {});

// Flat list of all chapters ordered by their parent course and chapter order
export const allChapters = courses.flatMap((course) => course.resolvedChapters);
