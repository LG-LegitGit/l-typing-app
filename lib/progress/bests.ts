import { MIN_BEST_ACCURACY } from "./config.ts";

export interface Best {
  wpm: number;
  accuracy: number;
}

/** Best run per lesson, keyed by lessonKey() */
export type Bests = Record<string, Best>;

export type RunResult =
  | { kind: "first"; best: Best }
  | { kind: "new-best"; best: Best; previousWpm: number }
  /** Not faster than before, or not accurate enough (best may not exist yet) */
  | { kind: "no-change"; best: Best | null; accurate: boolean };

// Lessons have no IDs, so the text identifies them. If a lesson's text is ever
// corrected it starts a new best, and the old one stays in storage.
export const lessonKey = (category: string, difficulty: string, text: string) =>
  `${category}/${difficulty}/${text}`;

/** Compare a finished run with the saved best. Never mutates `bests`. */
export function recordRun(bests: Bests, key: string, run: Best): { bests: Bests; result: RunResult } {
  const current = Object.hasOwn(bests, key) ? bests[key] : null;
  const accurate = run.accuracy >= MIN_BEST_ACCURACY;
  if (!accurate || run.wpm <= 0) return { bests, result: { kind: "no-change", best: current, accurate } };

  const best: Best = { wpm: run.wpm, accuracy: run.accuracy };
  const updated = { ...bests, [key]: best };
  if (!current) return { bests: updated, result: { kind: "first", best } };
  if (run.wpm > current.wpm) {
    return { bests: updated, result: { kind: "new-best", best, previousWpm: current.wpm } };
  }
  // Same speed but more accurate: keep the better accuracy without fanfare
  if (run.wpm === current.wpm && run.accuracy > current.accuracy) {
    return { bests: updated, result: { kind: "no-change", best, accurate } };
  }
  return { bests, result: { kind: "no-change", best: current, accurate } };
}

/** The end-of-lesson line. Stays neutral when a run isn't a best. */
export function bestMessage(result: RunResult): string {
  switch (result.kind) {
    case "first":
      return `Your first best for this lesson: ${result.best.wpm} WPM`;
    case "new-best":
      return `New best: ${result.best.wpm} WPM, up from ${result.previousWpm}`;
    case "no-change": {
      const best = result.best && `Your best: ${result.best.wpm} WPM at ${result.best.accuracy}% accuracy`;
      if (result.accurate) return best ?? "No best for this lesson yet";
      const rule = `Runs count from ${MIN_BEST_ACCURACY}% accuracy`;
      return best ? `${best}. ${rule}.` : rule;
    }
  }
}
