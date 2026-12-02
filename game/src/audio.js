// ABYSSPULSE ARENA — synthesized sound. No audio files: every effect and the
// music loop are built from oscillators, so the game plays offline anywhere.
window.VP = window.VP || {};

VP.Audio = {
  ctx: null,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.startMusic();
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  },

  noise(dur, vol) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(gain).connect(this.ctx.destination);
    src.start(t);
  },

  shoot() { this.tone(880, 0.07, 'square', 0.035, 220); },
  enemyHit() { this.tone(300, 0.05, 'sawtooth', 0.04, 160); },
  explode(big) {
    this.noise(big ? 0.5 : 0.22, big ? 0.28 : 0.16);
    this.tone(big ? 90 : 140, big ? 0.5 : 0.22, 'triangle', 0.18, 40);
  },
  playerDown() { this.noise(0.6, 0.3); this.tone(420, 0.6, 'sawtooth', 0.16, 50); },
  pickup() { this.tone(660, 0.09, 'square', 0.07); setTimeout(() => this.tone(990, 0.12, 'square', 0.07), 60); },
  crystal() { this.tone(1320 + Math.random() * 300, 0.06, 'sine', 0.045); },
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'square', 0.07), i * 90)); },
  bossAlarm() { [0, 180, 360].forEach((d) => setTimeout(() => this.tone(196, 0.16, 'sawtooth', 0.12, 130), d)); },
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.12), i * 220)); },

  // A driving 8-step bass arp in A minor — pure arcade energy, zero assets.
  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    const bass = [110, 110, 131, 110, 110, 165, 147, 98];
    const lead = [440, 0, 523, 0, 659, 0, 523, 392];
    this.musicTimer = setInterval(() => {
      if (!this.ctx) return;
      const i = this.musicStep % 8;
      this.tone(bass[i], 0.16, 'triangle', 0.055);
      if (lead[i]) this.tone(lead[i], 0.11, 'square', 0.022);
      if (this.musicStep % 2 === 0) this.noise(0.03, 0.012);
      this.musicStep++;
    }, 168);
  },
};
