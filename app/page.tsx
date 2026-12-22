"use client";
import { useEffect } from "react";
import { WelcomeRitual } from "@/components/core/WelcomeRitual";
import { WordDisplay } from "@/components/core/WordDisplay";
import { VirtualKeyboard } from "@/components/core/VirtualKeyboard";
import { LessonSelector } from "@/components/core/LessonSelector";
import { FocusBar } from "@/components/core/FocusBar";
import { TypingEngine } from "@/components/core/TypingEngine";
import { SoundEngine } from "@/components/core/SoundEngine";
import { ProgressRecorder } from "@/components/core/ProgressRecorder";
import { useTypingStore } from "@/store/useTypingStore";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { MobileNotice } from "@/components/site/MobileNotice";

export default function Home() {
  const { isTyping, isFinished, showLessons } = useTypingStore();

  // When typing starts, let go of any focused button so Space types a space
  useEffect(() => {
    if (isTyping && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [isTyping]);

  // Escape brings the lessons back. In full screen the browser uses the first
  // Escape itself, and an open dialog closes on its own (it cancels the event).
  useEffect(() => {
    if (!isTyping) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) showLessons();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isTyping, showLessons]);

  return (
    <main className={cn(
      "bg-zinc-800 text-white overflow-hidden flex flex-col relative font-frank selection:bg-primary/30",
      // While typing, everything fits the window exactly. The end screen may grow.
      isTyping && !isFinished ? "h-dvh" : "min-h-dvh"
    )}>
      
      {/* 🌌 SACRED GLOW */}
      <div className={cn(
        "absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(var(--primary-rgb),0.05)_0%,transparent_70%)] pointer-events-none z-0 transition-opacity duration-1000",
        isTyping ? "opacity-100" : "opacity-30"
      )} />
      
      <TypingEngine />
      <SoundEngine />
      <ProgressRecorder />
      
      {isTyping ? (
        <FocusBar />
      ) : (
        <>
          {/* 🏛️ HEADER */}
          <header className="relative z-30 mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-4 sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-xl transform -rotate-6">
                <span className="text-xl font-black text-primary-foreground leading-none">ל</span>
              </span>
              <div className="text-left">
                <h1 className="text-xl font-black tracking-tight uppercase bg-gradient-to-r from-primary via-white to-primary bg-clip-text text-transparent leading-none">
                  LamediYah
                </h1>
                <p className="mt-1 text-[9px] font-mono uppercase tracking-[0.3em] text-primary/70">Teaches Typing</p>
              </div>
            </div>
            {/* 🧭 QUIET NAV - guides, progress & about */}
            <nav aria-label="Site" className="flex items-center gap-6 text-xs font-mono uppercase tracking-[0.2em] text-white/65">
              <Link href="/guides" className="hover:text-primary transition-colors">Guides</Link>
              <Link href="/progress" className="hover:text-primary transition-colors">Progress</Link>
              <Link href="/about" className="hover:text-primary transition-colors">About</Link>
            </nav>
          </header>

          {/* 🎯 LESSON SELECTOR */}
          <section aria-label="Lessons" className="relative z-20 mx-auto w-full max-w-5xl shrink-0 px-4 pb-4">
            <LessonSelector />
          </section>
        </>
      )}

      {/* ⚡ SACRED ALTAR */}
      <section aria-label="Typing" className="relative z-20 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col px-4 py-3">
        <WordDisplay />
      </section>

      {/* ⌨️ GOLDEN COCKPIT FOUNDATION - steps aside for the end screen */}
      <footer className={cn(
        "w-full shrink-0 bg-gradient-to-t from-purple-950 via-[#0a0514] to-purple-950/60 border-t-2 border-amber-500/40 backdrop-blur-3xl z-10 relative",
        isTyping ? "py-2" : "py-6",
        isTyping && isFinished && "hidden"
      )}>
        <div className={cn("max-w-[1400px] mx-auto flex items-end justify-center gap-4", isTyping ? "px-3" : "px-4 lg:justify-between lg:px-8")}>
          
          {/* 🕯️ LEFT WING: Sacred Philosophy */}
          <div className={cn("hidden flex-col items-start gap-2 pb-6 min-w-[200px]", !isTyping && "min-[1440px]:flex")}>
            <p className="text-[9px] font-mono uppercase tracking-[0.4em] bg-gradient-to-r from-amber-400 via-white to-amber-400 bg-clip-text text-transparent font-bold">
              English Hand
            </p>
            <div className="h-px w-full bg-gradient-to-r from-amber-500/40 to-transparent" />
            <p className="text-[9px] font-mono uppercase tracking-[0.4em] text-white/30">
              Hebrew Soul
            </p>
          </div>

          {/* ⌨️ CENTER: The Keyboard */}
          <div className="flex min-w-0 flex-1 justify-center">
            <VirtualKeyboard />
          </div>

          {/* ✨ RIGHT WING: Artist Signature */}
          <div className={cn("hidden pb-4 min-w-[200px] justify-end", !isTyping && "min-[1440px]:flex")}>
            <a 
              href="https://lamediyah.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="group flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 transition-all duration-500"
            >
              <div className="text-right">
                <span className="block text-[8px] font-mono uppercase tracking-[0.3em] text-amber-500/50">
                  Crafted by
                </span>
                <span className="block text-[14px] font-frank font-black tracking-tight bg-gradient-to-r from-amber-200 to-amber-500 bg-clip-text text-transparent">
                  LamediYah
                </span>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center shadow-lg border border-amber-400/30">
                <span className="text-[14px] font-bold text-purple-950 group-hover:rotate-45 transition-transform duration-500">↗</span>
              </div>
            </a>
          </div>

        </div>
      </footer>

      <WelcomeRitual />
      <MobileNotice />
    </main>
  );
}
