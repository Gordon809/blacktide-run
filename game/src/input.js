// Blacktide Run — input.js
// Keyboard + mouse input: held keys, pressed edges, click queue, waypoint.

export function createInput(canvas) {
  const input = {
    keys: Object.create(null),
    pressed: Object.create(null),
    mouse: { x: 0, y: 0, down: false },
    clicks: [],          // {x, y} in canvas pixels, consumed by the game each frame
    waypoint: null,      // {x, y} world coords, or null
    onKey: null,         // callback(code) for single-press actions
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyQ: 'fireLeft', KeyE: 'fireRight',
    Space: 'fireNear', KeyF: 'dock', KeyR: 'repair',
    KeyP: 'pause', KeyM: 'mute', KeyH: 'help', KeyR: 'repair',
    Enter: 'confirm',
  };

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!input.keys[action]) {
      input.pressed[action] = true;
      if (input.onKey) input.onKey(action);
    }
    input.keys[action] = true;
  });

  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys[action] = false;
  });

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.clicks.push(p);
  });

  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  input.endFrame = function endFrame() {
    input.pressed = Object.create(null);
    input.clicks.length = 0;
  };

  input.consumeClick = function consumeClick() {
    return input.clicks.shift() || null;
  };

  return input;
}
