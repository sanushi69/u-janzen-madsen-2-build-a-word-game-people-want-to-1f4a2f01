// loom.js — the board: a 6x6 cloth of letters, the thread spool, and weaving rules.
// A weave is a path of next-door tiles (8 directions, no tile twice). A woven word
// scores length-squared times the chain, spends its letters from the spool, and its
// tiles refill with fresh letters. Golden tiles double a word's score.
import { WORDS, isWord } from './words.js';

export const SIZE = 6;
export const SPOOL_START = 40;
export const TARGET_SCORE = 200;
export const GOLD_PER_BOARD = 3;

// English letter frequencies, for boards that read like words, not noise.
const BAG = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomLetter(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}

export function newBoard(rng) {
  const tiles = [];
  for (let i = 0; i < SIZE * SIZE; i++) tiles.push({ letter: randomLetter(rng), gold: false });
  const golds = new Set();
  while (golds.size < GOLD_PER_BOARD) golds.add(Math.floor(rng() * SIZE * SIZE));
  for (const i of golds) tiles[i].gold = true;
  return tiles;
}

export function rowCol(i) { return [Math.floor(i / SIZE), i % SIZE]; }
export function neighbours(i) {
  const [r, c] = rowCol(i);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
  }
  return out;
}

/** DFS: can `word` be traced as an adjacent path on this board? Returns the path or null. */
export function findWordPath(word, tiles) {
  const w = word.toUpperCase();
  const seen = new Set();
  function walk(pos, k, path) {
    if (tiles[pos].letter !== w[k]) return null;
    path.push(pos);
    if (k === w.length - 1) return path.slice();
    seen.add(pos);
    for (const n of neighbours(pos)) {
      if (seen.has(n)) continue;
      const hit = walk(n, k + 1, path);
      if (hit) return hit;
    }
    seen.delete(pos);
    path.pop();
    return null;
  }
  for (let i = 0; i < tiles.length; i++) {
    const hit = walk(i, 0, []);
    if (hit) return hit;
  }
  return null;
}

/** Every wordbook word the board currently holds (bounded: longest first, cap 12). */
export function findableWords(tiles, cap = 12) {
  const found = [];
  const byLen = [...WORDS].sort((a, b) => b.length - a.length);
  for (const w of byLen) {
    if (findWordPath(w, tiles)) found.push(w.toUpperCase());
    if (found.length >= cap) break;
  }
  return found;
}

/** Score for a weave: length squared, times the chain, doubled by any golden tile. */
export function weaveScore(word, path, tiles, chain) {
  let pts = word.length * word.length * Math.max(1, chain);
  if (path.some((i) => tiles[i].gold)) pts *= 2;
  return pts;
}

/** Apply a woven word: spend spool, refill its tiles, return the points earned. */
export function applyWeave(state, word, path) {
  const pts = weaveScore(word, path, state.tiles, state.chain);
  state.score += pts;
  state.spool -= word.length;
  state.woven.push({ word, pts });
  for (const i of path) {
    state.tiles[i] = { letter: randomLetter(state.rng), gold: false };
  }
  if (state.rng() < 0.3) {
    const gi = Math.floor(state.rng() * SIZE * SIZE);
    state.tiles[gi].gold = true;
  }
  state.chain += 1;
  if (state.score >= TARGET_SCORE) state.phase = 'won';
  else if (state.spool < 3) state.phase = 'lost';
  else if (findableWords(state.tiles, 1).length === 0) state.tiles = newBoard(state.rng);
  return pts;
}

/** Fresh game state for a seed. Regenerates the board until it holds words to weave. */
export function newGame(seed) {
  const rng = mulberry32(seed);
  let tiles = newBoard(rng);
  let tries = 0;
  while (findableWords(tiles, 1).length === 0 && tries < 20) { tiles = newBoard(rng); tries++; }
  return { seed, rng, tiles, score: 0, spool: SPOOL_START, chain: 1, woven: [], phase: 'title' };
}

/** Check a path the player traced: returns {ok, word, reason} without mutating state. */
export function checkPath(state, path) {
  if (path.length < 3) return { ok: false, word: '', reason: 'too short — weave 3+ letters' };
  const word = path.map((i) => state.tiles[i].letter).join('');
  if (!isWord(word)) return { ok: false, word, reason: `"${word}" is not in the wordbook` };
  if (state.spool - word.length < 0) return { ok: false, word, reason: 'not enough thread left' };
  return { ok: true, word, reason: '' };
}
