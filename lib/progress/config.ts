// Every number that shapes progress lives here, so it is easy to change.

/** A finished run needs at least this accuracy (%) to count as a personal best */
export const MIN_BEST_ACCURACY = 90;

// Letter mastery
/** Mastery looks at this many of a letter's latest tries */
export const RECENT_TRIES = 20;
/** Tries needed before a letter can be mastered */
export const MIN_TRIES = 12;
/** ...of which this many must have a usable time (see PAUSE_MS) */
export const MIN_TIMED_TRIES = 6;
/** Accuracy (%) over the recent tries needed to master a letter */
export const MASTER_ACCURACY = 90;
/** Typical (median) time needed to master a letter, in milliseconds */
export const MASTER_MS = 1000;
/** A mastered letter goes back to learning only below this accuracy (%) */
export const KEEP_ACCURACY = 80;
/** A longer gap is a pause, not typing speed. The key hint appears then too. */
export const PAUSE_MS = 3000;
/** How many letters to suggest at once */
export const SUGGESTED_LETTERS = 3;
