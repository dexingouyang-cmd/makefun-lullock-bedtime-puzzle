// render.js: everything the player sees, painted on one canvas. A dusk sky that
// deepens, a moon dial with one slow piece, three stars that light as they
// settle, and the closing breath. Low contrast on purpose, readable even as
// the veil falls — the dim is a translucent layer, never a palette swap.

import { BREATHS, BREATHE_IN_SECONDS, BREATHE_OUT_SECONDS, DIAL, PALETTE, VIEW } from './config.js';
import { angleDistance } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_NIGHT = 'night';

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** A point on the dial at `angle` degrees (0 is up, clockwise) and radius `r`. */
function dialPoint(angle, r) {
  const a = toRadians(angle);
  return { x: DIAL.x + r * Math.sin(a), y: DIAL.y - r * Math.cos(a) };
}

/** Mix a hex colour toward near-black by `amount` (0 keeps it, 1 blacks it). */
function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - amount));
  const g = Math.round(((n >> 8) & 255) * (1 - amount));
  const b = Math.round((n & 255) * (1 - amount));
  return `rgb(${r}, ${g}, ${b})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const dim = state.dim;
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, shade(PALETTE.skyTop, dim * 0.55));
    gradient.addColorStop(0.55, shade(PALETTE.skyMid, dim * 0.55));
    gradient.addColorStop(1, shade(PALETTE.skyHorizon, dim * 0.55));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawStars(state) {
    for (const star of state.sky) {
      const twinkle = 0.35 + 0.3 * Math.sin(state.time * 0.5 + star.twinkle);
      ctx.globalAlpha = Math.max(0, twinkle * (0.5 + state.dim * 0.5));
      ctx.fillStyle = PALETTE.starDim;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const star of state.stars) {
      if (!star.lit) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = PALETTE.starDim;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.starLit;
      ctx.shadowColor = PALETTE.starLit;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // A settled star keeps a soft four-point sparkle.
      ctx.strokeStyle = PALETTE.starLit;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(star.x - 9, star.y);
      ctx.lineTo(star.x + 9, star.y);
      ctx.moveTo(star.x, star.y - 9);
      ctx.lineTo(star.x, star.y + 9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(state) {
    const glow = ctx.createRadialGradient(1050, 110, 10, 1050, 110, 130);
    glow.addColorStop(0, PALETTE.moonGlow);
    glow.addColorStop(1, 'rgba(245, 233, 208, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(900, 0, 300, 260);
    ctx.fillStyle = shade(PALETTE.moon, state.dim * 0.4);
    ctx.beginPath();
    ctx.arc(1050, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    // The moon wanes a little as the session deepens.
    ctx.fillStyle = shade(PALETTE.skyTop, state.dim * 0.3);
    ctx.beginPath();
    ctx.arc(1072, 96, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills(state) {
    ctx.fillStyle = shade(PALETTE.hillFar, state.dim * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    for (let x = 0; x <= VIEW.width; x += 16) {
      ctx.lineTo(x, 610 + Math.sin(x * 0.004 + 1.2) * 26);
    }
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(PALETTE.hillNear, state.dim * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    for (let x = 0; x <= VIEW.width; x += 16) {
      ctx.lineTo(x, 660 + Math.sin(x * 0.006 + 4.0) * 18);
    }
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawDial(state, screen) {
    const target = state.targets[state.targetIndex];
    const near = screen === SCREEN_PLAY && angleDistance(state.pieceAngle, target.centre) <= target.halfWidth;
    // Dial face.
    ctx.fillStyle = shade(PALETTE.dialFace, state.dim * 0.45);
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(PALETTE.dialRing, state.dim * 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Hour ticks, slow and quiet.
    for (let i = 0; i < 12; i += 1) {
      const a = i * 30;
      const inner = dialPoint(a, DIAL.radius - 18);
      const outer = dialPoint(a, DIAL.radius - 6);
      ctx.strokeStyle = shade(PALETTE.dialRing, state.dim * 0.3);
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(inner.x, inner.y);
      ctx.lineTo(outer.x, outer.y);
      ctx.stroke();
    }
    // The target arc: a soft gold band the piece must rest in.
    if (screen === SCREEN_PLAY) {
      ctx.strokeStyle = PALETTE.target;
      ctx.globalAlpha = near ? 0.95 : 0.6;
      ctx.lineWidth = near ? 16 : 10;
      ctx.shadowColor = PALETTE.targetGlow;
      ctx.shadowBlur = near ? 24 : 10;
      ctx.beginPath();
      ctx.arc(DIAL.x, DIAL.y, DIAL.radius - 34, toRadians(target.centre - target.halfWidth - 90), toRadians(target.centre + target.halfWidth - 90));
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      // Dwell ring: it fills while the piece rests in the arc.
      if (state.dwell > 0) {
        ctx.strokeStyle = PALETTE.starLit;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(DIAL.x, DIAL.y, DIAL.radius - 52, -Math.PI / 2, -Math.PI / 2 + (state.dwell / 1.5) * Math.PI * 2);
        ctx.stroke();
      }
    }
    // The piece: a crescent that turns at a gentle pace.
    const piece = dialPoint(state.pieceAngle, 118);
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(toRadians(state.pieceAngle));
    ctx.fillStyle = shade(PALETTE.piece, state.dim * 0.35);
    ctx.strokeStyle = shade(PALETTE.pieceEdge, state.dim * 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade(PALETTE.dialFace, state.dim * 0.45);
    ctx.beginPath();
    ctx.arc(12, -8, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // A small pointer dot rides the dial's edge with the piece.
    const dot = dialPoint(state.pieceAngle, DIAL.radius - 34);
    ctx.fillStyle = PALETTE.pieceEdge;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(string, x, y, font, color, align = 'center') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(string, x, y);
  }

  function drawTitle(state) {
    text('Lullock', 640, 96, '600 64px Georgia, serif', PALETTE.text);
    text('the dusk dial — one slow turn, then sleep', 640, 148, 'italic 22px Georgia, serif', PALETTE.textSoft);
    text('Turn the piece into the gold arc and rest there a breath.', 640, 560, '20px system-ui, sans-serif', PALETTE.textSoft);
    text('Three stars, then breathing, then good night. Nothing to win.', 640, 592, '20px system-ui, sans-serif', PALETTE.textSoft);
    text('← → or drag the ring to turn · Space or click to begin · M for sound', 640, 640, '17px system-ui, sans-serif', PALETTE.textSoft);
  }

  function drawPlayHints(state) {
    const remaining = 3 - state.settled;
    const line = remaining === 3
      ? 'settle the first star — rest the piece in the gold arc'
      : remaining === 2
        ? 'one star lit — two more, slowly'
        : 'one star left — the dusk is nearly deep enough';
    text(line, 640, 660, '18px system-ui, sans-serif', PALETTE.textSoft);
    if (state.settled > 0) {
      text(`★ ${state.settled} of 3 stars settled`, 640, 96, '20px Georgia, serif', PALETTE.starLit);
    }
  }

  function drawBreathing(state) {
    const cycle = state.breathIn ? BREATHE_IN_SECONDS : BREATHE_OUT_SECONDS;
    const progress = Math.min(1, state.breathTime / cycle);
    const radius = state.breathIn ? 60 + progress * 70 : 130 - progress * 70;
    ctx.strokeStyle = PALETTE.moon;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 233, 208, 0.08)';
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The breathing words are drawn after the veil, so the cue stays readable
  // even at the deepest dusk: the circle softens, the words do not.
  function drawBreathingText(state) {
    text(state.breathIn ? 'breathe in…' : 'breathe out…', 640, 330, 'italic 40px Georgia, serif', PALETTE.text);
    text(`breath ${Math.min(state.breathIndex + 1, BREATHS)} of ${BREATHS}`, 640, 560, '19px system-ui, sans-serif', PALETTE.textSoft);
    text('let the circle grow and shrink with you', 640, 592, '18px system-ui, sans-serif', PALETTE.textSoft);
  }

  function drawNight() {
    text('Good night.', 640, 300, '600 56px Georgia, serif', PALETTE.text);
    text('the sky is yours now — sleep well', 640, 360, 'italic 22px Georgia, serif', PALETTE.textSoft);
    text('press Space or click to drift again', 640, 560, '18px system-ui, sans-serif', PALETTE.textSoft);
  }

  function draw(state, screen) {
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    drawSky(state);
    drawStars(state);
    drawMoon(state);
    drawHills(state);
    if (screen === SCREEN_BREATHING) drawBreathing(state);
    else drawDial(state, screen);
    // The veil: the dusk itself, deepening over the session.
    ctx.fillStyle = `rgba(${PALETTE.dimVeil}, ${state.dim})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_PLAY) drawPlayHints(state);
    else if (screen === SCREEN_BREATHING) drawBreathingText(state);
    else if (screen === SCREEN_NIGHT) drawNight();
  }

  return { draw };
}
