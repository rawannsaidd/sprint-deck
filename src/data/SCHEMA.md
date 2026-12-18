# SprintDeck Chapter JSON Schema

SprintDeck automatically discovers and loads every `.json` file placed inside `src/data/chapters/` (including nested subfolders such as `src/data/chapters/applied-stats/` or `src/data/chapters/eis/`) using Vite's `import.meta.glob('./chapters/**/*.json', { eager: true })`.

Adding a new chapter file with a valid `courseId` automatically registers it under that course in the sidebar and dashboard — no edits to `courses.json` are required. If a course's `chapters` array in `src/data/courses.json` lists chapter IDs, those IDs are ordered first, followed by any newly discovered chapters sorted by `order` (ascending) and then `id`.

### Optional Course `chapterNotes` (`src/data/courses.json`)
A course entry in `src/data/courses.json` may include an optional `chapterNotes` array to display subtle muted sidebar notes (for example, explaining skipped lecture numbers on the university platform):

```json
"chapterNotes": [
  {
    "beforeChapterId": "eis-l07-p1",
    "text": "ملاحظة: المحاضرة 6 غير مرفوعة على المنصة — الترقيم مطابق للمنصة."
  }
]
```
- `text` (`string`, required): Short muted note rendered with `dir="auto"`.
- `beforeChapterId` (`string`, optional): Chapter ID before which the note is inserted in the sidebar; if omitted or if that chapter is not present yet, the note renders at the end of the course's sidebar list.

### Optional Embedded PDF Items (`src/data/courses.json`)
For visual or diagram-heavy lectures that should be viewed directly as a PDF instead of converted JSON study tabs, you can add an inline PDF object inside a course's `chapters` array in `src/data/courses.json` (in the exact position where it should appear in the sidebar):

```json
"chapters": [
  "eis-l01",
  {
    "id": "eis-l02-pdf",
    "type": "pdf",
    "title": "Lecture 2 — Architecture Diagrams",
    "subtitle": "Visual slides (PDF)",
    "sourceRef": "Lecture 2 PDF",
    "estimatedMinutes": 20,
    "pdfUrl": "pdfs/eis/lecture-02.pdf"
  }
]
```
- `id` (`string`, required): Globally unique item ID (used for completion tracking and optional `chapterNotes[].beforeChapterId`).
- `type` (`"pdf"`, optional if `pdfUrl` is set): Marks the item to render the embedded PDF viewer instead of the 4 JSON study tabs.
- `title` (`string`, required): Primary title shown in the sidebar, header, and search.
- `pdfUrl` (`string`, required): Path relative to `public/` (e.g. `"pdfs/eis/lecture-02.pdf"` or `"/pdfs/eis/lecture-02.pdf"`, placed on disk at `public/pdfs/eis/lecture-02.pdf`), automatically resolved against Vite's configured `base` (`/sprint-deck/`).
- `subtitle`, `sourceRef`, `estimatedMinutes`: Optional metadata matching standard chapter headers.

---

## Top-Level Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Globally unique chapter identifier (e.g., `"stat-ch01"`, `"eis-ch02"`). Used as the storage key for completion, quiz scores, checklists, and Mistake Vault entries. |
| `courseId` | `string` | Yes | Must match a `course.id` from `src/data/courses.json` (e.g., `"applied-stats"`, `"eis"`, `"ebusiness"`, `"it-risk-security"`, `"govtech"`). |
| `order` | `number` | No | Numeric sort index within the course (e.g., `1`, `2`, `3`). Defaults to `999` if omitted. |
| `title` | `string` | Yes | Primary chapter title displayed in the sidebar and header. |
| `subtitle` | `string` | No | Secondary subtitle (e.g., Arabic lecture title or topic summary). Rendered with `dir="auto"`. |
| `sourceRef` | `string` | No | Reference to the source lecture/PDF (e.g., `"Lecture 1 — مقدمة عن الإحصاء"`). |
| `estimatedMinutes` | `number` | No | Estimated study duration in minutes (e.g., `25`). |
| `overview` | `OverviewObject` | Yes | High-level summary and key takeaways shown at the top of the **Notes** tab. |
| `concepts` | `ConceptItem[]` | No | Collapsible concept cards with explanation, analogy, and keywords. |
| `tables` | `TableItem[]` | No | Structured comparison or reference tables. |
| `workedExamples` | `WorkedExampleItem[]` | No | Step-by-step problem breakdowns and solutions. |
| `flashcards` | `FlashcardItem[]` | No | Active-recall flip cards for the **Flashcards** tab. |
| `quiz` | `QuizItem[]` | No | Multiple-choice questions with instant grading and explanations for the **Quiz** tab. |
| `checklist` | `ChecklistItem[]` | No | Per-section study checklist items for the **Checklist** tab. |

---

## Nested Object Definitions

### `overview` (`OverviewObject`)
```json
{
  "summary": "High-yield overview text. Supports English, Arabic, or mixed RTL/LTR.",
  "takeaways": [
    "Key point 1",
    "Key point 2"
  ]
}
```
- `summary` (`string`, required): Introductory synthesis of the chapter.
- `takeaways` (`string[]`, optional): Concise bullet points for rapid review.

### `concepts[]` (`ConceptItem`)
```json
{
  "id": "concept-descriptive-vs-inferential",
  "title": "Descriptive vs. Inferential Statistics",
  "tag": "Core Distinction",
  "explanation": "Detailed explanation...",
  "analogy": "Memorable everyday analogy...",
  "keywords": [
    {
      "term": "Population (المجتمع الإحصائي)",
      "definition": "The complete set of all individuals or items of interest."
    }
  ]
}
```
- `id` (`string`, required): Unique within the chapter.
- `title` (`string`, required): Heading shown on the collapsible card.
- `tag` (`string`, optional): Short badge label.
- `explanation` (`string`, required): Core explanation; supports multi-line `\n` paragraphs.
- `analogy` (`string`, optional): Intuitive mental model / analogy block.
- `keywords` (`Array<{ term: string, definition?: string } | string>`, optional): Key terms rendered as pill chips or term-definition rows.

### `tables[]` (`TableItem`)
```json
{
  "id": "table-measurement-scales",
  "title": "Levels of Measurement",
  "caption": "Comparison of nominal, ordinal, interval, and ratio scales.",
  "headers": ["Scale", "Order?", "True Zero?", "Example"],
  "rows": [
    ["Nominal (اسمي)", "No", "No", "Blood type, Gender"],
    ["Ordinal (ترتيبي)", "Yes", "No", "Satisfaction rating"]
  ]
}
```
- `id` (`string`, required)
- `title` (`string`, required)
- `caption` (`string`, optional)
- `headers` (`string[]`, required)
- `rows` (`string[][]`, required): Each inner array should match `headers.length`.

### `workedExamples[]` (`WorkedExampleItem`)
```json
{
  "id": "ex-sample-vs-population",
  "title": "Identifying Population, Sample, and Variable Type",
  "problem": "A university surveys 200 students out of 5,000 about their GPA...",
  "steps": [
    "Step 1: Identify the Population — all 5,000 students at the university.",
    "Step 2: Identify the Sample — the 200 surveyed students."
  ],
  "answer": "Population = 5,000 students; Sample = 200 students; Variable = Quantitative Continuous."
}
```
- `id` (`string`, required)
- `title` (`string`, required)
- `problem` (`string`, required)
- `steps` (`string[]`, required)
- `answer` (`string`, required)

### `flashcards[]` (`FlashcardItem`)
```json
{
  "id": "fc-01",
  "front": "What is a Parameter (المعلمة الإحصائية)?",
  "back": "A numerical summary measure computed from an entire population (e.g., μ or σ).",
  "hint": "P = Parameter = Population"
}
```
- `id` (`string`, required)
- `front` (`string`, required)
- `back` (`string`, required)
- `hint` (`string`, optional)

### `quiz[]` (`QuizItem`)
```json
{
  "id": "q-01",
  "question": "Which branch of statistics draws conclusions about a population from a sample?",
  "options": [
    "Descriptive Statistics",
    "Inferential Statistics",
    "Nominal Scaling",
    "Data Tabulation"
  ],
  "correctIndex": 1,
  "explanation": "Inferential statistics (الإحصاء الاستدلالي) uses sample data to estimate parameters or test hypotheses about a population."
}
```
- `id` (`string`, required): Used alongside `chapterId` to deduplicate Mistake Vault entries.
- `question` (`string`, required)
- `options` (`string[]`, required): Array of answer choices.
- `correctIndex` (`number`, required): Zero-based index of the correct option.
- `explanation` (`string`, required): Feedback shown immediately after selection and inside the Mistake Vault.

### `checklist[]` (`ChecklistItem`)
```json
{
  "id": "chk-01",
  "section": "Core Concepts",
  "label": "Distinguish between descriptive and inferential statistics"
}
```
- `id` (`string`, required)
- `section` (`string`, optional): Section group name (defaults to `"General"` if omitted).
- `label` (`string`, required): Study objective or action item.

---

## Mixed Arabic & English (`dir="auto"`) Guidelines

SprintDeck applies `dir="auto"` and `unicode-bidi: plaintext` to every study content container (`overview`, `concepts`, `tables`, `workedExamples`, `flashcards`, `quiz`, `checklist`, and `Mistake Vault`).

- Start an Arabic sentence with Arabic characters so the browser resolves paragraph direction as RTL automatically.
- Start an English sentence with English characters for LTR.
- Technical English terms or symbols embedded inside Arabic sentences (such as `SQL`, `CRM`, `Mean`, `p-value`) stay readable without manual HTML tags.
