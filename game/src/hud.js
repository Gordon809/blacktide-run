// Blacktide Run — hud.js
// HUD: crew/cargo panel, chart, compass, ticker, buttons, menus, trade panel.

import { WIN_GOLD, GOODS } from './config.js';
import { drawChart } from './sea.js';
import { cargoUsed, reloadTime } from './ship.js';
import { tradePanelRect, tradeButtons } from './cargo.js';

const PARCH = '#e8d6aa';
const INK = '#2b2118';
const AMBER = '#d9a441';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(232, 214, 170, ${alpha === undefined ? 0.93 : alpha})`;
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    ctx.beginPath(); ctx.roundRect(x + 1, y + 1, (w - 2) * Math.min(1, frac), h - 2, 2); ctx.fill();
  }
}

export function drawHud(ctx, game) {
  const ship = game.ship;
  const W = game.view.w;
  const H = game.view.h;

  // Chart (top-left).
  drawChart(ctx, game, 14, 14, 190);

  // Objective banner (top-center).
  ctx.fillStyle = 'rgba(28, 28, 34, 0.82)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 210, 12, 420, 34, 8); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`⚓ BLACKTIDE RUN — kumpulkan ${WIN_GOLD} gold`, W / 2, 35);

  // Crew & cargo panel (top-right).
  const px = W - 278, py = 14, pw = 264, ph = 196;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('⚓ Kestrel — Mara Voss', px + 12, py + 24);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#8a5a00'; // dark amber: readable on the parchment panel
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`🪙 Gold: ${Math.floor(ship.gold)} / ${WIN_GOLD}`, px + 12, py + 50);
  ctx.fillStyle = INK;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`👥 Kru: ${Math.floor(ship.crew)} / 20  (reload ${reloadTime(ship).toFixed(1)}s)`, px + 12, py + 74);
  ctx.fillText(`📦 Kargo: ${cargoUsed(ship)} / ${ship.cargoCap}  ${ship.supplies <= 20 ? '⚠' : ''}`, px + 12, py + 96);
  for (const [i, g] of GOODS.entries()) {
    ctx.fillText(`${g.icon} ${g.name}: ${ship.cargo[g.id]}`, px + 14 + i * 82, py + 118);
  }
  ctx.fillText(`🍖 Supplies: ${Math.floor(ship.supplies)}`, px + 12, py + 140);
  // Hull bar.
  ctx.fillText('🛡 Lambung:', px + 12, py + 164);
  bar(ctx, px + 96, py + 152, 140, 14, ship.hull / 100, ship.hull > 50 ? '#4caf50' : ship.hull > 25 ? '#e67e22' : '#c0392b');
  // Speed + wind.
  const kn = Math.abs(ship.speed) * 0.06;
  ctx.fillText(`💨 ${kn.toFixed(1)} knot  •  Layar ${ship.sail}/3`, px + 12, py + 188);

  // Wind compass (below the chart).
  const cx = 109, cy = 236;
  ctx.fillStyle = 'rgba(28, 28, 34, 0.82)';
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = '#7fd4e6';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(game.wind.angle) * 22, cy - Math.sin(game.wind.angle) * 22);
  ctx.lineTo(cx + Math.cos(game.wind.angle) * 22, cy + Math.sin(game.wind.angle) * 22);
  ctx.stroke();
  ctx.fillStyle = '#7fd4e6';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(game.wind.angle) * 22, cy + Math.sin(game.wind.angle) * 22, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANGIN', cx, cy + 48);

  // Ticker (bottom-left).
  ctx.textAlign = 'left';
  ctx.font = '15px Georgia, serif';
  game.messages.slice(-3).forEach((m, i) => {
    const age = game.time - m.t;
    const alpha = Math.max(0, 1 - age / 7);
    ctx.fillStyle = `rgba(28, 28, 34, ${0.75 * alpha})`;
    const tw = ctx.measureText(m.text).width + 18;
    ctx.beginPath(); ctx.roundRect(14, H - 96 + i * 26, tw, 22, 6); ctx.fill();
    ctx.fillStyle = `rgba(255, 243, 207, ${alpha})`;
    ctx.fillText(m.text, 23, H - 80 + i * 26);
  });

  // Score + kills (bottom-right, above buttons).
  ctx.fillStyle = 'rgba(28, 28, 34, 0.8)';
  ctx.beginPath(); ctx.roundRect(W - 250, H - 118, 236, 26, 6); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Skor: ${game.score}   •   Musuh tenggelam: ${game.kills}`, W - 22, H - 100);

  drawButtons(ctx, game);
  if (game.mode === 'trade') drawTradePanel(ctx, game);
  if (game.mode === 'menu') drawMenu(ctx, game);
  if (game.mode === 'win') drawEndScreen(ctx, game, true);
  if (game.mode === 'lose') drawEndScreen(ctx, game, false);
  if (game.mode === 'paused') drawPaused(ctx, game);
  if (game.showHelp) drawHelp(ctx, game);
}

// Clickable buttons for the current state (screen coords).
export function hudButtons(game) {
  const W = game.view.w;
  const H = game.view.h;
  const buttons = [];
  if (game.mode === 'play') {
    buttons.push({ id: 'fire-left', label: '◀ MERIAM (Q)', x: W - 256, y: H - 86, w: 120, h: 40 });
    buttons.push({ id: 'fire-right', label: 'MERIAM (E) ▶', x: W - 126, y: H - 86, w: 116, h: 40 });
    buttons.push({ id: 'sail-up', label: '▲ LAYAR (W)', x: W - 256, y: H - 40, w: 120, h: 30 });
    buttons.push({ id: 'sail-down', label: '▼ LAYAR (S)', x: W - 126, y: H - 40, w: 116, h: 30 });
    if (game.nearPort) buttons.push({ id: 'dock', label: '⚓ SANDAR (F)', x: W / 2 - 70, y: H - 46, w: 140, h: 36 });
    if (game.ship.hull < 100) buttons.push({ id: 'repair', label: '🔧 REPAIR (R)', x: W / 2 + 80, y: H - 46, w: 130, h: 36 });
  }
  if (game.mode === 'trade') buttons.push(...tradeButtons(game));
  if (game.mode === 'menu') buttons.push({ id: 'start', label: '⛵ MULAI BERLAYAR', x: W / 2 - 130, y: 470, w: 260, h: 48 });
  if (game.mode === 'win' || game.mode === 'lose') {
    buttons.push({ id: 'restart', label: '↻ MAIN LAGI (R)', x: W / 2 - 110, y: 480, w: 220, h: 44 });
  }
  return buttons;
}

function drawButtons(ctx, game) {
  for (const b of hudButtons(game)) {
    const hover = game.input.mouse.x >= b.x && game.input.mouse.x <= b.x + b.w
      && game.input.mouse.y >= b.y && game.input.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#f0c95c' : 'rgba(28, 28, 34, 0.85)';
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hover ? INK : '#ffd76a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
  }
}

function drawTradePanel(ctx, game) {
  const port = game.docked;
  if (!port) return;
  const p = tradePanelRect();
  ctx.fillStyle = 'rgba(10, 10, 16, 0.55)';
  ctx.fillRect(0, 0, game.view.w, game.view.h);
  panel(ctx, p.x, p.y, p.w, p.h, 0.97);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`⚓ ${port.name} — Pasar`, p.x + 24, p.y + 38);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(port.blurb, p.x + 24, p.y + 62);
  ctx.fillStyle = '#8a5a00';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`🪙 Gold: ${Math.floor(game.ship.gold)}`, p.x + 24, p.y + 92);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Barang', p.x + 24, p.y + 126);
  ctx.fillText('Beli', p.x + 300, p.y + 126);
  ctx.fillText('Jual', p.x + 400, p.y + 126);
  ctx.fillText('Punya', p.x + 500, p.y + 126);
  GOODS.forEach((g, i) => {
    const y = p.y + 150 + i * 78;
    const pr = game.prices[port.id][g.id];
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0)';
    ctx.fillRect(p.x + 12, y - 18, p.w - 24, 62);
    ctx.fillStyle = INK;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`${g.icon} ${g.name}`, p.x + 24, y + 12);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#2f6b34';
    ctx.fillText(`${pr.buy}g`, p.x + 300, y + 12);
    ctx.fillStyle = '#8a5a00';
    ctx.fillText(`${pr.sell}g`, p.x + 400, y + 12);
    ctx.fillStyle = INK;
    ctx.fillText(`${game.ship.cargo[g.id]}`, p.x + 500, y + 12);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#5a4a32';
    ctx.fillText('Klik BELI / JUAL — 1 unit per klik.', p.x + 24, y + 34);
  });
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#5a4a32';
  ctx.fillText(`Kru: ${Math.floor(game.ship.crew)}  •  Supplies: ${Math.floor(game.ship.supplies)}  •  Kargo: ${cargoUsed(game.ship)}/${game.ship.cargoCap}`, p.x + 24, p.y + 392);
  ctx.fillStyle = '#8a5a00';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('Tips: beli murah di sini, jual mahal di pelabuhan lain.', p.x + 24, p.y + 470);
}

function drawMenu(ctx, game) {
  const W = game.view.w;
  const H = game.view.h;
  ctx.fillStyle = 'rgba(8, 14, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚓ BLACKTIDE RUN', W / 2, 170);
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Kapten Mara Voss dan sloop Kestrel mengarungi Laut Blacktide.', W / 2, 210);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Dagang Rum, Spice & Silk antar tiga pelabuhan. Tenggelamkan HMS Galloway', W / 2, 260);
  ctx.fillText('dan Red Gull, jarah Sunken Galleon — kumpulkan 500 gold sebelum lambung hancur.', W / 2, 288);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#7fd4e6';
  ctx.fillText('W/S layar  •  A/D kemudi  •  Q/E meriam  •  F sandar  •  R repair  •  klik laut = waypoint', W / 2, 340);
  ctx.fillText('Angin mengubah kecepatanmu — beam reach paling cepat, melawan angin paling lambat.', W / 2, 372);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`High score: ${game.highscore}`, W / 2, 420);
  drawButtons(ctx, game);
}

function drawEndScreen(ctx, game, won) {
  const W = game.view.w;
  const H = game.view.h;
  ctx.fillStyle = won ? 'rgba(20, 40, 20, 0.72)' : 'rgba(40, 12, 12, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? '🏴‍☠️ LEGEND OF THE BLACKTIDE!' : '🌊 KESTREL TENGGELAM…', W / 2, 220);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(won
    ? 'Mara Voss mengumpulkan 500 gold. Laut Blacktide miliknya!'
    : 'Lambung hancur. Laut mengambil kapalnya — tapi bukan legendanya.', W / 2, 272);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Skor akhir: ${game.score}   •   Gold: ${Math.floor(game.ship.gold)}   •   Musuh tenggelam: ${game.kills}`, W / 2, 330);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`High score: ${game.highscore}`, W / 2, 372);
  ctx.fillStyle = '#7fd4e6';
  ctx.fillText('Tekan R atau klik MAIN LAGI untuk berlayar kembali.', W / 2, 420);
  drawButtons(ctx, game);
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(8, 14, 24, 0.6)';
  ctx.fillRect(0, 0, game.view.w, game.view.h);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏸ JEDA', game.view.w / 2, game.view.h / 2 - 10);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Tekan P untuk lanjut berlayar.', game.view.w / 2, game.view.h / 2 + 30);
}

function drawHelp(ctx, game) {
  const W = game.view.w;
  const H = game.view.h;
  ctx.fillStyle = 'rgba(10, 10, 16, 0.7)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 280, H / 2 - 200, 560, 400, 0.97);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('⚓ Bantuan — Blacktide Run', W / 2 - 256, H / 2 - 164);
  ctx.font = '16px Georgia, serif';
  const lines = [
    'W / ↑ — layar naik (lebih cepat)      S / ↓ — layar turun',
    'A / D — kemudi kiri / kanan',
    'Q — broadside kiri   E — broadside kanan',
    'Space — tembak ke sisi musuh terdekat',
    'F — sandar di pelabuhan (saat dekat)',
    'R — repair lambung (8 gold + 10 supplies)',
    'Klik di laut — set waypoint, kapal belok ke sana',
    'P — jeda    M — bisu    H — tutup bantuan ini',
    '',
    'Menang: gold ≥ 500. Kalah: lambung 0.',
    'Kru banyak = reload cepat, tapi supplies cepat habis.',
    'Kargo penuh = lambat, tapi untung dagang besar.',
    'Hati-hati karang & badai. Jual mahal, beli murah!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2 - 256, H / 2 - 130 + i * 26));
}
