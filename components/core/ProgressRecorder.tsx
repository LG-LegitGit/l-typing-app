"use client";

import { useEffect } from "react";
import { useTypingStore } from "@/store/useTypingStore";
import { useProgressStore } from "@/store/useProgressStore";
import { lessonKey } from "@/lib/progress/bests";

/** Saves each finished run in this browser. Nothing is sent anywhere. */
export const ProgressRecorder = () => {
  useEffect(
    () =>
      useTypingStore.subscribe((state, prev) => {
        if (state.isFinished === prev.isFinished) return;
        const { finishRun, clearLastRun } = useProgressStore.getState();
        if (!state.isFinished) return clearLastRun();
        finishRun(lessonKey(state.category, state.difficulty, state.targetText), {
          wpm: state.wpm,
          accuracy: state.accuracy,
        });
      }),
    [],
  );

  return null; // Headless
};
