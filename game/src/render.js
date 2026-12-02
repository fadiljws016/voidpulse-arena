// VOIDPULSE ARENA — all drawing. A dense neon arena framed by a fat,
// information-rich HUD: score across the top, lives in the top-left corner,
// wave top-right, and a bottom strip carrying the combo chain meter, weapon
// level, shield, bombs and wave progress. Everything is drawn at bold sizes
// so a screenshot shrunk to a thumbnail still reads.
window.VP = window.VP || {};

const RC = VP.CONFIG;
const RA = RC.arena;
const COL = VP.COLORS;
const F = VP.FONTS;

const stars = [];
for (let i = 0; i < 170; i++) {
  stars.push({ x: Math.random() * RC.width, y: Math.random() * RC.height, s: Math.random() * 1.9 + 0.4, p: Math.random() * 6.28 });
}
const GATES = [
  { x: RA.x + 90, y: RA.y + 8 }, { x: RC.width / 2, y: RA.y + 8 }, { x: RA.x + RA.w - 90, y: RA.y + 8 },
  { x: RA.x + 8, y: RA.y + 150 }, { x: RA.x + RA.w - 8, y: RA.y + 150 }, { x: RA.x + RA.w - 8, y: RA.y + RA.h - 160 },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function label(ctx, text, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function pad(n, len) { return String(Math.max(0, Math.floor(n))).padStart(len, '0'); }

VP.Render = {
  draw(ctx, W, time) {
    ctx.save();
    if (W.shake > 0.3) ctx.translate((Math.random() - 0.5) * W.shake, (Math.random() - 0.5) * W.shake);
    this.background(ctx, time);
    this.arena(ctx, time);
    for (const g of W.crystals) this.crystal(ctx, g, time);
    for (const pk of W.pickups) this.pickup(ctx, pk, time);
    for (const e of W.enemies) this.enemy(ctx, e, time);
    for (const b of W.enemyBullets) this.enemyBullet(ctx, b, time);
    if (W.player && W.player.alive) this.player(ctx, W.player, time);
    else if (W.state === 'title') this.titlePlayer(ctx, time);
    for (const b of W.bullets) this.bullet(ctx, b);
    for (const pt of W.particles) this.particle(ctx, pt);
    for (const t of W.texts) this.floatText(ctx, t);
    ctx.restore();

    this.hud(ctx, W, time);
    if (W.boss) this.bossBar(ctx, W.boss);
    if (W.bannerTimer > 0 && (W.state === 'playing')) this.banner(ctx, W);
    if (W.state === 'title') this.title(ctx, W, time);
    if (W.state === 'gameover') this.gameOver(ctx, W, time);
    if (W.state === 'waveclear') this.waveClear(ctx, W);
  },

  background(ctx, time) {
    ctx.fillStyle = COL.void;
    ctx.fillRect(0, 0, RC.width, RC.height);
    // Nebula washes.
    const blobs = [
      [240, 180, 330, 'rgba(88,28,160,0.20)'], [1040, 560, 380, 'rgba(10,90,140,0.20)'],
      [880, 140, 260, 'rgba(160,20,90,0.13)'], [300, 620, 300, 'rgba(0,120,110,0.12)'],
    ];
    for (const [x, y, r, c] of blobs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const s of stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.9 + s.p));
      ctx.fillStyle = 'rgba(200,214,255,' + (0.5 * tw).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
  },

  arena(ctx, time) {
    // Grid floor.
    ctx.save();
    ctx.beginPath();
    ctx.rect(RA.x, RA.y, RA.w, RA.h);
    ctx.clip();
    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    for (let x = RA.x + 48; x < RA.x + RA.w; x += 48) { ctx.beginPath(); ctx.moveTo(x, RA.y); ctx.lineTo(x, RA.y + RA.h); ctx.stroke(); }
    for (let y = RA.y + 48; y < RA.y + RA.h; y += 48) { ctx.beginPath(); ctx.moveTo(RA.x, y); ctx.lineTo(RA.x + RA.w, y); ctx.stroke(); }
    // Centre sigil rings.
    ctx.strokeStyle = 'rgba(90,100,220,0.35)';
    ctx.lineWidth = 2;
    for (const r of [64, 108, 152]) {
      ctx.beginPath();
      ctx.arc(RC.width / 2, RA.y + RA.h / 2, r, time * 0.12, time * 0.12 + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
    // Frame.
    ctx.strokeStyle = '#3d3d8f';
    ctx.lineWidth = 3;
    rr(ctx, RA.x - 3, RA.y - 3, RA.w + 6, RA.h + 6, 14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(57,230,255,0.55)';
    ctx.lineWidth = 1.5;
    rr(ctx, RA.x - 7, RA.y - 7, RA.w + 14, RA.h + 14, 17);
    ctx.stroke();
    // Spawn gates.
    for (let i = 0; i < GATES.length; i++) {
      const g = GATES[i];
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + i * 1.3);
      ctx.save();
      ctx.shadowColor = '#8a7dff';
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = 'rgba(138,125,255,' + (0.75 * pulse).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(160,150,255,0.7)';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 15 + 3 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  },

  player(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    // Engine flame behind the ship.
    if (p.thrust) {
      ctx.save();
      ctx.rotate(p.angle + Math.PI);
      ctx.fillStyle = COL.flame;
      ctx.globalAlpha = 0.75 + Math.random() * 0.25;
      ctx.beginPath();
      ctx.moveTo(12, -6);
      ctx.lineTo(30 + Math.random() * 12, 0);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.rotate(p.angle);
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.shadowColor = COL.player;
    ctx.shadowBlur = 18;
    const grad = ctx.createLinearGradient(-16, 0, 20, 0);
    grad.addColorStop(0, '#0e5f78');
    grad.addColorStop(0.6, '#1fb9d9');
    grad.addColorStop(1, '#bdf6ff');
    ctx.fillStyle = grad;
    ctx.beginPath(); // sleek dart hull with swept fins
    ctx.moveTo(22, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-16, -19);
    ctx.lineTo(-12, -4);
    ctx.lineTo(-12, 4);
    ctx.lineTo(-16, 19);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COL.playerCore;
    ctx.beginPath();
    ctx.arc(4, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3d8a';
    ctx.fillRect(-14, -17, 5, 5);
    ctx.fillRect(-14, 12, 5, 5);
    ctx.restore();
    if (p.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(96,178,255,' + (0.65 + 0.3 * Math.sin(time * 5)).toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.shadowColor = COL.shield;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 27, time * 1.4, time * 1.4 + Math.PI * 1.65);
      ctx.stroke();
      ctx.restore();
    }
  },

  titlePlayer(ctx, time) {
    this.player(ctx, { x: RC.width / 2, y: 468 + Math.sin(time * 1.6) * 8, angle: -Math.PI / 2 + Math.sin(time * 0.8) * 0.16, thrust: 1, invuln: 0, shield: 1 }, time);
  },

  enemy(ctx, e, time) {
    const color = COL[e.kind] || '#fff';
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    if (e.flash > 0) { ctx.shadowColor = '#ffffff'; }
    const body = e.flash > 0 ? '#ffffff' : color;
    switch (e.kind) {
      case 'chaser': {
        ctx.rotate(e.angle);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(19, 0); ctx.lineTo(-13, -13); ctx.lineTo(-6, 0); ctx.lineTo(-13, 13); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2b0216';
        ctx.beginPath(); ctx.arc(2, 0, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd7ea';
        ctx.beginPath(); ctx.arc(2, 0, 2.4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'weaver': {
        ctx.rotate(e.t * 2.2);
        ctx.strokeStyle = body; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = body;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 4.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#eafffb';
        ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'orbiter': {
        ctx.rotate(e.angle);
        ctx.strokeStyle = body; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, 0, 13, 0.4, Math.PI * 1.7); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 7.5, Math.PI * 0.9, Math.PI * 2.4); ctx.stroke();
        ctx.fillStyle = '#f2ffe8';
        ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'splitter': case 'shard': {
        ctx.rotate(e.angle);
        const n = 6, r = e.r;
        ctx.fillStyle = body;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(40,20,0,0.55)';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'shooter': {
        ctx.rotate(e.angle);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(19, 0); ctx.lineTo(0, -15); ctx.lineTo(-17, 0); ctx.lineTo(0, 15); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2b0505';
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd7d7';
        ctx.beginPath(); ctx.arc(3, 0, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, -2.5, 9, 5);
        break;
      }
      case 'boss': {
        ctx.rotate(e.angle * 0.5);
        ctx.strokeStyle = body; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(196,77,255,0.6)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 44, 0.5, Math.PI * 1.8); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + e.angle;
          ctx.fillStyle = body;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 58, Math.sin(a) * 58, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.rotate(-e.angle * 1.1);
        ctx.fillStyle = COL.bossCore;
        ctx.shadowColor = COL.bossCore;
        ctx.beginPath(); ctx.arc(0, 0, 25 + Math.sin(time * 4) * 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe3ec';
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
        break;
      }
    }
    ctx.restore();
    // Mini HP bar for tougher enemies, shown once they have taken a hit.
    const maxHp = e.kind === 'splitter' ? 5 : (e.kind === 'shooter' ? 4 : 0);
    if (maxHp && e.hp < maxHp) {
      ctx.fillStyle = 'rgba(10,10,30,0.8)';
      ctx.fillRect(e.x - 14, e.y - e.r - 12, 28, 5);
      ctx.fillStyle = '#ff6b81';
      ctx.fillRect(e.x - 14, e.y - e.r - 12, 28 * Math.max(0, e.hp / maxHp), 5);
    }
  },

  bullet(ctx, b) {
    ctx.save();
    ctx.strokeStyle = COL.bullet;
    ctx.lineWidth = 4;
    ctx.shadowColor = COL.bullet;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  },

  enemyBullet(ctx, b, time) {
    ctx.save();
    ctx.shadowColor = COL.enemyBullet;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COL.enemyBullet;
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9e0';
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  crystal(ctx, g, time) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(time * 3 + g.t);
    ctx.shadowColor = COL.crystal;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COL.crystal;
    const blink = g.life < 2 ? (Math.floor(time * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.globalAlpha = blink;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  pickup(ctx, pk, time) {
    const info = {
      rapid: ['R', '#ffe94a', 'RAPID'], spread: ['S', '#ff9df5', 'SPREAD'],
      shield: ['O', '#4da6ff', 'SHIELD'], bomb: ['B', '#ffffff', 'BOMB'], life: ['+', '#7dffb0', '1UP'],
    }[pk.kind];
    ctx.save();
    ctx.translate(pk.x, pk.y + Math.sin(time * 4 + pk.t * 3) * 3);
    ctx.shadowColor = info[1];
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#10102c';
    rr(ctx, -16, -16, 32, 32, 9);
    ctx.fill();
    ctx.strokeStyle = info[1];
    ctx.lineWidth = 2.5;
    rr(ctx, -16, -16, 32, 32, 9);
    ctx.stroke();
    ctx.shadowBlur = 0;
    label(ctx, info[0], 0, 1, F.hudMid, info[1], 'center');
    ctx.restore();
    label(ctx, info[2], pk.x, pk.y + 30, F.hudTiny, info[1], 'center');
  },

  particle(ctx, pt) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    ctx.globalAlpha = 1;
  },

  floatText(ctx, t) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / t.maxLife + 0.25));
    ctx.font = '700 ' + t.size + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  },

  // ---------------- HUD ----------------
  hud(ctx, W, time) {
    // Top panel.
    ctx.fillStyle = COL.panel;
    ctx.fillRect(0, 0, RC.width, RC.hudTopHeight);
    ctx.fillStyle = COL.panelEdge;
    ctx.fillRect(0, RC.hudTopHeight - 3, RC.width, 3);
    // Lives, top-left corner: ship icons + count.
    label(ctx, 'LIVES', 28, 26, F.scoreLabel, COL.dim, 'left');
    for (let i = 0; i < Math.max(0, W.lives); i++) {
      const x = 40 + i * 34, y = 60;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = COL.player;
      ctx.beginPath();
      ctx.moveTo(13, 0); ctx.lineTo(-9, -9); ctx.lineTo(-5, 0); ctx.lineTo(-9, 9); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (W.lives < 0) label(ctx, 'NONE', 28, 60, F.hudMid, COL.danger, 'left');
    label(ctx, 'HI-SCORE ' + pad(W.hiScore, 6), 28, 86 - 4, F.hudTiny, COL.dim, 'left');
    // Score, dead centre across the top.
    label(ctx, 'SCORE', RC.width / 2, 22, F.scoreLabel, COL.dim, 'center');
    ctx.save();
    ctx.shadowColor = 'rgba(57,230,255,0.65)';
    ctx.shadowBlur = 16;
    label(ctx, pad(W.score, 6), RC.width / 2, 58, F.score, COL.score, 'center');
    ctx.restore();
    // Wave, top-right, plus hostiles remaining.
    label(ctx, 'WAVE', RC.width - 28, 26, F.scoreLabel, COL.dim, 'right');
    label(ctx, pad(W.wave, 2), RC.width - 28, 58, F.hudBig, '#ff9df5', 'right');
    const left = W.state === 'title' ? 0 : W.spawnPointsLeft();
    label(ctx, 'HOSTILES ' + left, RC.width - 118, 58, F.hudSmall, COL.dim, 'right');
    label(ctx, 'CREDIT ' + pad(W.credits, 2), RC.width - 28, 84, F.hudTiny, COL.dim, 'right');

    // Bottom strip.
    ctx.fillStyle = COL.panel;
    ctx.fillRect(0, RC.hudBottomY, RC.width, RC.height - RC.hudBottomY);
    ctx.fillStyle = COL.panelEdge;
    ctx.fillRect(0, RC.hudBottomY, RC.width, 3);
    const by = RC.hudBottomY + 27, by2 = RC.hudBottomY + 58;
    const p = W.player;
    // Combo chain + multiplier meter.
    label(ctx, 'CHAIN', 28, by, F.hudTiny, COL.dim, 'left');
    label(ctx, String(W.combo), 92, by - 1, F.hudMid, '#ffe94a', 'left');
    label(ctx, 'x' + W.multiplier, 152, by - 2, F.hudBig, W.multiplier >= 5 ? '#ff9df5' : '#ffffff', 'left');
    ctx.fillStyle = '#23234d';
    rr(ctx, 28, by2 - 8, 220, 13, 6); ctx.fill();
    const frac = W.comboTimer > 0 ? W.comboTimer / VP.CONFIG.combo.windowSeconds : 0;
    if (frac > 0) {
      ctx.fillStyle = W.multiplier >= 5 ? '#ff9df5' : '#ffe94a';
      rr(ctx, 28, by2 - 8, Math.max(8, 220 * frac), 13, 6); ctx.fill();
    }
    label(ctx, 'MULTIPLIER METER', 28, by2 + 15, F.hudTiny, COL.dim, 'left');
    // Weapon / shield / bombs, centre.
    const cx = RC.width / 2;
    label(ctx, 'WEAPON LV ' + (p ? p.weapon : 1), cx - 190, by, F.hudSmall, COL.text, 'left');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = p && i < p.weapon ? '#39e6ff' : '#23234d';
      rr(ctx, cx - 190 + i * 26, by2 - 10, 20, 15, 4); ctx.fill();
    }
    label(ctx, 'SHIELD ' + (p ? p.shield : 0), cx - 30, by, F.hudSmall, p && p.shield > 0 ? '#7db8ff' : COL.dim, 'left');
    label(ctx, 'BOMBS ' + (p ? p.bombs : 0) + '  [B]', cx + 92, by, F.hudSmall, COL.text, 'left');
    if (p && p.rapidTimer > 0) label(ctx, 'RAPID ' + p.rapidTimer.toFixed(0) + 's', cx + 92, by2, F.hudSmall, '#ffe94a', 'left');
    // Wave progress, right.
    label(ctx, 'WAVE PROGRESS', RC.width - 28, by, F.hudTiny, COL.dim, 'right');
    ctx.fillStyle = '#23234d';
    rr(ctx, RC.width - 248, by2 - 8, 220, 13, 6); ctx.fill();
    const total = VP.CONFIG.waves.baseBudget + W.wave * VP.CONFIG.waves.budgetPerWave;
    const done = W.wave === 0 ? 0 : Math.max(0, Math.min(1, 1 - W.spawnPointsLeft() / total));
    if (done > 0) {
      ctx.fillStyle = '#7dffb0';
      rr(ctx, RC.width - 248, by2 - 8, Math.max(8, 220 * done), 13, 6); ctx.fill();
    }
    label(ctx, Math.round(done * 100) + '% CLEARED', RC.width - 28, by2 + 15, F.hudTiny, COL.dim, 'right');
  },

  bossBar(ctx, boss) {
    const w = 560, x = RC.width / 2 - w / 2, y = RC.hudTopHeight + 12;
    label(ctx, 'DREADNOVA CORE', RC.width / 2, y + 8, F.hudSmall, '#ff9df5', 'center');
    ctx.fillStyle = '#2b0f3d';
    rr(ctx, x, y + 20, w, 15, 7); ctx.fill();
    const frac = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = frac > 0.35 ? COL.boss : COL.danger;
    if (frac > 0.01) { rr(ctx, x, y + 20, Math.max(10, w * frac), 15, 7); ctx.fill(); }
  },

  banner(ctx, W) {
    const a = Math.min(1, W.bannerTimer / 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 10;
    label(ctx, W.bannerText, RC.width / 2, 250, F.banner, '#ffffff', 'center');
    label(ctx, W.bannerSub, RC.width / 2, 292, F.hudMid, '#ffe94a', 'center');
    ctx.restore();
  },

  waveClear(ctx, W) {
    label(ctx, 'WAVE CLEAR', RC.width / 2, 250, F.banner, '#7dffb0', 'center');
    label(ctx, 'Next wave in ' + Math.ceil(W.intermission) + ' — bomb restocked', RC.width / 2, 292, F.hudMid, COL.text, 'center');
  },

  // ---------------- Screens ----------------
  title(ctx, W, time) {
    ctx.fillStyle = 'rgba(5,5,18,0.45)';
    ctx.fillRect(RA.x, RA.y, RA.w, RA.h);
    ctx.save();
    ctx.shadowColor = '#39e6ff';
    ctx.shadowBlur = 30;
    label(ctx, 'VOIDPULSE', RC.width / 2, 218, F.title, '#eafcff', 'center');
    ctx.shadowColor = '#ff3d8a';
    label(ctx, 'ARENA', RC.width / 2, 302, F.title, '#ffd7ea', 'center');
    ctx.restore();
    label(ctx, 'ONE SHIP. ENDLESS SWARM. EVERY KILL FEEDS THE CHAIN.', RC.width / 2, 362, F.hudMid, '#ffe94a', 'center');
    // Enemy legend — the whole bestiary on the title screen.
    const legend = [
      ['chaser', 'HUNTER 100'], ['weaver', 'WEAVER 150'], ['orbiter', 'ORBITER 175'],
      ['splitter', 'SPLITTER 200'], ['shooter', 'LANCER 250'], ['boss', 'DREADNOVA 5000'],
    ];
    legend.forEach(([kind, text], i) => {
      const x = 218 + i * 148, y = 560;
      const fake = { kind, x, y, r: kind === 'boss' ? 26 : 16, angle: time, t: time * 2, flash: 0, hp: 9, maxHp: 9 };
      ctx.save();
      ctx.translate(-x, -y);
      ctx.translate(x, y);
      ctx.restore();
      this.enemyAt(ctx, fake, time, x, y, kind === 'boss' ? 0.42 : 1);
      label(ctx, text, x, y + 44, F.hudTiny, COL.text, 'center');
    });
    label(ctx, 'MOVE  WASD / ARROWS      AIM  MOUSE      FIRE  HOLD CLICK / SPACE      BOMB  B      PAUSE  P', RC.width / 2, 648, F.hudSmall, COL.text, 'center');
    const blink = Math.floor(time * 1.6) % 2 === 0;
    if (blink) label(ctx, 'PRESS ENTER OR CLICK TO INSERT COIN', RC.width / 2, 678, F.hudMid, '#7dffb0', 'center');
    label(ctx, 'Chain kills to raise the x9 multiplier - scoop crystals - graze bolts for bonus - boss every 4th wave', RC.width / 2, 420, F.hudSmall, COL.dim, 'center');
  },

  enemyAt(ctx, e, time, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);
    const copy = Object.assign({}, e, { x, y });
    this.enemy(ctx, copy, time);
    ctx.restore();
  },

  gameOver(ctx, W, time) {
    ctx.fillStyle = 'rgba(8,4,16,0.72)';
    ctx.fillRect(RA.x, RA.y, RA.w, RA.h);
    ctx.save();
    ctx.shadowColor = '#ff4757';
    ctx.shadowBlur = 26;
    label(ctx, 'GAME OVER', RC.width / 2, 226, F.gameOver, '#ffe9ec', 'center');
    ctx.restore();
    label(ctx, 'FINAL SCORE', RC.width / 2, 300, F.scoreLabel, COL.dim, 'center');
    ctx.save();
    ctx.shadowColor = 'rgba(57,230,255,0.7)';
    ctx.shadowBlur = 18;
    label(ctx, pad(W.score, 6), RC.width / 2, 344, F.score, '#ffffff', 'center');
    ctx.restore();
    if (W.score >= W.hiScore && W.score > 0) label(ctx, 'NEW HIGH SCORE!', RC.width / 2, 386, F.hudMid, '#ffe94a', 'center');
    // Stats grid — proof of depth at a glance.
    const acc = W.shotsFired > 0 ? Math.round((W.shotsHit / W.shotsFired) * 100) : 0;
    const stats = [
      ['WAVE REACHED', String(W.wave)], ['KILLS', String(W.kills)],
      ['MAX CHAIN', String(W.maxCombo)], ['BEST MULTIPLIER', 'x' + Math.min(9, 1 + Math.floor(W.maxCombo / 7))],
      ['ACCURACY', acc + '%'], ['TIME SURVIVED', Math.floor(W.timePlayed / 60) + ':' + pad(Math.floor(W.timePlayed % 60), 2)],
    ];
    stats.forEach(([k, v], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 300 + col * 240, y = 448 + row * 74;
      ctx.fillStyle = 'rgba(16,16,44,0.9)';
      rr(ctx, x - 104, y - 28, 208, 58, 10); ctx.fill();
      ctx.strokeStyle = COL.panelEdge;
      rr(ctx, x - 104, y - 28, 208, 58, 10); ctx.stroke();
      label(ctx, k, x, y - 10, F.hudTiny, COL.dim, 'center');
      label(ctx, v, x, y + 15, F.hudMid, '#ffffff', 'center');
    });
    const blink = Math.floor(time * 1.6) % 2 === 0;
    if (blink) label(ctx, 'PRESS R OR CLICK — INSERT COIN TO PLAY AGAIN', RC.width / 2, 640, F.hudMid, '#7dffb0', 'center');
  },
};
