// main.js: boot and the one loop. Input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, breathing and good night — no score, no
// timer, no fail state.
//
// ?seed=N fixes the sky. ?shot=start|play|dim|breathe|night (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH, EVENT_NIGHT, EVENT_SETTLE, PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_TOGGLE_SOUND, createInput } from './input.js';
import { createSound } from './sound.js';
import { createRenderer, SCREEN_BREATHING, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sound = createSound();
// Test hook: lets a play-test read the session (target arc, settled stars,
// phase) without changing how the game plays.
window.__lullock = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    sound.ensure();
    world.reset();
    world.state.phase = PHASE_PLAY;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Turn the piece into the gold arc and rest there a breath.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_TOGGLE_SOUND) {
      const on = sound.toggle();
      announce(on ? 'Sound on.' : 'Sound off.');
    }
    if (actions & ACTION_CONFIRM) {
      sound.ensure();
      if (screen === SCREEN_TITLE || screen === SCREEN_NIGHT) startSession();
    }
  }

  function step() {
    const events = world.step(STEP, input.direction(), input.isDragging(), input.dragAngle());
    if (events & EVENT_SETTLE) {
      sound.chime();
      sound.setDim(world.state.dimTarget);
      announce(world.state.settled >= 3
        ? 'Three stars. Time to breathe.'
        : `Star ${world.state.settled} of 3 settled.`);
    }
    if (events & EVENT_BREATH) {
      sound.breathSwell(world.state.breathIn);
    }
    if (events & EVENT_NIGHT) {
      screen = SCREEN_NIGHT;
      announce('Good night.');
    }
    if (world.state.phase === PHASE_BREATHING && screen === SCREEN_PLAY) {
      screen = SCREEN_BREATHING;
      announce('Breathe in… and out. Four slow breaths.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, 0, false, 0);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY || screen === SCREEN_BREATHING) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHING)) {
        step();
        accumulator -= STEP;
      }
    } else {
      while (accumulator >= STEP) {
        world.step(STEP, 0, false, 0);
        accumulator -= STEP;
      }
    }
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses nothing — there is nothing to lose — but the piece
  // keeps its slow drift when the player returns.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
