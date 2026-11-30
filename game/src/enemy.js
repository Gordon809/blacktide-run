// Blacktide Run — enemy.js
// Enemy ships: patrol, chase, broadside, flee when hurt, sink and drop loot.

import { ENEMY_DEFS, WORLD } from './config.js';
import { angleDiff, clamp } from './random.js';

export function createEnemies(rng) {
  return ENEMY_DEFS.map((def) => ({
    ...def,
    hp: def.hp,
    maxHp: def.hp,
    heading: rng() * Math.PI * 2,
    speed: 0,
    wp: 0,
    fireCd: 2 + rng() * 2,
    state: 'patrol', // patrol | chase | flee
    bobT: rng() * 6,
    sunk: false,
    sinkT: 0,
  }));
}

export function updateEnemies(game, dt) {
  const ship = game.ship;
  for (const e of game.enemies) {
    if (e.sunk) {
      e.sinkT += dt;
      continue;
    }
    e.bobT += dt;
    e.fireCd = Math.max(0, e.fireCd - dt);
    const dx = ship.x - e.x;
    const dy = ship.y - e.y;
    const dist = Math.hypot(dx, dy);
    const toShip = Math.atan2(dy, dx);

    // State machine.
    if (e.hp <= e.maxHp * 0.3) e.state = 'flee';
    else if (dist < 520) e.state = 'chase';
    else if (e.state === 'chase' && dist > 700) e.state = 'patrol';

    let wantHeading = e.heading;
    let wantSpeed = e.speed * 0.7;
    if (e.state === 'patrol') {
      const wp = e.waypoints[e.wp];
      const wd = Math.hypot(wp[0] - e.x, wp[1] - e.y);
      if (wd < 60) e.wp = (e.wp + 1) % e.waypoints.length;
      wantHeading = Math.atan2(wp[1] - e.y, wp[0] - e.x);
      wantSpeed = e.speed * 0.75;
    } else if (e.state === 'chase') {
      // Close to broadside range, then hold a parallel course.
      wantHeading = dist > e.range ? toShip : toShip + Math.PI / 2;
      wantSpeed = e.speed;
    } else {
      wantHeading = toShip + Math.PI;
      wantSpeed = e.speed * 1.1;
    }

    const turn = clamp(angleDiff(wantHeading, e.heading), -1.4 * dt, 1.4 * dt);
    e.heading += turn;
    e.speed += clamp(wantSpeed - e.speed, -60 * dt, 60 * dt);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = clamp(e.x, 40, WORLD.w - 40);
    e.y = clamp(e.y, 40, WORLD.h - 40);

    // Broadside: fire when the player is roughly abeam.
    if (e.state === 'chase' && e.fireCd <= 0 && dist < e.range + 60) {
      const side = angleDiff(toShip, e.heading) > 0 ? 1 : -1;
      game.fireEnemyBroadside(e, side);
      e.fireCd = e.reload * (0.9 + game.rng() * 0.3);
    }

    // Ram the player if we bump into them.
    if (dist < 42 && ship.invuln <= 0) {
      ship.hull -= 6;
      ship.invuln = 1.0;
      game.shake = Math.max(game.shake, 7);
      game.addMessage(`${e.name} menabrak Kestrel!`);
      game.audio.hit();
    }
  }
}

// Damage an enemy; returns true when it sinks.
export function damageEnemy(game, enemy, dmg) {
  enemy.hp -= dmg;
  game.addMessage(`${enemy.name} terkena ${dmg} damage!`);
  if (enemy.hp <= 0 && !enemy.sunk) {
    enemy.sunk = true;
    enemy.sinkT = 0;
    game.kills += 1;
    game.score += 50;
    game.loots.push({
      x: enemy.x, y: enemy.y, gold: enemy.loot, kind: 'gold', t: 0,
    });
    game.addMessage(`${enemy.name} TENGGELAM! Jarahan ${enemy.loot} gold mengambang.`);
    game.audio.sink();
    return true;
  }
  return false;
}

export function drawEnemy(ctx, e, time) {
  if (e.sunk) {
    // Sinking: hull slides under the water.
    const k = Math.min(1, e.sinkT / 2.5);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(e.x, e.y + k * 26);
    ctx.rotate(e.heading + Math.PI / 2 + k * 0.5);
    ctx.fillStyle = '#3a2f28';
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(11, 20); ctx.lineTo(-11, 20);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  const bob = Math.sin(e.bobT * 2) * 0.03;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.heading + Math.PI / 2 + bob);
  // Brig: two masts, black/red sail, longer hull than the sloop.
  ctx.fillStyle = '#2e2620';
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.quadraticCurveTo(14, -10, 11, 24);
  ctx.quadraticCurveTo(6, 32, 0, 32);
  ctx.quadraticCurveTo(-6, 32, -11, 24);
  ctx.quadraticCurveTo(-14, -10, 0, -38);
  ctx.fill();
  ctx.strokeStyle = e.sail === '#8c1d18' ? '#c0392b' : '#5a5a6a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(-8, -26, 16, 48);
  // Two masts.
  for (const my of [-20, 8]) {
    ctx.fillStyle = '#241a10';
    ctx.fillRect(-1.5, my - 12, 3, 26);
    ctx.fillStyle = e.sail;
    ctx.beginPath();
    ctx.moveTo(0, my - 12);
    ctx.lineTo(0, my + 8);
    ctx.lineTo(-13, my + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, my - 12);
    ctx.lineTo(0, my + 8);
    ctx.lineTo(13, my + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Name + HP bar.
  ctx.fillStyle = 'rgba(20, 20, 30, 0.8)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(e.name, e.x, e.y - 52);
  const w = 54;
  ctx.fillStyle = '#222';
  ctx.fillRect(e.x - w / 2, e.y - 46, w, 6);
  ctx.fillStyle = e.hp > e.maxHp * 0.3 ? '#c0392b' : '#e67e22';
  ctx.fillRect(e.x - w / 2, e.y - 46, w * (e.hp / e.maxHp), 6);
  // Fleeing flag.
  if (e.state === 'flee') {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('KABUR!', e.x, e.y + 52);
  }
}
