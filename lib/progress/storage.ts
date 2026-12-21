import type { Best, Bests } from "./bests.ts";
import type { LetterRecord, Letters } from "./letters.ts";

// Progress lives only in this browser, under one versioned key.
// Rules: never lose what is already there. Anything we can't read is copied
// aside before we write, and data from a newer version is left untouched.

export const PROGRESS_KEY = "lamediyah_progress";
export const BACKUP_PREFIX = "lamediyah_progress_backup_";
export const PROGRESS_VERSION = 1;

export interface Progress {
  version: number;
  bests: Bests;
  letters: Letters;
  /** Sections this version doesn't know are kept as they are */
  [section: string]: unknown;
}

export type ParsedProgress =
  | { status: "ok"; progress: Progress }
  /** Some entries were unreadable; `progress` holds the rest */
  | { status: "damaged"; progress: Progress }
  | { status: "newer" };

export type ProgressStorage = Pick<Storage, "getItem" | "setItem">;

export const emptyProgress = (): Progress => ({ version: PROGRESS_VERSION, bests: {}, letters: {} });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBest = (value: unknown): value is Best =>
  isRecord(value) &&
  Number.isFinite(value.wpm) && (value.wpm as number) > 0 &&
  Number.isFinite(value.accuracy) && (value.accuracy as number) >= 0 && (value.accuracy as number) <= 100;

const isLetterRecord = (value: unknown): value is LetterRecord =>
  isRecord(value) &&
  Number.isInteger(value.tries) && (value.tries as number) > 0 &&
  typeof value.mastered === "boolean" &&
  Array.isArray(value.recent) && value.recent.length > 0 &&
  value.recent.every(
    (t: unknown) => isRecord(t) && typeof t.ok === "boolean" && (t.ms === null || (Number.isFinite(t.ms) && (t.ms as number) >= 0)),
  );

/** Keep the readable entries of a saved section, noting whether any were lost */
function readSection<T>(saved: unknown, isValid: (value: unknown) => value is T) {
  if (saved === undefined) return { entries: {} as Record<string, T>, intact: true };
  if (!isRecord(saved)) return { entries: {} as Record<string, T>, intact: false };
  const all = Object.entries(saved);
  const readable = all.filter((entry): entry is [string, T] => isValid(entry[1]));
  return { entries: Object.fromEntries(readable) as Record<string, T>, intact: readable.length === all.length };
}

export function parseProgress(raw: string): ParsedProgress {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: "damaged", progress: emptyProgress() };
  }
  if (!isRecord(data) || !Number.isInteger(data.version) || (data.version as number) < 1) {
    return { status: "damaged", progress: emptyProgress() };
  }
  if ((data.version as number) > PROGRESS_VERSION) return { status: "newer" };

  const bests = readSection(data.bests, isBest);
  const letters = readSection(data.letters, isLetterRecord);
  return {
    status: bests.intact && letters.intact ? "ok" : "damaged",
    progress: { ...data, version: PROGRESS_VERSION, bests: bests.entries, letters: letters.entries },
  };
}

/** The browser's storage, or null where it is blocked (some private modes) */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Read the latest saved progress, change it and save it. Reading right before
 * writing keeps results from another open tab. `saved` is false when nothing
 * was written: storage is blocked or full, or holds data from a newer version.
 */
export function updateProgress<T>(
  storage: ProgressStorage | null,
  change: (progress: Progress) => { progress: Progress; result: T },
): { result: T; saved: boolean } {
  let progress = emptyProgress();
  let canSave = storage !== null;
  try {
    const raw = storage?.getItem(PROGRESS_KEY) ?? null;
    if (raw !== null) {
      const parsed = parseProgress(raw);
      if (parsed.status === "newer") {
        canSave = false;
      } else {
        // If this backup fails we stop here and leave the original alone
        if (parsed.status === "damaged") storage!.setItem(`${BACKUP_PREFIX}${Date.now()}`, raw);
        progress = parsed.progress;
      }
    }
  } catch {
    canSave = false;
  }

  const changed = change(progress);
  if (!canSave) return { result: changed.result, saved: false };
  if (changed.progress === progress) return { result: changed.result, saved: true };
  try {
    storage!.setItem(PROGRESS_KEY, JSON.stringify(changed.progress));
    return { result: changed.result, saved: true };
  } catch {
    return { result: changed.result, saved: false };
  }
}
