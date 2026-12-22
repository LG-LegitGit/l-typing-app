import { test } from "node:test";
import assert from "node:assert/strict";
import { BACKUP_PREFIX, PROGRESS_KEY, parseProgress, updateProgress } from "../lib/progress/storage.ts";

const fakeStorage = (initial = {}, { failOn } = {}) => {
  const items = { ...initial };
  return {
    items,
    getItem: (k) => items[k] ?? null,
    setItem: (k, v) => {
      if (failOn?.(k)) throw new Error("QuotaExceededError");
      items[k] = v;
    },
  };
};
const best = { wpm: 24, accuracy: 96 };
const addBest = (p) => ({ progress: { ...p, bests: { ...p.bests, new: best } }, result: "done" });
const saved = (s) => JSON.parse(s.items[PROGRESS_KEY]);
const backups = (s) => Object.keys(s.items).filter((k) => k.startsWith(BACKUP_PREFIX));

test("starts from nothing and leaves other keys alone", () => {
  const s = fakeStorage({ temple_onboarded: "true" });
  assert.deepEqual(updateProgress(s, addBest), { result: "done", saved: true });
  assert.deepEqual(saved(s), { version: 1, bests: { new: best }, letters: {} });
  assert.equal(s.items.temple_onboarded, "true");
});

test("keeps existing bests and sections it doesn't know", () => {
  const s = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 1, bests: { old: best }, streak: { days: 3 } }) });
  updateProgress(s, addBest);
  assert.deepEqual(saved(s), { version: 1, bests: { old: best, new: best }, letters: {}, streak: { days: 3 } });
  assert.equal(backups(s).length, 0);
});

test("unreadable data is backed up word for word before starting fresh", () => {
  for (const raw of ["{not json", "null", "[]", '"text"', '{"bests":{}}', '{"version":"1"}']) {
    const s = fakeStorage({ [PROGRESS_KEY]: raw });
    assert.equal(updateProgress(s, addBest).saved, true, raw);
    assert.equal(s.items[backups(s)[0]], raw);
    assert.deepEqual(saved(s).bests, { new: best });
  }
});

test("one bad entry doesn't cost the good ones", () => {
  const raw = JSON.stringify({ version: 1, bests: { good: best, bad: { wpm: "fast" }, odd: null } });
  const s = fakeStorage({ [PROGRESS_KEY]: raw });
  updateProgress(s, addBest);
  assert.deepEqual(saved(s).bests, { good: best, new: best });
  assert.equal(s.items[backups(s)[0]], raw);
});

test("letter records survive, and only unreadable ones are dropped", () => {
  const good = { tries: 3, mastered: false, recent: [{ ok: true, ms: 400 }, { ok: false, ms: null }] };
  const raw = JSON.stringify({ version: 1, bests: { old: best }, letters: { ש: good, ד: { tries: "many" }, ג: { ...good, recent: [{ ok: 1 }] } } });
  const s = fakeStorage({ [PROGRESS_KEY]: raw });
  updateProgress(s, addBest);
  assert.deepEqual(saved(s).letters, { ש: good });
  assert.deepEqual(saved(s).bests, { old: best, new: best });
  assert.equal(s.items[backups(s)[0]], raw);
});

test("damaged data is never overwritten if the backup fails", () => {
  const s = fakeStorage({ [PROGRESS_KEY]: "{broken" }, { failOn: (k) => k.startsWith(BACKUP_PREFIX) });
  assert.equal(updateProgress(s, addBest).saved, false);
  assert.equal(s.items[PROGRESS_KEY], "{broken");
});

test("data from a newer version is left untouched", () => {
  const raw = JSON.stringify({ version: 2, bests: "new shape" });
  const s = fakeStorage({ [PROGRESS_KEY]: raw });
  assert.equal(parseProgress(raw).status, "newer");
  assert.deepEqual(updateProgress(s, addBest), { result: "done", saved: false });
  assert.deepEqual(s.items, { [PROGRESS_KEY]: raw });
});

test("blocked, unreadable or full storage still returns the result", () => {
  const throwing = { getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("SecurityError"); } };
  for (const s of [null, throwing, fakeStorage({}, { failOn: () => true })]) {
    assert.deepEqual(updateProgress(s, addBest), { result: "done", saved: false });
  }
});
