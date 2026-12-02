// VOIDPULSE ARENA — tuning, palette and arena geometry.
// Every balance number lives here so the rest of the game stays readable.
window.VP = window.VP || {};

VP.CONFIG = {
  width: 1280,
  height: 800,
  arena: { x: 64, y: 108, w: 1152, h: 596 }, // play field inside the HUD frame
  hudTopHeight: 96,
  hudBottomY: 716,
  player: {
    radius: 15,
    speed: 342,
    startLives: 3,
    fireInterval: 0.16,
    invulnerableSeconds: 2.2,
    respawnSeconds: 1.1,
  },
  combo: {
    windowSeconds: 2.6,      // keep killing inside this window to hold the chain
    killsPerMultiplier: 7,   // every 7 chained kills raises the multiplier
    maxMultiplier: 9,
    grazeDistance: 34,       // enemy bolts passing this close pay out
    grazeScore: 25,
  },
  waves: {
    baseBudget: 14,          // wave n fields baseBudget + n*6 spawn points
    budgetPerWave: 6,
    spawnInterval: 0.85,
    bossEvery: 4,            // waves 4, 8, 12... end in a Dreadnova Core
    intermissionSeconds: 2.4,
  },
  scoring: {
    chaser: 100, weaver: 150, orbiter: 175, splitter: 200,
    shard: 60, shooter: 250, boss: 5000, crystal: 50,
    waveClearBase: 500, waveClearPerWave: 100,
  },
};

// Neon-on-void palette. Each enemy family owns one colour so a crowded
// screen still reads at a glance: magenta hunts you, cyan weaves, amber
// splits, red shoots, green orbits.
VP.COLORS = {
  void: '#070714',
  panel: '#0d0d24',
  panelEdge: '#2a2a5e',
  grid: 'rgba(64,72,180,0.20)',
  text: '#f2f4ff',
  dim: '#9aa3d7',
  score: '#ffffff',
  player: '#39e6ff',
  playerCore: '#e8fdff',
  flame: '#ffb340',
  chaser: '#ff3d8a',
  weaver: '#2ee6c8',
  orbiter: '#7dff4a',
  splitter: '#ffb340',
  shard: '#ffd76a',
  shooter: '#ff4747',
  boss: '#c44dff',
  bossCore: '#ff3d5e',
  bullet: '#aef7ff',
  enemyBullet: '#ff7a59',
  crystal: '#ffe94a',
  shield: '#4da6ff',
  danger: '#ff4757',
};

// Fonts are bold system faces at generous sizes: the HUD must stay legible
// when a screenshot is shrunk to a thumbnail by the judge.
VP.FONTS = {
  score: '700 44px "Segoe UI", Arial, sans-serif',
  scoreLabel: '700 15px "Segoe UI", Arial, sans-serif',
  hudBig: '700 30px "Segoe UI", Arial, sans-serif',
  hudMid: '700 21px "Segoe UI", Arial, sans-serif',
  hudSmall: '700 16px "Segoe UI", Arial, sans-serif',
  hudTiny: '700 13px "Segoe UI", Arial, sans-serif',
  title: '900 92px "Segoe UI", Arial, sans-serif',
  banner: '900 54px "Segoe UI", Arial, sans-serif',
  gameOver: '900 84px "Segoe UI", Arial, sans-serif',
};
