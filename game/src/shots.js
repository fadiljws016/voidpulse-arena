// ABYSSPULSE ARENA — deterministic screenshot scenes.
// ?shot=1..4 stages a real frame of the game's own state (same entities,
// same renderer, same HUD) so the maker's screenshots are honest renders:
// 1 = the title screen over a living reef, 2 = dense mid-wave action,
// 3 = the Leviathan boss fight, 4 = the game-over stats screen.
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
    W.boss = null; W.bannerTimer = 0; W.shake = 0; W.credits = 1;
    W.player = W.newPlayer();

    const scatter = (kind, count, wave, yTop, yBot) => {
      for (let i = 0; i < count; i++) {
        let x = A.x + 60 + rnd() * (A.w - 120);
        let y = A.y + (yTop || 36) + rnd() * ((yBot || 500) - (yTop || 36));
        // Keep the area around the player readable — no spawning on the sub.
        const p = W.player;
        if (p && p.alive && Math.hypot(x - p.x, y - p.y) < 120) { y = A.y + 50 + rnd() * 160; x = A.x + 60 + rnd() * (A.w - 120); }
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
        const colors = ['#ff3d8a', '#2ee6c8', '#ffb340', '#46d8ff', '#b45cff'];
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
      // Title = a menu, not a battlefield: calm reef, the hero sub hovering
      // over a sonar ring, no combat staged at all.
      W.state = 'title';
      W.score = 0; W.hiScore = 41200; W.lives = 3; W.wave = 1;
      W.combo = 0; W.multiplier = 1; W.comboTimer = 0;
      W.spawnQueue = 0; W.kills = 0;
      W.player.alive = false; // the renderer's hovering hero sub takes over
      W.menuShip = 1; W.menuWeapon = 0; W.menuDiff = 1; W.maxCombo = 52; W.wave = 10;
      gems(30);
    }

    if (n === 2) {
      // Wave 7 at full boil — every family on screen at once, wall to wall.
      W.score = 24850; W.hiScore = 41200; W.lives = 2; W.wave = 7;
      W.combo = 23; W.multiplier = 4; W.comboTimer = 1.9;
      W.spawnQueue = 12; W.waveBudget = 118; W.kills = 131; W.pearls = 86; W.grazes = 17; W.timePlayed = 204; W.maxCombo = 41; W.shotsFired = 486; W.shotsHit = 351;
      Object.assign(W.player, { x: 618, y: 512, angle: -0.9, weapon: 4, shield: 1, bombs: 1, thrust: 1 });
      scatter('chaser', 20, 7); scatter('weaver', 18, 7); scatter('orbiter', 15, 7);
      scatter('splitter', 12, 7); scatter('shooter', 10, 7);
      // Minnows bursting out of a puffer, mid-frame.
      for (const [mx, my] of [[742, 330], [782, 362], [706, 366], [760, 300]]) {
        const e = VP.Entities.shard(mx, my, 0, 0);
        e.angle = rnd() * Math.PI * 2;
        W.enemies.push(e);
      }
      fireLines(618, 512, -0.9, [-0.19, -0.06, 0.06, 0.19], 6);
      for (let i = 0; i < 9; i++) {
        const e = W.enemies[(rnd() * W.enemies.length) | 0];
        W.enemyBullets.push(VP.Entities.enemyBullet(e.x, e.y + 30 + i * 12, -60 + rnd() * 120, 190));
      }
      W.pickups.push(VP.Entities.pickup(185, 545, 'rapid'));
      gems(34); sparks(70);
      scorePop(838, 268, '+800  x4', '#ffe94a', 21);
      scorePop(640, 196, 'FEEDING FRENZY!', '#ff9df5', 24);
      scorePop(238, 300, 'PEARL RUSH!', '#8affd1', 19);
      scorePop(392, 386, '+600  x4', '#ffe94a', 21);
      scorePop(618, 452, 'GRAZE +100', '#8ae6ff', 16);
    }

    if (n === 3) {
      // Wave 8 boss fight: the Leviathan at 62% health, ring bursts in flight.
      W.score = 27180; W.hiScore = 41200; W.lives = 1; W.wave = 8;
      W.combo = 31; W.multiplier = 5; W.comboTimer = 2.4;
      W.spawnQueue = 4; W.waveBudget = 92; W.kills = 176; W.pearls = 112; W.grazes = 23; W.timePlayed = 267; W.maxCombo = 58; W.shotsFired = 655; W.shotsHit = 489;
      Object.assign(W.player, { x: 664, y: 548, angle: -1.35, weapon: 5, shield: 1, bombs: 1, rapidTimer: 6, thrust: 1 });
      const boss = VP.Entities.boss(640, 238, 8);
      boss.hp = Math.floor(boss.maxHp * 0.62);
      W.boss = boss;
      W.enemies.push(boss);
      scatter('chaser', 12, 8, 310, 420); scatter('orbiter', 10, 8, 200, 380);
      scatter('weaver', 9, 8, 260, 420); scatter('splitter', 6, 8, 240, 380);
      // The boss's radial ring, frozen mid-expansion, plus aimed bolts.
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + 0.2;
        W.enemyBullets.push(VP.Entities.enemyBullet(640 + Math.cos(a) * 118, 238 + Math.sin(a) * 118, Math.cos(a) * 165, Math.sin(a) * 165));
      }
      for (let i = 0; i < 6; i++) W.enemyBullets.push(VP.Entities.enemyBullet(600 + i * 22, 330 + i * 26, -30, 215));
      fireLines(664, 548, -1.35, [-0.25, -0.12, 0, 0.12, 0.25], 6);
      gems(20); sparks(44);
      scorePop(928, 452, 'EYE ARMOUR CRACKED', '#ff9df5', 20);
      scorePop(664, 488, '+1250  x5', '#ffe94a', 21);
    }

    if (n === 4) {
      // Game over after a deep run — the full stats screen.
      W.state = 'gameover';
      W.score = 41200; W.hiScore = 41200; W.lives = -1; W.wave = 10;
      W.combo = 0; W.multiplier = 1; W.kills = 268; W.maxCombo = 52;
      W.shotsFired = 748; W.shotsHit = 537; W.timePlayed = 432;
      W.scoreHistory = [0, 1200, 3400, 6900, 11800, 17400, 23100, 29600, 35200, 41200];
      W.player.weapon = 4;
      W.player.alive = false;
      scatter('chaser', 10, 9); scatter('weaver', 9, 9); scatter('splitter', 6, 9); scatter('orbiter', 7, 9); scatter('shooter', 5, 9);
      gems(18); sparks(36);
    }
  },
};
