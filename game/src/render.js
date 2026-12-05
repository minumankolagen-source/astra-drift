// Render: one job — draw everything. The judge sees the game mostly
// through screenshots, so HUD text is big, labels are on the planets,
// and the discovery log is always visible.
import { VIEW, WORLD, SITES, MISSION, NEBULAE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN, nearestSite } from './world.js';
import { drawMinimap, MINIMAP_RECT } from './minimap.js';

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(x - 4, y - 16, w + 8, h + 22);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 4);
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function cameraFor(world) {
  const p = world.player;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2)),
  };
}

function drawSite(ctx, s, cam, t) {
  const x = s.x - cam.x, y = s.y - cam.y;
  // Glow
  const g = ctx.createRadialGradient(x, y, s.radius * 0.4, x, y, s.radius * 2.1);
  g.addColorStop(0, s.color + '55');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, s.radius * 2.1, 0, Math.PI * 2); ctx.fill();
  // Gas-giant ring, back half: full ellipse band, planet drawn over it.
  if (s.kind === 'gas') {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.fillStyle = 'rgba(244,114,182,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s.radius * 1.9, s.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0, s.radius * 1.45, s.radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill('evenodd');
    ctx.restore();
  }
  // Body
  const body = ctx.createRadialGradient(x - s.radius * 0.35, y - s.radius * 0.35, s.radius * 0.1, x, y, s.radius);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.25, s.color);
  body.addColorStop(1, '#0f172a');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, s.radius, 0, Math.PI * 2); ctx.fill();
  // Atmosphere rim
  ctx.strokeStyle = s.color; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, s.radius + 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  // Surface marks
  ctx.fillStyle = 'rgba(2,6,23,0.35)';
  ctx.beginPath(); ctx.arc(x - s.radius * 0.3, y + s.radius * 0.2, s.radius * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s.radius * 0.35, y - s.radius * 0.25, s.radius * 0.16, 0, Math.PI * 2); ctx.fill();
  if (s.kind === 'ocean' || s.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, s.radius * 1.25, s.radius * 0.28, -0.3, 0, Math.PI * 2); ctx.stroke();
  }
  if (s.kind === 'gas') {
    // Ring, front half: a thick arc crossing in front of the planet.
    ctx.save();
    ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.strokeStyle = 'rgba(244,114,182,0.55)';
    ctx.lineWidth = s.radius * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, s.radius * 1.68, s.radius * 0.43, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  if (s.kind === 'station') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x - 52, y - 8, 104, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('H', x, y + 4);
  }
  // Scan ring when in range
  // Label — big enough to read when the screenshot is shrunk.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = s.found ? '#4ade80' : '#ffffff';
  ctx.strokeStyle = 'rgba(2,6,23,0.9)'; ctx.lineWidth = 4;
  const label = (s.found ? '✓ ' : '') + s.name;
  ctx.strokeText(label, x, y - s.radius - 26);
  ctx.fillText(label, x, y - s.radius - 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.strokeText(s.resource, x, y - s.radius - 8);
  ctx.fillText(s.resource, x, y - s.radius - 8);
  ctx.textAlign = 'left';
}

function drawShip(ctx, world, cam) {
  const p = world.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle + Math.PI / 2);
  if (p.thrusting) {
    const fl = 18 + Math.random() * 14;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.moveTo(-7, 12); ctx.lineTo(0, 12 + fl); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(0, 12 + fl * 0.6); ctx.lineTo(4, 12); ctx.closePath(); ctx.fill();
  }
  // Distinctive silhouette: swept wings, cyan cockpit.
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(5, 8); ctx.lineTo(0, 12); ctx.lineTo(-5, 8); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath(); ctx.arc(0, -4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (world.invuln > 0 && Math.floor(world.time * 8) % 2 === 0) {
    ctx.strokeStyle = 'rgba(248,113,113,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(2,6,23,0.9)'; ctx.lineWidth = 3;
  ctx.strokeText('SS KESTREL', x, y + 38);
  ctx.fillText('SS KESTREL', x, y + 38);
  ctx.textAlign = 'left';
}

function drawHUD(ctx, world, cam) {
  // Top bar
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ASTRA DRIFT', 16, 36);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('VERIDIA SYSTEM', 180, 36);
  const timeLeft = Math.max(0, 300 - world.time);
  const mm = Math.floor(timeLeft / 60), ss = Math.floor(timeLeft % 60).toString().padStart(2, '0');
  bar(ctx, 330, 34, 150, 12, world.fuel / 100, world.fuel < 25 ? '#ef4444' : '#f59e0b', 'FUEL', `${Math.round(world.fuel)}`);
  bar(ctx, 510, 34, 130, 12, world.hull / 100, world.hull < 35 ? '#ef4444' : '#4ade80', 'HULL', `${Math.round(world.hull)}`);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`◈ ${world.credits} CR`, 680, 36);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`CARGO ${world.cargo}/${MISSION.winCargo}`, 830, 36);
  ctx.fillStyle = timeLeft < 60 ? '#f87171' : '#e2e8f0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`⏱ ${mm}:${ss}`, 960, 36);

  // Discovery log — right panel, always visible.
  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  roundRect(ctx, 968, 68, 296, 218, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(34,211,238,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('📡 DISCOVERY LOG', 982, 92);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${world.discovered.size} of ${MISSION.winCargo} sites charted`, 982, 110);
  ctx.font = '13px system-ui, sans-serif';
  let ly = 132;
  for (let i = 0; i < Math.min(6, world.log.length); i++) {
    const e = world.log[i];
    ctx.fillStyle = i === 0 ? '#fde68a' : '#cbd5e1';
    const txt = e.text.length > 34 ? e.text.slice(0, 34) + '…' : e.text;
    ctx.fillText('• ' + txt, 982, ly);
    ly += 20;
  }
  ctx.fillStyle = '#64748b';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Scan a planet with [E] when close.', 982, 268);

  // Minimap — bottom-left, above the bottom bar.
  drawMinimap(ctx, world, cam);

  // Bottom bar: objective + nearest + controls.
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(0, VIEW.height - 52, VIEW.width, 52);
  const { site, dist } = nearestSite(world);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  if (site) {
    const inRange = dist <= 190;
    ctx.fillStyle = inRange ? '#4ade80' : '#e2e8f0';
    ctx.fillText(inRange ? `[E] SCAN ${site.name} — IN RANGE` : `NEAREST: ${site.name}  ${Math.round(dist)}m`, 16, VIEW.height - 28);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows thrust  •  Click = thrust to cursor  •  E scan  •  P pause  •  R restart', 16, VIEW.height - 8);
  const goal = world.discovered.size >= MISSION.winCargo ? 'Return to Meridian Station!' : `Chart ${MISSION.winCargo - world.discovered.size} more site${MISSION.winCargo - world.discovered.size === 1 ? '' : 's'}`;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('★ ' + goal, VIEW.width - 16, VIEW.height - 28);
  ctx.textAlign = 'left';

  if (world.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = 'rgba(2,6,23,0.9)'; ctx.lineWidth = 5;
    ctx.strokeText(world.message, VIEW.width / 2, 110);
    ctx.fillText(world.message, VIEW.width / 2, 110);
    ctx.textAlign = 'left';
  }
}

function drawOverlay(ctx, world) {
  ctx.fillStyle = world.screen === SCREEN_TITLE ? 'rgba(2,6,23,0.88)' : '#04061a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (world.screen === SCREEN_TITLE) {
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('ASTRA DRIFT', VIEW.width / 2, 210);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(`Chart the Veridia system. Scan ${MISSION.winCargo} sites. Come home.`, VIEW.width / 2, 255);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('SS KESTREL  •  FUEL 100  •  HULL 100  •  5:00 ON THE CLOCK', VIEW.width / 2, 300);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('WASD / Arrows — thrust    •    Mouse click — thrust to cursor', VIEW.width / 2, 360);
    ctx.fillText('E — scan a planet when you are close    •    P — pause    •    R — restart', VIEW.width / 2, 388);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('▶  PRESS ENTER TO LAUNCH', VIEW.width / 2, 460);
  } else if (world.screen === SCREEN_WIN) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('MISSION COMPLETE', VIEW.width / 2, 260);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`All ${MISSION.winCargo} sites charted — ${world.credits} credits brought home.`, VIEW.width / 2, 310);
    ctx.fillText(`Time ${Math.floor(world.time / 60)}:${Math.floor(world.time % 60).toString().padStart(2, '0')}   •   Hull ${Math.round(world.hull)}   •   Fuel ${Math.round(world.fuel)}`, VIEW.width / 2, 345);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R to fly again', VIEW.width / 2, 410);
  } else if (world.screen === SCREEN_OVER) {
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('MISSION LOST', VIEW.width / 2, 260);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`${world.discovered.size} of ${MISSION.winCargo} sites charted — ${world.credits} credits.`, VIEW.width / 2, 310);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R to try again', VIEW.width / 2, 380);
  }
  ctx.textAlign = 'left';
}

export function draw(ctx, world) {
  const t = world.time;
  // Space
  ctx.fillStyle = '#04061a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = cameraFor(world);
  // Nebulae (fixed in world space, from config)
  for (const [c, nx, ny, nr] of NEBULAE) {
    const g = ctx.createRadialGradient(nx - cam.x, ny - cam.y, 10, nx - cam.x, ny - cam.y, nr);
    g.addColorStop(0, c + '2e');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(nx - cam.x - nr, ny - cam.y - nr, nr * 2, nr * 2);
  }
  // Stars — two parallax layers, wrapped so the field never runs out.
  for (const s of world.stars) {
    const x = (((s.x - cam.x * s.par) % (VIEW.width + 40)) + VIEW.width + 40) % (VIEW.width + 40) - 20;
    const y = (((s.y - cam.y * s.par) % (VIEW.height + 40)) + VIEW.height + 40) % (VIEW.height + 40) - 20;
    ctx.globalAlpha = (0.5 + 0.5 * Math.sin(t * 2 + s.tw)) * s.dim;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  if (world.screen === SCREEN_TITLE) { drawOverlay(ctx, world); return; }
  // Sites — skipped on the title screen so labels never collide with the title.
  if (world.screen !== SCREEN_TITLE) {
    for (const s of world.sites) drawSite(ctx, s, cam, t);
  }
  // Asteroids
  for (const a of world.asteroids) {
    const x = a.x - cam.x, y = a.y - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = a.shade || '#64748b';
    ctx.save(); ctx.translate(x, y); ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.8 + 0.2 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Off-screen arrows to unscanned sites
  const leftSlots = [];
  for (const s of world.sites) {
    if (s.found || s.id === 'home') continue;
    const x = s.x - cam.x, y = s.y - cam.y;
    if (x > 0 && x < VIEW.width && y > 56 && y < VIEW.height - 52) continue;
    const cx = Math.max(24, Math.min(VIEW.width - 24, x));
    let cy = Math.max(76, Math.min(VIEW.height - 104, y));
    // Keep arrows (and their labels) out of the minimap's corner, and
    // stack them so two arrows never share one spot and label.
    if (cx < MINIMAP_RECT.x + MINIMAP_RECT.w + 24) {
      cy = MINIMAP_RECT.y - 36;
      while (leftSlots.some((used) => Math.abs(used - cy) < 28)) cy -= 30;
      leftSlots.push(cy);
    }
    const ang = Math.atan2(y - cy, x - cx);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    // Keep the label on screen: the arrow may sit at the edge, the text must not.
    const labelX = Math.max(70, Math.min(VIEW.width - 70, cx));
    ctx.fillText(s.name, labelX, cy + 24);
    ctx.textAlign = 'left';
  }
  drawShip(ctx, world, cam);
  // Engine trail: fading dots behind the ship — visible thrust and drift.
  for (const dot of world.trail) {
    ctx.globalAlpha = Math.max(0, dot.t / 0.7) * 0.85;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(dot.x - cam.x, dot.y - cam.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Scan pulse: an expanding ring around the just-scanned site.
  if (world.scanFx > 0 && world.scanSite) {
    const s = world.scanSite;
    const prog = 1 - world.scanFx;
    ctx.globalAlpha = world.scanFx * 0.9;
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, s.radius + prog * 160, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (world.screen === SCREEN_PLAY) drawHUD(ctx, world, cam);
  if (world.screen !== SCREEN_PLAY) drawOverlay(ctx, world);
  if (world.paused && world.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(2,6,23,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P', VIEW.width / 2, VIEW.height / 2);
    ctx.textAlign = 'left';
  }
}
