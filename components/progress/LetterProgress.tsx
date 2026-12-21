"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Circle, CircleDashed, Star, type LucideIcon } from "lucide-react";
import { useTypingStore } from "@/store/useTypingStore";
import { cn } from "@/lib/utils";
import { KEEP_ACCURACY, MASTER_ACCURACY, MASTER_MS, MIN_TRIES, RECENT_TRIES } from "@/lib/progress/config";
import {
  ALL_LETTERS, BASE_LETTERS, FINAL_LETTERS, letterDetail, letterStatus,
  type LetterInfo, type LetterStatus, type Letters,
} from "@/lib/progress/letters";
import { ProgressFile } from "@/components/progress/ProgressFile";
import { useProgressStore } from "@/store/useProgressStore";
import { PROGRESS_KEY, browserStorage, emptyProgress, parseProgress } from "@/lib/progress/storage";
import { suggestLetters, type Lesson } from "@/lib/progress/suggestions";

const STATUS: Record<LetterStatus, { label: string; Icon: LucideIcon; card: string; text: string }> = {
  "not-started": {
    label: "Not started", Icon: CircleDashed,
    card: "border-dashed border-white/20 bg-transparent", text: "text-white/65",
  },
  learning: {
    label: "Learning", Icon: Circle,
    card: "border-white/30 bg-white/[0.06]", text: "text-white/90",
  },
  mastered: {
    label: "Mastered", Icon: Star,
    card: "border-amber-300 bg-gradient-to-br from-amber-300 to-amber-500", text: "text-purple-950",
  },
};

// Read saved progress without a hydration mismatch: the server renders the
// loading line, and the browser swaps in the real thing.
const BLOCKED = Symbol("blocked");
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange); // another tab saved something
  const unsubscribe = useProgressStore.subscribe((s, prev) => {
    if (s.revision !== prev.revision) onChange(); // import or reset on this page
  });
  return () => {
    window.removeEventListener("storage", onChange);
    unsubscribe();
  };
};
const readSaved = (): string | null | typeof BLOCKED => {
  try {
    const storage = browserStorage();
    return storage ? storage.getItem(PROGRESS_KEY) : BLOCKED;
  } catch {
    return BLOCKED;
  }
};

export function LetterProgress() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => undefined);
  const parsed = useMemo(() => (typeof saved === "string" ? parseProgress(saved) : null), [saved]);

  if (saved === undefined) return <p className="mt-10 text-white/70">Loading your progress…</p>;
  if (saved === BLOCKED) {
    return (
      <p className="mt-10 text-white/80">
        This browser is blocking saved data, so progress can&apos;t be kept here. Lessons still work as usual.
      </p>
    );
  }
  if (parsed?.status === "newer") {
    return (
      <p className="mt-10 text-white/80">
        Your progress was saved by a newer version of LamediYah. It is safe. Reload the page to see it.
      </p>
    );
  }

  const progress = parsed?.progress ?? emptyProgress();
  const { letters } = progress;
  const mastered = ALL_LETTERS.filter((l) => letterStatus(letters[l.letter]) === "mastered").length;

  return (
    <div className="mt-10 space-y-14">
      <NextLetters letters={letters} />

      <section aria-labelledby="letters-heading">
        <h2 id="letters-heading" className="font-frank text-3xl font-black">Your letters</h2>
        <p className="mt-2 text-white/80">
          {mastered} of {ALL_LETTERS.length} mastered
        </p>
        <LetterGrid label="The 22 letters" items={BASE_LETTERS} letters={letters} />
        <h3 className="mt-10 font-frank text-xl font-bold">Final forms</h3>
        <LetterGrid label="The 5 final forms" items={FINAL_LETTERS} letters={letters} />
      </section>

      <section aria-labelledby="mastery-heading" className="text-white/75 leading-relaxed">
        <h2 id="mastery-heading" className="font-frank text-xl font-bold text-white">How a letter is mastered</h2>
        <p className="mt-2">
          Type it at least {MIN_TRIES} times, with {MASTER_ACCURACY}% correct over your last {RECENT_TRIES} tries
          and a typical time of {MASTER_MS / 1000} second or less. Long pauses don&apos;t count against you. A
          mastered letter stays mastered unless it drops below {KEEP_ACCURACY}%.
        </p>
      </section>

      <ProgressFile progress={progress} />
    </div>
  );
}

function NextLetters({ letters }: { letters: Letters }) {
  const router = useRouter();
  const setTarget = useTypingStore((s) => s.setTarget);
  const suggestions = useMemo(() => suggestLetters(letters), [letters]);

  const practice = ({ text, category, difficulty }: Lesson) => {
    setTarget(text, category, difficulty);
    router.push("/");
  };

  return (
    <section aria-labelledby="next-heading">
      <h2 id="next-heading" className="font-frank text-3xl font-black">Practice next</h2>
      {suggestions.length === 0 ? (
        <p className="mt-2 text-white/80">You have mastered every letter. Enjoy the verses and prayers.</p>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {suggestions.map(({ letter, name, lesson }) => (
            <li key={letter}>
              <button
                type="button"
                onClick={() => practice(lesson)}
                className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/[0.04] p-4 text-left transition-colors hover:border-amber-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <span lang="he" aria-hidden="true" className="w-10 text-center font-frank text-4xl font-black text-amber-300">
                  {letter}
                </span>
                <span>
                  <span className="block font-bold">Practice {name}</span>
                  <span className="block text-sm text-white/70">{letterDetail(letters[letter])}</span>
                  <span className="block text-sm capitalize text-white/70">
                    {lesson.category} · {lesson.difficulty}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LetterGrid({ label, items, letters }: { label: string; items: LetterInfo[]; letters: Letters }) {
  return (
    <ul dir="rtl" aria-label={label} className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
      {items.map(({ letter, name }) => {
        const { label: status, Icon, card, text } = STATUS[letterStatus(letters[letter])];
        return (
          <li key={letter} className={cn("rounded-2xl border-2 px-1 py-4 text-center", card, text)}>
            <span lang="he" className="block font-frank text-4xl font-black leading-none">{letter}</span>
            <span dir="ltr" className="mt-2 block text-sm font-bold">{name}</span>
            <span dir="ltr" className="mt-1 flex items-center justify-center gap-1 whitespace-nowrap text-xs font-semibold">
              <Icon aria-hidden="true" className={cn("size-3.5", status === "Mastered" && "fill-current")} />
              {status}
            </span>
            <span dir="ltr" className="mt-1 block text-xs">{letterDetail(letters[letter])}</span>
          </li>
        );
      })}
    </ul>
  );
}
