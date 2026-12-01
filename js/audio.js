// 効果音 (WebAudio で作る。音のファイルは使わない)
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }
  resume() {
    try {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* 音が出せない環境 */ }
  }
  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.6; this.master.connect(ctx.destination);
    // ノイズ (風・歓声)
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => {
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(fl); fl.connect(g); g.connect(this.master); s.start();
      return { g, fl };
    };
    this.wind = loop('lowpass', 500, 0.7);
    this.crowd = loop('bandpass', 1400, 0.8);
    this.chain = loop('bandpass', 3800, 3);
  }
  setMute(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.6; }
  // 毎コマ: 速さ・観客の多さ
  update(speed, crowd, pedaling) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.g.gain.setTargetAtTime(Math.min(0.5, speed * speed * 0.0009), t, 0.2);
    this.wind.fl.frequency.setTargetAtTime(300 + speed * 40, t, 0.2);
    this.crowd.g.gain.setTargetAtTime(crowd * 0.28, t, 0.3);
    this.chain.g.gain.setTargetAtTime(pedaling ? 0.012 : 0.004, t, 0.2);
  }
  tone(freq, dur, type = 'sine', vol = 0.3, delay = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, vol = 0.4, f = 800) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f;
    const g = ctx.createGain(); g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t);
  }
  count(go) { this.tone(go ? 1046 : 523, go ? 0.5 : 0.18, 'square', 0.15); }
  pass() { this.tone(1320, 0.06, 'triangle', 0.08); }
  graze() { this.noise(0.15, 0.35, 2500); this.tone(220, 0.12, 'sawtooth', 0.08); }
  crash() { this.noise(0.7, 0.7, 1200); this.tone(110, 0.5, 'sawtooth', 0.15, 0, 0.5); }
  bell() { this.tone(1568, 0.6, 'sine', 0.2); this.tone(2093, 0.6, 'sine', 0.12, 0.08); }
  feed() { this.tone(660, 0.12, 'triangle', 0.2); this.tone(880, 0.2, 'triangle', 0.2, 0.1); }
  empty() { this.tone(300, 0.25, 'square', 0.1, 0, 0.6); }
  cobble() { this.noise(0.05, 0.12, 400); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, i === 5 ? 0.9 : 0.22, 'square', 0.12, i * 0.16)); }
}
