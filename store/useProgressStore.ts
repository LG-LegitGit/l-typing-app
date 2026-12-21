import { create } from "zustand";
import { recordRun, type Best, type RunResult } from "@/lib/progress/bests";
import { recordAttempts, type LetterAttempt } from "@/lib/progress/letters";
import { browserStorage, updateProgress, type Progress } from "@/lib/progress/storage";
import { replaceProgress, resetProgress } from "@/lib/progress/transfer";

interface ProgressState {
  /** Goes up when saved progress is replaced or reset, so open views re-read it */
  revision: number;
  /** How the run that just finished compares with the learner's best */
  lastRun: { result: RunResult; saved: boolean } | null;
  finishRun: (key: string, run: Best) => void;
  saveLetters: (attempts: LetterAttempt[]) => void;
  clearLastRun: () => void;
  /** Both return false if the browser refused and nothing changed */
  importProgress: (progress: Progress) => boolean;
  reset: () => boolean;
}

export const useProgressStore = create<ProgressState>((set) => ({
  revision: 0,
  lastRun: null,
  finishRun: (key, run) => {
    const lastRun = updateProgress(browserStorage(), (progress) => {
      const { bests, result } = recordRun(progress.bests, key, run);
      return { progress: bests === progress.bests ? progress : { ...progress, bests }, result };
    });
    set({ lastRun });
  },
  saveLetters: (attempts) => {
    updateProgress(browserStorage(), (progress) => ({
      progress: { ...progress, letters: recordAttempts(progress.letters, attempts) },
      result: null,
    }));
  },
  clearLastRun: () => set({ lastRun: null }),
  importProgress: (progress) => {
    const done = replaceProgress(browserStorage(), progress);
    if (done) set((s) => ({ lastRun: null, revision: s.revision + 1 }));
    return done;
  },
  reset: () => {
    const done = resetProgress(browserStorage());
    if (done) set((s) => ({ lastRun: null, revision: s.revision + 1 }));
    return done;
  },
}));
