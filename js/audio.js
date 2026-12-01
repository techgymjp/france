// 効果音 (WebAudio で作る。音のファイルは使わない)
export class Sfx {
  constructor() {
    this.ctx = null; this.muted = false; this.bgm = {}; this.cur = null;
    try { this.init(); } catch (e) { this.ctx = null; /* 音が出せない環境 */ }
  }
  resume() {
    if (this.paused) return; // ポーズ中は画面を触っても音を出さない
    try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* 音が出せない環境 */ }
  }
  // BGM を読み込む (ゲームを始める前に全部)。onProgress(読めた数, 全部の数)
  async loadBgm(onProgress) {
    if (!this.ctx) return;
    let meta;
    try { meta = await (await fetch('audio/bgm.json')).json(); } catch (e) { return; }
    const names = Object.keys(meta);
    let done = 0;
    await Promise.all(names.map(async (k) => {
      try {
        const ab = await (await fetch(meta[k].file)).arrayBuffer();
        const buf = await new Promise((ok, ng) => this.ctx.decodeAudioData(ab, ok, ng));
        // MP3 の頭の無音 (エンコーダーの遅れ) を飛ばして、曲の長さちょうどでループさせる
        const ch = buf.getChannelData(0);
        let st = 0;
        while (st < Math.min(ch.length, 8000) && Math.abs(ch[st]) < 1e-4) st++;
        const start = st / buf.sampleRate;
        this.bgm[k] = { buf, start, end: Math.min(buf.duration, start + meta[k].loop) };
      } catch (e) { /* 読めなかった曲は鳴らさない */ }
      onProgress && onProgress(++done, names.length);
    }));
  }
  // 曲を切り替える (フェードで)
  playBgm(name) {
    if (!this.ctx || this.curName === name) return;
    const t = this.ctx.currentTime;
    if (this.cur) { const c = this.cur; c.g.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => { try { c.src.stop(); } catch (e) { /* 止まっている */ } }, 3000); }
    this.cur = null; this.curName = name;
    const b = this.bgm[name];
    if (!b) return;
    const src = this.ctx.createBufferSource();
    src.buffer = b.buf; src.loop = true; src.loopStart = b.start; src.loopEnd = b.end;
    const g = this.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.8);
    src.connect(g); g.connect(this.music);
    src.start(t, b.start);
    this.cur = { src, g };
  }
  // ポーズ: 音をすべて止める / 再開
  pauseAll() { this.paused = true; try { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); } catch (e) { /* なし */ } }
  resumeAll() { this.paused = false; try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* なし */ } }
  setBgmVolume(v) { if (this.music) this.music.gain.setTargetAtTime(v, this.ctx.currentTime, 0.3); }
  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.6; this.master.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = 0.3; this.music.connect(this.master);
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
    this.whoosh = loop('bandpass', 1800, 0.6); // 風を切る「ゴーッ」の高い音
    this.scrub = loop('bandpass', 2600, 1.4); // 左右に曲がるときのタイヤが地面をこする「シャーッ」
    this.crowd = loop('bandpass', 1400, 0.8);
    this.chain = loop('bandpass', 3800, 3);
  }
  setMute(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.6; }
  // 毎コマ: 速さ・観客の多さ
  update(speed, crowd, pedaling, turn = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // 風を切る音: 速いほど大きく、高く
    this.wind.g.gain.setTargetAtTime(Math.min(1.1, speed * speed * 0.0028), t, 0.15);
    this.wind.fl.frequency.setTargetAtTime(350 + speed * 60, t, 0.2);
    this.whoosh.g.gain.setTargetAtTime(Math.min(0.45, Math.max(0, speed - 6) ** 2 * 0.0016), t, 0.15);
    this.whoosh.fl.frequency.setTargetAtTime(1200 + speed * 70, t, 0.2);
    this.crowd.g.gain.setTargetAtTime(crowd * 0.28, t, 0.3);
    // タイヤのこすれる音: 横に動く速さ × 走る速さ
    const sc = Math.min(1, turn / 2.2) * Math.min(1, speed / 9);
    this.scrub.g.gain.setTargetAtTime(sc * 0.55, t, 0.05);
    this.scrub.fl.frequency.setTargetAtTime(1800 + speed * 90 + sc * 800, t, 0.08);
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
  coin() { this.tone(988, 0.07, 'square', 0.09); this.tone(1319, 0.32, 'square', 0.09, 0.07); }
  pass() { this.tone(1320, 0.06, 'triangle', 0.08); }
  graze() { this.noise(0.15, 0.35, 2500); this.tone(220, 0.12, 'sawtooth', 0.08); }
  crash() { this.noise(0.7, 0.7, 1200); this.tone(110, 0.5, 'sawtooth', 0.15, 0, 0.5); }
  bell() { this.tone(1568, 0.6, 'sine', 0.2); this.tone(2093, 0.6, 'sine', 0.12, 0.08); }
  feed() { this.tone(660, 0.12, 'triangle', 0.2); this.tone(880, 0.2, 'triangle', 0.2, 0.1); }
  empty() { this.tone(300, 0.25, 'square', 0.1, 0, 0.6); }
  cobble() { this.noise(0.05, 0.12, 400); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, i === 5 ? 0.9 : 0.22, 'square', 0.12, i * 0.16)); }
}
