// Blacktide Run — main.js
// Game loop + state machine: menu, play, trade, win, lose, pause.

import { WORLD, WIN_GOLD, PORTS, WRECK, STORM, TICKER_LINES } from './config.js';
import { makeRng, pick, clamp } from './random.js';
import { createInput } from './input.js';
import { createWind, updateWind } from './wind.js';
import { createShip, updateShip, drawShip, cargoUsed } from './ship.js';
import { createStorm, updateStorm, drawSea, inStorm } from './sea.js';
import { createEnemies, updateEnemies, drawEnemy } from './enemy.js';
import { createShots, fireBroadside, updateShots, drawShots, drawAimArc, tryPlayerFire, nearestEnemySide } from './cannon.js';
import { rollPrices, nearPort, buyGood, sellGood, hireCrew, buySupplies, repairHull } from './cargo.js';
import { drawHud, hudButtons } from './hud.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const VIEW_W = 1280;
const VIEW_H = 720;

export function createGame(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 1);
  const shot = params.get('shot');
  const rng = makeRng(seed * 7919 + 13);

  const game = {
    view: { w: VIEW_W, h: VIEW_H },
    rng,
    time: 0,
    mode: shot ? 'play' : 'menu',
    showHelp: false,
    dusk: false,
    ship: createShip(),
    wind: createWind(rng),
    storm: createStorm(),
    enemies: createEnemies(rng),
    shots: createShots(),
    loots: [],
    prices: rollPrices(rng),
    messages: [],
    aimSide: null,
    aimT: 0,
    docked: null,
    nearPort: null,
    kills: 0,
    score: 0,
    shake: 0,
    tickerT: 0,
    shotBurst: false,
    autoFire: false,
    highscore: Number(window.localStorage.getItem('blacktide-highscore') || 0),
    input: null,
    audio: createAudio(),
    cam: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
  };

  game.addMessage = function addMessage(text) {
    game.messages.push({ text, t: game.time });
    if (game.messages.length > 6) game.messages.shift();
  };

  game.fireEnemyBroadside = function fireEnemyBroadside(enemy, side) {
    fireBroadside(game, enemy, side, false);
  };

  game.input = createInput(canvas);
  game.input.onKey = (action) => onKeyAction(game, action);
  game.addMessage('Selamat datang di Laut Blacktide, Kapten Mara Voss!');

  if (shot) applyShot(game, shot);
  return game;
}

function onKeyAction(game, action) {
  game.audio.ensure();
  game.audio.startWaves();
  if (action === 'mute') {
    game.audio.muted = !game.audio.muted;
    game.addMessage(game.audio.muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    return;
  }
  if (action === 'help') {
    game.showHelp = !game.showHelp;
    return;
  }
  if (game.mode === 'menu') {
    if (action === 'confirm') game.mode = 'play';
    return;
  }
  if (game.mode === 'win' || game.mode === 'lose') {
    if (action === 'repair' || action === 'confirm') restartGame(game);
    return;
  }
  if (action === 'pause') {
    if (game.mode === 'play') game.mode = 'paused';
    else if (game.mode === 'paused') game.mode = 'play';
    return;
  }
  if (game.mode === 'paused') return;
  if (game.mode === 'trade') {
    if (action === 'dock') undock(game);
    return;
  }
  if (game.mode !== 'play') return;
  if (action === 'fireLeft') tryPlayerFire(game, -1);
  if (action === 'fireRight') tryPlayerFire(game, 1);
  if (action === 'fireNear') tryPlayerFire(game, nearestEnemySide(game));
  if (action === 'dock' && game.nearPort) dock(game, game.nearPort);
  if (action === 'repair') repairHull(game);
}

function dock(game, port) {
  game.docked = port;
  game.nearPort = port;
  game.mode = 'trade';
  game.prices = rollPrices(game.rng);
  game.ship.speed = 0;
  game.addMessage(`Sandar di ${port.name}. Selamat berdagang!`);
  game.audio.coin();
}

function undock(game) {
  game.docked = null;
  game.mode = 'play';
  // Nudge the ship away from the island so it does not stick.
  const ship = game.ship;
  const port = game.nearPort;
  if (port) {
    const dx = ship.x - port.x;
    const dy = ship.y - port.y;
    const d = Math.hypot(dx, dy) || 1;
    ship.x = port.x + (dx / d) * 175;
    ship.y = port.y + (dy / d) * 175;
  }
  game.addMessage('Berlayar lagi!');
}

function restartGame(game) {
  // Reset state in place so the canvas/input listeners stay attached once.
  const rng = game.rng;
  game.time = 0;
  game.mode = 'play';
  game.showHelp = false;
  game.dusk = false;
  game.ship = createShip();
  game.wind = createWind(rng);
  game.storm = createStorm();
  game.enemies = createEnemies(rng);
  game.shots = createShots();
  game.loots = [];
  game.prices = rollPrices(rng);
  game.messages = [];
  game.aimSide = null;
  game.aimT = 0;
  game.docked = null;
  game.nearPort = null;
  game.kills = 0;
  game.score = 0;
  game.shake = 0;
  game.tickerT = 0;
  game.shotBurst = false;
  game.autoFire = false;
  game.input.waypoint = null;
  WRECK.taken = false;
  game.highscore = Number(window.localStorage.getItem('blacktide-highscore') || 0);
  game.addMessage('Selamat datang di Laut Blacktide, Kapten Mara Voss!');
}

function updateScore(game) {
  game.score = Math.floor(game.ship.gold) + game.kills * 50 + (WRECK.taken ? 25 : 0);
  if (game.score > game.highscore) {
    game.highscore = game.score;
    window.localStorage.setItem('blacktide-highscore', String(game.highscore));
  }
}

function update(game, dt) {
  game.time += dt;
  game.aimT = Math.max(0, game.aimT - dt);
  if (game.aimT <= 0 && !game.shotBurst) game.aimSide = null;
  game.shake = Math.max(0, game.shake - dt * 18);

  // Ambient ticker lines.
  game.tickerT += dt;
  if (game.tickerT > 14) {
    game.tickerT = 0;
    game.addMessage(pick(game.rng, TICKER_LINES));
  }

  if (game.mode !== 'play') {
    updateScore(game); // keep the score live on the trade screen too
    return;
  }

  if (game.shotBurst) {
    game.shotBurst = false;
    fireBroadside(game, game.ship, 1, true);
  }

  // Screenshot autopilot: keep firing so balls + smoke are on screen.
  if (game.autoFire && game.ship.fireCd <= 0) tryPlayerFire(game, 1);

  updateWind(game.wind, dt, game.rng);
  updateStorm(game.storm, dt);
  updateShip(game.ship, game.input, game.wind, dt, game);
  updateEnemies(game, dt);
  updateShots(game, dt);

  const ship = game.ship;
  game.nearPort = nearPort(ship);

  // Loot pickup.
  for (const loot of game.loots) {
    loot.t += dt;
    if (Math.hypot(loot.x - ship.x, loot.y - ship.y) < 46) {
      ship.gold += loot.gold;
      game.addMessage(`Jarahan diambil: +${loot.gold} gold!`);
      game.audio.coin();
      loot.taken = true;
    }
  }
  game.loots = game.loots.filter((l) => !l.taken && l.t < 60);

  // Sunken Galleon wreck.
  if (!WRECK.taken && Math.hypot(ship.x - WRECK.x, ship.y - WRECK.y) < 70) {
    WRECK.taken = true;
    ship.gold += WRECK.gold;
    game.addMessage(`Harta Sunken Galleon: +${WRECK.gold} gold!`);
    game.audio.win();
  }

  // Storm damage + push.
  if (inStorm(game.storm, ship.x, ship.y)) {
    ship.hull -= STORM.damage * dt;
    game.shake = Math.max(game.shake, 5);
    ship.x += Math.cos(game.storm.angle) * 26 * dt;
    ship.y += Math.sin(game.storm.angle) * 26 * dt;
    if (Math.random() < dt * 0.3) game.addMessage('Badai menghantam Kestrel!');
  }

  updateScore(game);

  // Win / lose.
  if (ship.gold >= WIN_GOLD) {
    game.mode = 'win';
    game.audio.win();
  } else if (ship.hull <= 0) {
    ship.hull = 0;
    game.mode = 'lose';
    game.audio.lose();
  }
}

function handleClicks(game) {
  let click;
  while ((click = game.input.consumeClick())) {
    game.audio.ensure();
    game.audio.startWaves();
    const btn = hudButtons(game).find(
      (b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h,
    );
    if (btn) {
      handleButton(game, btn.id);
      continue;
    }
    // Click on the sea sets a waypoint.
    if (game.mode === 'play') {
      game.input.waypoint = {
        x: game.cam.x + click.x,
        y: game.cam.y + click.y,
      };
    }
  }
}

function handleButton(game, id) {
  const ship = game.ship;
  if (id === 'start') { game.mode = 'play'; return; }
  if (id === 'restart') { restartGame(game); return; }
  if (id === 'fire-left') { tryPlayerFire(game, -1); return; }
  if (id === 'fire-right') { tryPlayerFire(game, 1); return; }
  if (id === 'sail-up') { ship.sail = clamp(ship.sail + 1, 0, 3); return; }
  if (id === 'sail-down') { ship.sail = clamp(ship.sail - 1, 0, 3); return; }
  if (id === 'dock' && game.nearPort) { dock(game, game.nearPort); return; }
  if (id === 'repair') { repairHull(game); return; }
  if (id === 'undock') { undock(game); return; }
  if (id === 'hire') { hireCrew(game); return; }
  if (id === 'supplies') { buySupplies(game); return; }
  if (id.startsWith('buy-')) {
    const good = id.slice(4);
    if (game.docked) buyGood(game, game.docked.id, good, 1);
    return;
  }
  if (id.startsWith('sell-')) {
    const good = id.slice(5);
    if (game.docked) sellGood(game, game.docked.id, good, 1);
  }
}

function render(game, ctx) {
  // Camera follows the ship, clamped to the world.
  const ship = game.ship;
  const cam = game.cam;
  cam.x = clamp(ship.x - cam.w / 2, 0, WORLD.w - cam.w);
  cam.y = clamp(ship.y - cam.h / 2, 0, WORLD.h - cam.h);
  if (game.shake > 0.2) {
    cam.x += (Math.random() - 0.5) * game.shake;
    cam.y += (Math.random() - 0.5) * game.shake;
  }

  ctx.clearRect(0, 0, cam.w, cam.h);
  drawSea(ctx, cam, game, game.time);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Wake trail.
  for (const p of ship.trail) {
    const k = Math.max(0, 1 - p.t / 2);
    ctx.fillStyle = `rgba(255,255,255,${0.22 * k})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4 + p.t * 4, 0, Math.PI * 2); ctx.fill();
  }

  // Waypoint marker.
  if (game.input.waypoint) {
    const wp = game.input.waypoint;
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wp.x, wp.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wp.x - 14, wp.y); ctx.lineTo(wp.x + 14, wp.y);
    ctx.moveTo(wp.x, wp.y - 14); ctx.lineTo(wp.x, wp.y + 14);
    ctx.stroke();
  }

  // Loot floats.
  for (const loot of game.loots) {
    const bob = Math.sin(game.time * 3 + loot.x) * 3;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(loot.x, loot.y + bob, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#8a5a00';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${loot.gold}g`, loot.x, loot.y + bob - 16);
  }

  // Cannon arc on the water while aiming / just fired.
  if (game.aimSide && game.aimT > 0) drawAimArc(ctx, ship, game.aimSide, game.time);

  drawShip(ctx, ship, game.time);
  for (const e of game.enemies) drawEnemy(ctx, e, game.time);
  drawShots(ctx, game.shots);
  ctx.restore();

  drawHud(ctx, game);
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const game = createGame(canvas);
  window.__blacktide = game; // exposed for play-testing
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleClicks(game);
    update(game, dt);
    render(game, ctx);
    game.input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}

// Boot when the DOM is ready.
const canvas = document.getElementById('game');
if (canvas) startGame(canvas);
