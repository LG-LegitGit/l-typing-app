import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// The store uses the app's "@/..." imports; point them at the project folder
registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier.startsWith("@/") ? new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href : specifier, context),
});
const { useTypingStore } = await import("../store/useTypingStore.ts");
const state = () => useTypingStore.getState();
const type = (keys) => [...keys].forEach((key) => state().processKey(key));

beforeEach(() => {
  state().setCategory("letters");
  state().showLessons();
});

test("the lesson list shows until the first letter is typed", () => {
  assert.equal(state().isTyping, false);
  state().processKey("Backspace");
  state().processKey("7"); // no Hebrew letter on this key
  assert.equal(state().isTyping, false);
  type("a");
  assert.equal(state().isTyping, true);
});

test("a wrong first letter starts the typing view too", () => {
  type("m");
  assert.equal(state().isTyping, true);
});

test("the typing view stays for the end screen and the next lesson", () => {
  type("asdf ghjk asdf ghjk");
  assert.equal(state().isFinished, true);
  assert.equal(state().isTyping, true);
  state().nextLesson();
  assert.equal(state().userInput, "");
  assert.equal(state().isTyping, true);
});

test("going back to the lessons keeps the learner's place", () => {
  type("asd");
  state().showLessons();
  assert.equal(state().isTyping, false);
  assert.equal(state().userInput.length, 3);
  type("f");
  assert.equal(state().isTyping, true);
  assert.equal(state().userInput.length, 4);
});
