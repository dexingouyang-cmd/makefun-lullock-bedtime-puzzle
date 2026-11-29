// shots.js: the four screenshot scenes. Each one stages a real session state —
// the title at dusk, the piece mid-turn, the dusk deep with two stars settled,
// and the closing breathing cue — so every screenshot is a frame the game
// itself can reach, with the same seed always giving the same frame.

import { STEP } from './config.js';
import { PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { SCREEN_BREATHING, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Seconds of play the mid-session scene has already lived through.
const PLAY_SECONDS = 40;
// Seconds of play before the late scene: two stars settled, dusk deep.
const DIM_SECONDS = 95;

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'play') {
    s.phase = PHASE_PLAY;
    // Drift and nudge forward, the way a player would, until one star settles.
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      world.step(STEP, steer(world), false, 0);
      if (s.settled > 0) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    s.phase = PHASE_PLAY;
    for (let i = 0; i < DIM_SECONDS / STEP; i += 1) {
      world.step(STEP, steer(world), false, 0);
      if (s.settled >= 2) break;
    }
    // Rest the piece inside the next arc so the glow shows.
    s.pieceAngle = s.targets[s.targetIndex].centre;
    s.dwell = 0.9;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breathe') {
    s.phase = PHASE_BREATHING;
    s.settled = 3;
    s.stars.forEach((star) => {
      star.lit = true;
    });
    s.dim = 0.78;
    s.dimTarget = 0.78;
    s.breathIndex = 1;
    s.breathTime = 1.6;
    s.breathIn = true;
    return { screen: SCREEN_BREATHING };
  }
  if (name === 'night') {
    s.phase = PHASE_NIGHT;
    s.settled = 3;
    s.stars.forEach((star) => {
      star.lit = true;
    });
    s.dim = 0.82;
    s.dimTarget = 0.82;
    return { screen: SCREEN_NIGHT };
  }
  return { screen: SCREEN_TITLE };
}

/**
 * The screenshot autopilot: nudge the piece toward the target arc, gently,
 * the way a calm player would — never faster than the game allows.
 */
function steer(world) {
  const s = world.state;
  const target = s.targets[s.targetIndex];
  let d = (target.centre - s.pieceAngle) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  if (Math.abs(d) < 4) return 0;
  return d > 0 ? 1 : -1;
}
