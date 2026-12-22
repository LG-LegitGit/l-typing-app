import { exerciseTexts, type Category, type Difficulty } from "../data/exercises.ts";
import { SUGGESTED_LETTERS } from "./config.ts";
import { ALL_LETTERS, letterStats, letterStatus, type LetterInfo, type Letters } from "./letters.ts";

export interface Lesson {
  category: Category;
  difficulty: Difficulty;
  text: string;
}

export interface Suggestion extends LetterInfo {
  lesson: Lesson;
}

/** Lessons in teaching order, grouped by category and level */
const LEVELS: Lesson[][] = (Object.keys(exerciseTexts) as Category[]).flatMap((category) =>
  (Object.keys(exerciseTexts[category]) as Difficulty[]).map((difficulty) =>
    exerciseTexts[category][difficulty].map((text) => ({ category, difficulty, text })),
  ),
);

/** Where each letter first appears, so new letters come in teaching order */
const ALL_TEXT = LEVELS.flat().map((l) => l.text).join("");

// ששש gives one useful time, not three, so repeats don't add to the count
const usefulCount = (text: string, letter: string) =>
  [...text].filter((char, i, chars) => char === letter && chars[i - 1] !== letter).length;

/** The lesson with the most of this letter, from the easiest level that has it */
export function lessonFor(letter: string): Lesson | null {
  const level = LEVELS.find((lessons) => lessons.some((l) => l.text.includes(letter)));
  if (!level) return null;
  return level.reduce((best, lesson) =>
    usefulCount(lesson.text, letter) > usefulCount(best.text, letter) ? lesson : best,
  );
}

/**
 * Letters to practice next: those already being learned, least accurate then
 * slowest first, followed by new ones in teaching order.
 */
export function suggestLetters(letters: Letters): Suggestion[] {
  const learning = ALL_LETTERS.filter((l) => letterStatus(letters[l.letter]) === "learning")
    .map((info) => ({ info, stats: letterStats(letters[info.letter]) }))
    .sort(
      (a, b) =>
        a.stats.accuracy - b.stats.accuracy ||
        (b.stats.typicalMs ?? Infinity) - (a.stats.typicalMs ?? Infinity) ||
        0,
    )
    .map(({ info }) => info);
  const fresh = ALL_LETTERS.filter((l) => letterStatus(letters[l.letter]) === "not-started").sort(
    (a, b) => ALL_TEXT.indexOf(a.letter) - ALL_TEXT.indexOf(b.letter),
  );
  return [...learning, ...fresh]
    .flatMap((info) => {
      const lesson = lessonFor(info.letter);
      return lesson ? [{ ...info, lesson }] : [];
    })
    .slice(0, SUGGESTED_LETTERS);
}
