// ABYSSPULSE ARENA — all drawing. A bioluminescent deep-sea arena framed
// by a fat, information-rich HUD: score across the top, lives in the
// top-left corner, wave top-right, and a bottom strip carrying the combo
// chain meter, weapon level, shield, charges and wave progress. Every
// creature is drawn as a recognisable sea animal — angler, jelly, urchin,
// puffer, viper, and the Leviathan — and everything is drawn at bold sizes
// so a screenshot shrunk to a thumbnail still reads.
window.VP = window.VP || {};

const RC = VP.CONFIG;
const RA = RC.arena;
const COL = VP.COLORS;
const F = VP.FONTS;

// Drifting plankton motes and rising bubble columns fill the water column.
const motes = [];
for (let i = 0; i < 150; i++) {
  motes.push({ x: Math.random() * RC.width, y: Math.random() * RC.height, s: Math.random() * 1.8 + 0.4, p: Math.random() * 6.28 });
}
const bubbles = [];
for (let i = 0; i < 26; i++) {
  bubbles.push({ x: Math.random() * RC.width, off: Math.random(), sp: 14 + Math.random() * 22, r: 1.6 + Math.random() * 2.8 });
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
    if (W.state === 'title') { this.titleScenery(ctx, time); this.ventTowers(ctx, time); }
    else this.arena(ctx, time);
    for (const g of W.crystals) this.crystal(ctx, g, time);
    for (const pk of W.pickups) this.pickup(ctx, pk, time);
    for (const e of W.enemies) this.enemy(ctx, e, time);
    for (const b of W.enemyBullets) this.enemyBullet(ctx, b, time);
    if (W.player && W.player.alive) this.player(ctx, W.player, time);
    else if (W.state === 'title') this.titlePlayer(ctx, W, time);
    for (const b of W.bullets) this.bullet(ctx, b);
    for (const pt of W.particles) this.particle(ctx, pt);
    for (const t of W.texts) this.floatText(ctx, t);
    ctx.restore();

    if (W.state === 'playing' || W.state === 'waveclear' || W.state === 'shot') this.hud(ctx, W, time);
    if (W.state === 'playing' || W.state === 'waveclear' || W.state === 'shot') this.radar(ctx, W);
    if (W.shotMode) this.callouts(ctx, W);
    if (W.boss && W.state !== 'title' && W.state !== 'gameover') this.bossBar(ctx, W.boss);
    if (W.bannerTimer > 0 && (W.state === 'playing')) this.banner(ctx, W);
    if (W.state === 'title') this.title(ctx, W, time);
    if (W.state === 'gameover') this.gameOver(ctx, W, time);
    if (W.state === 'waveclear') this.waveClear(ctx, W);
  },

  background(ctx, time) {
    // Deep-water gradient: a hint of surface light up top, abyss below.
    const grad = ctx.createLinearGradient(0, 0, 0, RC.height);
    grad.addColorStop(0, '#07293e');
    grad.addColorStop(0.45, '#041c2c');
    grad.addColorStop(1, '#020d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, RC.width, RC.height);
    // God rays slanting down from the surface, swaying slowly.
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const bx = 170 + i * 300 + Math.sin(time * 0.16 + i * 1.7) * 36;
      ctx.fillStyle = 'rgba(140,225,255,' + (0.05 + 0.02 * Math.sin(time * 0.3 + i)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(bx, 0); ctx.lineTo(bx + 74, 0); ctx.lineTo(bx + 210, RC.height); ctx.lineTo(bx + 60, RC.height);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Bioluminescent blooms in the far water.
    const blobs = [
      [240, 180, 330, 'rgba(20,120,110,0.16)'], [1040, 560, 380, 'rgba(16,80,140,0.18)'],
      [880, 140, 260, 'rgba(120,40,140,0.12)'], [300, 620, 300, 'rgba(0,110,90,0.12)'],
    ];
    for (const [x, y, r, c] of blobs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Distant silhouettes: a manta ray gliding over, a fish school passing.
    ctx.save();
    ctx.fillStyle = 'rgba(1,10,18,0.12)';
    for (const off of [0, 0.55]) {
      const mx = ((time * 13 + off * 1900) % (RC.width + 460)) - 230;
      const my = 150 + off * 130 + Math.sin(time * 0.5 + off * 7) * 12;
      ctx.beginPath();
      ctx.moveTo(mx - 90, my);
      ctx.quadraticCurveTo(mx - 30, my - 34, mx, my - 6);
      ctx.quadraticCurveTo(mx + 30, my - 34, mx + 90, my);
      ctx.quadraticCurveTo(mx + 30, my + 16, mx, my + 8);
      ctx.quadraticCurveTo(mx - 30, my + 16, mx - 90, my);
      ctx.fill();
    }
    const sx = ((time * 30) % (RC.width + 360)) - 180;
    for (let i = 0; i < 14; i++) {
      const fx = sx + (i % 5) * 34 - Math.floor(i / 5) * 20;
      const fy = 268 + Math.floor(i / 5) * 22 + Math.sin(time * 2 + i) * 3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 9, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 8, fy); ctx.lineTo(fx - 14, fy - 4); ctx.lineTo(fx - 14, fy + 4); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Plankton motes, twinkling.
    for (const s of motes) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.9 + s.p));
      ctx.fillStyle = 'rgba(190,240,255,' + (0.42 * tw).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    // Rising bubbles.
    ctx.strokeStyle = 'rgba(200,240,255,0.4)';
    ctx.lineWidth = 1.2;
    for (const b of bubbles) {
      const by = RC.height - ((time * b.sp + b.off * (RC.height + 80)) % (RC.height + 80)) + 40;
      const bx = b.x + Math.sin(time * 0.8 + b.off * 20) * 9;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  },

  arena(ctx, time) {
    // Sonar grid floor.
    ctx.save();
    ctx.beginPath();
    ctx.rect(RA.x, RA.y, RA.w, RA.h);
    ctx.clip();
    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    for (let x = RA.x + 48; x < RA.x + RA.w; x += 48) { ctx.beginPath(); ctx.moveTo(x, RA.y); ctx.lineTo(x, RA.y + RA.h); ctx.stroke(); }
    for (let y = RA.y + 48; y < RA.y + RA.h; y += 48) { ctx.beginPath(); ctx.moveTo(RA.x, y); ctx.lineTo(RA.x + RA.w, y); ctx.stroke(); }
    // Caustic light pools drifting on the arena floor.
    for (const [cx2, cy2, cr2] of [[300, 240, 120], [880, 480, 150], [620, 180, 90]]) {
      const cg = ctx.createRadialGradient(cx2, cy2, 4, cx2, cy2, cr2);
      cg.addColorStop(0, 'rgba(120,220,255,0.055)');
      cg.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(cx2 - cr2, cy2 - cr2, cr2 * 2, cr2 * 2);
    }
    // Layered zone rings + radial sectors + dot field: the floor is a chart,
    // not a void.
    const ccx = RC.width / 2, ccy = RA.y + RA.h / 2;
    ctx.fillStyle = 'rgba(46,230,200,0.045)';
    ctx.beginPath(); ctx.arc(ccx, ccy, 318, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,110,180,0.032)';
    ctx.beginPath(); ctx.arc(ccx, ccy, 218, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,90,0.038)';
    ctx.beginPath(); ctx.arc(ccx, ccy, 128, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,200,220,0.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ccx + Math.cos(a) * 60, ccy + Math.sin(a) * 60);
      ctx.lineTo(ccx + Math.cos(a) * 330, ccy + Math.sin(a) * 330);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(160,230,255,0.10)';
    for (let dx = 24; dx < RA.w; dx += 48) for (let dy = 24; dy < RA.h; dy += 48) {
      ctx.fillRect(RA.x + dx, RA.y + dy, 2, 2);
    }
    // Sonar sweep rings at the centre.
    ctx.strokeStyle = 'rgba(70,200,220,0.30)';
    ctx.lineWidth = 2;
    for (const r of [64, 108, 152, 218, 318]) {
      ctx.beginPath();
      ctx.arc(ccx, ccy, r, time * 0.12, time * 0.12 + Math.PI * 1.5);
      ctx.stroke();
    }
    // Seabed silhouette along the bottom, kelp at the edges, coral heads.
    ctx.fillStyle = 'rgba(1,12,20,0.88)';
    ctx.beginPath();
    ctx.moveTo(RA.x, RA.y + RA.h);
    for (let x = 0; x <= RA.w; x += 48) {
      ctx.lineTo(RA.x + x, RA.y + RA.h - 16 - Math.sin(x * 0.021) * 9 - Math.sin(x * 0.006 + 2) * 7);
    }
    ctx.lineTo(RA.x + RA.w, RA.y + RA.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,70,50,0.85)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const kx of [RA.x + 26, RA.x + 52, RA.x + RA.w - 30, RA.x + RA.w - 58, RA.x + 300, RA.x + RA.w - 330]) {
      ctx.beginPath();
      ctx.moveTo(kx, RA.y + RA.h - 12);
      ctx.quadraticCurveTo(kx + Math.sin(time * 0.9 + kx) * 7, RA.y + RA.h - 52, kx + Math.sin(time * 0.7 + kx * 2) * 11, RA.y + RA.h - 88);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(94,42,58,0.75)';
    for (const [cx, cy, cr] of [[RA.x + 120, RA.y + RA.h - 14, 13], [RA.x + 150, RA.y + RA.h - 10, 9], [RA.x + RA.w - 130, RA.y + RA.h - 13, 12], [RA.x + RA.w - 104, RA.y + RA.h - 9, 8]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Reef frame.
    ctx.strokeStyle = '#175d75';
    ctx.lineWidth = 3;
    rr(ctx, RA.x - 3, RA.y - 3, RA.w + 6, RA.h + 6, 14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70,216,255,0.5)';
    ctx.lineWidth = 1.5;
    rr(ctx, RA.x - 7, RA.y - 7, RA.w + 14, RA.h + 14, 17);
    ctx.stroke();
    // Hydrothermal vents where creatures pour in: rock, glow, bubble plume.
    for (let i = 0; i < GATES.length; i++) {
      const g = GATES[i];
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + i * 1.3);
      ctx.save();
      ctx.fillStyle = '#0a2531';
      ctx.beginPath(); ctx.ellipse(g.x, g.y, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = '#ffb340';
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = 'rgba(255,179,64,' + (0.85 * pulse).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(g.x, g.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(200,240,255,0.55)';
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 3; k++) {
        const by = g.y - 8 - ((time * 26 + k * 13 + i * 7) % 40);
        ctx.beginPath(); ctx.arc(g.x + Math.sin(time * 2 + k * 2 + i) * 4, by, 2 + k * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
    }
  },

  player(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    // Bubble trail from the propeller when thrusting.
    if (p.thrust) {
      ctx.strokeStyle = 'rgba(210,245,255,0.65)';
      ctx.lineWidth = 1.2;
      for (let i = 1; i <= 4; i++) {
        ctx.globalAlpha = (blink ? 0.35 : 1) * (0.75 - i * 0.14);
        ctx.beginPath();
        ctx.arc(-22 - i * 9, Math.sin(time * 9 + i * 2.1) * 4 - i * 1.6, 1.6 + i * 1.05, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = blink ? 0.35 : 1;
    }
    // Propeller, spinning at the stern.
    ctx.strokeStyle = '#bfeef7';
    ctx.lineWidth = 2.4;
    const pa = time * 28;
    ctx.beginPath();
    ctx.moveTo(-21, Math.sin(pa) * 7); ctx.lineTo(-21, -Math.sin(pa) * 7);
    ctx.moveTo(-21, Math.cos(pa) * 7); ctx.lineTo(-21, -Math.cos(pa) * 7);
    ctx.stroke();
    // Tail fin.
    ctx.fillStyle = '#175264';
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-27, -9); ctx.lineTo(-27, 9); ctx.closePath();
    ctx.fill();
    // Hull: a rounded bathyscaphe body, steel-teal with a lit belly.
    ctx.shadowColor = COL.player;
    ctx.shadowBlur = 16;
    const grad = ctx.createLinearGradient(0, -12, 0, 12);
    grad.addColorStop(0, '#8fd4e6');
    grad.addColorStop(0.55, '#2a7d99');
    grad.addColorStop(1, '#14485e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (p.tint) {
      ctx.fillStyle = p.tint;
      ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.ellipse(0, 0, 21, 11.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-14, 4.5); ctx.lineTo(14, 4.5); ctx.stroke();
    // Sail tower on top.
    ctx.fillStyle = '#1d5f74';
    rr(ctx, -5, -16, 11, 7, 3);
    ctx.fill();
    // The big amber porthole — the sub's face.
    ctx.save();
    ctx.shadowColor = '#ffb340';
    ctx.shadowBlur = 13;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(6, 0, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0b3542';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(6, 0, 5.6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.arc(7.6, -1.6, 1.8, 0, Math.PI * 2); ctx.fill();
    // Nose lamp.
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(20, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (p.shield > 0) {
      // Bubble shield: a soap-bright sphere around the sub.
      ctx.save();
      ctx.strokeStyle = 'rgba(160,220,255,' + (0.6 + 0.3 * Math.sin(time * 5)).toFixed(3) + ')';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = COL.shield;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 27, -2.5, -1.7);
      ctx.stroke();
      ctx.restore();
    }
  },

  titleScenery(ctx, time) {
    // The reef dressed edge to edge: seabed, kelp, coral, vents, rock piles —
    // scenery only, no combat, so the menu never floats over empty water.
    ctx.fillStyle = 'rgba(1,12,20,0.92)';
    ctx.beginPath();
    ctx.moveTo(0, RC.height);
    for (let x = 0; x <= RC.width; x += 44) {
      ctx.lineTo(x, RC.height - 62 - Math.sin(x * 0.019) * 12 - Math.sin(x * 0.005 + 2) * 9);
    }
    ctx.lineTo(RC.width, RC.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(12,84,58,0.9)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const kx of [36, 62, 96, 128, 168, 214, 262, 318, 392, 470, 556, 742, 828, 904, 982, 1052, 1108, 1152, 1188, 1218, 1244]) {
      const kh = 74 + (kx % 5) * 13;
      ctx.beginPath();
      ctx.moveTo(kx, RC.height - 52);
      ctx.quadraticCurveTo(kx + Math.sin(time * 0.9 + kx) * 8, RC.height - 52 - kh * 0.6, kx + Math.sin(time * 0.7 + kx * 2) * 13, RC.height - 52 - kh);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(110,50,68,0.85)';
    for (const [cx, cy, cr] of [[210, 756, 15], [244, 766, 10], [640, 770, 12], [676, 776, 8], [1058, 758, 14], [1090, 768, 9], [420, 776, 9], [872, 778, 10], [96, 772, 11], [330, 782, 8], [540, 784, 9], [768, 780, 11], [962, 784, 8], [1184, 774, 12]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(2,16,26,0.95)';
    for (const [rx, ry, rr] of [[26, 300, 34], [18, 356, 26], [1256, 330, 36], [1264, 392, 25], [30, 520, 22], [1252, 545, 24]]) {
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
    }
    // Cave rocks hanging into the top corners, framing the masthead.
    ctx.fillStyle = 'rgba(2,16,26,0.95)';
    for (const [rx, ry, rr] of [[-8, -14, 52], [52, -22, 40], [118, -30, 30], [1288, -14, 54], [1226, -24, 40], [1160, -30, 30]]) {
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
    }
    // A denser plankton sparkle field than gameplay gets.
    for (let i = 0; i < 110; i++) {
      const px = (i * 173.3) % RC.width, py = (i * 97.7) % RC.height;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + i * 1.3));
      ctx.fillStyle = 'rgba(170,235,255,' + (0.5 * tw).toFixed(3) + ')';
      ctx.fillRect(px, py, 2.2, 2.2);
    }
    // Hydrothermal vents at both bottom corners, bubble columns rising.
    for (const vx of [168, 1112]) {
      ctx.fillStyle = 'rgba(3,20,30,0.95)';
      ctx.beginPath();
      ctx.moveTo(vx - 30, RC.height - 48);
      ctx.lineTo(vx - 8, RC.height - 108);
      ctx.lineTo(vx + 10, RC.height - 108);
      ctx.lineTo(vx + 32, RC.height - 48);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,60,0.5)';
      ctx.beginPath(); ctx.arc(vx + 1, RC.height - 106, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,255,0.45)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) {
        const by = RC.height - 116 - ((time * 26 + i * 57) % 330);
        ctx.beginPath(); ctx.arc(vx + Math.sin(time * 1.4 + i * 1.7) * 7, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
      }
    }
  },

  ventTowers(ctx, time) {
    for (const vx of [118, 1162]) {
      ctx.fillStyle = 'rgba(3,20,30,0.95)';
      for (const [ox, oy, rr] of [[-26, 0, 30], [20, -6, 36], [-4, -38, 26], [14, -66, 19]]) {
        ctx.beginPath(); ctx.arc(vx + ox, 706 + oy, rr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,120,60,0.55)';
      ctx.beginPath(); ctx.arc(vx + 14, 632, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,255,0.5)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 10; i++) {
        const by = 620 - ((time * 30 + i * 41) % 300);
        ctx.beginPath(); ctx.arc(vx + 12 + Math.sin(time * 1.3 + i * 1.9) * 8, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
      }
    }
  },

  titlePlayer(ctx, W, time) {
    // The hero sub, scaled up and backlit so it holds the menu's centre.
    const hx = RC.width / 2, hy = 420 + Math.sin(time * 1.6) * 8;
    const glow = ctx.createRadialGradient(hx, hy, 8, hx, hy, 130);
    glow.addColorStop(0, 'rgba(120,225,255,0.48)');
    glow.addColorStop(1, 'rgba(120,225,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(hx - 130, hy - 130, 260, 260);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.55);
    const beam = ctx.createLinearGradient(0, 0, 400, 0);
    beam.addColorStop(0, 'rgba(255,240,180,0.27)');
    beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(400, -76); ctx.lineTo(400, 76); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(2.6, 2.6);
    ctx.translate(-hx, -hy);
    this.player(ctx, { x: hx, y: hy, angle: -0.55 + Math.sin(time * 0.8) * 0.1, thrust: 1, invuln: 0, shield: 0, tint: W.ships[W.menuShip].tint }, time);
    ctx.restore();
  },

  enemy(ctx, e, time) {
    const color = COL[e.kind] || '#fff';
    ctx.save();
    const gg = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.r * 2.3);
    gg.addColorStop(0, color + '2e');
    gg.addColorStop(1, color + '00');
    ctx.fillStyle = gg;
    ctx.fillRect(e.x - e.r * 2.3, e.y - e.r * 2.3, e.r * 4.6, e.r * 4.6);
    ctx.translate(e.x, e.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    if (e.flash > 0) { ctx.shadowColor = '#ffffff'; }
    const body = e.flash > 0 ? '#ffffff' : color;
    switch (e.kind) {
      case 'chaser': {
        // ANGLER — a magenta anglerfish: lure bulb, jaw, teeth.
        ctx.rotate(e.angle);
        ctx.fillStyle = '#a11446';
        ctx.beginPath();
        ctx.moveTo(-11, 0); ctx.lineTo(-23, -8); ctx.lineTo(-23, 8); ctx.closePath();
        ctx.fill();
        const g = ctx.createLinearGradient(0, -11, 0, 11);
        g.addColorStop(0, body); g.addColorStop(1, '#c2185b');
        ctx.fillStyle = e.flash > 0 ? '#ffffff' : g;
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
        // Lure: a stalk curling ahead, tipped with a glowing bulb.
        ctx.strokeStyle = body; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(7, -8);
        ctx.quadraticCurveTo(17, -17, 12, -20);
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 13;
        ctx.fillStyle = '#ffe94a';
        ctx.beginPath(); ctx.arc(12, -20, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // Jaw and teeth.
        ctx.fillStyle = '#2b0216';
        ctx.beginPath(); ctx.arc(8, 3.5, 6.4, 0.15, Math.PI - 0.6); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) {
          const tx = 5 + i * 4.4;
          ctx.beginPath();
          ctx.moveTo(tx, 1.5); ctx.lineTo(tx + 2, 6.5); ctx.lineTo(tx + 4, 1.5); ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(3, -3.5, 2.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#20030f';
        ctx.beginPath(); ctx.arc(3.8, -3.5, 1.4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'weaver': {
        // JELLY — a cyan jellyfish: glass dome, glowing core, tentacles.
        ctx.rotate(Math.sin(time * 1.3 + e.x * 0.01) * 0.16);
        ctx.fillStyle = body;
        ctx.globalAlpha = 0.82;
        ctx.beginPath(); ctx.arc(0, 0, 13.5, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#eafffb';
        ctx.beginPath(); ctx.arc(0, -1, 8, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = body; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const tx = -9 + i * 6;
          ctx.beginPath();
          ctx.moveTo(tx, 1);
          ctx.quadraticCurveTo(tx + Math.sin(time * 5 + i * 1.7 + e.x * 0.05) * 3.4, 10, tx + Math.sin(time * 4 + i * 2.3) * 4.4, 17 + (i % 2) * 4);
          ctx.stroke();
        }
        ctx.save();
        ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, -3, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }
      case 'orbiter': {
        // URCHIN — a green sea urchin: dark core, a crown of spines.
        ctx.rotate(time * 0.8 + e.angle);
        ctx.strokeStyle = body; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
          ctx.lineTo(Math.cos(a) * 16.5, Math.sin(a) * 16.5);
          ctx.stroke();
        }
        ctx.fillStyle = '#0c2413';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = body; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#eaffea';
        ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'splitter': {
        // PUFFER — an amber pufferfish: round spiked body, pale belly.
        ctx.rotate(e.angle);
        ctx.fillStyle = body;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          const bx = Math.cos(a) * e.r, by = Math.sin(a) * e.r;
          ctx.beginPath();
          ctx.moveTo(bx + Math.cos(a) * 5, by + Math.sin(a) * 5);
          ctx.lineTo(bx + Math.cos(a + 0.32) * 3.4, by + Math.sin(a + 0.32) * 3.4);
          ctx.lineTo(bx + Math.cos(a - 0.32) * 3.4, by + Math.sin(a - 0.32) * 3.4);
          ctx.closePath(); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,243,207,0.85)';
        ctx.beginPath(); ctx.ellipse(0, e.r * 0.38, e.r * 0.6, e.r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a11446';
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.8, 0); ctx.lineTo(-e.r - 6, -6); ctx.lineTo(-e.r - 6, 6); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(e.r * 0.42, -e.r * 0.28, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b1a02';
        ctx.beginPath(); ctx.arc(e.r * 0.52, -e.r * 0.28, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(e.r * 0.82, e.r * 0.12, 2.4, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'shard': {
        // MINNOW — the little fish a puffer bursts into.
        ctx.rotate(e.angle);
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 4.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(-14.5, -4.6); ctx.lineTo(-14.5, 4.6); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2b1a02';
        ctx.beginPath(); ctx.arc(5, -0.6, 1.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'shooter': {
        // VIPER — a red viperfish: long jaw, fangs, a fin like a sail.
        ctx.rotate(e.angle);
        ctx.fillStyle = '#8f1d16';
        ctx.beginPath();
        ctx.moveTo(-2, -6); ctx.lineTo(-9, -14); ctx.lineTo(5, -7); ctx.closePath();
        ctx.fill();
        const g = ctx.createLinearGradient(0, -7, 0, 7);
        g.addColorStop(0, body); g.addColorStop(1, '#a02318');
        ctx.fillStyle = e.flash > 0 ? '#ffffff' : g;
        ctx.beginPath();
        ctx.moveTo(21, 0);
        ctx.quadraticCurveTo(6, -8, -10, -6.4);
        ctx.lineTo(-19, -2.4);
        ctx.quadraticCurveTo(-14, 0, -19, 2.4);
        ctx.lineTo(-10, 6.4);
        ctx.quadraticCurveTo(6, 8, 21, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) {
          const tx = 9 + i * 4.6;
          ctx.beginPath();
          ctx.moveTo(tx, 3.4); ctx.lineTo(tx + 1.8, 8.6); ctx.lineTo(tx + 3.6, 3.2); ctx.closePath();
          ctx.fill();
        }
        ctx.save();
        ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 9;
        ctx.fillStyle = '#ffe94a';
        ctx.beginPath(); ctx.arc(10, -2.4, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }
      case 'boss': {
        // LEVIATHAN — a violet deep god: tentacle crown, one giant eye.
        ctx.rotate(Math.sin(time * 0.4) * 0.08);
        ctx.strokeStyle = body; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + time * 0.25;
          const sway = Math.sin(time * 1.8 + i * 1.3) * 7;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
          ctx.quadraticCurveTo(Math.cos(a) * 52, Math.sin(a) * 52 + sway, Math.cos(a) * 67, Math.sin(a) * 67 + sway * 1.4);
          ctx.stroke();
        }
        const g = ctx.createRadialGradient(-8, -10, 6, 0, 0, 44);
        g.addColorStop(0, '#7a2ea6'); g.addColorStop(1, '#3d1454');
        ctx.fillStyle = e.flash > 0 ? '#ffffff' : g;
        ctx.beginPath(); ctx.arc(0, 0, 41, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 33, Math.sin(a) * 33, 2.2, 0, Math.PI * 2); ctx.stroke();
        }
        // The eye.
        ctx.fillStyle = '#fdf6ec';
        ctx.beginPath(); ctx.arc(0, 0, 17.5, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.shadowColor = COL.bossCore; ctx.shadowBlur = 14;
        ctx.fillStyle = COL.bossCore;
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#12040c';
        ctx.beginPath(); ctx.arc(0, 0, 4.6 + Math.sin(time * 3) * 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-4.5, -5.5, 2.3, 0, Math.PI * 2); ctx.fill();
        break;
      }
    }
    ctx.restore();
    // Mini HP bar for tougher enemies, shown once they have taken a hit.
    const maxHp = e.kind === 'splitter' ? 5 : (e.kind === 'shooter' ? 4 : 0);
    if (maxHp && e.hp < maxHp) {
      ctx.fillStyle = 'rgba(4,16,24,0.85)';
      ctx.fillRect(e.x - 14, e.y - e.r - 12, 28, 5);
      ctx.fillStyle = '#ff6b81';
      ctx.fillRect(e.x - 14, e.y - e.r - 12, 28 * Math.max(0, e.hp / maxHp), 5);
    }
  },

  bullet(ctx, b) {
    ctx.save();
    ctx.strokeStyle = COL.bullet;
    ctx.lineWidth = 3.4;
    ctx.shadowColor = COL.bullet;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = '#eaffff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  enemyBullet(ctx, b, time) {
    // Venom orbs spat by vipers and the Leviathan.
    ctx.save();
    ctx.shadowColor = COL.enemyBullet;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COL.enemyBullet;
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.arc(b.x - 1.5, b.y - 1.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  crystal(ctx, g, time) {
    // A glow pearl: kills spill them, scooping them pays out.
    ctx.save();
    ctx.translate(g.x, g.y + Math.sin(time * 2.4 + g.t * 3) * 2);
    ctx.shadowColor = COL.crystal;
    ctx.shadowBlur = 11;
    const blink = g.life < 2 ? (Math.floor(time * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.globalAlpha = blink;
    const grad = ctx.createRadialGradient(-2.4, -2.6, 1, 0, 0, 7.4);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, COL.crystal);
    grad.addColorStop(1, '#2ee6a8');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  pickup(ctx, pk, time) {
    // Power-ups drift inside big soap bubbles.
    const info = {
      rapid: ['R', '#ffe94a', 'RAPID'], spread: ['S', '#ff9df5', 'SPREAD'],
      shield: ['O', '#6fc3ff', 'SHIELD'], bomb: ['C', '#ffffff', 'CHARGE'], life: ['+', '#7dffb0', '1UP'],
    }[pk.kind];
    ctx.save();
    ctx.translate(pk.x, pk.y + Math.sin(time * 4 + pk.t * 3) * 3);
    ctx.shadowColor = info[1];
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(190,240,255,0.10)';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = info[1];
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 12.5, -2.5, -1.6); ctx.stroke();
    label(ctx, info[0], 0, 1, F.hudMid, info[1], 'center');
    ctx.restore();
    label(ctx, info[2], pk.x, pk.y + 31, F.hudTiny, info[1], 'center');
  },

  particle(ctx, pt) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2);
    ctx.fill();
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
    // Lives, top-left corner: little sub icons + count.
    label(ctx, 'LIVES', 28, 26, F.scoreLabel, COL.dim, 'left');
    for (let i = 0; i < Math.max(0, W.lives); i++) {
      const x = 42 + i * 36, y = 60;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = COL.player;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, 0); ctx.lineTo(-16, -5); ctx.lineTo(-16, 5); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(3.4, 0, 2.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (W.lives < 0) label(ctx, 'NONE', 28, 60, F.hudMid, COL.danger, 'left');
    label(ctx, 'HI-SCORE ' + pad(W.hiScore, 6), 28, 82, F.hudTiny, COL.dim, 'left');
    // Score, dead centre across the top.
    label(ctx, 'SCORE', RC.width / 2, 22, F.scoreLabel, COL.dim, 'center');
    ctx.save();
    ctx.shadowColor = 'rgba(70,216,255,0.65)';
    ctx.shadowBlur = 16;
    label(ctx, pad(W.score, 6), RC.width / 2, 58, F.score, COL.score, 'center');
    ctx.restore();
    // Kills + accuracy, and run time — the gaps in the top panel earn their keep.
    const acc = W.shotsFired > 0 ? Math.round((W.shotsHit / W.shotsFired) * 100) : 100;
    label(ctx, 'KILLS', 268, 26, F.scoreLabel, COL.dim, 'left');
    label(ctx, String(W.kills), 268, 58, F.hudMid, COL.text, 'left');
    label(ctx, 'ACCURACY ' + acc + '%', 268, 82, F.hudTiny, COL.dim, 'left');
    const mm = String(Math.floor(W.timePlayed / 60)).padStart(2, '0'), ss = String(Math.floor(W.timePlayed % 60)).padStart(2, '0');
    label(ctx, 'TIME', 392, 26, F.scoreLabel, COL.dim, 'left');
    label(ctx, mm + ':' + ss, 392, 58, F.hudMid, COL.text, 'left');
    label(ctx, 'ELAPSED', 392, 82, F.hudTiny, COL.dim, 'left');
    label(ctx, 'BEST CHAIN', 948, 26, F.scoreLabel, COL.dim, 'center');
    label(ctx, String(W.maxCombo), 948, 58, F.hudMid, '#ffe94a', 'center');
    label(ctx, 'THIS RUN', 948, 82, F.hudTiny, COL.dim, 'center');
    // Wave, top-right, plus creatures remaining.
    label(ctx, 'WAVE', RC.width - 28, 26, F.scoreLabel, COL.dim, 'right');
    label(ctx, pad(W.wave, 2), RC.width - 28, 58, F.hudBig, '#ff9df5', 'right');
    const left = W.state === 'title' ? 0 : W.spawnPointsLeft();
    label(ctx, 'CREATURES ' + left, RC.width - 118, 58, F.hudSmall, COL.dim, 'right');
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
    ctx.fillStyle = '#123240';
    rr(ctx, 28, by2 - 8, 220, 13, 6); ctx.fill();
    const frac = W.comboTimer > 0 ? W.comboTimer / VP.CONFIG.combo.windowSeconds : 0;
    if (frac > 0) {
      ctx.fillStyle = W.multiplier >= 5 ? '#ff9df5' : '#ffe94a';
      rr(ctx, 28, by2 - 8, Math.max(8, 220 * frac), 13, 6); ctx.fill();
    }
    label(ctx, 'MULTIPLIER METER', 28, by2 + 15, F.hudTiny, COL.dim, 'left');
    label(ctx, 'PEARLS', 266, by, F.hudTiny, COL.dim, 'left');
    label(ctx, String(W.pearls), 330, by - 1, F.hudMid, '#8affd1', 'left');
    label(ctx, 'GRAZES', 266, by2, F.hudTiny, COL.dim, 'left');
    label(ctx, String(W.grazes), 330, by2 - 1, F.hudMid, '#8ae6ff', 'left');
    // Weapon / shield / charges, centre.
    const cx = RC.width / 2;
    label(ctx, 'WEAPON LV ' + (p ? p.weapon : 1), cx - 190, by, F.hudSmall, COL.text, 'left');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = p && i < p.weapon ? '#46d8ff' : '#123240';
      rr(ctx, cx - 190 + i * 26, by2 - 10, 20, 15, 4); ctx.fill();
    }
    const wNames = ['', 'PULSE CANNON', 'TWIN PULSE', 'TRI PULSE', 'QUAD PULSE', 'PENTA PULSE'];
    label(ctx, wNames[p ? p.weapon : 1] || 'PULSE CANNON', cx - 190, by2 + 15, F.hudTiny, COL.dim, 'left');
    ctx.save();
    ctx.strokeStyle = '#7db8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 46, by - 12); ctx.lineTo(cx - 38, by - 15); ctx.lineTo(cx - 30, by - 12);
    ctx.lineTo(cx - 30, by - 4); ctx.quadraticCurveTo(cx - 38, by + 1, cx - 46, by - 4);
    ctx.closePath(); ctx.stroke();
    ctx.restore();
    label(ctx, 'SHIELD ' + (p ? p.shield : 0), cx - 30, by, F.hudSmall, p && p.shield > 0 ? '#7db8ff' : COL.dim, 'left');
    ctx.save();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(cx + 78, by - 6, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx + 78, by - 11); ctx.quadraticCurveTo(cx + 82, by - 16, cx + 86, by - 14); ctx.stroke();
    ctx.restore();
    label(ctx, 'CHARGES ' + (p ? p.bombs : 0) + '  [B]', cx + 92, by, F.hudSmall, COL.text, 'left');
    if (p && p.rapidTimer > 0) label(ctx, 'RAPID ' + p.rapidTimer.toFixed(0) + 's', cx + 92, by2, F.hudSmall, '#ffe94a', 'left');
    label(ctx, 'DEPTH', 888, by, F.hudTiny, COL.dim, 'left');
    label(ctx, (60 + W.wave * 15) + ' M', 952, by - 1, F.hudMid, COL.text, 'left');
    if (W.boss) label(ctx, 'LEVIATHAN!', 888, by2, F.hudSmall, '#ff6b81', 'left');
    else {
      const toBoss = (4 - (W.wave % 4)) % 4;
      label(ctx, toBoss === 0 ? 'BOSS THIS WAVE' : 'BOSS IN ' + toBoss + (toBoss === 1 ? ' WAVE' : ' WAVES'), 888, by2, F.hudSmall, COL.text, 'left');
    }
    // Wave progress, right.
    label(ctx, 'WAVE PROGRESS', RC.width - 28, by, F.hudTiny, COL.dim, 'right');
    ctx.fillStyle = '#123240';
    rr(ctx, RC.width - 228, by2 - 8, 200, 13, 6); ctx.fill();
    const total = W.waveBudget || (VP.CONFIG.waves.baseBudget + W.wave * VP.CONFIG.waves.budgetPerWave);
    const done = W.wave === 0 ? 0 : Math.max(0, Math.min(1, 1 - W.spawnPointsLeft() / total));
    if (done > 0) {
      ctx.fillStyle = '#7dffb0';
      rr(ctx, RC.width - 228, by2 - 8, Math.max(8, 200 * done), 13, 6); ctx.fill();
    }
    label(ctx, Math.round(done * 100) + '% CLEARED', RC.width - 28, by2 + 15, F.hudTiny, COL.dim, 'right');
    // Instrument-panel dividers between the stat groups.
    ctx.strokeStyle = 'rgba(70,216,255,0.16)';
    ctx.lineWidth = 1;
    for (const dx of [238, 472, 826, 1014]) {
      ctx.beginPath(); ctx.moveTo(dx, 10); ctx.lineTo(dx, RC.hudTopHeight - 10); ctx.stroke();
    }
    for (const dx of [254, 444, 842, 1022]) {
      ctx.beginPath(); ctx.moveTo(dx, RC.hudBottomY + 10); ctx.lineTo(dx, RC.height - 10); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,216,255,0.20)';
    for (let tx = 24; tx < RC.width; tx += 48) ctx.fillRect(tx, RC.hudTopHeight - 8, 10, 2);
  },

  radar(ctx, W) {
    const w = 122, h = 104, x = RA.x + RA.w - w - 12, y = RA.y + 12;
    ctx.save();
    ctx.fillStyle = 'rgba(3,18,28,0.62)';
    rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(70,216,255,0.35)';
    ctx.lineWidth = 1;
    rr(ctx, x, y, w, h, 8); ctx.stroke();
    label(ctx, 'SONAR', x + 8, y + 14, F.hudTiny, COL.dim, 'left');
    const sx = w / RA.w, sy = h / RA.h;
    for (const e of W.enemies) {
      ctx.fillStyle = COL[e.kind] || '#fff';
      ctx.beginPath();
      ctx.arc(x + (e.x - RA.x) * sx, y + (e.y - RA.y) * sy, e.kind === 'boss' ? 4.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (W.player && W.player.alive) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + (W.player.x - RA.x) * sx, y + (W.player.y - RA.y) * sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  callouts(ctx, W) {
    // Name-and-value tags on the first creature of each kind — the frame
    // explains itself, like a naturalist's plate.
    const names = { chaser: 'ANGLER', weaver: 'JELLY', orbiter: 'URCHIN', splitter: 'PUFFER', shooter: 'VIPER', shard: 'MINNOW', boss: 'LEVIATHAN' };
    const seen = {};
    for (const e of W.enemies) {
      if (seen[e.kind] || !names[e.kind]) continue;
      seen[e.kind] = true;
      const tx = e.x, ty = e.y - e.r - 30;
      ctx.save();
      ctx.strokeStyle = 'rgba(200,240,255,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(e.x, e.y - e.r - 4); ctx.lineTo(tx, ty + 12); ctx.stroke();
      const text = names[e.kind] + ' · ' + (e.score || 0);
      ctx.font = F.hudTiny;
      const tw = ctx.measureText(text).width + 14;
      ctx.fillStyle = 'rgba(3,18,28,0.78)';
      rr(ctx, tx - tw / 2, ty - 11, tw, 21, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(70,216,255,0.4)';
      rr(ctx, tx - tw / 2, ty - 11, tw, 21, 5); ctx.stroke();
      label(ctx, text, tx, ty + 1, F.hudTiny, '#cfeeff', 'center');
      ctx.restore();
    }
  },

  bossBar(ctx, boss) {
    const w = 560, x = RC.width / 2 - w / 2, y = RC.hudTopHeight + 12;
    ctx.fillStyle = 'rgba(2,10,18,0.55)';
    ctx.fillRect(RC.width / 2 - 96, y - 7, 192, 21);
    label(ctx, 'LEVIATHAN CORE', RC.width / 2, y + 8, F.hudSmall, '#ff9df5', 'center');
    ctx.fillStyle = '#2b0f3d';
    rr(ctx, x, y + 20, w, 15, 7); ctx.fill();
    const frac = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = frac > 0.35 ? COL.boss : COL.danger;
    if (frac > 0.01) { rr(ctx, x, y + 20, Math.max(10, w * frac), 15, 7); ctx.fill(); }
    label(ctx, Math.ceil(frac * 100) + '%', x + w + 14, y + 32, F.hudSmall, '#ff9df5', 'left');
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
    label(ctx, 'Next wave in ' + Math.ceil(W.intermission) + ' — depth charge restocked', RC.width / 2, 292, F.hudMid, COL.text, 'center');
  },

  // ---------------- Screens ----------------
  title(ctx, W, time) {
    // A menu screen: calm water, the masthead, the hero sub on its sonar
    // ring, then the menu itself — dive in, hi-score, controls.
    ctx.fillStyle = 'rgba(2,13,21,0.42)';
    ctx.fillRect(0, 0, RC.width, RC.height);
    // The Leviathan watches from behind the masthead — barely there.
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.translate(RC.width / 2, 196); ctx.scale(2.7, 2.7); ctx.translate(-RC.width / 2, -196);
    this.enemy(ctx, { kind: 'boss', x: RC.width / 2, y: 196, r: 41, angle: 0.5, t: 0, flash: 0 }, time);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = '#46d8ff';
    ctx.shadowBlur = 30;
    label(ctx, 'ABYSSPULSE', RC.width / 2, 148, F.title, '#eafcff', 'center');
    ctx.shadowColor = '#2ee6c8';
    label(ctx, 'ARENA', RC.width / 2, 234, F.title, '#c8fff2', 'center');
    ctx.restore();
    label(ctx, 'ONE SUB. SIXTY FATHOMS DOWN. EVERY KILL FEEDS THE CHAIN.', RC.width / 2, 298, F.hudMid, '#ffe94a', 'center');
    // Sonar rings pooled under the hero sub.
    ctx.save();
    ctx.strokeStyle = 'rgba(70,200,220,0.20)';
    ctx.lineWidth = 2;
    for (const r of [58, 92, 126]) {
      ctx.beginPath();
      ctx.arc(RC.width / 2, 420, r, time * 0.12, time * 0.12 + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
    label(ctx, 'HI-SCORE  ' + pad(W.hiScore, 6), RC.width / 2, 336, F.hudSmall, '#ffe94a', 'center');
    // The menu block: one panel, a precise grid, ships you can see.
    const ship = W.ships[W.menuShip], weap = W.weapons[W.menuWeapon], diff = W.diffs[W.menuDiff];
    ctx.save();
    ctx.fillStyle = 'rgba(3,18,28,0.80)';
    rr(ctx, 392, 532, 496, 210, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(70,216,255,0.45)';
    ctx.lineWidth = 1.5;
    rr(ctx, 392, 532, 496, 210, 10); ctx.stroke();
    label(ctx, 'SHIP', 416, 560, F.hudSmall, COL.dim, 'left');
    W.ships.forEach((s2, i) => {
      const sx = 430 + i * 144, cx2 = sx + 66;
      const sel = i === W.menuShip;
      ctx.fillStyle = sel ? 'rgba(125,255,176,0.10)' : 'rgba(255,255,255,0.03)';
      rr(ctx, sx, 544, 132, 64, 8); ctx.fill();
      ctx.strokeStyle = sel ? '#7dffb0' : 'rgba(70,216,255,0.25)';
      ctx.lineWidth = sel ? 2 : 1;
      rr(ctx, sx, 544, 132, 64, 8); ctx.stroke();
      ctx.save();
      ctx.translate(cx2, 570); ctx.scale(0.8, 0.8); ctx.translate(-cx2, -570);
      this.player(ctx, { x: cx2, y: 570, angle: -0.5, thrust: 0.6, invuln: 0, shield: s2.shield, tint: s2.tint }, time);
      ctx.restore();
      label(ctx, s2.name, cx2, 600, F.hudTiny, sel ? '#ffffff' : COL.dim, 'center');
    });
    label(ctx, 'SPEED', 548, 632, F.hudTiny, COL.dim, 'right');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < ship.spd ? '#7dffb0' : 'rgba(255,255,255,0.14)';
      rr(ctx, 562 + i * 20, 624, 15, 7, 2); ctx.fill();
    }
    label(ctx, 'LIVES ' + ship.lives + ' · SHIELD ' + ship.shield, 678, 632, F.hudTiny, COL.text, 'left');
    label(ctx, 'WEAPON', 548, 664, F.hudSmall, COL.dim, 'right');
    ctx.strokeStyle = '#8ae6ff';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    if (W.menuWeapon === 0) { ctx.beginPath(); ctx.moveTo(566, 658); ctx.lineTo(612, 658); ctx.stroke(); }
    else if (W.menuWeapon === 1) { ctx.beginPath(); ctx.moveTo(566, 653); ctx.lineTo(612, 653); ctx.moveTo(566, 663); ctx.lineTo(612, 663); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(566, 658); ctx.lineTo(612, 649); ctx.moveTo(566, 658); ctx.lineTo(614, 658); ctx.moveTo(566, 658); ctx.lineTo(612, 667); ctx.stroke(); }
    label(ctx, '<  ' + weap.name + '  >', 636, 666, F.hudMid, '#8ae6ff', 'left');
    label(ctx, 'DIFFICULTY', 548, 694, F.hudSmall, COL.dim, 'right');
    label(ctx, '<  ' + diff.name + '  >', 636, 696, F.hudMid, diff.name === 'ABYSS' ? '#ff6b81' : '#ffffff', 'left');
    const blink = W.shotMode ? true : Math.floor(time * 1.6) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(125,255,176,0.20)' : 'rgba(125,255,176,0.06)';
    rr(ctx, 545, 706, 190, 30, 8); ctx.fill();
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 1.5;
    rr(ctx, 545, 706, 190, 30, 8); ctx.stroke();
    if (blink) label(ctx, 'DIVE IN', RC.width / 2, 728, F.hudMid, '#7dffb0', 'center');
    ctx.restore();
    label(ctx, 'ARROWS / 1-2-3 CHOOSE — ENTER DIVE IN — WASD MOVE — MOUSE AIM — SPACE FIRE — B CHARGE — P PAUSE', RC.width / 2, 764, F.hudTiny, COL.dim, 'center');
    this.titlePanels(ctx, W, time);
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

  titlePanels(ctx, W, time) {
    // A menu is a wall of panels, not an empty sea: bestiary card stacks
    // flank the hero, how-to and records panels anchor the lower corners,
    // sonar ornaments pin the corners, and a double frame closes the screen.
    ctx.save();
    ctx.strokeStyle = 'rgba(70,216,255,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, RC.width - 20, RC.height - 20);
    ctx.strokeStyle = 'rgba(70,216,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, RC.width - 36, RC.height - 36);
    ctx.strokeStyle = 'rgba(70,216,255,0.65)';
    ctx.lineWidth = 3;
    for (const [bx, by, sx, sy] of [[10, 10, 1, 1], [RC.width - 10, 10, -1, 1], [10, RC.height - 10, 1, -1], [RC.width - 10, RC.height - 10, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(bx + 36 * sx, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + 36 * sy);
      ctx.stroke();
    }
    for (const [ox, oy] of [[46, 46], [RC.width - 46, 46], [46, RC.height - 46], [RC.width - 46, RC.height - 46]]) {
      ctx.strokeStyle = 'rgba(255,217,106,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox, oy, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(ox, oy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,217,106,0.35)';
      ctx.beginPath(); ctx.arc(ox, oy, 22, -0.6, 0.9); ctx.stroke();
    }
    const card = (x, y, kind, name, pts) => {
      ctx.fillStyle = 'rgba(3,18,28,0.68)';
      rr(ctx, x, y, 196, 66, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(70,216,255,0.35)';
      ctx.lineWidth = 1;
      rr(ctx, x, y, 196, 66, 8); ctx.stroke();
      if (kind === 'boss') {
        // The boss drawing is fixed-size; shrink it into its card.
        ctx.save();
        ctx.translate(x + 32, y + 33); ctx.scale(0.34, 0.34); ctx.translate(-(x + 32), -(y + 33));
        this.enemy(ctx, { kind, x: x + 32, y: y + 33, r: 15, angle: -0.4, t: 0, flash: 0 }, time);
        ctx.restore();
      } else {
        this.enemy(ctx, { kind, x: x + 32, y: y + 33, r: 12, angle: -0.4, t: 0, flash: 0 }, time);
      }
      label(ctx, name, x + 56, y + 28, F.hudSmall, COL.text, 'left');
      label(ctx, pts + ' PTS', x + 56, y + 50, F.hudTiny, COL.dim, 'left');
    };
    card(48, 300, 'chaser', 'ANGLER', 100);
    card(48, 378, 'weaver', 'JELLY', 150);
    card(48, 456, 'orbiter', 'URCHIN', 120);
    card(RC.width - 244, 300, 'splitter', 'PUFFER', 200);
    card(RC.width - 244, 378, 'shooter', 'VIPER', 250);
    card(RC.width - 244, 456, 'boss', 'LEVIATHAN', 2000);
    const panel = (x, title, color) => {
      ctx.fillStyle = 'rgba(3,18,28,0.68)';
      rr(ctx, x, 544, 196, 162, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(70,216,255,0.35)';
      rr(ctx, x, 544, 196, 162, 8); ctx.stroke();
      label(ctx, title, x + 14, 572, F.hudSmall, color, 'left');
      ctx.fillStyle = 'rgba(70,216,255,0.3)';
      ctx.fillRect(x + 14, 584, 168, 1);
    };
    panel(48, 'HOW TO DIVE', '#8ae6ff');
    const how = ['WASD · MOVE', 'MOUSE · AIM', 'SPACE · FIRE', 'B · CHARGE', 'P · PAUSE'];
    how.forEach((t, i) => label(ctx, t, 62, 612 + i * 21, F.hudTiny, COL.text, 'left'));
    panel(RC.width - 244, 'RECORDS', '#ffe94a');
    const rec = [['HI-SCORE', pad(W.hiScore, 6)], ['BEST CHAIN', String(W.maxCombo || 0)], ['DEEPEST', 'WAVE ' + (W.wave || 1)]];
    rec.forEach(([k, v], i) => {
      label(ctx, k, RC.width - 230, 622 + i * 30, F.hudTiny, COL.dim, 'left');
      label(ctx, v, RC.width - 62, 622 + i * 30, F.hudSmall, '#ffffff', 'right');
    });
    ctx.restore();
  },

  gameOver(ctx, W, time) {
    ctx.fillStyle = 'rgba(4,10,18,0.64)';
    ctx.fillRect(0, 0, RC.width, RC.height);
    ctx.save();
    ctx.shadowColor = '#ff4757';
    ctx.shadowBlur = 26;
    label(ctx, 'GAME OVER', RC.width / 2, 216, F.gameOver, '#ffe9ec', 'center');
    ctx.restore();
    label(ctx, 'THE ABYSS CLAIMS ANOTHER', RC.width / 2, 268, F.hudMid, COL.dim, 'center');
    label(ctx, 'FINAL SCORE', RC.width / 2, 312, F.scoreLabel, COL.dim, 'center');
    ctx.save();
    ctx.shadowColor = 'rgba(70,216,255,0.7)';
    ctx.shadowBlur = 18;
    label(ctx, pad(W.score, 6), RC.width / 2, 356, F.score, '#ffffff', 'center');
    ctx.restore();
    if (W.score >= W.hiScore && W.score > 0) label(ctx, 'NEW HIGH SCORE!', RC.width / 2, 398, F.hudMid, '#ffe94a', 'center');
    const runTitle = W.score >= 30000 ? 'TERROR OF THE DEEP' : W.score >= 20000 ? 'APEX PREDATOR' : W.score >= 10000 ? 'REEF HUNTER' : W.score >= 5000 ? 'DEEP DIVER' : 'PLANKTON';
    label(ctx, 'RUN TITLE — ' + runTitle, RC.width / 2, 434, F.hudSmall, '#8affd1', 'center');
    // Stats grid — proof of depth at a glance.
    const acc = W.shotsFired > 0 ? Math.round((W.shotsHit / W.shotsFired) * 100) : 0;
    const stats = [
      ['WAVE REACHED', String(W.wave)], ['KILLS', String(W.kills)],
      ['MAX CHAIN', String(W.maxCombo)], ['BEST MULTIPLIER', 'x' + Math.min(9, 1 + Math.floor(W.maxCombo / 7))],
      ['ACCURACY', acc + '%'], ['TIME SURVIVED', Math.floor(W.timePlayed / 60) + ':' + pad(Math.floor(W.timePlayed % 60), 2)],
    ];
    stats.forEach(([k, v], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 400 + col * 240, y = 478 + row * 78;
      ctx.fillStyle = 'rgba(6,30,42,0.92)';
      rr(ctx, x - 104, y - 28, 208, 58, 10); ctx.fill();
      ctx.strokeStyle = COL.panelEdge;
      rr(ctx, x - 104, y - 28, 208, 58, 10); ctx.stroke();
      label(ctx, k, x, y - 10, F.hudTiny, COL.dim, 'center');
      label(ctx, v, x, y + 15, F.hudMid, '#ffffff', 'center');
    });
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.translate(1052, 668);
    ctx.rotate(0.42);
    ctx.translate(-1052, -668);
    this.player(ctx, { x: 1052, y: 668, angle: 0, thrust: 0, invuln: 0, shield: 0 }, time);
    ctx.restore();
    ctx.strokeStyle = 'rgba(200,240,255,0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const by = 640 - ((time * 22 + i * 17) % 52);
      ctx.beginPath(); ctx.arc(1044 + Math.sin(time * 2 + i * 2) * 4, by, 2 + i, 0, Math.PI * 2); ctx.stroke();
    }
    // Rank seal, earned by the final score.
    const rank = W.score >= 40000 ? 'S' : W.score >= 30000 ? 'A' : W.score >= 20000 ? 'B' : W.score >= 10000 ? 'C' : 'D';
    ctx.save();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(1064, 246, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(1064, 246, 37, 0, Math.PI * 2); ctx.stroke();
    label(ctx, 'RANK', 1064, 228, F.hudTiny, '#ffd76a', 'center');
    label(ctx, rank, 1064, 258, F.hudBig, '#ffd76a', 'center');
    ctx.restore();
    // Score progression — the run as a rising line.
    const hist = W.scoreHistory && W.scoreHistory.length > 1 ? W.scoreHistory : [0, W.score];
    const gx = 340, gy = 622, gw = 600, gh = 44;
    label(ctx, 'SCORE PROGRESSION', gx, gy - 12, F.hudTiny, COL.dim, 'left');
    ctx.save();
    ctx.strokeStyle = 'rgba(70,216,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
    const hmax = Math.max(1, hist[hist.length - 1]);
    ctx.strokeStyle = '#46d8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((v, i) => {
      const px = gx + (i / (hist.length - 1)) * gw, py = gy + gh - (v / hmax) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.fillStyle = '#ffe94a';
    const lx = gx + gw, ly = gy + gh - (hist[hist.length - 1] / hmax) * gh;
    ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const blink = W.shotMode ? true : Math.floor(time * 1.6) % 2 === 0;
    if (blink) label(ctx, 'PRESS R OR CLICK — INSERT COIN TO DIVE AGAIN', RC.width / 2, 692, F.hudMid, '#7dffb0', 'center');
  },
};
