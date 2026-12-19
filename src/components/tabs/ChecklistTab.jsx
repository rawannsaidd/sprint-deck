import React, { useMemo } from 'react';
import { Check, CheckSquare, RotateCcw } from 'lucide-react';

export default function ChecklistTab({
  chapter,
  chapterChecklist,
  onToggleItem,
  onSetAllItems,
}) {
  const items = chapter.checklist || [];

  const groupedSections = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const section = item.section || 'General';
      if (!map.has(section)) {
        map.set(section, []);
      }
      map.get(section).push(item);
    }
    return Array.from(map.entries());
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8E1EC] bg-white p-10 text-center shadow-sm dark:border-white/10 dark:bg-[#111319] dark:shadow-none">
        <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">No checklist items in this chapter</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
          Add study objectives to the <code className="font-mono text-slate-700 dark:text-zinc-300">checklist</code> array
          in the chapter JSON file.
        </p>
      </div>
    );
  }

  const checkedCount = items.filter((item) => !!chapterChecklist[item.id]).length;
  const pct = Math.round((checkedCount / items.length) * 100);

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none">
        <div className="flex-1 min-w-[200px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200">
              <CheckSquare className="h-4 w-4 text-sky-700 dark:text-sky-400" />
              Study Checklist Progress
            </span>
            <span className="font-mono text-slate-700 dark:text-zinc-300">
              {checkedCount}/{items.length} ({pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF0F7] dark:bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-400"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSetAllItems(chapter.id, items, true)}
            className="rounded-lg border border-[#D8E1EC] bg-[#EBF0F7] px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-[#DDE6F1] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
          >
            Check All
          </button>
          <button
            type="button"
            onClick={() => onSetAllItems(chapter.id, items, false)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] bg-white px-3 py-1.5 text-xs text-slate-600 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Grouped Sections */}
      <div className="space-y-4">
        {groupedSections.map(([sectionName, sectionItems]) => {
          const sectionDone = sectionItems.filter((i) => !!chapterChecklist[i.id]).length;
          return (
            <div
              key={sectionName}
              className="rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#111319] dark:shadow-none"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[#D8E1EC] pb-2.5 dark:border-white/[0.06]">
                <h3 dir="auto" className="bidi-content text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                  {sectionName}
                </h3>
                <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-500">
                  {sectionDone}/{sectionItems.length}
                </span>
              </div>

              <div className="space-y-2">
                {sectionItems.map((item) => {
                  const isChecked = !!chapterChecklist[item.id];
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
                        isChecked
                          ? 'border-emerald-600/30 bg-emerald-500/[0.07] dark:border-emerald-500/25 dark:bg-emerald-500/[0.05]'
                          : 'border-[#D8E1EC] bg-[#F4F6FA]/70 hover:border-[#C3D0E0] dark:border-white/[0.06] dark:bg-zinc-950/50 dark:hover:border-white/15'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleItem(chapter.id, item.id)}
                        className="sr-only"
                      />
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                          isChecked
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                            : 'border-[#C3D0E0] bg-white dark:border-zinc-600 dark:bg-zinc-900'
                        }`}
                      >
                        {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span
                        dir="auto"
                        className={`bidi-content flex-1 text-xs sm:text-sm transition ${
                          isChecked ? 'text-slate-500 line-through dark:text-zinc-400' : 'text-slate-800 dark:text-zinc-200'
                        }`}
                      >
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
