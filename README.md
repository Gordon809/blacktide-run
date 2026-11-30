# ⚓ Blacktide Run

[![Make the best pirate game](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Rank](https://make.fun/badge/best-pirate-game-20261130-1000/Gordon809/blacktide-run/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Reward](https://make.fun/badge/best-pirate-game-20261130-1000/Gordon809/blacktide-run/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

**Blacktide Run** — a complete original pirate game for the [Make the best pirate game](https://make.fun/bounty/best-pirate-game-20261130-1000) bounty on make.fun.

Captain **Mara Voss** sails the sloop **Kestrel** across the charted Blacktide Sea: trade Rum, Spice and Silk between three ports, outrun the storm, dodge the reefs, and sink the navy brig **HMS Galloway** and the privateer **Red Gull** with heavy broadsides. Loot the **Sunken Galleon** and collect **500 gold** before your hull gives out.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step — everything is procedural canvas 2D + WebAudio synth.

| Key | Action |
| --- | --- |
| W / S or ↑ / ↓ | Raise / lower sail (speed) |
| A / D or ← / → | Steer |
| Q / E | Fire port / starboard broadside |
| Space | Fire toward the nearest enemy |
| F | Dock at a nearby port |
| R | Repair hull (8 gold + 10 supplies) |
| Click the sea | Set a waypoint — the ship steers there |
| P / M / H | Pause / mute / help |

## Depth

- **Wind matters**: beam reach is fastest, sailing into the wind is slow; gusts come and go, and the wind arrow + compass always show it.
- **Crew vs cargo**: more crew reloads cannons faster but eats supplies faster; a full hold slows the ship but pays big at market.
- **Trade**: each port buys one good cheap and sells another dear — prices jitter every visit.
- **Combat**: enemies patrol, chase, broadside and flee when hurt; sinking one drops floating loot. Cannon arcs are drawn on the water.
- **Hazards**: moving storm cell, reefs, and a hidden wreck worth 150 gold.

## Structure

- `game/src/config.js` — constants: prices, speeds, ports, enemies
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard + mouse
- `game/src/wind.js` — wind model and point-of-sail
- `game/src/ship.js` — the player's sloop
- `game/src/sea.js` — charted sea, islands, ports, storm, minimap
- `game/src/enemy.js` — enemy AI
- `game/src/cannon.js` — broadsides, arcs, balls, smoke
- `game/src/cargo.js` — trading economy
- `game/src/hud.js` — HUD, panels, menus
- `game/src/audio.js` — WebAudio synth
- `game/src/shots.js` — screenshot autopilot (`?shot=start|play|trade|storm&seed=1`)
- `game/src/main.js` — game loop + state machine
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`

## Screenshots

1. `1-start.jpg` — Kestrel under sail on the charted sea, crew/cargo panel, enemy on the horizon, cannon arc on the water
2. `2-play.jpg` — battle with HMS Galloway: arc, cannonballs, smoke
3. `3-trade.jpg` — docked at Port Sable, trade panel open
4. `4-storm.jpg` — dusk sailing near the storm and a reef

## Referral

Play more make.fun bounties with my referral: https://make.fun/r/5g7k5t7n

## License

MIT — see [LICENSE](LICENSE).
