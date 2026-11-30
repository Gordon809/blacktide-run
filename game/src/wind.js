// Blacktide Run — wind.js
// Global wind: slow direction drift, gusts, and the point-of-sail effect.

import { WIND, sailFactor } from './config.js';
import { angleDiff, clamp } from './random.js';

export function createWind(rng) {
  return {
    angle: rng() * Math.PI * 2,   // direction the wind blows TOWARD
    strength: WIND.baseStrength,
    gust: 0,                      // extra strength during a gust
    gustT: 0,
    timer: 0,
    driftDir: rng() > 0.5 ? 1 : -1,
  };
}

export function updateWind(wind, dt, rng) {
  wind.timer += dt;
  // Slow meander of direction.
  wind.angle += wind.driftDir * WIND.driftRate * dt;
  if (rng() < dt * 0.02) wind.driftDir *= -1;
  // Gusts come and go.
  if (wind.gustT > 0) {
    wind.gustT -= dt;
    wind.gust = WIND.gustBoost * Math.min(1, wind.gustT / 1.5 + 0.3);
  } else if (wind.timer > WIND.gustEvery) {
    wind.timer = 0;
    wind.gustT = WIND.gustLength;
    wind.gust = WIND.gustBoost;
  } else {
    wind.gust = 0;
  }
  wind.strength = clamp(
    WIND.baseStrength + Math.sin(wind.timer * 0.35) * 0.12 + wind.gust,
    WIND.minStrength, WIND.maxStrength,
  );
}

// Effective strength the wind has on a ship sailing `heading`.
export function windPush(wind, heading) {
  const toWind = angleDiff(wind.angle, heading);
  return sailFactor(toWind) * (0.55 + 0.45 * wind.strength);
}

// Arrow helpers for the HUD compass.
export function windArrow(wind) {
  return { dx: Math.cos(wind.angle), dy: Math.sin(wind.angle) };
}
