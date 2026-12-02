// Input: keyboard (type + Enter) and mouse (buttons). One wiring function,
// called once at boot; it never touches game rules, only the state machine.
import { restartGame, startGame, submitWord, tick } from './game.js';
import { isSoundEnabled, playBusted, playClick, playMiss, playSteal, playWin, setSoundEnabled } from './sound.js';

export function wireInput(state, render) {
  const input = document.getElementById('guess-input');
  const form = document.getElementById('guess-form');

  function refresh() {
    render(state);
    if (state.screen === 'play') input.focus();
  }

  function steal() {
    const verdict = submitWord(state, input.value);
    input.value = '';
    if (!verdict) return;
    if (verdict.ok) playSteal(verdict.golden, verdict.combo);
    else if (state.screen === 'end' && state.busted) playBusted();
    else if (!verdict.ok && verdict.kind !== 'empty' && verdict.kind !== 'invalid') playMiss();
    refresh();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    steal();
  });

  document.getElementById('btn-start').addEventListener('click', () => {
    playClick();
    startGame(state);
    refresh();
  });

  document.getElementById('btn-again').addEventListener('click', () => {
    playClick();
    restartGame(state);
    refresh();
  });

  document.getElementById('btn-sound').addEventListener('click', (event) => {
    setSoundEnabled(!isSoundEnabled());
    event.currentTarget.textContent = isSoundEnabled() ? 'SOUND: ON' : 'SOUND: OFF';
    playClick();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && state.screen === 'title') {
      playClick();
      startGame(state);
      refresh();
    }
    if (event.key === 'Enter' && state.screen === 'end') {
      playClick();
      restartGame(state);
      refresh();
    }
  });

  // The 100 ms heartbeat: the timer only runs while a heist is playing.
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (state.screen !== 'play') return;
    const result = tick(state, dt);
    if (result === 'end') {
      if (state.busted) playBusted();
      else playWin();
    }
    render(state);
  }, 100);
}
