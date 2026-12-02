// VOIDPULSE ARENA — deterministic screenshot scenes.
// ?shot=1..4 stages a real frame of the game's own state (same entities,
// same renderer, same HUD) so the maker's screenshots are honest renders:
// 1 = dense mid-wave action, 2 = splitter swarm with pickups on the field,
// 3 = the Dreadnova Core boss fight, 4 = the game-over stats screen.
window.VP = window.VP || {};

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

VP.Shots = {
  apply(W, n) {
    const rnd = mulberry(1000 + n * 77);
    const A = VP.CONFIG.arena;
    W.state = 'shot';
    W.shotMode = n;
    W.enemies = []; W.bullets = []; W.enemyBullets = [];
    W.crystals = []; W.pickups = []; W.particles = []; W.texts = [];
    W.boss = null; W.bannerTimer = 0; W.shake = 0;
    W.player = W.newPlayer();

    const scatter = (kind, count, wave, yTop, yBot) => {
      for (let i = 0; i < count; i++) {
        let x = A.x + 60 + rnd() * (A.w - 120);
        let y = A.y + (yTop || 36) + rnd() * ((yBot || 500) - (yTop || 36));
        // Keep the area around the player readable — no spawning on the ship.
        const p = W.player;
        if (p && Math.hypot(x - p.x, y - p.y) < 120) { y = A.y + 50 + rnd() * 160; x = A.x + 60 + rnd() * (A.w - 120); }
        const e = VP.Entities[kind](x, y, wave);
        e.angle = rnd() * Math.PI * 2;
        if (kind === 'splitter' && rnd() < 0.45) e.hp = 3; // battle-worn: HP bar shows
        if (kind === 'shooter' && rnd() < 0.45) e.hp = 2;
        W.enemies.push(e);
      }
    };
    const gems = (count) => {
      for (let i = 0; i < count; i++) {
        const g = VP.Entities.crystal(A.x + 50 + rnd() * (A.w - 100), A.y + 60 + rnd() * (A.h - 120));
        g.life = 9;
        W.crystals.push(g);
      }
    };
    const sparks = (count) => {
      for (let i = 0; i < count; i++) {
        const colors = ['#ff3d8a', '#2ee6c8', '#ffb340', '#39e6ff', '#c44dff'];
        const pt = VP.Entities.particle(A.x + rnd() * A.w, A.y + rnd() * A.h, colors[(rnd() * colors.length) | 0], 200, 9, 3.4);
        pt.life = 999; pt.maxLife = 999; pt.vx = 0; pt.vy = 0;
        W.particles.push(pt);
      }
    };
    const fireLines = (px, py, angle, streams, perStream) => {
      for (const off of streams) {
        for (let i = 1; i <= perStream; i++) {
          const a = angle + off;
          const d = i * 34 + rnd() * 8;
          W.bullets.push(VP.Entities.bullet(px + Math.cos(a) * d, py + Math.sin(a) * d, Math.cos(a) * 760, Math.sin(a) * 760));
        }
      }
    };
    const scorePop = (x, y, text, color, size) => {
      const t = VP.Entities.floatText(x, y, text, color, size);
      t.life = 999; t.maxLife = 999;
      W.texts.push(t);
    };

    if (n === 1) {
      // Cover: wave 7 at full boil — every family on screen at once.
      W.score = 24850; W.hiScore = 41200; W.lives = 2; W.wave = 7;
      W.combo = 23; W.multiplier = 4; W.comboTimer = 1.9;
      W.spawnQueue = 18; W.kills = 131;
      Object.assign(W.player, { x: 618, y: 512, angle: -0.9, weapon: 4, shield: 1, bombs: 1, thrust: 1 });
      scatter('chaser', 9, 7); scatter('weaver', 8, 7); scatter('orbiter', 6, 7);
      scatter('splitter', 5, 7); scatter('shooter', 5, 7);
      fireLines(618, 512, -0.9, [-0.19, -0.06, 0.06, 0.19], 6);
      for (let i = 0; i < 7; i++) {
        const e = W.enemies[(rnd() * W.enemies.length) | 0];
        W.enemyBullets.push(VP.Entities.enemyBullet(e.x, e.y + 30 + i * 14, -60 + rnd() * 120, 190));
      }
      gems(16); sparks(26);
      scorePop(838, 268, '+800  x4', '#ffe94a', 21);
      scorePop(392, 386, '+600  x4', '#ffe94a', 21);
      scorePop(618, 452, 'GRAZE +100', '#8ae6ff', 16);
    }

    if (n === 2) {
      // Wave 3: amber splitters front and centre, pickups waiting to be grabbed.
      W.score = 9650; W.hiScore = 41200; W.lives = 3; W.wave = 3;
      W.combo = 12; W.multiplier = 2; W.comboTimer = 2.2;
      W.spawnQueue = 2; W.kills = 58;
      Object.assign(W.player, { x: 520, y: 528, angle: -1.25, weapon: 3, shield: 0, bombs: 2, thrust: 1 });
      scatter('splitter', 6, 3, 46, 330); scatter('chaser', 5, 3); scatter('weaver', 5, 3);
      scatter('orbiter', 4, 3); scatter('shooter', 3, 3);
      // Fresh shards bursting out of a splitter near the player.
      for (let i = 0; i < 3; i++) W.enemies.push(VP.Entities.shard(742, 330, 0, 0));
      W.enemies[W.enemies.length - 3].x = 742; W.enemies[W.enemies.length - 3].y = 330;
      W.enemies[W.enemies.length - 2].x = 782; W.enemies[W.enemies.length - 2].y = 362;
      W.enemies[W.enemies.length - 1].x = 706; W.enemies[W.enemies.length - 1].y = 366;
      fireLines(520, 528, -1.25, [-0.13, 0, 0.13], 6);
      W.pickups.push(VP.Entities.pickup(858, 470, 'spread'));
      W.pickups.push(VP.Entities.pickup(238, 452, 'shield'));
      W.pickups.push(VP.Entities.pickup(1010, 240, 'rapid'));
      gems(13); sparks(18);
      scorePop(742, 282, 'SPLITTER DOWN  +400  x2', '#ffd76a', 20);
      scorePop(520, 468, '+300  x2', '#ffe94a', 20);
    }

    if (n === 3) {
      // Wave 8 boss fight: the Core at 62% health, ring bursts in flight.
      W.score = 27180; W.hiScore = 41200; W.lives = 1; W.wave = 8;
      W.combo = 31; W.multiplier = 5; W.comboTimer = 2.4;
      W.spawnQueue = 2; W.kills = 176;
      Object.assign(W.player, { x: 664, y: 548, angle: -1.35, weapon: 5, shield: 1, bombs: 1, rapidTimer: 6, thrust: 1 });
      const boss = VP.Entities.boss(640, 238, 8);
      boss.hp = Math.floor(boss.maxHp * 0.62);
      W.boss = boss;
      W.enemies.push(boss);
      scatter('chaser', 5, 8, 240, 380); scatter('orbiter', 4, 8, 200, 360); scatter('weaver', 4, 8, 260, 400);
      // The boss's radial ring, frozen mid-expansion, plus aimed bolts.
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + 0.2;
        W.enemyBullets.push(VP.Entities.enemyBullet(640 + Math.cos(a) * 118, 238 + Math.sin(a) * 118, Math.cos(a) * 165, Math.sin(a) * 165));
      }
      for (let i = 0; i < 5; i++) W.enemyBullets.push(VP.Entities.enemyBullet(600 + i * 22, 330 + i * 26, -30, 215));
      fireLines(664, 548, -1.35, [-0.25, -0.12, 0, 0.12, 0.25], 6);
      gems(11); sparks(22);
      scorePop(928, 452, 'CORE ARMOUR CRACKED', '#ff9df5', 20);
      scorePop(664, 488, '+1250  x5', '#ffe94a', 21);
    }

    if (n === 4) {
      // Game over after a deep run — the full stats screen.
      W.state = 'gameover';
      W.score = 38460; W.hiScore = 38460; W.lives = -1; W.wave = 9;
      W.combo = 0; W.multiplier = 1; W.kills = 214; W.maxCombo = 47;
      W.shotsFired = 612; W.shotsHit = 431; W.timePlayed = 386;
      W.player.weapon = 4;
      W.player.alive = false;
      scatter('chaser', 4, 9); scatter('weaver', 3, 9); scatter('splitter', 2, 9);
      gems(6); sparks(14);
    }
  },
};
