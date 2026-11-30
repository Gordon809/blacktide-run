// Blacktide Run — shots.js
// Autopilot for screenshots: ?shot=start|play|trade|storm&seed=1 stages each shot.

import { PORTS, WRECK } from './config.js';

// Place the game in the exact state a screenshot needs. Called once after
// the game is created, before the first rendered frame.
export function applyShot(game, shot) {
  const ship = game.ship;
  game.mode = 'play';
  game.showHelp = false;

  if (shot === 'start') {
    // Cover: Kestrel mid-sea on the charted ocean, enemy on the horizon,
    // cannon arc visible, full HUD.
    ship.x = 1150; ship.y = 780;
    ship.heading = -0.35;
    ship.sail = 3;
    ship.speed = 120;
    ship.gold = 214;
    ship.cargo = { rum: 12, spice: 8, silk: 4 };
    ship.supplies = 78;
    const e = game.enemies[0];
    e.x = ship.x + 330; e.y = ship.y - 130;
    e.heading = Math.PI + 0.5;
    e.state = 'chase';
    const e2 = game.enemies[1];
    e2.x = ship.x - 420; e2.y = ship.y + 260;
    game.aimSide = 1;
    game.aimT = 99;
    game.addMessage('Angin berubah — perhatikan panah angin.');
    game.addMessage('Musuh mendekat dari timur!');
  } else if (shot === 'play') {
    // Battle: enemy close abeam, broadside arc on the water, balls + smoke.
    ship.x = 1150; ship.y = 780;
    ship.heading = 0.15;
    ship.sail = 2;
    ship.speed = 90;
    ship.gold = 310;
    ship.crew = 16; // faster reload so the second broadside is mid-flight at shot time
    ship.cargo = { rum: 6, spice: 14, silk: 2 };
    const e = game.enemies[0];
    e.x = ship.x + 250; e.y = ship.y - 90;
    e.heading = Math.PI - 0.2;
    e.state = 'chase';
    e.hp = 34;
    const e2 = game.enemies[1];
    e2.x = ship.x + 520; e2.y = ship.y + 200;
    e2.heading = Math.PI + 0.4;
    game.aimSide = 1;
    game.aimT = 99;
    game.shotBurst = true; // main.js fires a broadside on the first frame
    game.autoFire = true; // keep firing so balls + smoke stay on screen
    game.addMessage('HMS Galloway mendekat! Siapkan meriam!');
    game.addMessage('Tembakan meriam terasa berat — recoil!');
  } else if (shot === 'trade') {
    // Docked at Port Sable with the trade panel open.
    const port = PORTS[0];
    ship.x = port.x + 60; ship.y = port.y + 90;
    ship.heading = 2.4;
    ship.sail = 0;
    ship.speed = 0;
    ship.gold = 186;
    ship.cargo = { rum: 4, spice: 10, silk: 6 };
    ship.supplies = 64;
    game.docked = port;
    game.nearPort = port;
    game.mode = 'trade';
    game.addMessage('Sandar di Port Sable. Rum murah di sini!');
  } else if (shot === 'storm') {
    // Dusk sailing near the storm and a reef, wind arrow clear, full HUD.
    game.dusk = true;
    ship.x = 1500; ship.y = 950;
    ship.heading = -0.9;
    ship.sail = 3;
    ship.speed = 130;
    ship.gold = 402;
    ship.cargo = { rum: 8, spice: 6, silk: 12 };
    ship.supplies = 41;
    game.storm.x = ship.x + 330;
    game.storm.y = ship.y - 60;
    const e = game.enemies[1];
    e.x = ship.x - 380; e.y = ship.y - 200;
    e.heading = 0.6;
    e.state = 'chase';
    game.aimSide = -1;
    game.aimT = 99;
    game.addMessage('Badai di barat! Jauhi pusarannya!');
    game.addMessage('Karang di depan — belok!');
  }
  // Keep the wreck unlooted so its gold marker shows on the chart.
  WRECK.taken = false;
}

// The four shots this game offers, for shots.json.
export const SHOT_DEFS = [
  { name: 'start', file: '1-start.jpg', note: 'cover: sailing, chart, crew/cargo panel, enemy, cannon arc' },
  { name: 'play', file: '2-play.jpg', note: 'battle: enemy close, arc on water, balls + smoke' },
  { name: 'trade', file: '3-trade.jpg', note: 'docked at Port Sable, trade panel open' },
  { name: 'storm', file: '4-storm.jpg', note: 'dusk sailing near storm + reef, wind arrow, full HUD' },
];
