// World: one job — the simulation. Physics, fuel, scanning, harvesting,
// asteroids, win/lose. No drawing here, no input here.
import { WORLD, SHIP, MISSION, SITES, ASTEROID_COUNT, STAR_COUNT, STEP } from './config.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';
export const EVENT_OVER = 1;
export const EVENT_WIN = 2;
export const EVENT_SCAN = 4;

export function createWorld(seed = 20261204) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    // Two parallax layers: far stars drift slowly and look dim/small,
    // near stars drift faster and look bright/big.
    const layer = rng() < 0.55 ? 0 : 1;
    stars.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: layer === 0 ? 0.6 + rng() * 0.8 : 1.2 + rng() * 1.3,
      tw: rng() * Math.PI * 2,
      par: layer === 0 ? 0.25 : 0.55,
      dim: layer === 0 ? 0.55 : 1,
    });
  }
  const SHADES = ['#475569', '#64748b', '#7c8aa0', '#3f4c63'];
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    let x, y, ok = false;
    while (!ok) {
      x = 200 + rng() * (WORLD.width - 400);
      y = 200 + rng() * (WORLD.height - 400);
      ok = SITES.every((s) => Math.hypot(s.x - x, s.y - y) > s.radius + 120);
    }
    asteroids.push({ x, y, vx: (rng() - 0.5) * 24, vy: (rng() - 0.5) * 24, r: 10 + rng() * 24, rot: rng() * Math.PI * 2, vr: (rng() - 0.5) * 0.4, shade: SHADES[i % SHADES.length] });
  }
  const world = {
    seed, rng, stars, asteroids,
    time: 0,
    screen: SCREEN_TITLE,
    player: { x: 500, y: 1310, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: MISSION.startFuel,
    hull: MISSION.startHull,
    credits: 0,
    cargo: 0,
    discovered: new Set(),
    log: [
      { t: 0, text: `Launch from Meridian Station. Scan ${MISSION.winCargo} sites, then come home.` },
      { t: 0, text: 'Route: Aurelia, Thalassa, Halcyon, Veskar, Lumen, Orpheus.' },
    ],
    scanCooldown: 0,
    invuln: 0,
    thrustFx: 0,
    scanFx: 0,
    scanSite: null,
    trail: [],
    message: '',
    messageT: 0,
    paused: false,
    muted: false,
  };
  world.sites = SITES.map((s) => ({ ...s, found: false }));
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.sites = fresh.sites;
  world.discovered = fresh.discovered;
  world.log = fresh.log;
}

export function nearestSite(world) {
  const p = world.player;
  let best = null, bestD = Infinity;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - p.x, s.y - p.y) - s.radius;
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: bestD };
}

export function tryScan(world) {
  if (world.screen !== SCREEN_PLAY || world.scanCooldown > 0) return 0;
  const { site, dist } = nearestSite(world);
  if (!site || dist > SHIP.scanRange) return 0;
  world.scanCooldown = SHIP.scanCooldownSec;
  if (site.id === 'home') {
    world.fuel = MISSION.startFuel;
    world.log.unshift({ t: world.time, text: 'Docked at Meridian — tanks refilled to 100.' });
    world.message = 'REFUELLED — FUEL 100'; world.messageT = 2;
    return EVENT_SCAN;
  }
  if (site.found) {
    world.log.unshift({ t: world.time, text: `${site.name} already charted.` });
    return EVENT_SCAN;
  }
  site.found = true;
  world.discovered.add(site.id);
  world.cargo += 1;
  world.credits += site.amount;
  world.fuel = Math.min(100, Math.max(0, world.fuel - SHIP.scanFuel + 12));
  world.scanFx = 1;
  world.scanSite = site;
  world.log.unshift({ t: world.time, text: `DISCOVERED ${site.name} — ${site.resource} +${site.amount} cr` });
  world.message = `DISCOVERED ${site.name}!  +${site.amount} CR`; world.messageT = 2.5;
  if (world.discovered.size >= MISSION.winCargo) {
    world.log.unshift({ t: world.time, text: `All ${MISSION.winCargo} sites charted. Return to Meridian Station!` });
    world.message = 'ALL SITES CHARTED — RETURN HOME'; world.messageT = 3;
  }
  return EVENT_SCAN;
}

export function stepWorld(world, dt, input) {
  if (world.screen !== SCREEN_PLAY || world.paused) return 0;
  world.time += dt;
  world.scanCooldown = Math.max(0, world.scanCooldown - dt);
  world.invuln = Math.max(0, world.invuln - dt);
  world.messageT = Math.max(0, world.messageT - dt);
  world.scanFx = Math.max(0, world.scanFx - dt * 0.7);
  // Engine trail: fading dots behind the ship, newest last.
  for (const dot of world.trail) dot.t -= dt;
  world.trail = world.trail.filter((dot) => dot.t > 0);
  // (trail lifetime is 0.7s; fade uses that as its denominator in render)
  const p = world.player;

  // Thrust: keyboard or mouse-hold toward cursor (in world coords).
  let ax = 0, ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.mouseDown && input.mouseWorld) {
    const dx = input.mouseWorld.x - p.x, dy = input.mouseWorld.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) { ax += dx / d; ay += dy / d; }
  }
  const mag = Math.hypot(ax, ay);
  if (mag > 0 && world.fuel > 0) {
    ax /= mag; ay /= mag;
    p.vx += ax * SHIP.accel * dt;
    p.vy += ay * SHIP.accel * dt;
    p.angle = Math.atan2(ay, ax);
    world.fuel = Math.max(0, world.fuel - SHIP.thrustFuelPerSec * dt);
    world.thrustFx = 1;
    p.thrusting = true;
    const bx = p.x - Math.cos(p.angle) * 18, by = p.y - Math.sin(p.angle) * 18;
    world.trail.push({ x: bx, y: by, t: 0.7 });
    if (world.trail.length > 56) world.trail.shift();
  } else {
    p.thrusting = false;
    world.thrustFx = Math.max(0, world.thrustFx - dt * 4);
  }
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > SHIP.maxSpeed) { p.vx *= SHIP.maxSpeed / sp; p.vy *= SHIP.maxSpeed / sp; }
  p.vx *= (1 - SHIP.drag * dt);
  p.vy *= (1 - SHIP.drag * dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  // Soft world bounds: bounce gently.
  if (p.x < 40) { p.x = 40; p.vx = Math.abs(p.vx) * 0.5; }
  if (p.x > WORLD.width - 40) { p.x = WORLD.width - 40; p.vx = -Math.abs(p.vx) * 0.5; }
  if (p.y < 40) { p.y = 40; p.vy = Math.abs(p.vy) * 0.5; }
  if (p.y > WORLD.height - 40) { p.y = WORLD.height - 40; p.vy = -Math.abs(p.vy) * 0.5; }

  // Asteroids drift and hurt on impact.
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.x < 0) a.x += WORLD.width; if (a.x > WORLD.width) a.x -= WORLD.width;
    if (a.y < 0) a.y += WORLD.height; if (a.y > WORLD.height) a.y -= WORLD.height;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d < a.r + SHIP.radius && world.invuln <= 0) {
      world.hull -= 18;
      world.invuln = 1.2;
      world.log.unshift({ t: world.time, text: 'Hull hit by asteroid! −18 hull.' });
      // Push ship away from the rock.
      const nx = (p.x - a.x) / (d || 1), ny = (p.y - a.y) / (d || 1);
      p.vx += nx * 160; p.vy += ny * 160;
      if (world.hull <= 0) {
        world.hull = 0;
        world.screen = SCREEN_OVER;
        return EVENT_OVER;
      }
    }
  }

  // Win: all 5 discovered AND back at home.
  const home = world.sites[0];
  if (world.discovered.size >= MISSION.winCargo && Math.hypot(home.x - p.x, home.y - p.y) - home.radius < 60) {
    world.screen = SCREEN_WIN;
    return EVENT_WIN;
  }
  // Lose: timer out, or fuel out far from home.
  if (world.time >= MISSION.timeSec) {
    world.screen = SCREEN_OVER;
    world.log.unshift({ t: world.time, text: 'Mission timer expired.' });
    return EVENT_OVER;
  }
  if (world.fuel <= 0 && Math.hypot(home.x - p.x, home.y - p.y) - home.radius > 120) {
    // Drifting: give the player a slow coast, then strand them.
    if (Math.hypot(p.vx, p.vy) < 12) {
      world.screen = SCREEN_OVER;
      world.log.unshift({ t: world.time, text: 'Out of fuel, adrift in the dark.' });
      return EVENT_OVER;
    }
  }
  return 0;
}

export { STEP };
