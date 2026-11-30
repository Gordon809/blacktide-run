// Blacktide Run — audio.js
// WebAudio synth only: cannon boom, splashes, coins, hits, wind. No audio files.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    started: false,
  };

  audio.ensure = function ensure() {
    if (!audio.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        audio.ctx = new AC();
      } catch (e) {
        audio.ctx = null;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    audio.started = true;
  };

  function noiseBurst(dur, freq, gain, type) {
    if (!audio.ctx || audio.muted) return;
    const ctx = audio.ctx;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'lowpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  function blip(freq, dur, gain, type) {
    if (!audio.ctx || audio.muted) return;
    const ctx = audio.ctx;
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  audio.cannon = function cannon() {
    noiseBurst(0.5, 320, 0.5);
    blip(70, 0.35, 0.4, 'sine');
  };

  audio.enemyCannon = function enemyCannon() {
    noiseBurst(0.4, 260, 0.25);
  };

  audio.hit = function hit() {
    noiseBurst(0.25, 900, 0.35, 'bandpass');
    blip(140, 0.15, 0.3, 'square');
  };

  audio.coin = function coin() {
    blip(880, 0.09, 0.25);
    setTimeout(() => blip(1320, 0.12, 0.22), 70);
  };

  audio.sink = function sink() {
    noiseBurst(0.9, 500, 0.4);
    blip(90, 0.8, 0.3, 'sine');
  };

  audio.repair = function repair() {
    blip(520, 0.1, 0.2, 'triangle');
    setTimeout(() => blip(660, 0.12, 0.2, 'triangle'), 90);
  };

  audio.win = function win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.25, 0.25), i * 130));
  };

  audio.lose = function lose() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.3, 0.22, 'triangle'), i * 160));
  };

  // Soft looping sea wash, started once on first user gesture.
  audio.startWaves = function startWaves() {
    if (!audio.ctx || audio.muted || audio.waveSrc) return;
    const ctx = audio.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 3;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
    audio.waveSrc = src;
  };

  return audio;
}
