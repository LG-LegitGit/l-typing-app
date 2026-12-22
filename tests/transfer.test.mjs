import { test } from "node:test";
import assert from "node:assert/strict";
import { BACKUP_PREFIX, PROGRESS_KEY, emptyProgress } from "../lib/progress/storage.ts";
import {
  exportFileName, isEmpty, readFileText, replaceProgress, resetProgress, summarize, toFileText,
} from "../lib/progress/transfer.ts";

const fakeStorage = (initial = {}) => {
  const items = new Map(Object.entries(initial));
  return {
    items,
    get length() { return items.size; },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v),
    removeItem: (k) => void items.delete(k),
  };
};
const now = new Date(2026, 11, 5, 23, 30);
const progress = {
  version: 1,
  bests: { "letters/beginner/שדג": { wpm: 16, accuracy: 100 } },
  letters: { ש: { tries: 2, mastered: false, recent: [{ ok: true, ms: 400 }, { ok: false, ms: null }] } },
  streak: { days: 3 }, // a section from a later feature
};

test("an exported file imports back exactly, unknown sections included", () => {
  assert.deepEqual(readFileText(toFileText(progress, now)), { status: "ok", progress });
});

test("the file name carries the learner's own date", () => {
  assert.equal(exportFileName(now), "lamediyah-progress-2026-12-05.json");
});

test("other files, and damaged or altered ones, are refused whole", () => {
  const file = JSON.parse(toFileText(progress, now));
  for (const text of [
    "", "hello", "null", "[]", "{}", '{"version":1,"bests":{}}', toFileText(progress, now).slice(0, -20),
    JSON.stringify({ ...file, progress: undefined }), JSON.stringify({ ...file, progress: null }),
    JSON.stringify({ ...file, progress: { ...progress, bests: { a: { wpm: "fast" } } } }),
  ]) assert.deepEqual(readFileText(text), { status: "unreadable" }, text.slice(0, 40));
});

test("a file from a newer version is recognised", () => {
  assert.deepEqual(readFileText(toFileText({ ...progress, version: 2 }, now)), { status: "newer" });
});

test("importing replaces what is saved", () => {
  const s = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ ...emptyProgress(), bests: { old: { wpm: 9, accuracy: 99 } } }) });
  assert.equal(replaceProgress(s, progress), true);
  assert.deepEqual(JSON.parse(s.getItem(PROGRESS_KEY)), progress);
});

test("importing never overwrites newer data, and reports blocked storage", () => {
  const s = fakeStorage({ [PROGRESS_KEY]: '{"version":2}' });
  assert.equal(replaceProgress(s, progress), false);
  assert.equal(s.getItem(PROGRESS_KEY), '{"version":2}');
  assert.equal(replaceProgress(null, progress), false);
});

test("reset removes progress and its backups, and nothing else", () => {
  const s = fakeStorage({
    temple_onboarded: "true", [`${BACKUP_PREFIX}1`]: "x", [PROGRESS_KEY]: "{}", [`${BACKUP_PREFIX}2`]: "y",
    mobile_notice_dismissed: "1",
  });
  assert.equal(resetProgress(s), true);
  assert.deepEqual([...s.items.keys()], ["temple_onboarded", "mobile_notice_dismissed"]);
  assert.equal(resetProgress(null), false);
});

test("summaries read naturally", () => {
  assert.equal(summarize(progress), "1 lesson best and 1 letter");
  assert.equal(summarize(emptyProgress()), "0 lesson bests and 0 letters");
  assert.equal(isEmpty(emptyProgress()), true);
  assert.equal(isEmpty(progress), false);
});
