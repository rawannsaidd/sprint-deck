import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  RotateCw,
  Shuffle,
} from 'lucide-react';

export default function FlashcardsTab({ chapter }) {
  const sourceCards = chapter.flashcards || [];

  const [deck, setDeck] = useState(sourceCards);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Reset deck whenever the user switches to a different chapter
  useEffect(() => {
    setDeck(chapter.flashcards || []);
    setIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [chapter.id, chapter.flashcards]);

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setShowHint(false);
    setIndex((prev) => (prev > 0 ? prev - 1 : deck.length - 1));
  }, [deck.length]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setShowHint(false);
    setIndex((prev) => (prev < deck.length - 1 ? prev + 1 : 0));
  }, [deck.length]);

  const toggleFlip = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped((prev) => !prev);
  }, [deck.length]);

  const handleShuffle = useCallback(() => {
    if (deck.length <= 1) return;
    const copy = [...deck];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeck(copy);
    setIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [deck]);

  const handleResetOrder = () => {
    setDeck(sourceCards);
    setIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  };

  // Keyboard navigation: Space flips, ArrowLeft/ArrowRight moves cards, S shuffles
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable;
      if (isTyping) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleShuffle();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFlip, goNext, goPrev, handleShuffle]);

  if (deck.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8E1EC] bg-white p-10 text-center shadow-sm dark:border-white/10 dark:bg-[#111319] dark:shadow-none">
        <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">No flashcards in this chapter</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
          Add entries to the <code className="font-mono text-slate-700 dark:text-zinc-300">flashcards</code> array in the
          chapter JSON file to study them here.
        </p>
      </div>
    );
  }

  const card = deck[index] || deck[0];
  const progressPct = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Controls & Deck Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-semibold text-slate-800 dark:text-zinc-200">
            Card {index + 1} of {deck.length}
          </span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#D8E1EC] dark:bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300 dark:bg-sky-400"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:shadow-none dark:hover:bg-white/[0.09]"
          >
            <Shuffle className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={handleResetOrder}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EC] bg-white px-3 py-1.5 text-xs text-slate-600 transition hover:bg-[#EBF0F7] hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div
        onClick={toggleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            toggleFlip();
          }
        }}
        aria-label={isFlipped ? 'Flashcard answer side, click to flip' : 'Flashcard question side, click to flip'}
        className="perspective-1000 cursor-pointer select-none focus:outline-none"
      >
        <div
          className={`preserve-3d relative min-h-[290px] w-full transition-transform duration-500 ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front Face */}
          <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#D8E1EC] bg-gradient-to-br from-white to-[#F4F6FA] p-6 sm:p-8 shadow-md dark:border-white/10 dark:from-[#141720] dark:to-[#0f1117] dark:shadow-xl">
            <div className="flex items-center justify-between">
              <span className="rounded-md border border-sky-600/25 bg-sky-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-sky-700 dark:border-sky-400/20 dark:text-sky-300">
                Front · Prompt
              </span>
              {card.hint && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHint((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] bg-white px-2.5 py-1 text-[11px] text-slate-600 transition hover:bg-[#EBF0F7] hover:text-amber-700 dark:border-white/10 dark:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-amber-300"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  {showHint ? 'Hide Hint' : 'Hint'}
                </button>
              )}
            </div>

            <div className="my-auto py-4">
              <p dir="auto" className="bidi-content text-base sm:text-lg font-medium text-slate-900 dark:text-zinc-100">
                {card.front}
              </p>
              {showHint && card.hint && (
                <p
                  dir="auto"
                  className="bidi-content mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/[0.07] dark:text-amber-200"
                >
                  {card.hint}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-500">
              <span>Click card or press Space to reveal answer</span>
              <RotateCw className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Back Face */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-emerald-600/30 bg-gradient-to-br from-emerald-50 to-white p-6 sm:p-8 shadow-md dark:border-emerald-500/25 dark:from-[#101c1a] dark:to-[#0f1117] dark:shadow-xl">
            <div className="flex items-center justify-between">
              <span className="rounded-md border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300">
                Back · Answer
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500">Card {index + 1}</span>
            </div>

            <div className="my-auto py-4">
              <p dir="auto" className="bidi-content text-base sm:text-lg font-medium text-emerald-950 dark:text-emerald-50">
                {card.back}
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-500">
              <span>Click card or press Space to flip back</span>
              <RotateCw className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Buttons & Shortcut Legend */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8E1EC] bg-white px-4 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:shadow-none dark:hover:bg-white/[0.09]"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={toggleFlip}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-600/30 bg-sky-500/10 px-5 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/15 dark:border-sky-400/25 dark:text-sky-300 dark:hover:bg-sky-500/20"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Flip Card
        </button>

        <button
          type="button"
          onClick={goNext}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8E1EC] bg-white px-4 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-[#EBF0F7] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:shadow-none dark:hover:bg-white/[0.09]"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <p className="text-center text-[11px] text-slate-500 dark:text-zinc-500">
        Keyboard shortcuts: <kbd className="rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300">Space</kbd> flip ·{' '}
        <kbd className="rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300">←</kbd>{' '}
        <kbd className="rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300">→</kbd> prev/next ·{' '}
        <kbd className="rounded border border-[#D8E1EC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300">S</kbd> shuffle
      </p>
    </div>
  );
}
