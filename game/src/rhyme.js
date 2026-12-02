// Rhyme validation and scoring: the wordplay at the heart of Rhyme Heist.
// A guess is accepted only when it rhymes with the current target — that is,
// it sits in the target's family — and has not been stolen already this heist.
// Every other guess is a miss with a named reason, so the player always knows
// exactly why a word failed.
import {
  ALARM_DUPLICATE,
  ALARM_UNKNOWN_WORD,
  ALARM_WRONG_RHYME,
  COMBO_EVERY,
  GOLDEN_BONUS,
  GOLDEN_MIN_LENGTH,
  WORD_BOOK,
} from './words.js';

export function normalizeGuess(raw) {
  return String(raw ?? '').trim().toLowerCase();
}

export function isLetters(word) {
  return /^[a-z]+$/.test(word);
}

// Judge one typed word against the current heist. Returns a verdict the
// screen can show word for word: { ok, points, alarm, reason, golden, combo }.
export function judgeGuess(word, family, stolen) {
  if (word === '') {
    return { ok: false, points: 0, alarm: 0, reason: 'Type a word first.', kind: 'empty' };
  }
  if (!isLetters(word)) {
    return { ok: false, points: 0, alarm: 0, reason: 'Letters only — no numbers or symbols.', kind: 'invalid' };
  }
  if (word === family.target.toLowerCase()) {
    return {
      ok: false, points: 0, alarm: ALARM_UNKNOWN_WORD,
      reason: 'That is the target itself — steal its rhymes, not the target!',
      kind: 'target',
    };
  }
  if (stolen.has(word)) {
    return {
      ok: false, points: 0, alarm: ALARM_DUPLICATE,
      reason: `"${word.toUpperCase()}" is already stolen — find a fresh rhyme.`,
      kind: 'duplicate',
    };
  }
  if (!family.words.includes(word)) {
    if (WORD_BOOK.has(word)) {
      return {
        ok: false, points: 0, alarm: ALARM_WRONG_RHYME,
        reason: `"${word.toUpperCase()}" is a real word, but it does not rhyme with ${family.target}.`,
        kind: 'wrong-rhyme',
      };
    }
    return {
      ok: false, points: 0, alarm: ALARM_UNKNOWN_WORD,
      reason: `"${word.toUpperCase()}" is not in the word book.`,
      kind: 'unknown',
    };
  }
  return { ok: true, points: 0, alarm: 0, reason: '', kind: 'rhyme' };
}

// Score an accepted rhyme. Base loot is 10 per letter; every third rhyme in
// a row doubles that word's loot (COMBO); a long rhyme (7+ letters) adds a
// flat GOLDEN bonus on top. Returns { points, golden, combo }.
export function scoreRhyme(word, streakAfter) {
  const base = word.length * 10;
  const combo = streakAfter > 0 && streakAfter % COMBO_EVERY === 0;
  const golden = word.length >= GOLDEN_MIN_LENGTH;
  let points = combo ? base * 2 : base;
  if (golden) points += GOLDEN_BONUS;
  return { points, golden, combo };
}
