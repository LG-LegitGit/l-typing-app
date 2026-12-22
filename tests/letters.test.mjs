import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_LETTERS, letterDetail, letterStats, letterStatus, newRun, recordAttempts, trackKey,
} from "../lib/progress/letters.ts";
import { lessonFor, suggestLetters } from "../lib/progress/suggestions.ts";

/** Type `keys` ("<" is Backspace) against `target`, one key every `gap` ms */
function play(target, keys, gap = 500) {
  let run = newRun(), typed = "", at = 1000;
  const attempts = [];
  for (const char of keys) {
    at += gap;
    if (char === "<") { typed = typed.slice(0, -1); run = { ...run, lastKeyAt: at }; continue; }
    const step = trackKey(run, { target, typedBefore: typed, correct: char === target[typed.length], at });
    run = step.run; typed += char;
    if (step.attempt) attempts.push(step.attempt);
  }
  return attempts;
}
const tries = (letter, n, ok = true, ms = 500) => Array.from({ length: n }, () => ({ letter, ok, ms }));
const after = (...groups) => groups.reduce((l, g) => recordAttempts(l, g), {})["ש"];

test("there are 22 letters and 5 final forms", () => {
  assert.equal(ALL_LETTERS.length, 27);
  assert.equal(ALL_LETTERS.slice(-5).map((l) => l.letter).join(""), "ךםןףץ");
});

test("letters are tracked, spaces and punctuation are not, and the first has no time", () => {
  assert.deepEqual(play("של ג.", "של ג."), [
    { letter: "ש", ok: true, ms: null }, { letter: "ל", ok: true, ms: 500 }, { letter: "ג", ok: true, ms: 500 },
  ]);
});

test("only the first try at a position counts, even after correcting it", () => {
  assert.deepEqual(play("שלג", "שד<לג").map((a) => [a.letter, a.ok]), [["ש", true], ["ל", false], ["ג", true]]);
});

test("skipping one letter costs that letter only, not every one after it", () => {
  assert.deepEqual(play("שדגכעי", "שגכעי").map((a) => [a.letter, a.ok]), [["ש", true], ["ד", false]]);
});

test("pauses and repeated letters count for accuracy but not speed", () => {
  assert.deepEqual(play("שד", "שד", 3001).map((a) => a.ms), [null, null]);
  assert.deepEqual(play("דשש", "דשש", 100).map((a) => a.ms), [null, 100, null]);
});

test("mastery needs 12 tries", () => {
  assert.equal(letterStatus(undefined), "not-started");
  assert.equal(letterStatus(after(tries("ש", 1))), "learning");
  assert.equal(letterStatus(after(tries("ש", 11))), "learning");
  assert.equal(letterStatus(after(tries("ש", 12))), "mastered");
});

test("mastery needs 90% accuracy, a typical time of 1 second and enough timed tries", () => {
  assert.equal(after(tries("ש", 2, false), tries("ש", 17)).mastered, false); // 89.5%
  assert.equal(letterDetail(after(tries("ש", 2, false), tries("ש", 17))), "89% · 0.5 s");
  assert.equal(after(tries("ש", 2, false), tries("ש", 18)).mastered, true); // 90%
  assert.equal(after(tries("ש", 20, true, 1000)).mastered, true);
  assert.equal(after(tries("ש", 20, true, 1001)).mastered, false);
  assert.equal(after(tries("ש", 15, true, null), tries("ש", 5)).mastered, false);
  assert.equal(after(tries("ש", 14, true, null), tries("ש", 6)).mastered, true);
});

test("old mistakes stop counting after 20 newer tries", () => {
  const record = after(tries("ש", 30, false), tries("ש", 20));
  assert.equal(record.recent.length, 20);
  assert.equal(record.tries, 50);
  assert.equal(record.mastered, true);
});

test("a mastered letter survives slips and slow days, until it drops below 80%", () => {
  assert.equal(after(tries("ש", 20), tries("ש", 4, false)).mastered, true); // 80%
  assert.equal(after(tries("ש", 20), tries("ש", 20, true, 2500)).mastered, true);
  assert.equal(after(tries("ש", 20), tries("ש", 5, false)).mastered, false); // 75%
});

test("the typical time is the median of correct tries, so one slow key doesn't matter", () => {
  const record = after(tries("ש", 5, true, 400), tries("ש", 1, true, 2900), tries("ש", 1, false, 10));
  assert.equal(letterStats(record).typicalMs, 400);
});

test("beginners are pointed to the first letters taught", () => {
  assert.deepEqual(suggestLetters({}).map((s) => s.letter), ["ש", "ד", "ג"]);
});

test("weakest letters come first, and mastered ones are left out", () => {
  const letters = recordAttempts({}, [
    ...tries("ש", 20), ...tries("ד", 5, true, 900), ...tries("ג", 5, true, 1500), ...tries("כ", 5, false),
  ]);
  assert.deepEqual(suggestLetters(letters).map((s) => s.letter), ["כ", "ג", "ד"]);
});

test("with everything mastered there is nothing to suggest", () => {
  assert.deepEqual(suggestLetters(recordAttempts({}, ALL_LETTERS.flatMap((l) => tries(l.letter, 12)))), []);
});

test("every letter has a lesson that contains it, starting with the easiest level", () => {
  for (const { letter } of ALL_LETTERS) assert.ok(lessonFor(letter)?.text.includes(letter), letter);
  assert.equal(lessonFor("ש").category + "/" + lessonFor("ש").difficulty, "letters/beginner");
});
