// Boot: build the state, wire input, render the title screen.
// ?shot=title|play|combo|end&seed=N renders a frozen, deterministic state
// for screenshots — built by playing the real game logic (submitWord /
// tick), never by mocking the screen, with the timer stopped afterwards.
import { FAMILIES } from './words.js';
import { newGame, startGame, submitWord, tick } from './game.js';
import { render } from './render.js';
import { wireInput } from './input.js';

function familyNamed(target) {
  return FAMILIES.find((family) => family.target === target);
}

function seedFromUrl() {
  const seed = Number(new URLSearchParams(window.location.search).get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1;
}

// Play a heist for real: submit words, then run the clock out to advance.
function playHeist(state, words, secondsLeftAfter) {
  for (const word of words) submitWord(state, word);
  if (secondsLeftAfter !== undefined) state.secondsLeft = secondsLeftAfter;
}

function endHeist(state) {
  state.secondsLeft = 0;
  tick(state, 0.2);
}

function demoState(shot, seed) {
  const state = newGame(seed);
  // Fixed targets for the shots, so every screenshot is reproducible.
  state.targets = [familyNamed('NIGHT'), familyNamed('MOON'), familyNamed('DAY')];
  if (shot === 'title') return state;
  startGame(state);
  if (shot === 'play') {
    // Mid-heist: two misses raised the alarm, then four rhymes stolen.
    submitWord(state, 'car'); // real word, wrong rhyme: alarm +12
    submitWord(state, 'banana'); // not in the book: alarm +8
    playHeist(state, ['light', 'flight', 'bright', 'kite'], 17);
    state.feedback = '"KITE" stolen! +40';
    state.feedbackKind = 'good';
    return state;
  }
  if (shot === 'combo') {
    playHeist(state, ['light', 'flight']);
    endHeist(state); // heist 2: MOON, alarm cools 15%
    submitWord(state, 'car'); // wrong rhyme: alarm +12, streak resets
    playHeist(state, ['soon', 'noon', 'balloon'], 21);
    // soon +40, noon +40, balloon +165 (COMBO x2 on the 3rd in a row, GOLDEN)
    return state;
  }
  if (shot === 'end') {
    playHeist(state, ['light', 'flight', 'bright', 'kite', 'sight', 'write', 'might']);
    endHeist(state); // heist 2: MOON
    playHeist(state, ['soon', 'noon', 'spoon', 'balloon', 'tune', 'june', 'cartoon']);
    endHeist(state); // heist 3: DAY
    playHeist(state, ['play', 'stay', 'spray', 'delay', 'today', 'sway', 'pray']);
    endHeist(state); // run over: end screen
    return state;
  }
  return state;
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = seedFromUrl();
const state = shot ? demoState(shot, seed) : newGame(seed);
if (!shot) wireInput(state, render);
render(state);

// In shot mode the typed word stays visible in the input box.
if (shot === 'play') {
  const input = document.getElementById('guess-input');
  if (input) input.value = 'sight';
}
