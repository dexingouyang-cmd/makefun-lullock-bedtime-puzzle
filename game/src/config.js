// Lullock — The Dusk Dial: one slow rotating puzzle that dims you to sleep.
// config.js: every number the game tunes by, in one place. Nothing here is a
// score, a timer or a fail state — the whole session is paced to wind down.

export const VIEW = { width: 1280, height: 720 };

// The dial the piece turns on, at the centre of the sky.
export const DIAL = { x: 640, y: 330, radius: 190, ring: 14 };

// The piece drifts on its own at this gentle pace (degrees per second). The
// player only nudges it: holding a turn key adds this much, dragging sets it.
export const DRIFT_DEGREES_PER_SECOND = 5;
export const NUDGE_DEGREES_PER_SECOND = 26;

// How close the piece must be to the target arc, and how long it must stay
// there, before a star settles. Wide and patient, never a test of reflexes.
export const TARGET_HALF_WIDTH_DEGREES = 16;
export const DWELL_SECONDS = 1.5;

// Three stars settle over one session; each one deepens the dusk.
export const STARS_TO_SETTLE = 3;
export const DIM_PER_STAR = 0.26;
export const DIM_MAX = 0.82;

// The closing breathing cue: four slow breaths, in for 4 s, out for 6 s.
export const BREATHS = 4;
export const BREATHE_IN_SECONDS = 4;
export const BREATHE_OUT_SECONDS = 6;

// The fixed step the world advances in, so a slow frame never jumps the piece.
export const STEP = 1 / 60;

// Sound starts soft and fades with the dusk; it never rises.
export const SOUND = {
  padGain: 0.045,
  chimeGain: 0.12,
  breathGain: 0.05,
};

// The calm, low-contrast dusk palette. It stays readable as it darkens because
// the dim is a translucent veil over it, never a palette swap.
export const PALETTE = {
  skyTop: '#232a52',
  skyMid: '#4a3f6b',
  skyHorizon: '#c98d6b',
  moon: '#f5e9d0',
  moonGlow: 'rgba(245, 233, 208, 0.35)',
  hillFar: '#3a3460',
  hillNear: '#2a2547',
  dialRing: '#8f86b8',
  dialFace: '#2e2a52',
  piece: '#d9c9a3',
  pieceEdge: '#f5e9d0',
  target: '#e8c878',
  targetGlow: 'rgba(232, 200, 120, 0.4)',
  starLit: '#f2d98c',
  starDim: '#8d86b3',
  text: '#f2e9d8',
  textSoft: '#c9c0dd',
  dimVeil: '8, 10, 26',
};
