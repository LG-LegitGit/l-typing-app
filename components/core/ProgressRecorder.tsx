"use client";

import { useEffect } from "react";
import { useTypingStore } from "@/store/useTypingStore";
import { useProgressStore } from "@/store/useProgressStore";
import { lessonKey } from "@/lib/progress/bests";
import { newRun, trackKey, type LetterAttempt } from "@/lib/progress/letters";

/** Saves finished runs and letter tries in this browser. Nothing is sent anywhere. */
export const ProgressRecorder = () => {
  useEffect(() => {
    let run = newRun();
    let attempts: LetterAttempt[] = [];

    // Letters are saved in batches: when a lesson ends or is left part-way
    const saveLetters = () => {
      if (attempts.length === 0) return;
      useProgressStore.getState().saveLetters(attempts);
      attempts = [];
    };

    const unsubscribe = useTypingStore.subscribe((state, prev) => {
      const restarted = state.targetText !== prev.targetText || (prev.startTime !== null && state.startTime === null);
      if (restarted) {
        saveLetters();
        run = newRun();
      } else if (state.userInput.length > prev.userInput.length) {
        const step = trackKey(run, {
          target: state.targetText,
          typedBefore: prev.userInput,
          correct: state.lastStrokeCorrect === true,
          at: Date.now(),
        });
        run = step.run;
        if (step.attempt) attempts.push(step.attempt);
      } else if (state.userInput.length < prev.userInput.length) {
        run = { ...run, lastKeyAt: Date.now() };
      }

      if (state.isFinished === prev.isFinished) return;
      const { finishRun, clearLastRun } = useProgressStore.getState();
      if (!state.isFinished) return clearLastRun();
      saveLetters();
      finishRun(lessonKey(state.category, state.difficulty, state.targetText), {
        wpm: state.wpm,
        accuracy: state.accuracy,
      });
    });

    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") saveLetters();
    };
    document.addEventListener("visibilitychange", saveWhenHidden);
    window.addEventListener("pagehide", saveLetters);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", saveWhenHidden);
      window.removeEventListener("pagehide", saveLetters);
      saveLetters();
    };
  }, []);

  return null; // Headless
};
