import React, { useState } from 'react';
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Sparkles,
  Table2,
  Tag,
} from 'lucide-react';

export default function NotesTab({ chapter }) {
  const concepts = chapter.concepts || [];
  const tables = chapter.tables || [];
  const workedExamples = chapter.workedExamples || [];

  // Open the first concept card by default for immediate readability
  const [expandedConcepts, setExpandedConcepts] = useState(() => {
    const initial = {};
    if (concepts.length > 0 && concepts[0]?.id) {
      initial[concepts[0].id] = true;
    }
    return initial;
  });

  const [hiddenSolutions, setHiddenSolutions] = useState({});

  const allExpanded =
    concepts.length > 0 && concepts.every((c) => Boolean(expandedConcepts[c.id]));

  const toggleConcept = (id) => {
    setExpandedConcepts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAllConcepts = () => {
    if (allExpanded) {
      setExpandedConcepts({});
    } else {
      const next = {};
      for (const c of concepts) {
        next[c.id] = true;
      }
      setExpandedConcepts(next);
    }
  };

  const toggleExampleSolution = (id) => {
    setHiddenSolutions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="space-y-8">
      {/* Overview Block */}
      {chapter.overview && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#111319] p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <BookMarked className="h-4 w-4" />
            <span>Chapter Overview</span>
          </div>

          {chapter.overview.summary && (
            <p dir="auto" className="bidi-content text-sm leading-relaxed text-zinc-200">
              {chapter.overview.summary}
            </p>
          )}

          {Array.isArray(chapter.overview.takeaways) && chapter.overview.takeaways.length > 0 && (
            <div className="mt-4 rounded-xl border border-white/[0.06] bg-zinc-950/60 p-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Key Takeaways
              </p>
              <ul className="space-y-2">
                {chapter.overview.takeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-300">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                    <span dir="auto" className="bidi-content flex-1">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Collapsible Concept Cards */}
      {concepts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-100">
              Core Concepts <span className="ml-1 font-mono text-xs text-zinc-500">({concepts.length})</span>
            </h3>
            <button
              type="button"
              onClick={toggleAllConcepts}
              className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          </div>

          <div className="space-y-3">
            {concepts.map((concept) => {
              const isOpen = !!expandedConcepts[concept.id];
              const paragraphs = String(concept.explanation || '').split('\n').filter(Boolean);

              return (
                <div
                  key={concept.id}
                  className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111319] transition"
                >
                  <button
                    type="button"
                    onClick={() => toggleConcept(concept.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-white/[0.03]"
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-sky-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                      )}
                      <span dir="auto" className="bidi-content text-sm font-semibold text-zinc-100">
                        {concept.title}
                      </span>
                      {concept.tag && (
                        <span className="rounded-md border border-sky-400/20 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                          {concept.tag}
                        </span>
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="space-y-4 border-t border-white/[0.06] px-5 py-4">
                      {/* Explanation */}
                      <div className="space-y-2">
                        {paragraphs.map((para, i) => (
                          <p
                            key={i}
                            dir="auto"
                            className="bidi-content text-sm leading-relaxed text-zinc-300"
                          >
                            {para}
                          </p>
                        ))}
                      </div>

                      {/* Analogy Callout */}
                      {concept.analogy && (
                        <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
                          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                            <Lightbulb className="h-3.5 w-3.5" />
                            <span>Analogy</span>
                          </div>
                          <p dir="auto" className="bidi-content text-xs sm:text-sm text-amber-100/90">
                            {concept.analogy}
                          </p>
                        </div>
                      )}

                      {/* Keywords */}
                      {Array.isArray(concept.keywords) && concept.keywords.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                            <Tag className="h-3.5 w-3.5" />
                            <span>Keywords</span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {concept.keywords.map((kw, idx) => {
                              const term = typeof kw === 'string' ? kw : kw.term;
                              const def = typeof kw === 'string' ? null : kw.definition;
                              return (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-white/[0.06] bg-zinc-950/70 px-3.5 py-2.5"
                                >
                                  <p dir="auto" className="bidi-content text-xs font-semibold text-sky-300">
                                    {term}
                                  </p>
                                  {def && (
                                    <p dir="auto" className="bidi-content mt-1 text-xs text-zinc-400">
                                      {def}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Comparison & Reference Tables */}
      {tables.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Table2 className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Reference Tables</h3>
          </div>

          {tables.map((table) => (
            <div
              key={table.id}
              className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111319]"
            >
              <div className="border-b border-white/[0.06] px-5 py-3.5">
                <h4 dir="auto" className="bidi-content text-sm font-semibold text-zinc-100">
                  {table.title}
                </h4>
                {table.caption && (
                  <p dir="auto" className="bidi-content mt-0.5 text-xs text-zinc-400">
                    {table.caption}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-white/[0.03]">
                      {(table.headers || []).map((header, idx) => (
                        <th
                          key={idx}
                          dir="auto"
                          className="bidi-content px-4 py-3 font-semibold text-zinc-200 whitespace-nowrap"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {(table.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className="transition hover:bg-white/[0.02]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            dir="auto"
                            className={`bidi-content px-4 py-3 text-zinc-300 ${
                              cIdx === 0 ? 'font-medium text-zinc-100' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Worked Examples */}
      {workedExamples.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Worked Examples</h3>
          </div>

          {workedExamples.map((ex, idx) => {
            const isHidden = !!hiddenSolutions[ex.id];
            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-white/[0.08] bg-[#111319] p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                      Example {idx + 1}
                    </span>
                    <h4 dir="auto" className="bidi-content text-sm font-semibold text-zinc-100">
                      {ex.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExampleSolution(ex.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:bg-white/[0.08]"
                  >
                    {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{isHidden ? 'Show Solution' : 'Hide Solution'}</span>
                  </button>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-zinc-950/70 p-4">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Problem
                  </p>
                  <p dir="auto" className="bidi-content text-sm text-zinc-200">
                    {ex.problem}
                  </p>
                </div>

                {!isHidden && (
                  <div className="mt-4 space-y-3">
                    {Array.isArray(ex.steps) && ex.steps.length > 0 && (
                      <ol className="space-y-2">
                        {ex.steps.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-3 text-xs sm:text-sm text-zinc-300">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] font-mono text-[10px] font-semibold text-zinc-300">
                              {sIdx + 1}
                            </span>
                            <span dir="auto" className="bidi-content flex-1">
                              {step}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {ex.answer && (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3">
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                          Final Answer
                        </p>
                        <p dir="auto" className="bidi-content text-xs sm:text-sm font-medium text-emerald-100">
                          {ex.answer}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
