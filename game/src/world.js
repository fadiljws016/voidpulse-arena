// ABYSSPULSE ARENA — the simulation: player, waves, combat, combo scoring,
// pickups, bombs and the boss. Rendering lives in render.js; this file only
// moves numbers, so the game logic can be read top to bottom in one pass.
window.VP = window.VP || {};

const C = VP.CONFIG;
const ARENA = C.arena;

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function dist2(ax, ay, bx, by) { const x = ax - bx, y = ay - by; return x * x + y * y; }

VP.World = {
  state: 'title', // title | playing | waveclear | gameover | shot
  score: 0, hiScore: 0, lives: 0, wave: 0, credits: 0,
  enemies: [], bullets: [], enemyBullets: [], crystals: [], pickups: [],
  particles: [], texts: [],
  player: null,
  combo: 0, comboTimer: 0, multiplier: 1, maxCombo: 0, scoreHistory: [], histTimer: 0,
  shotsFired: 0, shotsHit: 0, kills: 0, timePlayed: 0, pearls: 0, grazes: 0,
  spawnQueue: 0, spawnTimer: 0, intermission: 0, shake: 0, slowmo: 0,
  bannerText: '', bannerSub: '', bannerTimer: 0,
  boss: null, shotMode: 0, shotTick: 0,
  menuShip: 1, menuWeapon: 0, menuDiff: 1, shipSpeedMul: 1, weaponStyle: 0, diffScoreMul: 1, waveBudget: 0,
  ships: [
    { name: 'SCOUT', speedMul: 1.18, lives: 2, shield: 0, tint: '#7dffb0', spd: 5 },
    { name: 'BATHY', speedMul: 1.0, lives: 3, shield: 0, tint: null, spd: 3 },
    { name: 'DREADNOUGHT', speedMul: 0.86, lives: 3, shield: 1, tint: '#ffb35c', spd: 2 },
  ],
  weapons: [{ name: 'PULSE' }, { name: 'TWIN' }, { name: 'SPREAD' }],
  diffs: [
    { name: 'CALM', budgetMul: 0.8, scoreMul: 1 },
    { name: 'NORMAL', budgetMul: 1, scoreMul: 1 },
    { name: 'ABYSS', budgetMul: 1.25, scoreMul: 1.5 },
  ],

  newPlayer() {
    return {
      x: C.width / 2, y: ARENA.y + ARENA.h - 90, r: C.player.radius,
      angle: -Math.PI / 2, fireTimer: 0, weapon: 1, rapidTimer: 0,
      shield: 0, bombs: 2, invuln: 0, respawn: 0, alive: true, thrust: 0,
    };
  },

  startGame() {
    this.score = 0; this.lives = C.player.startLives; this.wave = 0;
    this.combo = 0; this.comboTimer = 0; this.multiplier = 1; this.maxCombo = 0; this.scoreHistory = [0]; this.histTimer = 0;
    this.shotsFired = 0; this.shotsHit = 0; this.kills = 0; this.timePlayed = 0; this.pearls = 0; this.grazes = 0;
    this.enemies = []; this.bullets = []; this.enemyBullets = [];
    this.crystals = []; this.pickups = []; this.particles = []; this.texts = [];
    this.player = this.newPlayer();
    const ship = this.ships[this.menuShip];
    this.lives = ship.lives;
    this.shipSpeedMul = ship.speedMul;
    this.weaponStyle = this.menuWeapon;
    this.diffScoreMul = this.diffs[this.menuDiff].scoreMul;
    this.player.shield = ship.shield;
    this.player.tint = ship.tint;
    this.boss = null;
    this.state = 'playing';
    this.nextWave();
  },

  nextWave() {
    this.wave++;
    const w = this.wave;
    this.spawnQueue = Math.round((C.waves.baseBudget + w * C.waves.budgetPerWave) * this.diffs[this.menuDiff].budgetMul);
    this.waveBudget = this.spawnQueue;
    this.spawnTimer = 0.4;
    this.bannerText = 'WAVE ' + w;
    this.bannerSub = w % C.waves.bossEvery === 0
      ? 'WARNING — THE LEVIATHAN WAKES'
      : ['ANGLERS INBOUND', 'THE SCHOOL MULTIPLIES', 'HOLD THE REEF', 'THE DEEP REMEMBERS YOU'][w % 4];
    this.bannerTimer = 2.0;
    if (w % C.waves.bossEvery === 0) VP.Audio.bossAlarm();
  },

  spawnPointsLeft() { return this.spawnQueue + this.enemies.length; },

  spawnEnemy() {
    // Spawn at one of six hydrothermal vents on the arena rim, never on the player.
    const gates = [
      { x: ARENA.x + 90, y: ARENA.y + 6 }, { x: C.width / 2, y: ARENA.y + 6 },
      { x: ARENA.x + ARENA.w - 90, y: ARENA.y + 6 },
      { x: ARENA.x + 6, y: ARENA.y + 150 }, { x: ARENA.x + ARENA.w - 6, y: ARENA.y + 150 },
      { x: ARENA.x + ARENA.w - 6, y: ARENA.y + ARENA.h - 160 },
    ];
    const g = gates[(Math.random() * gates.length) | 0];
    const w = this.wave;
    const roll = Math.random();
    let e;
    if (w % C.waves.bossEvery === 0 && !this.boss && this.spawnQueue <= 2) {
      e = VP.Entities.boss(g.x === C.width / 2 ? g.x : C.width / 2, ARENA.y + 110, w);
      this.boss = e;
      this.bannerText = 'LEVIATHAN CORE';
      this.bannerSub = 'BREAK THE EYE — DODGE THE RINGS';
      this.bannerTimer = 2.2;
    } else if (roll < 0.34) e = VP.Entities.chaser(g.x, g.y, w);
    else if (roll < 0.56) e = VP.Entities.weaver(g.x, g.y, w);
    else if (roll < 0.72) e = VP.Entities.orbiter(g.x, g.y, w);
    else if (roll < 0.87) e = VP.Entities.splitter(g.x, g.y, w);
    else e = VP.Entities.shooter(g.x, g.y, w);
    this.enemies.push(e);
    this.burst(g.x, g.y, '#8a7dff', 8, 130, 0.35, 2.5);
  },

  burst(x, y, color, n, speed, life, size) {
    for (let i = 0; i < n; i++) this.particles.push(VP.Entities.particle(x, y, color, speed, life * (0.5 + Math.random() * 0.8), size));
  },

  addText(x, y, text, color, size) { this.texts.push(VP.Entities.floatText(x, y, text, color, size)); },

  addScore(base, x, y, label) {
    const gained = Math.round(base * this.multiplier * this.diffScoreMul);
    this.score += gained;
    if (this.score > this.hiScore) this.hiScore = this.score;
    if (label) this.addText(x, y, '+' + gained + (this.multiplier > 1 ? '  x' + this.multiplier : ''), '#ffe94a', 19);
  },

  registerKill(e) {
    this.kills++;
    this.combo++;
    this.comboTimer = C.combo.windowSeconds;
    if (this.combo === 15) this.addText(C.width / 2, 330, 'FEEDING FRENZY!', '#ff9df5', 34);
    if (this.combo === 30) this.addText(C.width / 2, 330, 'APEX PREDATOR!', '#ff9df5', 34);
    if (this.combo === 50) this.addText(C.width / 2, 330, 'TERROR OF THE DEEP!', '#ff9df5', 36);
    if (this.combo === 75) this.addText(C.width / 2, 330, "LEVIATHAN'S BANE!", '#ffe94a', 38);
    this.multiplier = Math.min(C.combo.maxMultiplier, 1 + Math.floor(this.combo / C.combo.killsPerMultiplier));
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.addScore(e.score, e.x, e.y - e.r - 6, true);
    const color = VP.COLORS[e.kind] || '#ffffff';
    this.burst(e.x, e.y, color, e.kind === 'boss' ? 90 : 16, e.kind === 'boss' ? 380 : 240, 0.6, 3.4);
    this.shake = Math.min(14, this.shake + (e.kind === 'boss' ? 14 : 3));
    VP.Audio.explode(e.kind === 'boss' || e.kind === 'splitter');
    // Kills spill glow pearls — scoop them before they fade.
    const gems = e.kind === 'boss' ? 14 : (e.kind === 'splitter' || e.kind === 'shooter' ? 3 : 2);
    for (let i = 0; i < gems; i++) this.crystals.push(VP.Entities.crystal(e.x, e.y));
    if (e.kind === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.random();
        this.enemies.push(VP.Entities.shard(e.x, e.y, Math.cos(a) * 120, Math.sin(a) * 120));
      }
    }
    if (e.kind === 'boss') {
      this.boss = null;
      this.addText(e.x, e.y, 'CORE SHATTERED  +' + (VP.CONFIG.scoring.boss * this.multiplier), '#ff9df5', 30);
      this.dropPickup(e.x, e.y, 'life');
      this.dropPickup(e.x - 50, e.y + 20, 'spread');
    } else if (Math.random() < 0.085) {
      const kinds = ['rapid', 'spread', 'shield', 'bomb'];
      this.dropPickup(e.x, e.y, kinds[(Math.random() * kinds.length) | 0]);
    }
  },

  dropPickup(x, y, kind) { this.pickups.push(VP.Entities.pickup(x, y, kind)); },

  fireBossWeapons(e) {
    const p = this.player;
    if (e.fireTimer <= 0) {
      e.fireTimer = Math.max(0.65, 1.5 - this.wave * 0.05);
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      for (let s = -1; s <= 1; s++) {
        const aa = a + s * 0.18;
        this.enemyBullets.push(VP.Entities.enemyBullet(e.x + Math.cos(aa) * 56, e.y + Math.sin(aa) * 56, Math.cos(aa) * 215, Math.sin(aa) * 215));
      }
    }
    if (e.burstTimer <= 0) {
      e.burstTimer = 3.6;
      const n = 18, off = Math.random() * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        this.enemyBullets.push(VP.Entities.enemyBullet(e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60, Math.cos(a) * 165, Math.sin(a) * 165));
      }
      VP.Audio.enemyHit();
    }
  },

  hurtPlayer() {
    const p = this.player;
    if (!p.alive || p.invuln > 0) return;
    if (p.shield > 0) {
      p.shield--;
      p.invuln = 1.2;
      this.burst(p.x, p.y, VP.COLORS.shield, 22, 260, 0.5, 3);
      this.addText(p.x, p.y - 30, 'SHIELD DOWN', '#7db8ff', 20);
      VP.Audio.explode(false);
      return;
    }
    this.lives--;
    this.combo = 0; this.multiplier = 1; this.comboTimer = 0;
    this.burst(p.x, p.y, VP.COLORS.player, 42, 330, 0.8, 3.6);
    this.shake = 16;
    VP.Audio.playerDown();
    if (this.lives < 0) {
      p.alive = false;
      this.state = 'gameover';
      this.credits++;
      VP.Audio.gameOver();
    } else {
      p.alive = false;
      p.respawn = C.player.respawnSeconds;
    }
  },

  dropBomb() {
    const p = this.player;
    if (!p || !p.alive || p.bombs <= 0 || this.state !== 'playing') return;
    p.bombs--;
    this.shake = 18;
    VP.Audio.explode(true);
    for (const e of this.enemies) {
      if (e.kind !== 'boss') { e.hp = 0; }
      else { e.hp -= 30; e.flash = 1; }
    }
    this.enemyBullets = [];
    this.burst(p.x, p.y, '#ffffff', 60, 520, 0.7, 4);
    this.addText(p.x, p.y - 44, 'DEPTH CHARGE', '#ffffff', 26);
  },

  update(dt) {
    if (this.state === 'shot') { this.shotTick += dt; this.updateParticles(dt); return; }
    if (this.state !== 'playing' && this.state !== 'waveclear') { this.updateParticles(dt); return; }
    this.timePlayed += dt;
    this.histTimer += dt;
    if (this.histTimer >= 2) { this.histTimer = 0; this.scoreHistory.push(this.score); if (this.scoreHistory.length > 40) this.scoreHistory.shift(); }
    if (this.score > this.hiScore) this.hiScore = this.score;
    const p = this.player;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 34);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 0; this.multiplier = 1; }
    }

    // Wave flow: spawn the queue, then clear, then intermission.
    if (this.state === 'playing') {
      if (this.spawnQueue > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) { this.spawnTimer = C.waves.spawnInterval; this.spawnQueue--; this.spawnEnemy(); }
      } else if (this.enemies.length === 0) {
        const bonus = C.scoring.waveClearBase + this.wave * C.scoring.waveClearPerWave;
        this.score += bonus;
        this.addText(C.width / 2, 300, 'WAVE ' + this.wave + ' CLEAR  +' + bonus, '#7dffb0', 30);
        VP.Audio.waveClear();
        if (this.player) this.player.bombs = Math.min(3, this.player.bombs + 1);
        this.state = 'waveclear';
        this.intermission = C.waves.intermissionSeconds;
      }
    } else if (this.state === 'waveclear') {
      this.intermission -= dt;
      if (this.intermission <= 0) { this.state = 'playing'; this.nextWave(); }
    }

    // Player.
    if (p) {
      if (!p.alive && this.state !== 'gameover') {
        p.respawn -= dt;
        if (p.respawn <= 0 && this.lives >= 0) {
          Object.assign(p, this.newPlayer(), { weapon: Math.max(1, p.weapon - 1), bombs: p.bombs });
          p.invuln = C.player.invulnerableSeconds;
        }
      }
      if (p.alive) {
        const mv = VP.Input.moveVector();
        p.thrust = (mv.x !== 0 || mv.y !== 0) ? 1 : 0;
        p.x = clamp(p.x + mv.x * C.player.speed * this.shipSpeedMul * dt, ARENA.x + p.r, ARENA.x + ARENA.w - p.r);
        p.y = clamp(p.y + mv.y * C.player.speed * this.shipSpeedMul * dt, ARENA.y + p.r, ARENA.y + ARENA.h - p.r);
        p.angle = Math.atan2(VP.Input.mouse.y - p.y, VP.Input.mouse.x - p.x);
        if (p.invuln > 0) p.invuln -= dt;
        if (p.rapidTimer > 0) p.rapidTimer -= dt;
        p.fireTimer -= dt;
        if (VP.Input.firing() && p.fireTimer <= 0) {
          const styleRate = this.weaponStyle === 1 ? 0.85 : this.weaponStyle === 2 ? 0.92 : 1;
          p.fireTimer = C.player.fireInterval * (p.rapidTimer > 0 ? 0.45 : 1) * styleRate;
          let spreadAngles = { 1: [0], 2: [-0.07, 0.07], 3: [-0.13, 0, 0.13], 4: [-0.19, -0.06, 0.06, 0.19], 5: [-0.25, -0.12, 0, 0.12, 0.25] }[p.weapon];
          if (this.weaponStyle === 1) spreadAngles = spreadAngles.flatMap((o) => [o - 0.045, o + 0.045]);
          else if (this.weaponStyle === 2) spreadAngles = p.weapon === 1 ? [-0.17, 0, 0.17] : spreadAngles.map((o) => o * 1.85);
          for (const off of spreadAngles) {
            const a = p.angle + off;
            this.bullets.push(VP.Entities.bullet(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, Math.cos(a) * 760, Math.sin(a) * 760));
            this.shotsFired++;
          }
          VP.Audio.shoot();
        }
        if (VP.Input.consume('KeyB')) this.dropBomb();
      }
    }

    // Enemies.
    for (const e of this.enemies) {
      if (!p) break;
      const wantsFire = VP.Entities.steer(e, p.alive ? p : { x: C.width / 2, y: 500 }, dt, this.wave);
      if (wantsFire && e.kind === 'shooter') {
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        this.enemyBullets.push(VP.Entities.enemyBullet(e.x, e.y, Math.cos(a) * 235, Math.sin(a) * 235));
      }
      if (wantsFire && e.kind === 'boss') this.fireBossWeapons(e);
      e.x = clamp(e.x, ARENA.x + e.r * 0.4, ARENA.x + ARENA.w - e.r * 0.4);
      e.y = clamp(e.y, ARENA.y + e.r * 0.4, ARENA.y + ARENA.h - e.r * 0.4);
      if (p.alive && dist2(e.x, e.y, p.x, p.y) < (e.r + p.r) * (e.r + p.r)) {
        e.hp = 0;
        this.hurtPlayer();
      }
    }

    // Player bullets vs enemies.
    for (const b of this.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
      if (b.x < ARENA.x - 20 || b.x > ARENA.x + ARENA.w + 20 || b.y < ARENA.y - 20 || b.y > ARENA.y + ARENA.h + 20) b.alive = false;
      if (!b.alive) continue;
      for (const e of this.enemies) {
        if (e.hp > 0 && dist2(b.x, b.y, e.x, e.y) < (e.r + b.r) * (e.r + b.r)) {
          b.alive = false; e.hp--; e.flash = 1; this.shotsHit++;
          this.burst(b.x, b.y, '#cffcff', 3, 150, 0.25, 2);
          VP.Audio.enemyHit();
          break;
        }
      }
    }

    // Enemy bullets vs player, with graze rewards for near misses.
    if (p) for (const b of this.enemyBullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
      if (b.x < ARENA.x - 24 || b.x > ARENA.x + ARENA.w + 24 || b.y < ARENA.y - 24 || b.y > ARENA.y + ARENA.h + 24) b.alive = false;
      if (!b.alive || !p.alive) continue;
      const d2 = dist2(b.x, b.y, p.x, p.y);
      if (d2 < (p.r + b.r) * (p.r + b.r)) { b.alive = false; this.hurtPlayer(); }
      else if (!b.grazed && d2 < C.combo.grazeDistance * C.combo.grazeDistance) {
        b.grazed = true;
        this.grazes++;
        this.score += Math.round(C.combo.grazeScore * this.multiplier * this.diffScoreMul);
        this.addText(p.x, p.y - 26, 'GRAZE +' + (C.combo.grazeScore * this.multiplier), '#8ae6ff', 15);
      }
    }

    // Crystals drift to the player when close — the scoop loop.
    if (p) for (const g of this.crystals) {
      g.t += dt; g.life -= dt;
      if (g.life <= 0) { g.alive = false; continue; }
      const d2 = dist2(g.x, g.y, p.x, p.y);
      if (p.alive && d2 < 150 * 150) {
        const d = Math.sqrt(d2) || 1, pull = 560 * (1 - d / 150) + 130;
        g.vx += ((p.x - g.x) / d) * pull * dt * 4; g.vy += ((p.y - g.y) / d) * pull * dt * 4;
      }
      g.vx *= 0.94; g.vy *= 0.94;
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (p.alive && d2 < (p.r + 12) * (p.r + 12)) {
        g.alive = false;
        this.pearls++;
        this.score += Math.round(VP.CONFIG.scoring.crystal * this.multiplier * this.diffScoreMul);
        VP.Audio.crystal();
      }
    }

    // Pickups.
    if (p) for (const pk of this.pickups) {
      pk.t += dt; pk.life -= dt; pk.y += pk.vy * dt;
      if (pk.life <= 0 || pk.y > ARENA.y + ARENA.h + 20) { pk.alive = false; continue; }
      if (p.alive && dist2(pk.x, pk.y, p.x, p.y) < (p.r + pk.r + 4) * (p.r + pk.r + 4)) {
        pk.alive = false;
        VP.Audio.pickup();
        if (pk.kind === 'rapid') { p.rapidTimer = 9; this.addText(p.x, p.y - 32, 'RAPID FIRE 9s', '#ffe94a', 21); }
        if (pk.kind === 'spread') { p.weapon = Math.min(5, p.weapon + 1); this.addText(p.x, p.y - 32, 'WEAPON LV ' + p.weapon, '#ffe94a', 21); }
        if (pk.kind === 'shield') { p.shield = Math.min(2, p.shield + 1); this.addText(p.x, p.y - 32, 'SHIELD +' + p.shield, '#7db8ff', 21); }
        if (pk.kind === 'bomb') { p.bombs = Math.min(3, p.bombs + 1); this.addText(p.x, p.y - 32, '+1 DEPTH CHARGE', '#ffffff', 21); }
        if (pk.kind === 'life') { this.lives = Math.min(5, this.lives + 1); this.addText(p.x, p.y - 32, '+1 LIFE', '#7dffb0', 21); }
        this.burst(pk.x, pk.y, '#ffffff', 14, 200, 0.4, 3);
      }
    }

    // Reap the dead.
    for (const e of this.enemies) if (e.hp <= 0 && e.alive) { e.alive = false; this.registerKill(e); }
    this.enemies = this.enemies.filter((e) => e.alive);
    this.bullets = this.bullets.filter((b) => b.alive);
    this.enemyBullets = this.enemyBullets.filter((b) => b.alive);
    this.crystals = this.crystals.filter((g) => g.alive);
    this.pickups = this.pickups.filter((pk) => pk.alive);
    this.updateParticles(dt);
  },

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) { pt.alive = false; continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96;
    }
    for (const t of this.texts) {
      t.life -= dt; t.y -= 34 * dt;
      if (t.life <= 0) t.alive = false;
    }
    this.particles = this.particles.filter((pt) => pt.alive);
    this.texts = this.texts.filter((t) => t.alive);
  },
};
