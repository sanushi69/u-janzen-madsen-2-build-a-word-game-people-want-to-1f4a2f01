// Tiny synthesized sounds (WebAudio, no files, no network). Everything is
// guarded: if audio is unavailable the game plays on silently.
let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

function audio() {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, startAt, length, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + startAt);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + startAt + length);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + startAt);
    osc.stop(ac.currentTime + startAt + length);
  } catch {
    // Sound never blocks play.
  }
}

export function playSteal(golden, combo) {
  blip(523.25, 0, 0.12);
  blip(659.25, 0.09, 0.14);
  if (combo) blip(783.99, 0.18, 0.16);
  if (golden) {
    blip(1046.5, 0.18, 0.12);
    blip(1318.5, 0.28, 0.2);
  }
}

export function playMiss() {
  blip(160, 0, 0.18, 'sawtooth', 0.05);
  blip(110, 0.1, 0.22, 'sawtooth', 0.05);
}

export function playClick() {
  blip(440, 0, 0.06, 'triangle', 0.05);
}

export function playBusted() {
  blip(220, 0, 0.25, 'sawtooth', 0.07);
  blip(165, 0.2, 0.25, 'sawtooth', 0.07);
  blip(110, 0.4, 0.4, 'sawtooth', 0.07);
}

export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => blip(freq, i * 0.12, 0.18));
}
