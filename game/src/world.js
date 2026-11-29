// world.js: the session itself. One slow rotating puzzle, no score, no timer,
// no fail state. The piece drifts on its own; the player nudges it into a soft
// glowing arc and holds it there a breath, and a star settles. Three stars and
// the dusk is deep enough to close on breathing, then on good night.

import {
  BREATHS,
  BREATHE_IN_SECONDS,
  BREATHE_OUT_SECONDS,
  DIM_MAX,
  DIM_PER_STAR,
  DRIFT_DEGREES_PER_SECOND,
  DWELL_SECONDS,
  NUDGE_DEGREES_PER_SECOND,
  STARS_TO_SETTLE,
  TARGET_HALF_WIDTH_DEGREES,
} from './config.js';
import { createRandom, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_NIGHT = 'night';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_NIGHT = 4;

/** The smallest absolute distance between two angles, in degrees. */
export function angleDistance(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

/** Where the three stars sit in the sky, and the three target arcs, from a seed. */
function layOutSky(random) {
  const stars = [];
  for (let i = 0; i < 3; i += 1) {
    stars.push({
      x: range(random, 120, 1160),
      y: range(random, 60, 220),
      size: range(random, 2.5, 4.5),
      twinkle: range(random, 0, Math.PI * 2),
      lit: false,
    });
  }
  // Target arcs, spread around the dial so each star means a new slow turn.
  const targets = [42, 168, 288].map((centre) => ({ centre, halfWidth: TARGET_HALF_WIDTH_DEGREES }));
  return { stars, targets };
}

/** A fresh session: title screen, piece at rest, sky unlit, dusk still bright. */
export function createWorld(seed) {
  const random = createRandom(seed);
  const { stars, targets } = layOutSky(random);
  const sky = [];
  for (let i = 0; i < 70; i += 1) {
    sky.push({
      x: range(random, 0, 1280),
      y: range(random, 0, 420),
      size: range(random, 0.6, 1.8),
      twinkle: range(random, 0, Math.PI * 2),
    });
  }
  return {
    state: {
      phase: PHASE_TITLE,
      time: 0,
      pieceAngle: range(random, 0, 360),
      targetIndex: 0,
      targets,
      stars,
      sky,
      dwell: 0,
      settled: 0,
      dim: 0,
      dimTarget: 0,
      breathIndex: 0,
      breathTime: 0,
      breathIn: true,
      chime: 0,
    },
    reset,
    step,
  };

  function reset() {
    const fresh = createWorld(seed);
    Object.assign(this.state, fresh.state);
  }

  /**
   * Advance one fixed step. `turn` is -1, 0 or 1 from the keys, or a drag
   * angle in degrees when the player is dragging the piece. Returns events.
   */
  function step(dt, turn, dragging, dragAngle) {
    const s = this.state;
    let events = 0;
    s.time += dt;
    if (s.chime > 0) s.chime = Math.max(0, s.chime - dt);
    // The dim follows its target slowly: no sudden jump in light, ever.
    s.dim += (s.dimTarget - s.dim) * Math.min(1, dt * 0.35);

    if (s.phase === PHASE_TITLE || s.phase === PHASE_NIGHT) {
      // The piece keeps its slow drift even on the title screen, so the
      // first thing a player sees is already moving at a gentle pace.
      s.pieceAngle = (s.pieceAngle + DRIFT_DEGREES_PER_SECOND * dt) % 360;
      return events;
    }

    if (s.phase === PHASE_BREATHING) {
      s.breathTime += dt;
      const cycle = s.breathIn ? BREATHE_IN_SECONDS : BREATHE_OUT_SECONDS;
      if (s.breathTime >= cycle) {
        s.breathTime = 0;
        if (!s.breathIn) {
          s.breathIndex += 1;
          events |= EVENT_BREATH;
          if (s.breathIndex >= BREATHS) {
            s.phase = PHASE_NIGHT;
            events |= EVENT_NIGHT;
          }
        }
        s.breathIn = !s.breathIn;
      }
      return events;
    }

    // PHASE_PLAY: the piece drifts, the player nudges or drags it.
    if (dragging) {
      s.pieceAngle = dragAngle;
    } else {
      s.pieceAngle = (s.pieceAngle + (DRIFT_DEGREES_PER_SECOND + turn * NUDGE_DEGREES_PER_SECOND) * dt) % 360;
    }
    const target = s.targets[s.targetIndex];
    const near = angleDistance(s.pieceAngle, target.centre) <= target.halfWidth;
    if (near) {
      s.dwell += dt;
      if (s.dwell >= DWELL_SECONDS) {
        s.dwell = 0;
        s.stars[s.settled].lit = true;
        s.settled += 1;
        s.chime = 1;
        s.dimTarget = Math.min(DIM_MAX, s.settled * DIM_PER_STAR);
        events |= EVENT_SETTLE;
        if (s.settled >= STARS_TO_SETTLE) {
          s.phase = PHASE_BREATHING;
          s.breathIndex = 0;
          s.breathTime = 0;
          s.breathIn = true;
        } else {
          s.targetIndex += 1;
        }
      }
    } else {
      // Drifting out of the arc lets the dwell melt away, unhurried.
      s.dwell = Math.max(0, s.dwell - dt * 0.5);
    }
    return events;
  }
}
