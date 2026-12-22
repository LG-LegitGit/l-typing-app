import {
  BACKUP_PREFIX, PROGRESS_KEY, parseProgress, updateProgress, type Progress, type ProgressStorage,
} from "./storage.ts";

// Moving progress in and out of the browser as a file the learner keeps.

const FILE_MARK = "lamediyah-progress";
/** Far larger than any real export; stops a wrong file from freezing the page */
export const MAX_FILE_BYTES = 2_000_000;

export type ImportResult =
  | { status: "ok"; progress: Progress }
  | { status: "newer" }
  /** Not a progress file, or one that is cut short or altered */
  | { status: "unreadable" };

export function toFileText(progress: Progress, now: Date): string {
  return JSON.stringify({ file: FILE_MARK, exportedAt: now.toISOString(), progress }, null, 2);
}

/** Uses the learner's own date, not UTC */
export function exportFileName(now: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `lamediyah-progress-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

/** Read a file completely or not at all, since importing replaces what is saved */
export function readFileText(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { status: "unreadable" };
  }
  if (typeof data !== "object" || data === null) return { status: "unreadable" };
  const { file, progress } = data as Record<string, unknown>;
  if (file !== FILE_MARK || progress === undefined) return { status: "unreadable" };
  const parsed = parseProgress(JSON.stringify(progress));
  return parsed.status === "damaged" ? { status: "unreadable" } : parsed;
}

/** Returns false if nothing was changed */
export function replaceProgress(storage: ProgressStorage | null, imported: Progress): boolean {
  return updateProgress(storage, () => ({ progress: imported, result: null })).saved;
}

/** Remove all saved progress, set-aside copies included. Other saved settings stay. */
export function resetProgress(
  storage: Pick<Storage, "length" | "key" | "removeItem"> | null,
): boolean {
  if (!storage) return false;
  try {
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
    for (const key of keys) {
      if (key === PROGRESS_KEY || key?.startsWith(BACKUP_PREFIX)) storage.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** For example "3 lesson bests and 8 letters" */
export function summarize(progress: Progress): string {
  const bests = Object.keys(progress.bests).length;
  const letters = Object.keys(progress.letters).length;
  return `${count(bests, "lesson best", "lesson bests")} and ${count(letters, "letter", "letters")}`;
}

export const isEmpty = (progress: Progress) =>
  Object.keys(progress.bests).length === 0 && Object.keys(progress.letters).length === 0;
