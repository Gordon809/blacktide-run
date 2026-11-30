// Blacktide Run — sea.js
// The charted sea: parchment-style water, islands, ports, reefs, storm, minimap.

import { WORLD, ISLANDS, REEFS, PORTS, WRECK, STORM } from './config.js';

// Storm state: a moving circle of bad weather.
export function createStorm() {
  return { x: STORM.x, y: STORM.y, r: STORM.r, angle: 0.7, speed: STORM.speed, t: 0 };
}

export function updateStorm(storm, dt) {
  storm.t += dt;
  storm.x += Math.cos(storm.angle) * storm.speed * dt;
  storm.y += Math.sin(storm.angle) * storm.speed * dt;
  if (storm.x < 300 || storm.x > WORLD.w - 300) storm.angle = Math.PI - storm.angle;
  if (storm.y < 300 || storm.y > WORLD.h - 300) storm.angle = -storm.angle;
  storm.x = Math.max(200, Math.min(WORLD.w - 200, storm.x));
  storm.y = Math.max(200, Math.min(WORLD.h - 200, storm.y));
}

export function inStorm(storm, x, y) {
  return Math.hypot(x - storm.x, y - storm.y) < storm.r;
}

// Draw the whole sea inside the camera view (cam = {x, y, w, h} in world coords).
export function drawSea(ctx, cam, game, time) {
  const dusk = game.dusk;
  // Water base.
  const grad = ctx.createLinearGradient(0, 0, 0, cam.h);
  if (dusk) {
    grad.addColorStop(0, '#3d2b52');
    grad.addColorStop(0.55, '#274b63');
    grad.addColorStop(1, '#123a4a');
  } else {
    grad.addColorStop(0, '#1b6f7d');
    grad.addColorStop(0.55, '#14606f');
    grad.addColorStop(1, '#0f4c5c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cam.w, cam.h);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Chart lines: latitude/longitude grid + compass rose.
  ctx.strokeStyle = 'rgba(240, 225, 180, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD.w; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.h); ctx.stroke();
  }
  for (let y = 0; y <= WORLD.h; y += 160) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); ctx.stroke();
  }
  drawCompassRose(ctx, 1280, 800, time);

  // Current lines: gentle flowing curves.
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y0 = 120 + i * 170;
    ctx.beginPath();
    for (let x = 0; x <= WORLD.w; x += 80) {
      const y = y0 + Math.sin(x * 0.004 + i * 1.7 + time * 0.4) * 26;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Sunken Galleon wreck (hidden cove).
  if (!WRECK.taken) drawWreck(ctx, time);

  // Reefs.
  for (const reef of REEFS) drawReef(ctx, reef, time);

  // Islands + ports.
  for (const isle of ISLANDS) drawIsland(ctx, isle, time);
  for (const port of PORTS) drawPort(ctx, port, time);

  // Storm cell.
  drawStorm(ctx, game.storm, time, dusk);

  // Dusk sun on the horizon for the storm shot (placed inside the
  // storm shot's camera view so it actually shows).
  if (dusk) {
    const sg = ctx.createRadialGradient(2050, 660, 10, 2050, 660, 260);
    sg.addColorStop(0, 'rgba(255, 170, 80, 0.85)');
    sg.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(1750, 360, 600, 600);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(2050, 660, 42, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();

  // Vignette for depth.
  const vg = ctx.createRadialGradient(
    cam.w / 2, cam.h / 2, cam.h * 0.42, cam.w / 2, cam.h / 2, cam.h * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, cam.w, cam.h);
}

function drawCompassRose(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(240, 225, 180, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 90 : 62;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240, 225, 180, 0.5)';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -98);
  ctx.fillText('E', 100, 5);
  ctx.fillText('S', 0, 112);
  ctx.fillText('W', -100, 5);
  ctx.restore();
}

function drawIsland(ctx, isle, time) {
  // Sandy shore + green interior.
  ctx.fillStyle = '#d9c08a';
  ctx.beginPath(); ctx.arc(isle.x, isle.y, isle.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fae62';
  ctx.beginPath(); ctx.arc(isle.x, isle.y, isle.r * 0.78, 0, Math.PI * 2); ctx.fill();
  // Palm trees.
  ctx.strokeStyle = '#3d6b2f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + isle.x;
    const px = isle.x + Math.cos(a) * isle.r * 0.4;
    const py = isle.y + Math.sin(a) * isle.r * 0.4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 4, py - 14); ctx.stroke();
    ctx.fillStyle = '#2f6b34';
    ctx.beginPath(); ctx.arc(px + 5, py - 16, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Lapping foam ring.
  ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.15 * Math.sin(time * 2 + isle.x)})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(isle.x, isle.y, isle.r + 5, 0, Math.PI * 2); ctx.stroke();
  // Name label.
  ctx.fillStyle = 'rgba(20, 20, 30, 0.75)';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name, isle.x, isle.y + isle.r + 22);
}

function drawPort(ctx, port, time) {
  // Wooden jetty + houses + flag.
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(port.x - 46, port.y + 18, 92, 12);
  ctx.fillStyle = '#6b4423';
  for (let i = 0; i < 4; i++) ctx.fillRect(port.x - 42 + i * 24, port.y + 14, 4, 18);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(port.x - 34, port.y - 34, 26, 22);
  ctx.fillRect(port.x + 8, port.y - 30, 22, 18);
  ctx.fillStyle = '#a33c2a';
  ctx.beginPath();
  ctx.moveTo(port.x - 36, port.y - 34);
  ctx.lineTo(port.x - 21, port.y - 46);
  ctx.lineTo(port.x - 6, port.y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = port.color;
  ctx.fillRect(port.x + 14, port.y - 52, 3, 22);
  ctx.beginPath();
  ctx.moveTo(port.x + 17, port.y - 52);
  ctx.lineTo(port.x + 34, port.y - 47);
  ctx.lineTo(port.x + 17, port.y - 42);
  ctx.closePath();
  ctx.fill();
  // Docked trader cog silhouette.
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath();
  ctx.moveTo(port.x - 62, port.y + 34);
  ctx.lineTo(port.x - 30, port.y + 34);
  ctx.lineTo(port.x - 34, port.y + 48);
  ctx.lineTo(port.x - 58, port.y + 48);
  ctx.closePath();
  ctx.fill();
  // Port name + blurb.
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name, port.x, port.y - 62);
  ctx.fillStyle = 'rgba(255, 243, 207, 0.8)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(port.blurb, port.x, port.y + 66);
}

function drawReef(ctx, reef, time) {
  ctx.fillStyle = '#5c5148';
  ctx.beginPath();
  ctx.moveTo(reef.x - reef.r, reef.y + reef.r * 0.5);
  ctx.lineTo(reef.x - reef.r * 0.4, reef.y - reef.r * 0.7);
  ctx.lineTo(reef.x + reef.r * 0.3, reef.y - reef.r * 0.4);
  ctx.lineTo(reef.x + reef.r, reef.y + reef.r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(reef.x, reef.y, reef.r + 4 + Math.sin(time * 2) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff5d4d';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠', reef.x, reef.y - reef.r - 6);
}

function drawWreck(ctx, time) {
  const bob = Math.sin(time * 1.4) * 3;
  ctx.save();
  ctx.translate(WRECK.x, WRECK.y + bob);
  ctx.rotate(-0.4);
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(22, 14); ctx.lineTo(-22, 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-14, -30); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, -6, 5 + Math.sin(time * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunken Galleon — 150 gold', WRECK.x, WRECK.y - 44);
}

function drawStorm(ctx, storm, time, dusk) {
  const pulse = 1 + Math.sin(time * 1.8) * 0.04;
  const r = storm.r * pulse;
  const g = ctx.createRadialGradient(storm.x, storm.y, r * 0.2, storm.x, storm.y, r);
  g.addColorStop(0, dusk ? 'rgba(40, 28, 66, 0.85)' : 'rgba(38, 48, 66, 0.8)');
  g.addColorStop(0.8, 'rgba(52, 64, 88, 0.45)');
  g.addColorStop(1, 'rgba(52, 64, 88, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(storm.x, storm.y, r, 0, Math.PI * 2); ctx.fill();
  // Swirling cloud blobs.
  ctx.fillStyle = 'rgba(220, 225, 240, 0.5)';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + time * 0.25;
    const rr = r * 0.55;
    ctx.beginPath();
    ctx.arc(storm.x + Math.cos(a) * rr, storm.y + Math.sin(a) * rr, 26 + (i % 3) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lightning flicker.
  if (Math.sin(time * 5.3) > 0.92) {
    ctx.strokeStyle = 'rgba(255, 244, 160, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(storm.x - 10, storm.y - r * 0.5);
    ctx.lineTo(storm.x + 6, storm.y - r * 0.2);
    ctx.lineTo(storm.x - 4, storm.y + r * 0.05);
    ctx.lineTo(storm.x + 12, storm.y + r * 0.35);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfe6f5';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⛈ STORM', storm.x, storm.y - r - 10);
}

// Minimap chart drawn in screen space (top-left).
export function drawChart(ctx, game, x, y, size) {
  const s = size / WORLD.w;
  ctx.save();
  ctx.translate(x, y);
  // Parchment panel.
  ctx.fillStyle = 'rgba(232, 214, 170, 0.94)';
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size * (WORLD.h / WORLD.w), 8);
  ctx.fill();
  ctx.stroke();
  // Islands.
  ctx.fillStyle = '#7fae62';
  for (const isle of ISLANDS) {
    ctx.beginPath();
    ctx.arc(isle.x * s, isle.y * s, Math.max(3, isle.r * s), 0, Math.PI * 2);
    ctx.fill();
  }
  // Reefs.
  ctx.fillStyle = '#5c5148';
  for (const reef of REEFS) {
    ctx.beginPath();
    ctx.arc(reef.x * s, reef.y * s, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wreck.
  if (!WRECK.taken) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(WRECK.x * s, WRECK.y * s, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Storm.
  ctx.strokeStyle = '#4a5468';
  ctx.beginPath();
  ctx.arc(game.storm.x * s, game.storm.y * s, game.storm.r * s, 0, Math.PI * 2);
  ctx.stroke();
  // Enemies (red dots).
  for (const e of game.enemies) {
    if (e.hp <= 0) continue;
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(e.x * s, e.y * s, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Ports (amber squares).
  ctx.fillStyle = '#8a5a00';
  for (const p of PORTS) ctx.fillRect(p.x * s - 3, p.y * s - 3, 6, 6);
  // Player arrow.
  const sh = game.ship;
  ctx.save();
  ctx.translate(sh.x * s, sh.y * s);
  ctx.rotate(sh.heading + Math.PI / 2);
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Wind arrow on the chart.
  const wx = size - 26, wy = size * (WORLD.h / WORLD.w) - 26;
  ctx.strokeStyle = '#2c4a6b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(game.wind.angle) * 12, wy - Math.sin(game.wind.angle) * 12);
  ctx.lineTo(wx + Math.cos(game.wind.angle) * 12, wy + Math.sin(game.wind.angle) * 12);
  ctx.stroke();
  ctx.fillStyle = '#2c4a6b';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WIND', wx, wy + 22);
  ctx.restore();
}
