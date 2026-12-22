import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyKey } from "../lib/typing/key-filter.ts";

const press = (key, extra = {}) => ({
  key, ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...extra,
});
const lesson = { dialogOpen: false, inTextField: false, onButton: false };

test("letters, punctuation, Space and Backspace are typed", () => {
  for (const key of ["a", ";", ",", ".", "/", " ", "Backspace"]) {
    assert.equal(classifyKey(press(key), lesson), "type", key);
  }
});

test("shortcuts are left to the browser", () => {
  for (const mod of ["ctrlKey", "metaKey", "altKey"]) {
    assert.equal(classifyKey(press("c", { [mod]: true }), lesson), "ignore", mod);
  }
});

test("a held key counts once, and held Space still cannot scroll the page", () => {
  assert.equal(classifyKey(press("a", { repeat: true }), lesson), "block");
  assert.equal(classifyKey(press(" ", { repeat: true }), lesson), "block");
});

test("held Backspace keeps deleting", () => {
  assert.equal(classifyKey(press("Backspace", { repeat: true }), lesson), "type");
});

test("named keys such as Tab, Enter and Escape are ignored", () => {
  for (const key of ["Tab", "Enter", "Escape", "Shift", "ArrowDown"]) {
    assert.equal(classifyKey(press(key), lesson), "ignore", key);
  }
});

test("nothing reaches the lesson behind a dialog or from a text field", () => {
  for (const key of ["a", " ", "Backspace"]) {
    assert.equal(classifyKey(press(key), { ...lesson, dialogOpen: true }), "ignore");
    assert.equal(classifyKey(press(key), { ...lesson, inTextField: true }), "ignore");
  }
});

test("on a focused button Space presses it, while letters still type", () => {
  assert.equal(classifyKey(press(" "), { ...lesson, onButton: true }), "ignore");
  assert.equal(classifyKey(press("a"), { ...lesson, onButton: true }), "type");
});
