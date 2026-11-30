// Blacktide Run — cannon.js
// Broadsides: firing arcs drawn on the water, balls, splashes, smoke, recoil.

import { SHIP } from './config.js';
import { clamp, range } from './random.js';
import { damageEnemy } from './enemy.js';
import { reloadTime } from './ship.js';

export function createShots() {
  return { balls: [], smokes: [], splashes: [] };
}

// Fire one broadside from `from` (ship or enemy) on `side` (-1 port, +1 starboard).
export function fireBroadside(game, from, side, isPlayer) {
  const shots = game.shots;
  const baseAngle = from.heading + (side * Math.PI) / 2;
  const count = isPlayer ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 0.16 + range(game.rng, -0.05, 0.05);
    const a = baseAngle + spread;
    const sx = from.x + Math.cos(baseAngle) * 16;
    const sy = from.y + Math.sin(baseAngle) * 16;
    shots.balls.push({
      x: sx, y: sy,
      vx: Math.cos(a) * SHIP.ballSpeed + Math.cos(from.heading) * (isPlayer ? from.speed : from.speed) * 0.4,
      vy: Math.sin(a) * SHIP.ballSpeed + Math.sin(from.heading) * (isPlayer ? from.speed : from.speed) * 0.4,
      life: SHIP.ballLife,
      fromPlayer: isPlayer,
      dmg: isPlayer ? SHIP.cannonDamage : 8,
    });
  }
  // Muzzle smoke + recoil kick.
  for (let i = 0; i < 4; i++) {
    shots.smokes.push({
      x: from.x + Math.cos(baseAngle) * (20 + i * 8),
      y: from.y + Math.sin(baseAngle) * (20 + i * 8),
      r: 6 + i * 3, t: 0, life: 1.4, // smoke lingers so broadsides read on screen
    });
  }
  if (isPlayer) {
    from.speed -= 14; // recoil
    game.shake = Math.max(game.shake, 4);
    game.audio.cannon();
  } else {
    game.audio.enemyCannon();
  }
  game.aimSide = side;
  game.aimT = 1.2;
}

export function updateShots(game, dt) {
  const shots = game.shots;
  for (const b of shots.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    // Hit an enemy?
    if (b.fromPlayer) {
      for (const e of game.enemies) {
        if (e.sunk) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < 34) {
          damageEnemy(game, e, b.dmg);
          b.life = 0;
          shots.splashes.push({ x: b.x, y: b.y, r: 6, t: 0 });
          game.audio.hit();
          break;
        }
      }
    } else {
      // Hit the player?
      const sh = game.ship;
      if (Math.hypot(b.x - sh.x, b.y - sh.y) < 30 && sh.invuln <= 0) {
        sh.hull -= b.dmg;
        sh.invuln = 0.7;
        b.life = 0;
        game.shake = Math.max(game.shake, 6);
        game.addMessage('Kestrel kena tembak meriam!');
        game.audio.hit();
      }
    }
    // Ball hits the water.
    if (b.life <= 0 && b.x > 0) {
      shots.splashes.push({ x: b.x, y: b.y, r: 5, t: 0 });
    }
  }
  shots.balls = shots.balls.filter((b) => b.life > 0);
  for (const s of shots.smokes) { s.t += dt; s.r += dt * 14; }
  shots.smokes = shots.smokes.filter((s) => s.t < s.life);
  for (const s of shots.splashes) { s.t += dt; s.r += dt * 22; }
  shots.splashes = shots.splashes.filter((s) => s.t < 0.5);
}

// Dashed firing arc on the water: range + spread, for the aiming side.
export function drawAimArc(ctx, ship, side, time) {
  if (!side) return;
  const base = ship.heading + (side * Math.PI) / 2;
  const rangePx = SHIP.cannonRange;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(base);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.85)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, rangePx, -SHIP.cannonSpread - 0.08, SHIP.cannonSpread + 0.08);
  ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-SHIP.cannonSpread) * rangePx, Math.sin(-SHIP.cannonSpread) * rangePx);
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(SHIP.cannonSpread) * rangePx, Math.sin(SHIP.cannonSpread) * rangePx);
  ctx.stroke();
  // Range tick marks.
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 215, 106, 0.9)';
  for (const d of [rangePx * 0.33, rangePx * 0.66, rangePx]) {
    ctx.beginPath(); ctx.arc(d, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawShots(ctx, shots) {
  // Splashes.
  for (const s of shots.splashes) {
    const k = 1 - s.t / 0.5;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.5 * k})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Cannonballs.
  for (const b of shots.balls) {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 100, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.stroke();
  }
  // Smoke puffs.
  for (const s of shots.smokes) {
    const k = 1 - s.t / s.life;
    ctx.fillStyle = `rgba(220, 220, 215, ${0.55 * k})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
}

// Player fires: Q = port, E = starboard, Space = nearest enemy's side.
export function tryPlayerFire(game, side) {
  const ship = game.ship;
  if (game.mode !== 'play' || ship.fireCd > 0) return false;
  ship.fireCd = reloadTime(ship);
  fireBroadside(game, ship, side, true);
  return true;
}

export function nearestEnemySide(game) {
  const ship = game.ship;
  let best = null;
  let bestD = 1e9;
  for (const e of game.enemies) {
    if (e.sunk) continue;
    const d = Math.hypot(e.x - ship.x, e.y - ship.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return 1;
  const toE = Math.atan2(best.y - ship.y, best.x - ship.x);
  const rel = ((toE - ship.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return rel > 0 ? 1 : -1;
}
