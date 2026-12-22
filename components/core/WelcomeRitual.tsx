"use client";

import { useState, useEffect, useCallback, useSyncExternalStore, type ReactNode } from "react";
import { useTypingStore } from "@/store/useTypingStore";
import { exerciseTexts } from "@/lib/data/exercises";
import { cn } from "@/lib/utils";

const ONBOARDED_KEY = "temple_onboarded";

// Vendor-prefixed Fullscreen API (older Safari, Firefox and Edge)
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

// Read the "already onboarded" flag from localStorage without a hydration
// mismatch: the server snapshot says "onboarded" so nothing renders on the
// server, and the client re-renders with the real value.
const subscribeNoop = () => () => {};
const readOnboarded = () => {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "true";
  } catch {
    return false;
  }
};

export const WelcomeRitual = () => {
  const onboarded = useSyncExternalStore(subscribeNoop, readOnboarded, () => true);
  const [dismissed, setDismissed] = useState(false);
  const isOpen = !onboarded && !dismissed;
  const [step, setStep] = useState(1);
  const { setTarget } = useTypingStore();

  const startRitual = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDED_KEY, "true");
    } catch {
      /* storage blocked (e.g. private mode): still let the learner in */
    }
    setDismissed(true);
    setTarget(exerciseTexts.letters.beginner[0], 'letters', 'beginner');
  }, [setTarget]);

  const enterZenMode = useCallback(() => {
    const element = document.documentElement as FullscreenElement;
    const requestMethod = element.requestFullscreen ||
                          element.webkitRequestFullscreen ||
                          element.mozRequestFullScreen ||
                          element.msRequestFullscreen;

    if (requestMethod) {
      Promise.resolve(requestMethod.call(element)).catch(() => {
        console.warn("Zen mode focus preserved without fullscreen.");
      });
    }
    startRitual();
  }, [startRitual]);

  // Escape skips the welcome screen (only while it is open)
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") startRitual();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, startRitual]);

  // Hide the page's scrollbar behind the welcome, so it doesn't look like there is more below
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [isOpen]);

  // 🚪 EARLY RETURN MUST BE LAST
  if (!isOpen) return null;


  const mainButton =
    "flex-[2] rounded-[1.4em] px-[0.6em] py-[0.8em] text-[1.15em] sm:text-[1.35em] font-frank font-black leading-tight shadow-xl transition-all hover:brightness-110";

  return (
    // Every size below is in em, and this font size follows the window, so each
    // step fits on one screen. Very short windows scroll instead of shrinking further.
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to LamediYah"
      className="fixed inset-0 z-[100] flex justify-center overflow-y-auto p-2 sm:p-4 bg-purple-950/98 backdrop-blur-3xl animate-in fade-in text-[clamp(0.8rem,min(2dvh,4vw),1.25rem)] sm:text-[clamp(0.8rem,2.5dvh,1.25rem)]"
    >
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(var(--primary-rgb),0.15)_0%,transparent_70%)] pointer-events-none" />
      
      <div className="relative my-auto flex w-full max-w-[40em] flex-col gap-[1em] sm:gap-[1.4em] glass rounded-[2.5em] border-2 sm:border-4 border-primary/20 p-[1.1em] sm:p-[1.5em] text-center shadow-[0_0_120px_rgba(var(--primary-rgb),0.2)]">
        
        {/* STEP INDICATOR */}
        <div aria-hidden="true" className="flex justify-center gap-[0.5em]">
          {[1,2,3].map(s => (
            <div 
              key={s}
              className={cn(
                "size-[0.7em] rounded-full transition-colors duration-500",
                step >= s ? "bg-primary" : "bg-white/20"
              )}
            />
          ))}
        </div>

        {/* --- STEP 1: IDENTITY --- */}
        {step === 1 && (
          <div className="flex flex-col gap-[1.5em] animate-in fade-in zoom-in duration-700">
            <div className="mx-auto flex size-[5em] items-center justify-center rounded-[1.4em] bg-gradient-to-br from-primary to-accent shadow-2xl -rotate-6">
              <span className="text-[2.8em] font-frank font-black text-primary-foreground leading-none">ל</span>
            </div>
            <div>
              <h1 className="text-[3.6em] font-frank font-black text-white tracking-tighter uppercase leading-none">
                Welcome
              </h1>
              <p lang="he" className="mt-[0.2em] text-[2.6em] font-frank font-black leading-tight text-primary">
                ברוך הבא
              </p>
            </div>
            <p className="mx-auto max-w-[24em] text-balance text-[1.25em] font-frank font-bold text-white/80 leading-normal">
              Built for English speakers learning Hebrew through muscle memory.
            </p>
            <div className="flex">
              <button type="button" onClick={() => setStep(2)} className={cn(mainButton, "bg-white text-black")}>
                HOW IT WORKS
              </button>
            </div>
          </div>
        )}

        {/* --- STEP 2: THE MAGIC MAPPING --- */}
        {step === 2 && (
          <div className="flex flex-col gap-[1em] sm:gap-[1.4em] animate-in slide-in-from-right-16 duration-700">
            <h2 className="text-[2em] font-frank font-black text-white leading-tight">
              Your Keyboard → Hebrew
            </h2>
            
            <div className="flex flex-col gap-[1.1em] sm:gap-[1.4em] rounded-[2em] border border-white/10 bg-white/5 px-[1em] py-[1.2em] sm:py-[1.6em] shadow-2xl">
              <div className="flex items-start justify-center gap-[0.5em] sm:gap-[2em]">
                <div className="flex w-[6.5em] flex-col items-center gap-[0.6em]">
                  <div className="flex size-[5.5em] items-center justify-center rounded-[1.4em] border-2 border-white/30 bg-white/10 shadow-2xl">
                    <span className="text-[2.6em] font-mono leading-none">A</span>
                  </div>
                  <p className="font-bold text-white/90">Your keys</p>
                </div>
                
                <div className="flex flex-col items-center gap-[0.6em]">
                  <div className="flex h-[5.5em] items-center">
                    <span aria-hidden="true" className="text-[2.4em] font-bold leading-none text-primary">→</span>
                  </div>
                  <p className="font-bold text-primary/80">LamediYah</p>
                </div>
                
                <div className="flex w-[6.5em] flex-col items-center gap-[0.6em]">
                  <div className="flex size-[5.5em] items-center justify-center rounded-[1.4em] border-2 border-primary/60 bg-gradient-to-br from-primary/15 to-accent/15 shadow-2xl shadow-primary/40">
                    <span lang="he" className="text-[3.2em] font-frank font-black leading-none">ש</span>
                  </div>
                  <p className="font-bold text-primary">Hebrew</p>
                </div>
              </div>
              
              <div className="space-y-[0.6em]">
                <p className="mx-auto max-w-[26em] text-balance text-[1.15em] font-frank font-bold text-white/90 leading-normal">
                  <span className="text-primary">No layout changes needed.</span> Type normally on your English keyboard.
                </p>
                <p className="mx-auto max-w-[26em] text-balance text-white/75 leading-normal">
                  LamediYah transforms your keystrokes into sacred Hebrew letters.
                </p>
              </div>
            </div>

            <div className="flex items-stretch gap-[0.8em]">
              <BackButton onClick={() => setStep(1)} />
              <button type="button" onClick={() => setStep(3)} className={cn(mainButton, "bg-primary text-primary-foreground")}>
                PRINCIPLES → היסודות
              </button>
            </div>
          </div>
        )}

        {/* --- STEP 3: CORE PRINCIPLES --- */}
        {step === 3 && (
          <div className="flex flex-col gap-[1em] sm:gap-[1.4em] animate-in slide-in-from-right-16 duration-700">
            <h2 className="text-[2em] font-frank font-black text-white leading-tight">Your Ritual</h2>
            
            <div className="grid grid-cols-1 gap-[1em] sm:grid-cols-2">
              <Principle icon="👁" label="Eyes" title="Follow the Glow">
                The glowing Hebrew letter shows you exactly where to type next. Eyes lead, fingers follow.
              </Principle>
              <Principle icon="✋" label="Hands" title="Home Row Forever">
                Rest fingers on ASDF. Never look down. Muscle memory unlocks fluency.
              </Principle>
            </div>

            <div className="flex items-stretch gap-[0.8em]">
              <BackButton onClick={() => setStep(2)} />
              {/* Fullscreen + start typing */}
              <button type="button" onClick={enterZenMode} className={cn(mainButton, "bg-primary text-primary-foreground")}>
                ENTER LAMEDIYAH <span lang="he" className="inline-block">שדגכעיחל</span>
              </button>
            </div>
          </div>
        )}

        {/* 🏺 PROGRESS FOOTER */}
        <p className="flex flex-wrap items-center justify-center gap-x-[0.8em] text-[0.95em] text-white/65">
          <span>Step {step} of 3</span>
          <button type="button" onClick={startRitual} className="rounded-full px-[0.6em] py-[0.2em] font-bold text-primary hover:bg-white/10">
            Skip (Esc)
          </button>
        </p>
      </div>
    </div>
  );
};

const BackButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex-1 rounded-[1.6em] border border-white/25 px-[0.8em] font-bold text-white/80 transition-colors hover:border-white/50 hover:text-white"
  >
    ← Back
  </button>
);

type PrincipleProps = { icon: string; label: string; title: string; children: ReactNode };

const Principle = ({ icon, label, title, children }: PrincipleProps) => (
  <div className="rounded-[2em] border border-white/10 bg-white/5 p-[1.1em] sm:p-[1.4em] text-left shadow-xl">
    <div className="flex items-center gap-[0.7em]">
      <span aria-hidden="true" className="flex size-[2.4em] shrink-0 items-center justify-center rounded-[0.8em] bg-gradient-to-br from-primary to-accent">
        {icon}
      </span>
      <span className="font-bold text-primary">{label}</span>
    </div>
    <h3 className="mt-[0.6em] text-[1.4em] font-frank font-black text-white leading-tight">{title}</h3>
    <p className="mt-[0.5em] text-[1.05em] text-white/80 leading-normal">{children}</p>
  </div>
);
