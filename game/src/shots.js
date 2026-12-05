// Shots: one job — stage deterministic screenshot scenes by playing the
// real rules forward with a simple autopilot, so every frame is what a
// short game really looks like and the same seed gives the same frame.
import { STEP } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN, EVENT_OVER, EVENT_WIN, createWorld, resetWorld, stepWorld, tryScan, nearestSite } from './world.js';

function autopilot(world) {
  const p = world.player;
  let target = null;
  for (const s of world.sites) {
    if (s.id !== 'home' && !s.found) { target = s; break; }
  }
  if (!target) target = world.sites[0]; // home, to finish
  const dx = target.x - p.x, dy = target.y - p.y;
  const dist = Math.hypot(dx, dy);
  const wantSpeed = Math.min(200, Math.max(60, dist * 0.4));
  const dvx = (dist > 0 ? dx / dist : 0) * wantSpeed - p.vx;
  const dvy = (dist > 0 ? dy / dist : 0) * wantSpeed - p.vy;
  const input = { left: false, right: false, up: false, down: false, mouseDown: false, mouseWorld: null };
  if (dvx > 24) input.right = true; else if (dvx < -24) input.left = true;
  if (dvy > 24) input.down = true; else if (dvy < -24) input.up = true;
  // Scan when close enough.
  if (dist - target.radius < 150) {
    const ev = tryScan(world);
    void ev;
  }
  return input;
}

export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'start') {
    // Title over empty deep space, so planet labels never collide with the text.
    world.player.x = 2100; world.player.y = 1400;
    world.screen = SCREEN_TITLE;
    world.time += 5;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'mid') {
    // Approaching the ringed gas giant: freeze just before the Halcyon
    // scan, ship mid-frame with its engine trail, minimap + route line
    // visible, two sites already charted in the log.
    world.screen = SCREEN_PLAY;
    const halcyon = world.sites.find((s) => s.id === 'halcyon');
    for (let i = 0; i < 60 / STEP; i++) {
      const ev = stepWorld(world, STEP, autopilot(world));
      if (ev & (EVENT_OVER | EVENT_WIN)) break;
      const d = Math.hypot(halcyon.x - world.player.x, halcyon.y - world.player.y) - halcyon.radius;
      if (world.cargo >= 2 && d < 260) break;
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY, best: world.credits };
  }
  world.screen = SCREEN_PLAY;
  const limitSec = name === 'end' ? 300 : 60;
  let ev = 0;
  let hero = false;
  for (let i = 0; i < limitSec / STEP; i++) {
    ev = stepWorld(world, STEP, autopilot(world));
    if (ev & (EVENT_OVER | EVENT_WIN)) break;
    // Hero cover: freeze just after the 4th discovery, while the
    // DISCOVERED banner is fresh and the green scan pulse is expanding,
    // so one frame shows ship, planet, pulse, banner, trail and a full log.
    if (name === 'play' && !hero && world.cargo >= 4 && world.messageT > 1.5) {
      hero = true;
      for (let j = 0; j < 12; j++) stepWorld(world, STEP, autopilot(world));
      break;
    }
  }
  const over = world.screen === SCREEN_OVER;
  const win = world.screen === SCREEN_WIN;
  return { screen: win ? SCREEN_WIN : over ? SCREEN_OVER : SCREEN_PLAY, best: world.credits };
}

export { createWorld };
