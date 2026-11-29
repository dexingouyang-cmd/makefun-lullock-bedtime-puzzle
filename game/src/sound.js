// sound.js: the whole soundtrack, made from nothing but oscillators. A soft
// low pad hums underneath, a single chime marks a settled star, and a slow swell
// follows each breath. It starts only after the player's first gesture (the
// browser's rule), it never gets louder, and it fades with the dusk.

import { SOUND } from './config.js';

export function createSound() {
  let context = null;
  let padGain = null;
  let master = null;
  let enabled = true;
  let started = false;

  /** Build the audio graph on the first gesture; safe to call twice. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = enabled ? 1 : 0;
      master.connect(context.destination);

      // Two detuned sines, a fifth apart, through a low-pass: a warm hum.
      padGain = context.createGain();
      padGain.gain.value = SOUND.padGain;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      padGain.connect(filter);
      filter.connect(master);
      for (const frequency of [174.61, 261.63]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        osc.detune.value = frequency === 174.61 ? -4 : 3;
        osc.connect(padGain);
        osc.start();
      }
      // A slow swell, one rise and fall a minute, so the hum itself breathes.
      const lfo = context.createOscillator();
      lfo.frequency.value = 1 / 60;
      const lfoGain = context.createGain();
      lfoGain.gain.value = SOUND.padGain * 0.4;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      started = true;
    } catch {
      // No audio, no problem: the game is silent and still complete.
      context = null;
    }
  }

  /** The dusk deepens: the pad fades with it, smoothly, never in a step. */
  function setDim(dim) {
    if (!context || !padGain) return;
    const target = SOUND.padGain * (1 - dim * 0.85);
    padGain.gain.setTargetAtTime(target, context.currentTime, 1.5);
  }

  /** One soft chime when a star settles. */
  function chime() {
    if (!context || !master || !enabled) return;
    try {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(SOUND.chimeGain, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 2.6);
    } catch {
      // A missed chime is never worth breaking the session over.
    }
  }

  /** A slow swell that follows one breath in or out. */
  function breathSwell(rising) {
    if (!context || !padGain || !enabled) return;
    try {
      const now = context.currentTime;
      const length = rising ? 4 : 6;
      padGain.gain.setTargetAtTime(
        SOUND.padGain * (rising ? 1.35 : 0.8),
        now,
        length / 3,
      );
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  function toggle() {
    enabled = !enabled;
    if (master && context) master.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.3);
    return enabled;
  }

  return { ensure, setDim, chime, breathSwell, toggle, isEnabled: () => enabled };
}
