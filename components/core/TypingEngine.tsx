"use client";

import { useEffect, useRef } from "react";
import { useTypingStore } from "@/store/useTypingStore";
import { classifyKey } from "@/lib/typing/key-filter";

export const TypingEngine = () => {
  const { processKey, isFinished, setHesitating } = useTypingStore();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;

      // 1. Is this key meant for the lesson, or for the browser / a button / a dialog?
      const action = classifyKey(e, {
        dialogOpen: document.querySelector('[aria-modal="true"]') !== null,
        inTextField: !!target?.closest('input, textarea, select, [contenteditable="true"]'),
        onButton: !!target?.closest('button, summary, [role="button"]'),
      });
      if (action === "ignore") return;

      e.preventDefault();
      if (action === "block") return;

      // 2. If user presses a key, they aren't hesitating anymore
      if (timerRef.current) clearTimeout(timerRef.current);
      setHesitating(false);

      // 3. Process the key through our mapping (A -> ש)
      processKey(e.key);

      // 4. Start the "Teacher's Watch"
      // If they haven't finished, start a 3-second timer
      if (!isFinished) {
        timerRef.current = setTimeout(() => {
          setHesitating(true);
        }, 3000); // 3 seconds of silence triggers the "Ghost Hint"
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [processKey, isFinished, setHesitating]);

  return null; // Headless component - just logic
};
