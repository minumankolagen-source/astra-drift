// Main: one job — the game loop, screens, and ?shot= staging for screenshots.
import { VIEW, STEP, MISSION } from './config.js';
import { createWorld, resetWorld, stepWorld, tryScan, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { draw } from './render.js';
import { createInput, consumeScan, consumeStart, consumeRestart } from './input.js';
import { stageShot } from './shots.js';
import { setMuted, scanSound, discoverSound, hitSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const statusEl = document.getElementById('status');

const world = createWorld(20261204);
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let lastHull = world.hull;
let lastCargo = world.cargo;
let last = performance.now();
let acc = 0;

function updateMouseWorld() {
  const rect = canvas.getBoundingClientRect();
  const sx = (input.mouseX - rect.left) / rect.width * VIEW.width;
  const sy = (input.mouseY - rect.top) / rect.height * VIEW.height;
  // Camera: same clamp as render.cameraFor, duplicated cheaply here.
  const camX = Math.max(0, Math.min(4200 - VIEW.width, world.player.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(2800 - VIEW.height, world.player.y - VIEW.height / 2));
  input.mouseWorld = { x: sx + camX, y: sy + camY };
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  updateMouseWorld();
  if (consumeRestart(input)) {
    resetWorld(world);
    world.screen = SCREEN_PLAY;
    lastHull = world.hull; lastCargo = world.cargo;
  }
  if (world.screen === SCREEN_TITLE && consumeStart(input)) {
    world.screen = SCREEN_PLAY;
  }
  if (world.screen === SCREEN_PLAY) {
    if (consumeScan(input)) {
      const before = world.cargo;
      const ev = tryScan(world);
      if (ev) {
        if (world.cargo > before) discoverSound(); else scanSound();
      }
    }
    // P toggles pause (handled via keydown listener below).
    acc += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP, input);
      acc -= STEP;
    }
    if (world.hull < lastHull) hitSound();
    lastHull = world.hull; lastCargo = world.cargo;
  } else if ((world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) && consumeStart(input)) {
    resetWorld(world);
    world.screen = SCREEN_PLAY;
  }
  draw(ctx, world);
  const nearest = world.screen === SCREEN_PLAY ? `Fuel ${Math.round(world.fuel)}, cargo ${world.cargo} of ${MISSION.winCargo}.` : world.screen;
  if (statusEl) statusEl.textContent = nearest;
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'p' || e.key === 'P') world.paused = !world.paused;
  if (e.key === 'm' || e.key === 'M') { world.muted = !world.muted; setMuted(world.muted); }
});

// Screenshot mode: stage the scene once, draw once, stop the loop.
if (shot) {
  const staged = stageShot(shot, world);
  void staged;
  draw(ctx, world);
  document.title = `Astra Drift — ${shot}`;
} else {
  requestAnimationFrame(frame);
}
