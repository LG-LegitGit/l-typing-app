import { create } from "zustand";
import { recordRun, type Best, type RunResult } from "@/lib/progress/bests";
import { browserStorage, updateProgress } from "@/lib/progress/storage";

interface ProgressState {
  /** How the run that just finished compares with the learner's best */
  lastRun: { result: RunResult; saved: boolean } | null;
  finishRun: (key: string, run: Best) => void;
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
  clearLastRun: () => set({ lastRun: null }),
}));
