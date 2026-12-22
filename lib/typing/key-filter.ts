// Decides what a key press on the practice page means. Kept free of React and
// the DOM so it can be tested with `pnpm test`.

export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  /** True for the extra events a held key sends */
  repeat: boolean;
}

export interface KeyContext {
  /** A dialog (welcome screen, meaning view, phone notice) covers the lesson */
  dialogOpen: boolean;
  /** The key press lands in a text field, select or other editable element */
  inTextField: boolean;
  /** The key press lands on a button, where Space presses that button */
  onButton: boolean;
}

/**
 * - "type":  count it, and stop the browser's own action (Space scrolls the
 *            page; "/" and "'" open quick find in Firefox)
 * - "block": don't count it, but still stop the browser's own action
 * - "ignore": not meant for the lesson, so leave it to the browser
 */
export type KeyAction = "type" | "block" | "ignore";

export function classifyKey(press: KeyPress, context: KeyContext): KeyAction {
  if (context.dialogOpen || context.inTextField) return "ignore";
  if (press.ctrlKey || press.metaKey || press.altKey) return "ignore";
  // Holding Backspace to clear several letters is normal, so repeats are fine
  if (press.key === "Backspace") return "type";
  if (press.key.length !== 1) return "ignore";
  if (press.key === " " && context.onButton) return "ignore";
  return press.repeat ? "block" : "type";
}
