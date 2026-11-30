// Blacktide Run — cargo.js
// Trading economy: per-port prices, buy/sell, crew & cargo panel data.

import { PORTS, GOODS } from './config.js';
import { range } from './random.js';
import { cargoUsed } from './ship.js';

export function rollPrices(rng) {
  // Each visit jitters prices a little around the port's base/sell values.
  const prices = {};
  for (const p of PORTS) {
    prices[p.id] = {};
    for (const g of GOODS) {
      prices[p.id][g.id] = {
        buy: Math.max(1, Math.round(p.base[g.id] * range(rng, 0.9, 1.15))),
        sell: Math.max(1, Math.round(p.sell[g.id] * range(rng, 0.9, 1.12))),
      };
    }
  }
  return prices;
}

export function nearPort(ship) {
  for (const p of PORTS) {
    if (Math.hypot(ship.x - p.x, ship.y - p.y) < 170) return p;
  }
  return null;
}

export function buyGood(game, portId, goodId, qty) {
  const ship = game.ship;
  const price = game.prices[portId][goodId].buy;
  const room = ship.cargoCap - cargoUsed(ship);
  const n = Math.min(qty, room, Math.floor(ship.gold / price));
  if (n <= 0) return 0;
  ship.cargo[goodId] += n;
  ship.gold -= n * price;
  game.audio.coin();
  game.addMessage(`Beli ${n} ${goodId} @ ${price} gold.`);
  return n;
}

export function sellGood(game, portId, goodId, qty) {
  const ship = game.ship;
  const price = game.prices[portId][goodId].sell;
  const n = Math.min(qty, ship.cargo[goodId]);
  if (n <= 0) return 0;
  ship.cargo[goodId] -= n;
  ship.gold += n * price;
  game.audio.coin();
  game.addMessage(`Jual ${n} ${goodId} @ ${price} gold.`);
  return n;
}

// Hire one crew member for 15 gold (needs a free berth, max 20).
export function hireCrew(game) {
  const ship = game.ship;
  if (ship.crew >= 20 || ship.gold < 15) return false;
  ship.crew += 1;
  ship.gold -= 15;
  game.audio.coin();
  game.addMessage('Kru baru bergabung! Reload meriam lebih cepat.');
  return true;
}

// Buy 25 supplies for 10 gold.
export function buySupplies(game) {
  const ship = game.ship;
  if (ship.gold < 10 || ship.supplies >= 100) return false;
  ship.supplies = Math.min(100, ship.supplies + 25);
  ship.gold -= 10;
  game.audio.coin();
  game.addMessage('Supplies +25.');
  return true;
}

// Repair the hull: 8 gold + 10 supplies for 25 hull.
export function repairHull(game) {
  const ship = game.ship;
  if (ship.repairCd > 0) return false;
  if (ship.hull >= 100 || ship.gold < 8 || ship.supplies < 10) return false;
  ship.hull = Math.min(100, ship.hull + 25);
  ship.gold -= 8;
  ship.supplies -= 10;
  ship.repairCd = 1;
  game.audio.repair();
  game.addMessage('Lambung diperbaiki +25.');
  return true;
}

// Trade panel layout (screen space) — shared by hud.js and main.js clicks.
export function tradePanelRect() {
  return { x: 330, y: 120, w: 620, h: 480 };
}

// Buttons inside the trade panel, in screen coords.
export function tradeButtons(game) {
  const panel = tradePanelRect();
  const port = game.docked;
  const buttons = [];
  if (!port) return buttons;
  GOODS.forEach((g, i) => {
    const y = panel.y + 150 + i * 78;
    buttons.push({ id: `buy-${g.id}`, label: `BELI`, x: panel.x + 330, y, w: 90, h: 34 });
    buttons.push({ id: `sell-${g.id}`, label: `JUAL`, x: panel.x + 430, y, w: 90, h: 34 });
  });
  buttons.push({ id: 'hire', label: 'REKRUT KRU (15g)', x: panel.x + 30, y: panel.y + 400, w: 180, h: 36 });
  buttons.push({ id: 'supplies', label: 'SUPPLIES +25 (10g)', x: panel.x + 230, y: panel.y + 400, w: 190, h: 36 });
  buttons.push({ id: 'repair', label: 'REPAIR +25 (8g)', x: panel.x + 440, y: panel.y + 400, w: 160, h: 36 });
  buttons.push({ id: 'undock', label: '⛵ BERLAYAR', x: panel.x + 220, y: panel.y + 444 - 8, w: 180, h: 34 });
  return buttons;
}
