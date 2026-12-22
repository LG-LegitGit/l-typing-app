"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTypingStore } from "@/store/useTypingStore";
import { useProgressStore } from "@/store/useProgressStore";
import { bestMessage } from "@/lib/progress/bests";
import { hebrewKeyMap } from "@/lib/data/keyboard-maps";
import { ExerciseWisdom, exerciseMetadata } from "@/lib/data/wisdom"; 
import { cn } from "@/lib/utils";

export const WordDisplay = () => {
  const [isWisdomOpen, setIsWisdomOpen] = useState(false);
  const {
    targetText,
    userInput,
    isFinished,
    currentExercise,
    reset,
    nextLesson,
    isHesitating,
    accuracy,
    wpm,
    isTyping
  } = useTypingStore();
  const lastRun = useProgressStore((s) => s.lastRun);
  const runMessage = lastRun ? bestMessage(lastRun.result) : "";

  // Escape closes the meaning view. Capture runs before the page's own Escape
  // handler, which leaves cancelled events alone.
  useEffect(() => {
    if (!isWisdomOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setIsWisdomOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape, true);
    return () => window.removeEventListener("keydown", closeOnEscape, true);
  }, [isWisdomOpen]);

  // Mid-lesson the text gets all the room; the full meaning is there before and after
  const focused = isTyping && !isFinished;

  // 🧠 SAFE METADATA LOOKUP
  // We use currentExercise as a key to pull translation/wisdom
  const wisdom: ExerciseWisdom | undefined = currentExercise 
    ? exerciseMetadata[currentExercise as keyof typeof exerciseMetadata]
    : undefined;
  // 🔑 HEBREW KEY HINT MAPPER
  const getHintKey = (char: string) => {
    if (char === " " || !char) return "Space";
    const entry = Object.entries(hebrewKeyMap).find(([, heb]) => heb === char);
    return entry ? entry[0].toUpperCase() : null;
  };

  const currentChar = targetText[userInput.length];
  const hintKey = getHintKey(currentChar);

  return (
    <div className="relative mx-auto flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3">
      
      {/* 🕊️ SACRED CONTEXT - Always Visible Wisdom */}
      {wisdom && focused && (
        <p className="line-clamp-2 shrink-0 px-3 text-center text-base italic text-amber-200/90">&ldquo;{wisdom.translation}&rdquo;</p>
      )}
      {wisdom && !focused && (
        <div className="shrink-0 text-center space-y-1 max-w-3xl mx-auto bg-black/20 rounded-2xl px-6 py-3 border border-amber-500/10">
          <h3 className="text-lg lg:text-xl font-frank italic text-amber-200/90 leading-snug">
            &ldquo;{wisdom.translation}&rdquo;
          </h3>
          <p className="text-sm text-amber-400/90">
            {wisdom.wisdom}
          </p>
        </div>
      )}

      {/* Always present so screen readers announce the result when it arrives */}
      <p role="status" className="sr-only">
        {isFinished && lastRun ? `Finished at ${wpm} WPM with ${accuracy}% accuracy. ${runMessage}` : ""}
      </p>

      {/* 🏺 THE SACRED ALTAR */}
      <div className={cn(
        "relative w-full bg-white/[0.02] rounded-[2rem] border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.4)] flex flex-col items-center justify-center",
        focused && "min-h-0 flex-1 p-3",
        !focused && (isFinished ? "min-h-[440px] sm:min-h-[380px]" : "px-6 pt-8 pb-2") // room for the end screen
      )}>
        
        {/* 📜 SACRED TEXT FLOW */}
        {/* Letters are grouped per word (each word keeps its trailing space) so
            lines only wrap between words, never in the middle of one. */}
        {/* Spacing is in em, so the whole lesson scales with its font size. While
            typing, that size is worked out to fit the box within three lines. */}
        <div className={cn("flex w-full items-center justify-center", focused && "min-h-0 flex-1 [container-type:size]")}>
        <div
          className={cn(
            "text-balance text-center leading-[1.45]",
            !focused && "text-4xl lg:text-5xl",
            isFinished && "invisible"
          )}
          style={focused ? { fontSize: `clamp(1.25rem, min(100cqh / 4.8, 280cqw / ${targetText.length}), 4.5rem)` } : undefined}
          dir="rtl"
        >
          {(targetText.match(/[^ ]+ *| +/g) ?? []).map((word, wordIndex, words) => {
            const start = words.slice(0, wordIndex).join("").length;
            return (
              <span key={wordIndex} className="inline-block whitespace-nowrap">
                {word.split("").map((char, offset) => {
                  const index = start + offset;
                  let state = "neutral";
                  if (index < userInput.length) {
                    state = userInput[index] === char ? "correct" : "incorrect";
                  } else if (index === userInput.length) {
                    state = "active";
                  }

                  return (
                    <span
                      key={index}
                      className={cn(
                        "font-frank font-semibold leading-tight transition-all duration-300 relative inline-block px-[0.14em]",
                        state === "neutral" && "text-white/45",
                        state === "correct" && "text-amber-400/90 drop-shadow-[0_0_20px_rgba(251,191,36,0.5)] scale-105",
                        state === "incorrect" && "text-red-400 animate-shake scale-105 underline decoration-red-400/50 underline-offset-4",
                        state === "active" && "text-white scale-[1.15] drop-shadow-[0_0_25px_rgba(255,255,255,0.8)]"
                      )}
                    >
                      {char === " " ? "\u00A0" : char}
                      {state === "active" && (
                        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-[0.8em] h-1 bg-amber-400 rounded-full animate-pulse shadow-[0_0_15px_rgba(251,191,36,0.6)]" />
                      )}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </div>
        </div>

        {/* 🕯️ GUIDING LIGHT - after a pause. Its line is always there, so the text never moves */}
        {!isFinished && (
          <p className="mt-2 flex h-8 shrink-0 items-center gap-2 text-sm text-amber-100">
            {currentChar && isHesitating && hintKey && (
              <>
                Press
                <kbd className="rounded-lg border border-amber-500/40 bg-amber-500/20 px-2.5 py-1 font-bold text-amber-300">{hintKey}</kbd>
                {currentChar !== " " && <>for <span lang="he" className="text-2xl font-black leading-none text-white">{currentChar}</span></>}
              </>
            )}
          </p>
        )}

        {/* ✨ COMPLETION CELEBRATION */}
        {isFinished && (
          <div className="absolute inset-0 bg-gradient-to-b from-black/95 to-amber-500/5 backdrop-blur-xl flex flex-col items-center justify-center z-50 animate-in fade-in zoom-in duration-1000 rounded-[2rem] border-4 border-amber-500/20">
            <div className="animate-[spin_3s_linear_infinite] mb-3 text-4xl drop-shadow-2xl">✨</div>
            <h2 className={cn(
              "text-3xl lg:text-4xl font-frank font-black tracking-widest uppercase mb-4",
              accuracy >= 95 ? "text-amber-400 bg-gradient-to-r from-amber-400 via-white to-amber-500 bg-clip-text text-transparent drop-shadow-lg" : "text-amber-100"
            )}>
              {accuracy >= 95 ? "הושלם • Excellence" : "שוב • Practice"}
            </h2>
            <div className="py-3 px-5 sm:px-8 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 mb-3 text-center">
              <p className="text-xl sm:text-2xl lg:text-3xl font-frank font-bold text-white drop-shadow-md">
                {wpm} WPM · {accuracy.toFixed(0)}% Accuracy
              </p>
            </div>
            {lastRun && (
              <div className="mb-5 px-6 text-center">
                <p className="text-lg text-amber-100">{runMessage}</p>
                {!lastRun.saved && (
                  <p className="mt-1 text-sm text-white/70">Your progress can&apos;t be saved in this browser right now.</p>
                )}
              </div>
            )}
            {/* 95%+ moves on to the next exercise; below that, practice this one again */}
            <button
              onClick={accuracy >= 95 ? nextLesson : reset}
              className="px-12 py-4 bg-gradient-to-r from-amber-500 to-amber-600 text-purple-950 font-frank font-black text-xl rounded-3xl hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-amber-500/40 border-2 border-amber-500/50 hover:shadow-amber-500/60"
            >
              {accuracy >= 95 ? "CONTINUE • המשך" : "TRY AGAIN • שוב"}
            </button>
          </div>
        )}
      </div>

      {/* 🕯️ DEEPER WISDOM (Optional Modal Toggle) */}
      {wisdom && !focused && (
        <button
          onClick={() => setIsWisdomOpen(true)}
          className="group flex items-center shrink-0 gap-3 px-6 py-2 bg-white/[0.03] hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/30 rounded-full transition-all duration-700 backdrop-blur-sm shadow-lg hover:shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="text-amber-400 text-lg group-hover:rotate-12 group-hover:scale-110 transition-all duration-500">🕯</span>
          <span className="text-sm font-semibold text-white/70 group-hover:text-amber-300">
            Deeper Meaning
          </span>
        </button>
      )}

      {/* 📜 FULL WISDOM MODAL */}
      {/* Rendered on <body>: inside this section the keyboard footer covers it */}
      {isWisdomOpen && wisdom && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Deeper meaning" className="fixed inset-0 z-[150] flex justify-center overflow-y-auto p-4 md:p-8 font-frank text-white bg-[#0a0514]/95 backdrop-blur-2xl animate-in fade-in zoom-in duration-500">
          <div className="my-auto max-w-3xl w-full bg-white/[0.05] backdrop-blur-3xl rounded-[4rem] p-12 lg:p-16 border-4 border-amber-500/20 shadow-[0_0_120px_rgba(251,191,36,0.2)] relative overflow-hidden">
            <button
              onClick={() => setIsWisdomOpen(false)}
              aria-label="Close"
              autoFocus // keyboard users land inside the dialog
              className="absolute top-8 right-8 w-12 h-12 flex items-center justify-center rounded-3xl bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white/60 hover:text-white transition-all shadow-lg hover:scale-110"
            >
              ✕
            </button>

            <div className="text-center space-y-12">
              <div className="space-y-6">
                <h3 className="text-5xl lg:text-7xl font-frank font-black bg-gradient-to-r from-amber-400 via-white to-amber-600 bg-clip-text text-transparent drop-shadow-2xl">
                  {typeof currentExercise === 'string' ? currentExercise : wisdom?.translation}
                </h3>
                <p className="text-2xl lg:text-3xl font-light italic text-white/90 leading-relaxed max-w-2xl mx-auto">
                  &ldquo;{wisdom.translation}&rdquo;
                </p>
              </div>

              <div className="h-px w-48 mx-auto bg-gradient-to-r from-transparent via-amber-500/50 to-transparent my-8" />

              <div className="space-y-4">
                <p className="text-xl lg:text-2xl font-frank font-semibold text-amber-100 leading-relaxed">
                  {wisdom.wisdom}
                </p>
              </div>

              <button
                onClick={() => setIsWisdomOpen(false)}
                className="w-full py-6 lg:py-8 rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-purple-950 font-frank font-black text-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl shadow-amber-500/40 border-2 border-amber-500/50 hover:shadow-amber-500/60"
              >
                RETURN TO RITUAL • חזור לתפילה
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};