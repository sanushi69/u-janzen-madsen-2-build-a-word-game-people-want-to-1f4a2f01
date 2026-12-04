// main.js — boots Wordloom: input, the play loop, staged screenshots and a self-test.
// ?seed=N fixes the board. ?shot=start|play|win|lost stages that scene (with &seed=N)
// and sets window.__shotReady once painted. ?selftest=1 auto-plays a full game
// (title → weave → win/lose → restart) and writes the result into #selftest.
import { newGame, checkPath, applyWeave, findableWords, findWordPath, SIZE, TARGET_SCORE } from './loom.js';
import { render, tileAt, W, H } from './render.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Math.random() * 4294967296) | 0;
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('loom');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const testEl = document.getElementById('selftest');

const state = newGame(seed);
const ui = { path: [], hover: -1, word: '', message: '', cursor: 0, dragging: false };

function announce(msg) { statusEl.textContent = msg; }
function currentWord() { return ui.path.map((i) => state.tiles[i].letter).join(''); }
function syncWord() { ui.word = currentWord(); }

function submitPath() {
  if (!ui.path.length) return;
  const verdict = checkPath(state, ui.path);
  if (!verdict.ok) {
    ui.message = verdict.reason;
    state.chain = 1; // a bad weave breaks the chain
    announce(`Not woven: ${verdict.reason}`);
  } else {
    const pts = applyWeave(state, verdict.word, ui.path);
    ui.message = `Wove "${verdict.word}" for +${pts}!`;
    announce(`Wove ${verdict.word} for ${pts} points. Score ${state.score}.`);
    if (state.phase === 'won') announce(`Won! ${state.score} points, ${state.woven.length} words.`);
    else if (state.phase === 'lost') announce(`Out of thread. ${state.score} points.`);
  }
  ui.path = [];
  syncWord();
}

function tryAddTile(i) {
  if (i < 0 || ui.path.includes(i)) return;
  if (ui.path.length) {
    const last = ui.path[ui.path.length - 1];
    const [r1, c1] = [Math.floor(last / SIZE), last % SIZE];
    const [r2, c2] = [Math.floor(i / SIZE), i % SIZE];
    if (Math.abs(r1 - r2) > 1 || Math.abs(c1 - c2) > 1) return; // must be next-door
  }
  ui.path.push(i);
  syncWord();
}

function startGame() {
  const fresh = newGame(seed === 0 ? 1 : seed);
  Object.assign(state, fresh);
  state.phase = 'playing';
  ui.path = []; ui.word = ''; ui.message = '';
  announce(`Playing. Reach ${TARGET_SCORE} points before the thread runs out.`);
}

/** The auto-player: weaves the first word the board holds. Returns false when stuck. */
export function autoWeave() {
  const words = findableWords(state.tiles, 1);
  if (!words.length) return false;
  const path = findWordPath(words[0], state.tiles);
  if (!path) return false;
  applyWeave(state, words[0], path);
  return true;
}

function stageShot(name) {
  if (name === 'start') { state.phase = 'title'; }
  else if (name === 'play') {
    state.phase = 'playing';
    autoWeave(); autoWeave(); // two weaves in: mid-game, still short of the target
    // leave a live full word traced on the board for the screenshot
    const words = findableWords(state.tiles, 1);
    if (words.length) {
      const path = findWordPath(words[0], state.tiles);
      if (path) { ui.path = path; syncWord(); }
    }
  } else if (name === 'win' || name === 'lost') {
    state.phase = 'playing';
    let guard = 0;
    while (state.phase === 'playing' && guard++ < 40 && autoWeave()) { /* weave to the end */ }
    if (name === 'win' && state.phase !== 'won') {
      state.score = TARGET_SCORE; state.phase = 'won';
      if (!state.woven.length) state.woven.push({ word: 'LOOM', pts: 16 });
    }
    if (name === 'lost' && state.phase !== 'lost') {
      state.spool = 0; state.phase = 'lost';
    }
  }
  let painted = 0;
  (function paint() {
    render(ctx, state, ui);
    if (++painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
}

function runSelftest() {
  const log = [];
  try {
    if (state.phase !== 'title') throw new Error('starts on title');
    log.push('title ok');
    startGame();
    if (state.phase !== 'playing') throw new Error('start failed');
    log.push('start ok');
    let weaves = 0, guard = 0;
    while (state.phase === 'playing' && guard++ < 40) { if (!autoWeave()) break; weaves++; }
    log.push(`weaves=${weaves} score=${state.score} phase=${state.phase}`);
    if (state.phase !== 'won' && state.phase !== 'lost') throw new Error('no end reached');
    log.push('end ok');
    startGame();
    if (state.phase !== 'playing' || state.score !== 0) throw new Error('restart failed');
    log.push('restart ok');
    // invalid word rejected: trace a path, judge it BEFORE submitting (the
    // weave refills tiles, so the same path means other letters afterwards)
    ui.path = [0, 1, 2];
    const verdict = checkPath(state, ui.path);
    const before = state.score;
    submitPath();
    if (!verdict.ok && state.score !== before) throw new Error('bad word accepted');
    if (verdict.ok && state.score === before) throw new Error('good word refused');
    log.push(`reject ok (path was ${verdict.ok ? 'valid' : 'invalid'})`);
    const res = 'SELFTEST OK: ' + log.join(' | ');
    testEl.textContent = res;
    document.title = res;
  } catch (e) {
    const res = 'SELFTEST FAIL: ' + e.message + ' | ' + log.join(' | ');
    testEl.textContent = res;
    document.title = res;
  }
  render(ctx, state, ui);
  window.__shotReady = true;
}

function runGame() {
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
    if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') { startGame(); return; }
    ui.dragging = true;
    tryAddTile(tileAt(x, y));
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
    const i = tileAt(x, y);
    ui.hover = i;
    if (ui.dragging && state.phase === 'playing') tryAddTile(i);
  });
  canvas.addEventListener('pointerup', () => {
    if (ui.dragging) { ui.dragging = false; if (state.phase === 'playing') submitPath(); }
  });
  window.addEventListener('keydown', (e) => {
    if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startGame(); }
      return;
    }
    const [r, c] = [Math.floor(ui.cursor / SIZE), ui.cursor % SIZE];
    if (e.key === 'ArrowUp' && r > 0) ui.cursor -= SIZE;
    else if (e.key === 'ArrowDown' && r < SIZE - 1) ui.cursor += SIZE;
    else if (e.key === 'ArrowLeft' && c > 0) ui.cursor -= 1;
    else if (e.key === 'ArrowRight' && c < SIZE - 1) ui.cursor += 1;
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tryAddTile(ui.cursor); }
    else if (e.key === 'Backspace') { ui.path.pop(); syncWord(); }
    else if (e.key === 'Escape') { ui.path = []; syncWord(); }
    ui.hover = ui.cursor;
  });
  announce('Wordloom. Click to play: drag through next-door letters to weave a word.');
  (function frame() {
    render(ctx, state, ui);
    requestAnimationFrame(frame);
  })();
}

if (selftest) runSelftest();
else if (shot) stageShot(shot);
else runGame();
