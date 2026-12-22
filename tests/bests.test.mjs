import { test } from "node:test";
import assert from "node:assert/strict";
import { bestMessage, lessonKey, recordRun } from "../lib/progress/bests.ts";

const key = lessonKey("verses", "beginner", "אור זרע לצדיק.");
const run = (wpm, accuracy) => ({ wpm, accuracy });

test("the first counted run becomes the best", () => {
  const { bests, result } = recordRun({}, key, run(21, 96));
  assert.deepEqual(bests, { [key]: run(21, 96) });
  assert.equal(bestMessage(result), "Your first best for this lesson: 21 WPM");
});

test("a faster run replaces the best and says what it beat", () => {
  const { bests, result } = recordRun({ [key]: run(21, 100) }, key, run(24, 92));
  assert.deepEqual(bests[key], run(24, 92));
  assert.equal(bestMessage(result), "New best: 24 WPM, up from 21");
});

test("a slower run keeps and shows the best", () => {
  const before = { [key]: run(24, 92) };
  const { bests, result } = recordRun(before, key, run(20, 100));
  assert.equal(bests, before);
  assert.equal(bestMessage(result), "Your best: 24 WPM at 92% accuracy");
});

test("90% accuracy counts and 89% does not, however fast", () => {
  assert.equal(recordRun({}, key, run(30, 90)).result.kind, "first");
  const low = recordRun({ [key]: run(24, 92) }, key, run(90, 89));
  assert.deepEqual(low.bests[key], run(24, 92));
  assert.equal(bestMessage(low.result), "Your best: 24 WPM at 92% accuracy. Runs count from 90% accuracy.");
  assert.equal(bestMessage(recordRun({}, key, run(90, 89)).result), "Runs count from 90% accuracy");
  // Accurate, but so slow it rounds to 0 WPM: don't blame the accuracy
  assert.equal(bestMessage(recordRun({}, key, run(0, 100)).result), "No best for this lesson yet");
});

test("same speed with better accuracy is kept quietly; an equal run changes nothing", () => {
  const before = { [key]: run(24, 92) };
  const better = recordRun(before, key, run(24, 98));
  assert.deepEqual(better.bests[key], run(24, 98));
  assert.equal(better.result.kind, "no-change");
  assert.equal(recordRun(before, key, run(24, 92)).bests, before);
});

test("each lesson and level has its own best, and input is not mutated", () => {
  const before = Object.freeze({ [key]: run(24, 92) });
  const other = lessonKey("verses", "advanced", "אור זרע לצדיק.");
  assert.deepEqual(recordRun(before, other, run(10, 95)).bests, { [key]: run(24, 92), [other]: run(10, 95) });
});
