"use client";

import { ArrowLeft } from "lucide-react";
import { useTypingStore } from "@/store/useTypingStore";

/** The one slim line above the lesson while typing */
export function FocusBar() {
  const { wpm, accuracy, userInput, targetText, showLessons } = useTypingStore();
  const progress = targetText.length ? Math.round((userInput.length / targetText.length) * 100) : 0;

  return (
    <div className="relative z-30 shrink-0 border-b border-white/10 bg-black/20">
      <div className="mx-auto flex h-12 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <button
          type="button"
          onClick={showLessons}
          title="Show the lessons (Esc)"
          className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Lessons
        </button>
        <dl className="flex items-baseline gap-4 text-sm sm:gap-8">
          <Stat label="WPM" value={wpm} />
          <Stat label="Accuracy" value={`${accuracy}%`} />
          <Stat label="Done" value={`${progress}%`} />
        </dl>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5">
        <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="flex flex-row-reverse items-baseline gap-1.5">
    <dt className="text-xs text-white/65">{label}</dt>
    <dd className="font-bold tabular-nums text-primary">{value}</dd>
  </div>
);
