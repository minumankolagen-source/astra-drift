// Minimap: one job — the Veridia system at a glance in the bottom-left HUD.
// The 4200x2800 world is scaled into a 220x150 panel: sites as dots
// (amber = unscanned, green = charted, cyan = home), the ship as a white
// triangle, a dashed route line to the next target, and the camera
// viewport as a rectangle.
import { VIEW, WORLD } from './config.js';

const W = 220, H = 150;
const X = 16, Y = VIEW.height - 52 - 12 - H;

export const MINIMAP_RECT = { x: X, y: Y, w: W, h: H };

export function drawMinimap(ctx, world, cam) {
  const scale = Math.min((W - 16) / WORLD.width, (H - 30) / WORLD.height);
  const ox = X + (W - WORLD.width * scale) / 2;
  const oy = Y + 20 + (H - 20 - WORLD.height * scale) / 2;
  const mx = (wx) => ox + wx * scale;
  const my = (wy) => oy + wy * scale;

  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  ctx.fillRect(X, Y, W, H);
  ctx.strokeStyle = 'rgba(34,211,238,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(X + 0.5, Y + 0.5, W - 1, H - 1);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⬢ VERIDIA MAP', X + 8, Y + 14);

  // Route line: ship -> next unscanned site (or home when all charted).
  let target = null;
  for (const s of world.sites) {
    if (s.id !== 'home' && !s.found) { target = s; break; }
  }
  if (!target) target = world.sites[0];
  if (target) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(226,232,240,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx(world.player.x), my(world.player.y));
    ctx.lineTo(mx(target.x), my(target.y));
    ctx.stroke();
    ctx.restore();
  }

  // Sites.
  for (const s of world.sites) {
    ctx.fillStyle = s.id === 'home' ? '#22d3ee' : s.found ? '#4ade80' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(mx(s.x), my(s.y), s.id === 'home' ? 4 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx(cam.x), my(cam.y), VIEW.width * scale, VIEW.height * scale);

  // Ship: white triangle pointing along its heading.
  ctx.save();
  ctx.translate(mx(world.player.x), my(world.player.y));
  ctx.rotate(world.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath();
  ctx.fill();
  ctx.restore();
}
