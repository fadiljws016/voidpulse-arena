// ABYSSPULSE ARENA — boot and main loop. Wires input, world and renderer
// together, handles title / pause / restart flow, and the ?shot=N mode the
// maker uses to take the entry's screenshots.
window.VP = window.VP || {};

(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = VP.World;

  VP.Input.attach(canvas);

  const shotParam = new URLSearchParams(window.location.search).get('shot');
  if (shotParam) {
    VP.Shots.apply(W, Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1)));
  }

  let paused = false;
  let last = performance.now();

  function frame(now) {
    let dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const time = now / 1000;

    if (VP.Input.consume('KeyP') && (W.state === 'playing' || W.state === 'waveclear')) paused = !paused;
    if (W.state === 'title') {
      if (VP.Input.consume('ArrowLeft')) W.menuShip = (W.menuShip + W.ships.length - 1) % W.ships.length;
      if (VP.Input.consume('ArrowRight')) W.menuShip = (W.menuShip + 1) % W.ships.length;
      if (VP.Input.consume('ArrowUp')) W.menuWeapon = (W.menuWeapon + W.weapons.length - 1) % W.weapons.length;
      if (VP.Input.consume('ArrowDown')) W.menuWeapon = (W.menuWeapon + 1) % W.weapons.length;
      if (VP.Input.consume('Digit1')) W.menuShip = (W.menuShip + 1) % W.ships.length;
      if (VP.Input.consume('Digit2')) W.menuWeapon = (W.menuWeapon + 1) % W.weapons.length;
      if (VP.Input.consume('Digit3')) W.menuDiff = (W.menuDiff + 1) % W.diffs.length;
      let start = VP.Input.consume('Enter');
      if (VP.Input.mouse.clicked) {
        const y = VP.Input.mouse.y;
        const mx = VP.Input.mouse.x;
        if (y >= 544 && y < 608 && mx >= 430 && mx < 850) W.menuShip = Math.min(2, Math.floor((mx - 430) / 144));
        else if (y >= 646 && y < 674) W.menuWeapon = (W.menuWeapon + 1) % W.weapons.length;
        else if (y >= 676 && y < 700) W.menuDiff = (W.menuDiff + 1) % W.diffs.length;
        else if (y >= 702 && y < 736 && mx >= 545 && mx < 735) start = true;
        VP.Input.mouse.clicked = false;
      }
      if (start) { VP.Audio.ensure(); W.startGame(); }
    } else if (W.state === 'gameover' && (VP.Input.consume('KeyR') || VP.Input.consume('Enter') || VP.Input.mouse.clicked)) {
      VP.Audio.ensure();
      W.startGame();
    }

    if (!paused) W.update(dt);
    VP.Render.draw(ctx, W, time);

    if (paused) {
      ctx.fillStyle = 'rgba(5,5,18,0.6)';
      ctx.fillRect(0, 0, VP.CONFIG.width, VP.CONFIG.height);
      ctx.font = VP.FONTS.banner;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', VP.CONFIG.width / 2, 380);
      ctx.font = VP.FONTS.hudMid;
      ctx.fillStyle = VP.COLORS.dim;
      ctx.fillText('Press P to resume', VP.CONFIG.width / 2, 428);
    }

    VP.Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
