// Lullock's session: one slow rotating puzzle that dims and quiets, then a
// short breathing cue. This file wires the pieces together — input, the
// animation loop, and the session's phases — and nothing else.
//
// A session has two phases: "puzzle", while the moon turns and the stars
// settle, and "breath", once the moon is whole. The URL can pose the game
// for screenshots: ?shot=start shows the bright opening, ?shot=play a
// dimmed middle, ?shot=end the breathing cue.
//
// Pressing R starts the session over from the bright opening, so the game
// can be replayed without reloading. After goodnight the moon drifts on its
// own, barely moving, instead of freezing. Players who asked for reduced
// motion get still twinkles and pulses instead of breathing ones.

import { CONFIG } from './config.js';
import { LullockAudio } from './audio.js';
import { MoonPuzzle } from './puzzle.js';
import { Dimmer } from './dimmer.js';
import { BreathingCue } from './breath.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');

const audio = new LullockAudio();
const puzzle = new MoonPuzzle();
const dimmer = new Dimmer();
const breath = new BreathingCue();
const renderer = new Renderer(canvas);
renderer.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const session = { puzzle, dimmer, breath };

// A star settles: the room dims a step, the hum quiets, a soft chime sounds.
puzzle.onSettle = (settledCount) => {
  dimmer.stepDown(settledCount);
  audio.setVolumeLevel(CONFIG.volumeLevels[Math.min(settledCount, CONFIG.volumeLevels.length - 1)]);
  audio.chime(settledCount);
  announce(`Star ${settledCount} of ${CONFIG.starCount} rests. The room dims a little.`);
  if (puzzle.complete) {
    dimmer.holdDim();
    breath.start();
    announce('The moon is whole. Breathe in… breathe out…');
  }
};

function announce(message) {
  status.textContent = message;
}

// Back to the bright opening: the moon, the stars, the dim, and the breath
// all reset, and the hum returns to its opening level.
function restart() {
  puzzle.reset();
  dimmer.reset();
  breath.reset();
  audio.setVolumeLevel(CONFIG.volumeLevels[0]);
  announce('Lullock. Turn the moon slowly until its crescent rests on each sleep star.');
}

// ---- input: drag, arrow keys, and the wheel all turn the moon slowly ----

let dragging = false;
let lastX = 0;
const keys = new Set();

function pointerAngle(event) {
  return event.clientX;
}

canvas.addEventListener('pointerdown', (event) => {
  audio.ensureStarted();
  dragging = true;
  puzzle.beginDrag();
  lastX = pointerAngle(event);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const x = pointerAngle(event);
  puzzle.dragBy(x - lastX);
  lastX = x;
});

function endPointer(event) {
  if (!dragging) return;
  dragging = false;
  puzzle.endDrag();
  if (event.pointerId !== undefined && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  audio.ensureStarted();
  puzzle.nudge(event.deltaY > 0 ? 1 : -1);
  // A wheel nudge settles the same way a released drag does.
  puzzle.trySettle();
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (event.key === 'r' || event.key === 'R') {
    // Holding R restarts once, not once per repeat event.
    if (!event.repeat) restart();
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    audio.ensureStarted();
    keys.add(event.key);
  }
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.key);
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') puzzle.trySettle();
});

window.addEventListener('resize', () => renderer.resize());

// ---- screenshot poses: ?shot=start | play | end ---------------------------

function applyShotPose() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot === 'play') {
    // Two stars settled, the room dimmed halfway: the middle of a session.
    puzzle.settled[0] = true;
    puzzle.settled[1] = true;
    puzzle.settledCount = 2;
    puzzle.angle = puzzle.starAngles[1];
    puzzle.targetAngle = puzzle.starAngles[1];
    dimmer.stepDown(2);
    dimmer.light = CONFIG.lightLevels[2];
    dimmer.volume = CONFIG.volumeLevels[2];
    audio.setVolumeLevel(CONFIG.volumeLevels[2]);
  } else if (shot === 'end') {
    // The moon whole, the room at its dimmest, mid-breath.
    puzzle.settled = puzzle.starAngles.map(() => true);
    puzzle.settledCount = CONFIG.starCount;
    dimmer.holdDim();
    dimmer.light = CONFIG.lightLevels[3];
    dimmer.volume = CONFIG.volumeLevels[3];
    breath.start();
    breath.phase = 'out';
    breath.phaseTime = 2;
  }
  // ?shot=start (or nothing) is the opening: nothing to pose.
}

applyShotPose();

// ---- the loop: a calm 60fps, capped steps so a background tab never jumps --

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  let direction = 0;
  if (keys.has('ArrowLeft')) direction -= 1;
  if (keys.has('ArrowRight')) direction += 1;
  if (direction !== 0) puzzle.turnByKeys(dt, direction);

  puzzle.update(dt);
  dimmer.update(dt);
  audio.update(dt);
  breath.update(dt);
  // Once the last breath is done, the moon drifts on its own, barely moving,
  // so the goodnight screen stays alive instead of freezing.
  if (breath.done && !puzzle.idle) puzzle.idle = true;

  renderer.draw(session, now / 1000);
  requestAnimationFrame(frame);
}

announce('Lullock. Turn the moon slowly until its crescent rests on each sleep star.');
requestAnimationFrame(frame);
