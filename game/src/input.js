// ABYSSPULSE ARENA — keyboard and mouse input.
// Move with WASD / arrow keys, aim with the mouse, hold mouse or SPACE to
// fire. ENTER starts, P pauses, B drops a bomb, R restarts after game over.
window.VP = window.VP || {};

VP.Input = {
  keys: {},
  mouse: { x: 640, y: 420, down: false },
  pressed: {}, // one-frame key edges, consumed by the world update

  attach(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      VP.Audio.ensure();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    const toGame = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (VP.CONFIG.width / rect.width),
        y: (e.clientY - rect.top) * (VP.CONFIG.height / rect.height),
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toGame(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      VP.Audio.ensure();
      this.mouse.down = true;
      const p = toGame(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('touchstart', (e) => {
      VP.Audio.ensure();
      const t = e.touches[0];
      const p = toGame(t);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      const p = toGame(e.touches[0]);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    }, { passive: true });
    canvas.addEventListener('touchend', () => { this.mouse.down = false; });
  },

  moveVector() {
    const k = this.keys;
    let x = 0, y = 0;
    if (k.KeyA || k.ArrowLeft) x -= 1;
    if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y -= 1;
    if (k.KeyS || k.ArrowDown) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  },

  firing() { return this.mouse.down || !!this.keys.Space; },

  consume(code) {
    const was = !!this.pressed[code];
    this.pressed[code] = false;
    return was;
  },

  endFrame() {
    this.pressed = {};
    this.mouse.clicked = false;
  },
};
