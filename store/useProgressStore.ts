import { create } from "zustand";
import { recordRun, type Best, type RunResult } from "@/lib/progress/bests";
import { recordAttempts, type LetterAttempt } from "@/lib/progress/letters";
import { browserStorage, updateProgress } from "@/lib/progress/storage";

interface ProgressState {
  /** How the run that just finished compares with the learner's best */
  lastRun: { result: RunResult; saved: boolean } | null;
  finishRun: (key: string, run: Best) => void;
  saveLetters: (attempts: LetterAttempt[]) => void;
  clearLastRun: () => void;
}

export const useProgressStore = create<ProgressState>((set) => ({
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
}));
