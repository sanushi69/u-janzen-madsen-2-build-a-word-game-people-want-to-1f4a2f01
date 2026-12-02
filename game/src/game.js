// Game state: one run of Rhyme Heist is 3 heists of 30 seconds each.
// The alarm carries across heists (with a cooldown between them); at 100%
// the run ends busted. No rendering lives here — render.js reads this state.
import {
  ALARM_COOLDOWN,
  FAMILIES,
  HEIST_COUNT,
  HEIST_SECONDS,
  rankFor,
} from './words.js';
import { judgeGuess, normalizeGuess, scoreRhyme } from './rhyme.js';

// Tiny seeded random (mulberry32) so screenshot states are reproducible.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick HEIST_COUNT distinct targets, shuffled by seed.
export function pickTargets(seed) {
  const rand = seededRandom(seed);
  const pool = [...FAMILIES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, HEIST_COUNT);
}

export function newGame(seed) {
  const targets = pickTargets(seed);
  return {
    screen: 'title', // title | play | end
    seed,
    targets,
    heistIndex: 0,
    heistScores: [],
    stolen: new Set(),
    loot: [], // { word, points, golden, combo } this heist
    score: 0,
    alarm: 0,
    streak: 0,
    bestStreak: 0,
    rhymesStolen: 0,
    secondsLeft: HEIST_SECONDS,
    heistScore: 0,
    feedback: '',
    feedbackKind: '', // good | bad | info
    lastGolden: '',
    busted: false,
    endedAt: null,
  };
}

export function currentFamily(state) {
  return state.targets[state.heistIndex];
}

export function startHeist(state) {
  state.screen = 'play';
  state.stolen = new Set();
  state.loot = [];
  state.streak = 0;
  state.secondsLeft = HEIST_SECONDS;
  state.heistScore = 0;
  state.feedback = `Heist ${state.heistIndex + 1} of ${HEIST_COUNT}: steal rhymes for ${currentFamily(state).target}!`;
  state.feedbackKind = 'info';
  state.lastGolden = '';
}

export function restartGame(state) {
  // A fresh run re-rolls the three targets from the next seed.
  state.seed = (state.seed + 1) >>> 0;
  state.targets = pickTargets(state.seed);
  startGame(state);
}

export function startGame(state) {
  state.heistIndex = 0;
  state.heistScores = [];
  state.score = 0;
  state.alarm = 0;
  state.rhymesStolen = 0;
  state.bestStreak = 0;
  state.busted = false;
  state.endedAt = null;
  startHeist(state);
}

// One typed word. Returns the verdict so the caller can play a sound.
export function submitWord(state, raw) {
  if (state.screen !== 'play') return null;
  const word = normalizeGuess(raw);
  const verdict = judgeGuess(word, currentFamily(state), state.stolen);
  if (!verdict.ok) {
    state.streak = 0;
    state.alarm = Math.min(100, state.alarm + verdict.alarm);
    state.feedback = verdict.reason;
    state.feedbackKind = 'bad';
    state.lastGolden = '';
    if (state.alarm >= 100) {
      state.busted = true;
      endGame(state);
    }
    return verdict;
  }
  const streakAfter = state.streak + 1;
  const scored = scoreRhyme(word, streakAfter);
  state.streak = streakAfter;
  state.bestStreak = Math.max(state.bestStreak, streakAfter);
  state.stolen.add(word);
  state.loot.push({ word, points: scored.points, golden: scored.golden, combo: scored.combo });
  state.score += scored.points;
  state.heistScore += scored.points;
  state.rhymesStolen += 1;
  state.lastGolden = scored.golden ? word.toUpperCase() : '';
  const bits = [`"${word.toUpperCase()}" stolen! +${scored.points}`];
  if (scored.combo) bits.push(`COMBO x${2} — ${streakAfter} in a row!`);
  if (scored.golden) bits.push('GOLDEN RHYME!');
  state.feedback = bits.join(' ');
  state.feedbackKind = 'good';
  return { ...verdict, points: scored.points, golden: scored.golden, combo: scored.combo };
}

// One timer tick (called every 100 ms while playing). Returns 'heist' when a
// heist ends, 'end' when the run ends, null otherwise.
export function tick(state, dtSeconds) {
  if (state.screen !== 'play') return null;
  state.secondsLeft = Math.max(0, state.secondsLeft - dtSeconds);
  if (state.secondsLeft > 0) return null;
  return advanceHeist(state);
}

export function advanceHeist(state) {
  // The final heist's score is recorded by endGame below, not here: pushing
  // in both places recorded the last heist twice on the end screen.
  if (state.heistIndex + 1 >= HEIST_COUNT) {
    endGame(state);
    return 'end';
  }
  state.heistScores.push(state.heistScore);
  state.heistIndex += 1;
  state.alarm = Math.max(0, state.alarm - ALARM_COOLDOWN);
  startHeist(state);
  state.feedback = `Heist ${state.heistIndex + 1} of ${HEIST_COUNT}: the alarm cools ${ALARM_COOLDOWN}% — now steal rhymes for ${currentFamily(state).target}!`;
  return 'heist';
}

export function endGame(state) {
  if (state.screen === 'play') state.heistScores.push(state.heistScore);
  state.screen = 'end';
  state.endedAt = new Date().toISOString();
}

export function endSummary(state) {
  const rank = rankFor(state.score);
  const bestHeist = state.heistScores.length ? Math.max(...state.heistScores) : 0;
  return {
    score: state.score,
    rhymes: state.rhymesStolen,
    bestStreak: state.bestStreak,
    bestHeist,
    rank: rank.title,
    rankLine: rank.line,
    busted: state.busted,
    heistScores: [...state.heistScores],
  };
}
