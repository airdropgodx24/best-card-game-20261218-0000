// audio.js — tiny WebAudio river sounds, synthesised, no files.
let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type = "sine", gain = 0.12) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at); osc.stop(ac.currentTime + at + dur + 0.02);
}
export const sounds = {
  play()  { tone(520, 0, 0.12, "triangle"); tone(780, 0.06, 0.1, "triangle", 0.07); },
  flip()  { tone(340, 0, 0.08, "square", 0.04); },
  win()   { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, "triangle")); },
  lose()  { [392, 330, 262].forEach((f, i) => tone(f, i * 0.11, 0.24, "sawtooth", 0.05)); },
  snap()  { tone(1180, 0, 0.07, "square", 0.09); tone(880, 0.07, 0.14, "triangle"); },
  bank()  { tone(440, 0, 0.14, "sine"); tone(660, 0.1, 0.18, "sine", 0.08); },
  splash(){ tone(180, 0, 0.3, "sine", 0.14); tone(120, 0.05, 0.35, "triangle", 0.1); },
};
