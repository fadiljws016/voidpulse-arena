// VOIDPULSE ARENA — entity factories and behaviours.
// Five enemy families plus the Dreadnova Core boss. Each family has one job,
// one colour and one movement language, so a screen holding forty of them
// still reads instantly: magenta chases, cyan weaves, green orbits, amber
// splits into shards, red keeps its distance and shoots.
window.VP = window.VP || {};

let nextId = 1;

function base(x, y, kind) {
  return {
    id: nextId++, kind, x, y, vx: 0, vy: 0,
    angle: 0, spin: (Math.random() - 0.5) * 2.4,
    t: Math.random() * 10, alive: true, flash: 0,
  };
}

VP.Entities = {
  chaser(x, y, wave) {
    const e = base(x, y, 'chaser');
    e.r = 17; e.hp = 2 + Math.floor(wave / 4); e.speed = 92 + wave * 5 + Math.random() * 26;
    e.score = VP.CONFIG.scoring.chaser;
    return e;
  },
  weaver(x, y, wave) {
    const e = base(x, y, 'weaver');
    e.r = 15; e.hp = 2; e.speed = 118 + wave * 4;
    e.phase = Math.random() * Math.PI * 2; e.weaveAmp = 120 + Math.random() * 60;
    e.score = VP.CONFIG.scoring.weaver;
    return e;
  },
  orbiter(x, y, wave) {
    const e = base(x, y, 'orbiter');
    e.r = 16; e.hp = 3; e.speed = 150;
    e.orbitR = 130 + Math.random() * 110; e.orbitDir = Math.random() < 0.5 ? 1 : -1;
    e.score = VP.CONFIG.scoring.orbiter;
    return e;
  },
  splitter(x, y, wave) {
    const e = base(x, y, 'splitter');
    e.r = 23; e.hp = 5; e.speed = 52 + wave * 2;
    e.score = VP.CONFIG.scoring.splitter;
    return e;
  },
  shard(x, y, vx, vy) {
    const e = base(x, y, 'shard');
    e.r = 9; e.hp = 1; e.vx = vx; e.vy = vy; e.speed = 210;
    e.score = VP.CONFIG.scoring.shard;
    return e;
  },
  shooter(x, y, wave) {
    const e = base(x, y, 'shooter');
    e.r = 18; e.hp = 4; e.speed = 74;
    e.fireTimer = 1 + Math.random() * 1.6; e.strafe = Math.random() < 0.5 ? 1 : -1;
    e.score = VP.CONFIG.scoring.shooter;
    return e;
  },
  boss(x, y, wave) {
    const e = base(x, y, 'boss');
    e.r = 64; e.hp = 130 + wave * 26; e.maxHp = e.hp; e.speed = 40;
    e.fireTimer = 1.2; e.burstTimer = 3.4; e.phase = 0;
    e.score = VP.CONFIG.scoring.boss;
    return e;
  },
  bullet(x, y, vx, vy) {
    return { x, y, vx, vy, r: 4, alive: true, t: 0 };
  },
  enemyBullet(x, y, vx, vy) {
    return { x, y, vx, vy, r: 6, alive: true, t: 0, grazed: false };
  },
  crystal(x, y) {
    const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 70;
    return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 7, alive: true, t: Math.random() * 6, life: 9 };
  },
  // kind: 'rapid' | 'spread' | 'shield' | 'bomb' | 'life'
  pickup(x, y, kind) {
    return { x, y, vx: 0, vy: 34, r: 15, alive: true, t: 0, life: 11, kind };
  },
  particle(x, y, color, speed, life, size) {
    const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random() * 0.7) * speed;
    return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life, maxLife: life, size: size || 3, alive: true };
  },
  floatText(x, y, text, color, size) {
    return { x, y, text, color, size: size || 20, life: 1.05, maxLife: 1.05, alive: true };
  },
};

// Steer one enemy for one step. Returns true when it wants to fire.
VP.Entities.steer = function (e, player, dt, wave) {
  e.t += dt;
  if (e.flash > 0) e.flash -= dt * 6;
  const dx = player.x - e.x, dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist, uy = dy / dist;

  switch (e.kind) {
    case 'chaser':
      e.vx = ux * e.speed; e.vy = uy * e.speed;
      e.angle = Math.atan2(uy, ux);
      break;
    case 'weaver': {
      e.phase += dt * 3.1;
      const px = -uy, py = ux;
      const sway = Math.sin(e.phase) * e.weaveAmp;
      e.vx = ux * e.speed + px * sway; e.vy = uy * e.speed + py * sway;
      e.angle = Math.atan2(e.vy, e.vx);
      break;
    }
    case 'orbiter': {
      const want = e.orbitR;
      const radial = dist > want ? 1 : -0.55;
      const tx = -uy * e.orbitDir, ty = ux * e.orbitDir;
      e.vx = (ux * radial + tx) * e.speed; e.vy = (uy * radial + ty) * e.speed;
      e.angle += dt * 2.6 * e.orbitDir;
      break;
    }
    case 'splitter':
      e.vx = ux * e.speed; e.vy = uy * e.speed;
      e.angle += dt * e.spin;
      break;
    case 'shard':
      e.vx = ux * e.speed; e.vy = uy * e.speed;
      e.angle += dt * 9;
      break;
    case 'shooter': {
      e.fireTimer -= dt;
      const hold = dist > 330 ? 1 : (dist < 240 ? -1 : 0);
      const px = -uy * e.strafe, py = ux * e.strafe;
      e.vx = (ux * hold + px * 0.7) * e.speed; e.vy = (uy * hold + py * 0.7) * e.speed;
      e.angle = Math.atan2(uy, ux);
      if (e.fireTimer <= 0) { e.fireTimer = 1.7 + Math.random() * 0.9; return true; }
      break;
    }
    case 'boss': {
      e.phase += dt;
      const cx = VP.CONFIG.width / 2, cy = VP.CONFIG.arena.y + 120;
      e.x += (cx + Math.sin(e.phase * 0.55) * 300 - e.x) * dt * 0.7;
      e.y += (cy + Math.sin(e.phase * 0.9) * 34 - e.y) * dt * 0.7;
      e.angle += dt * 0.7;
      e.fireTimer -= dt; e.burstTimer -= dt;
      return e.fireTimer <= 0 || e.burstTimer <= 0;
    }
  }
  if (e.kind !== 'boss') {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
  return false;
};
