// input.js: keyboard and mouse (and touch) for a game with no fast action.
// Arrow keys or A/D nudge the piece; dragging the dial turns it directly;
// Space, Enter or a click confirms. M quiets the sound. Nothing here hurries.

export const ACTION_CONFIRM = 1;
export const ACTION_TOGGLE_SOUND = 2;

/** Angle in degrees of a canvas point around the dial's centre. */
export function angleFromCentre(x, y, centreX, centreY) {
  return (Math.atan2(y - centreY, x - centreX) * 180) / Math.PI + 90;
}

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = 0;
  let pointerDown = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') left = true;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') right = true;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') actions |= ACTION_TOGGLE_SOUND;
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') left = false;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') right = false;
  }

  function onPointerDown(event) {
    pointerDown = true;
    const point = canvasPoint(event);
    // Only a press near the dial ring turns the piece; a press anywhere else
    // is just a click, and the piece never jumps across the sky.
    const distance = Math.hypot(point.x - 640, point.y - 330);
    if (distance >= 110 && distance <= 280) {
      dragAngle = angleFromCentre(point.x, point.y, 640, 330);
      dragging = true;
    }
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!pointerDown || !dragging) return;
    const point = canvasPoint(event);
    dragAngle = angleFromCentre(point.x, point.y, 640, 330);
  }

  function onPointerUp() {
    pointerDown = false;
    // A short press without a drag is a confirm; a real drag just ends.
    if (!dragging) actions |= ACTION_CONFIRM;
    dragging = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  return {
    /** -1, 0 or 1: which way the keys are nudging the piece this frame. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** True while the player is dragging the piece around the dial. */
    isDragging() {
      return dragging && pointerDown;
    },
    /** The angle the drag is asking for, in degrees. */
    dragAngle() {
      return dragAngle;
    },
    /** Actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
