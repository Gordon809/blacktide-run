// Blacktide Run — ship.js
// The player's sloop "Kestrel": sailing, steering, hull, crew and supplies.

import { SHIP, WORLD, REEFS, ISLANDS } from './config.js';
import { angleDiff, clamp } from './random.js';
import { windPush } from './wind.js';

export function createShip() {
  return {
    x: 700, y: 700,
    heading: -0.6,
    speed: 0,
    sail: 2,                 // sail level 0..3
    hull: SHIP.hullMax,
    crew: 12,
    supplies: 100,
    gold: 60,
    cargo: { rum: 0, spice: 0, silk: 0 },
    cargoCap: 40,
    fireCd: 0,
    repairCd: 0,
    invuln: 0,
    bobT: 0,
    trail: [],               // wake points
  };
}

export function cargoUsed(ship) {
  return ship.cargo.rum + ship.cargo.spice + ship.cargo.silk;
}

export function cargoSlowdown(ship) {
  return 1 - 0.35 * (cargoUsed(ship) / ship.cargoCap);
}

export function reloadTime(ship) {
  // More crew reloads faster; starving crew reloads slower.
  const crewFactor = clamp(ship.crew / 12, 0.5, 1.5);
  const foodFactor = ship.supplies <= 0 ? 1.6 : 1;
  return (SHIP.baseReload / crewFactor) * foodFactor;
}

export function updateShip(ship, input, wind, dt, game) {
  // Sail up / down.
  if (input.pressed.up) ship.sail = clamp(ship.sail + 1, 0, 3);
  if (input.pressed.down) ship.sail = clamp(ship.sail - 1, 0, 3);

  // Steering: rudder turns faster when the ship is moving.
  const steer = (input.keys.left ? -1 : 0) + (input.keys.right ? 1 : 0);
  const speedFrac = clamp(Math.abs(ship.speed) / SHIP.maxSpeed, 0.15, 1);
  ship.heading += steer * SHIP.turnRate * speedFrac * dt;

  // Mouse waypoint: steer toward the clicked point.
  if (input.waypoint) {
    const dx = input.waypoint.x - ship.x;
    const dy = input.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) {
      input.waypoint = null;
    } else {
      const want = Math.atan2(dy, dx);
      const diff = angleDiff(want, ship.heading);
      ship.heading += clamp(diff, -SHIP.turnRate * dt, SHIP.turnRate * dt);
    }
  }

  // Speed: sail level x point of sail x cargo load.
  const target = SHIP.maxSpeed
    * SHIP.sailSteps[ship.sail]
    * windPush(wind, ship.heading)
    * cargoSlowdown(ship);
  const rate = ship.speed < target ? SHIP.accel : SHIP.accel * 1.6;
  ship.speed += clamp(target - ship.speed, -rate * dt, rate * dt);

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;

  // World bounds: soft bounce off the chart edge.
  if (ship.x < 30) { ship.x = 30; ship.heading = Math.PI - ship.heading; }
  if (ship.x > WORLD.w - 30) { ship.x = WORLD.w - 30; ship.heading = Math.PI - ship.heading; }
  if (ship.y < 30) { ship.y = 30; ship.heading = -ship.heading; }
  if (ship.y > WORLD.h - 30) { ship.y = WORLD.h - 30; ship.heading = -ship.heading; }

  // Islands block sailing.
  for (const isle of ISLANDS) {
    const dx = ship.x - isle.x;
    const dy = ship.y - isle.y;
    const d = Math.hypot(dx, dy);
    if (d < isle.r + 14 && d > 0.01) {
      ship.x = isle.x + (dx / d) * (isle.r + 14);
      ship.y = isle.y + (dy / d) * (isle.r + 14);
      ship.speed *= 0.4;
    }
  }

  // Reefs hurt the hull.
  for (const reef of REEFS) {
    const dx = ship.x - reef.x;
    const dy = ship.y - reef.y;
    const d = Math.hypot(dx, dy);
    if (d < reef.r + 12 && ship.invuln <= 0) {
      ship.hull -= SHIP.reefDamage;
      ship.invuln = 1.2;
      ship.speed *= 0.3;
      game.shake = Math.max(game.shake, 8);
      game.addMessage('KARAM! Lambung menghantam karang!');
      game.audio.hit();
    }
  }

  ship.fireCd = Math.max(0, ship.fireCd - dt);
  ship.repairCd = Math.max(0, ship.repairCd - dt);
  ship.invuln = Math.max(0, ship.invuln - dt);
  ship.bobT += dt;

  // Supplies drain with crew size; starving crew weakens the ship.
  ship.supplies = Math.max(0, ship.supplies - dt * (0.25 + ship.crew * 0.02));
  if (ship.supplies <= 0 && ship.crew > 4) {
    ship.crew = Math.max(4, ship.crew - dt * 0.05);
  }

  // Wake trail.
  ship.trail.push({ x: ship.x, y: ship.y, t: 0 });
  if (ship.trail.length > 26) ship.trail.shift();
  for (const p of ship.trail) p.t += dt;
}

// Draw the sloop: one mast, brick-red sail, dark hull, gold trim.
export function drawShip(ctx, ship, time) {
  const bob = Math.sin(ship.bobT * 2.2) * 0.03;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading + Math.PI / 2 + bob);
  // Wake foam at the bow.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-7, 22);
  ctx.lineTo(0, 34 + Math.sin(time * 3) * 3);
  ctx.lineTo(7, 22);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(13, -8, 10, 18);
  ctx.quadraticCurveTo(6, 28, 0, 28);
  ctx.quadraticCurveTo(-6, 28, -10, 18);
  ctx.quadraticCurveTo(-13, -8, 0, -30);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Deck stripe.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-7, -18, 14, 34);
  // Mast + brick-red sail (sail level scales the sail).
  const sailH = 12 + ship.sail * 9;
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(-1.5, -26, 3, 46);
  ctx.fillStyle = '#b3402a';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, -26 + sailH + 14);
  ctx.lineTo(-16, -26 + sailH + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9502f';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, -26 + sailH + 14);
  ctx.lineTo(16, -26 + sailH + 6);
  ctx.closePath();
  ctx.fill();
  // Jolly Roger pennant.
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(13, -23);
  ctx.lineTo(0, -19);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
