import { hebrewAlphabet } from "../data/alphabet.ts";
import {
  KEEP_ACCURACY, MASTER_ACCURACY, MASTER_MS, MIN_TIMED_TRIES, MIN_TRIES, PAUSE_MS, RECENT_TRIES,
} from "./config.ts";

export interface LetterInfo {
  letter: string;
  name: string;
}

export const BASE_LETTERS: LetterInfo[] = hebrewAlphabet.map(({ letter, name }) => ({ letter, name }));
export const FINAL_LETTERS: LetterInfo[] = hebrewAlphabet.flatMap(({ finalForm, name }) =>
  finalForm ? [{ letter: finalForm, name: `Final ${name}` }] : [],
);
export const ALL_LETTERS: LetterInfo[] = [...BASE_LETTERS, ...FINAL_LETTERS];
const TRACKED = new Set(ALL_LETTERS.map((l) => l.letter));

export interface Try {
  ok: boolean;
  /** Time since the previous key, or null when it says nothing about speed */
  ms: number | null;
}

export interface LetterAttempt extends Try {
  letter: string;
}

export interface LetterRecord {
  tries: number;
  mastered: boolean;
  /** Latest tries, oldest first */
  recent: Try[];
}

export type Letters = Record<string, LetterRecord>;
export type LetterStatus = "not-started" | "learning" | "mastered";

// ── Turning key presses into letter tries ──────────────────────────────

/** Where the learner is within one run of a lesson */
export interface RunTracker {
  /** Positions before this one have already been tried */
  tried: number;
  lastKeyAt: number | null;
}

export const newRun = (): RunTracker => ({ tried: 0, lastKeyAt: null });

/**
 * Work out whether a typed character is a fair try at a letter.
 * `typedBefore` is what stood in the lesson before this key.
 */
export function trackKey(
  run: RunTracker,
  key: { target: string; typedBefore: string; correct: boolean; at: number },
): { run: RunTracker; attempt: LetterAttempt | null } {
  const { target, typedBefore, correct, at } = key;
  const position = typedBefore.length;
  const letter = target[position];
  const next: RunTracker = { tried: Math.max(run.tried, position + 1), lastKeyAt: at };

  // Only the first try at each position counts; retyping would inflate it
  if (position < run.tried || !TRACKED.has(letter)) return { run: next, attempt: null };
  // After an uncorrected mistake the learner may be one letter off, which
  // says nothing about the letters that follow
  if (position > 0 && typedBefore[position - 1] !== target[position - 1]) {
    return { run: next, attempt: null };
  }

  const gap = run.lastKeyAt === null ? null : at - run.lastKeyAt;
  const repeated = target[position - 1] === letter;
  const ms = gap === null || gap < 0 || gap > PAUSE_MS || repeated ? null : gap;
  return { run: next, attempt: { letter, ok: correct, ms } };
}

// ── Mastery ────────────────────────────────────────────────────────────

export function letterStats(record: LetterRecord) {
  const correct = record.recent.filter((t) => t.ok);
  const times = correct.flatMap((t) => (t.ms === null ? [] : [t.ms])).sort((a, b) => a - b);
  const middle = times.length >> 1;
  const typicalMs =
    times.length === 0 ? null : times.length % 2 ? times[middle] : (times[middle - 1] + times[middle]) / 2;
  return {
    accuracy: record.recent.length ? (correct.length / record.recent.length) * 100 : 0,
    typicalMs,
    timedTries: times.length,
  };
}

function isMastered(record: LetterRecord): boolean {
  const { accuracy, typicalMs, timedTries } = letterStats(record);
  if (record.mastered) return accuracy >= KEEP_ACCURACY;
  return (
    record.tries >= MIN_TRIES &&
    timedTries >= MIN_TIMED_TRIES &&
    accuracy >= MASTER_ACCURACY &&
    typicalMs !== null &&
    typicalMs <= MASTER_MS
  );
}

/** Add tries, oldest first. Never mutates `letters`. */
export function recordAttempts(letters: Letters, attempts: LetterAttempt[]): Letters {
  const updated = { ...letters };
  for (const { letter, ok, ms } of attempts) {
    const before = Object.hasOwn(updated, letter)
      ? updated[letter]
      : { tries: 0, mastered: false, recent: [] };
    const record: LetterRecord = {
      ...before,
      tries: before.tries + 1,
      recent: [...before.recent, { ok, ms }].slice(-RECENT_TRIES),
    };
    updated[letter] = { ...record, mastered: isMastered(record) };
  }
  return updated;
}

export function letterStatus(record: LetterRecord | undefined): LetterStatus {
  if (!record || record.tries === 0) return "not-started";
  return record.mastered ? "mastered" : "learning";
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** One short line on where a letter stands */
export function letterDetail(record: LetterRecord | undefined): string {
  if (!record || record.tries === 0) return "No tries yet";
  if (!record.mastered && record.tries < MIN_TRIES) return `${record.tries} of ${MIN_TRIES} tries`;
  const { accuracy, typicalMs } = letterStats(record);
  const speed = typicalMs === null ? "no speed yet" : seconds(typicalMs);
  // Round down so 89.5% never reads as the 90% it has not reached
  return `${Math.floor(accuracy)}% · ${speed}`;
}
