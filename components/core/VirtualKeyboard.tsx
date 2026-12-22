"use client";

import { useTypingStore } from "@/store/useTypingStore";
import { LETTERS_TO_FINGERS, hebrewKeyMap } from "@/lib/data/keyboard-maps";
import { cn } from "@/lib/utils";
import { useEffect, useState, useMemo } from "react";

export const VirtualKeyboard = () => {
  const { targetText, userInput } = useTypingStore();
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const nextChar = targetText[userInput.length];
  
  const nextQwertyKey = useMemo(() => {
    if (!nextChar) return null;
    if (nextChar === " ") return "Space";
    const entry = Object.entries(hebrewKeyMap).find(([, heb]) => heb === nextChar);
    return entry ? entry[0].toUpperCase() : null;
  }, [nextChar]);

  // Flash the pressed key on every keystroke (including repeated letters).
  // State is set from a store subscription callback, not during the effect body.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useTypingStore.subscribe((state, prev) => {
      if (state.totalKeystrokes === prev.totalKeystrokes || !state.lastTypedChar) return;
      const typed = state.lastTypedChar;
      const qwertyKey = Object.entries(hebrewKeyMap).find(([, heb]) => heb === typed)?.[0] || typed;
      setActiveKey(qwertyKey.toLowerCase());
      clearTimeout(timer);
      timer = setTimeout(() => setActiveKey(null), 150);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const activeFinger = useMemo(() => {
    if (!nextChar) return null;
    const entry = Object.entries(LETTERS_TO_FINGERS).find(([chars]) => 
      chars.includes(nextChar)
    );
    return entry ? entry[1] : null;
  }, [nextChar]);

  return (
    <div className="flex w-full max-w-4xl items-stretch glass rounded-3xl altar-glow shadow-2xl overflow-hidden min-[860px]:h-[clamp(13rem,40dvh,22rem)]">
      
      {/* 🖐️ NEXT KEY - beside the keyboard, or on its own where that can't fit */}
      <div className="flex w-full items-center justify-center gap-5 bg-black/30 px-3 py-3 min-[860px]:w-32 min-[860px]:shrink-0 min-[860px]:flex-col min-[860px]:gap-3 min-[860px]:border-r min-[860px]:border-white/10">
        <div className="flex gap-3 items-center">
          <FingerIndicator label="L" active={activeFinger?.startsWith('left')} />
          <FingerIndicator label="R" active={activeFinger?.startsWith('right')} />
        </div>
        <div className="flex items-center justify-center gap-2 px-3 py-1.5 bg-white/5 rounded-xl border border-white/10">
          <span className={cn("font-frank font-black text-primary", nextQwertyKey === "Space" ? "text-base" : "text-2xl")}>
            {nextQwertyKey || "—"}
          </span>
          {nextQwertyKey !== "Space" && (
            <>
              <span className="text-primary/50 font-mono text-sm">→</span>
              <span className="text-2xl font-frank font-black text-white/90">{nextChar || "—"}</span>
            </>
          )}
        </div>
        <span className="text-center text-xs text-white/65">
          {activeFinger?.replaceAll('-', ' ') || "התחלה"}
        </span>
      </div>

      {/* ⌨️ MAIN KEYBOARD - rows share whatever height there is */}
      <div className="hidden min-w-0 flex-1 flex-col gap-1 bg-black/20 p-3 min-[860px]:flex" dir="ltr">
        
        {/* Row 1: Numbers */}
        <div className="flex gap-0.5 min-h-0 flex-1 [@media(max-height:620px)]:hidden">
          {['`','1','2','3','4','5','6','7','8','9','0','-','='].map(k => (
            <Key key={k} cap={k} active={activeKey === k} target={nextQwertyKey === k} size="sm" />
          ))}
          <Key cap="⌫" active={activeKey === 'backspace'} size="lg" />
        </div>

        {/* Row 2: QWERTY */}
        <div className="flex gap-0.5 min-h-0 flex-1 pl-5">
          <Key cap="Tab" size="md" />
          {['Q','W','E','R','T','Y','U','I','O','P','[',']'].map(k => (
            <Key key={k} cap={k} active={activeKey === k.toLowerCase()} target={nextQwertyKey === k} hebrew={hebrewKeyMap[k.toLowerCase()]} />
          ))}
          <Key cap={"\\"} size="md" />
        </div>

        {/* Row 3: ASDF */}
        <div className="flex gap-0.5 min-h-0 flex-1 pl-5">
          <Key cap="Caps" size="lg" />
          {['A','S','D','F','G','H','J','K','L',';',"'"].map(k => (
            <Key key={k} cap={k} active={activeKey === k.toLowerCase()} target={nextQwertyKey === k} hebrew={hebrewKeyMap[k.toLowerCase()] || (k === "'" ? "׳" : undefined)} />
          ))}
          <Key cap="Enter" active={activeKey === 'enter'} size="xlg" />
        </div>

        {/* Row 4: ZXCV */}
        <div className="flex gap-0.5 min-h-0 flex-1 pl-5">
          <Key cap="Shift" size="xlg" />
          {['Z','X','C','V','B','N','M',',','.','/'].map(k => (
            <Key key={k} cap={k} active={activeKey === k.toLowerCase()} target={nextQwertyKey === k} hebrew={hebrewKeyMap[k.toLowerCase()]} />
          ))}
          <Key cap="Shift" size="xlg" />
        </div>

        {/* Row 5: Spacebar */}
        <div className="flex gap-0.5 min-h-0 flex-1 pl-5">
          <Key cap="Ctrl" size="md" />
          <Key cap="Alt" size="md" />
          <Key cap="Space" active={activeKey === ' '} target={nextQwertyKey === 'Space'} className="max-w-none flex-1" />
          <Key cap="Alt" size="md" />
          <Key cap="Ctrl" size="md" />
        </div>
      </div>
    </div>
  );
};

// Enhanced Key with sizing system
type KeyProps = {
  cap: string;
  active?: boolean;
  target?: boolean;
  hebrew?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xlg";
};

const Key = ({ cap, active, target, hebrew, className = "", size = "md" }: KeyProps) => {
  const sizeStyles = {
    sm: "min-w-[2.25rem] max-w-[2.5rem]",
    md: "min-w-[2.75rem] max-w-[3rem]", 
    lg: "min-w-[3.25rem] w-16",
    xlg: "min-w-[4rem] w-20 lg:w-24"
  };

  return (
    <div 
      className={cn(
        `h-full ${sizeStyles[size]} flex flex-col items-center justify-center rounded-xl border-2 transition-all duration-200 select-none backdrop-blur-sm font-frank`,
        "bg-black/40 border-white/10 text-white/85",
        target && "!border-primary !bg-primary/40 !text-white z-20",
        active && "!animate-key-glow !bg-gradient-to-br !from-primary !to-accent !text-primary-foreground !border-primary !shadow-2xl !shadow-primary/50 !scale-[1.02] z-30",
        className
      )}
    >
      <span className="text-[9px] lg:text-[10px] font-mono opacity-70 uppercase leading-tight">{cap === 'Space' ? '' : cap}</span>
      {hebrew && (
        <span className="text-lg lg:text-xl font-black leading-none -mt-0.5">{hebrew}</span>
      )}
    </div>
  );
};

const FingerIndicator = ({ label, active }: { label: string; active?: boolean }) => (
  <div className={cn(
    "w-8 h-8 lg:w-7 lg:h-7 rounded-2xl flex items-center justify-center border-4 transition-all duration-500 font-mono font-bold text-sm shadow-lg",
    active 
      ? "border-primary bg-gradient-to-br from-primary/30 to-accent/20 text-primary shadow-[0_0_25px_rgba(var(--primary),0.6)] animate-pulse" 
      : "border-white/10 bg-white/5 text-white/20 hover:border-white/20"
  )}>
    {label}
  </div>
);
