import React from 'react';
import { ExternalLink } from 'lucide-react';

const FEEDBACK_FORM_URL = 'PASTE_YOUR_FORMS_GLE_URL_HERE';

export default function Footer() {
  return (
    <footer className="w-full min-w-0 border-t border-[#D8E1EC] bg-transparent dark:border-white/10">
      <div className="mx-auto flex w-full max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-5 text-center sm:flex-row sm:px-6 sm:text-left">
        <div className="min-w-0 space-y-1">
          <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-300">
            Hi, I&apos;m Rawan — if you spot any issue or have an idea, let me know.
          </p>
          <p className="text-[11px] text-slate-500 sm:text-xs dark:text-slate-500">
            © 2026 Rawan · SprintDeck
          </p>
        </div>

        <a
          href="https://forms.gle/EP2EDXFTXCQG5JdR9"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-600/30 bg-sky-500/10 px-4 py-2 text-xs font-medium text-sky-700 transition hover:border-sky-600/50 hover:bg-sky-500/15 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F6FA] sm:text-sm dark:border-sky-400/30 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:border-sky-300/60 dark:hover:bg-sky-500/20 dark:hover:text-sky-200 dark:focus-visible:ring-sky-400/50 dark:focus-visible:ring-offset-[#090a0d]"
        >
          <span>Message Rawan</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
