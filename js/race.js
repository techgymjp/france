// レースの動き (描画なし。node でも動く)
// プレイヤーは最後尾からスタート。前には大勢の選手 (逃げ・追走・メイン集団・グルペット・遅れた選手) がいて、何人抜いたかを数える
import { hash, noise1 } from './course.js';

// ---- 速さ (皇居一周と同じしくみ) ----
export const V_CRUISE = 40 / 3.6; // 自動でこぐ速さ (体力は使わない)
export const V_DASH = 80 / 3.6;   // ダッシュで出せる速さ (時速80km。下りではもっと出る)
export const V_DRAFT = 44 / 3.6;  // スリップストリームに入っていると体力を使わずに出せる速さ
const G_AMP = 2.2;                // 坂の効き目 (長い峠に合わせて調整)
const DRAG = 0.0026;              // 空気抵抗 (下りの最高速 80km/h くらい)
export const DASH_DRAIN = 6.5, DASH_RECOVER = 12, DRAFT_RECOVER = 10; // 体力は約15秒もつ (以前の約3倍) // 体力 (100) の減り方・戻り方 /秒
export const HIT_W = 0.42, GRAZE_W = 0.66, BIKE_L = 1.75; // 当たり判定 (横の幅・前後の長さ)
const GRAZE_SLOW = 0.6;

// 自動でこいだときの速さの釣り合い (選手の速さの基準)。勾配ごとに前もって計算
const VA = new Float32Array(321);
for (let k = 0; k <= 320; k++) {
  const g = (k - 160) / 1000;
  let v = V_CRUISE;
  for (let n = 0; n < 4000; n++) {
    let a = 0;
    if (v < V_CRUISE) a += Math.min((V_CRUISE - v) * 3, 1 + 2 * (1 - v / V_CRUISE));
    a -= 9.8 * g * G_AMP;
    a -= DRAG * v * v + 0.05;
    if (v > V_CRUISE && g > -0.012) a -= (v - V_CRUISE) * 0.3;
    v = Math.max(0.5, v + a * 0.02);
  }
  VA[k] = v;
}
export function vAuto(g) {
  const x = Math.max(-0.16, Math.min(0.16, g)) * 1000 + 160, i = Math.floor(Math.min(319, x)), f = x - i;
  return VA[i] + (VA[i + 1] - VA[i]) * f;
}

// 山岳ポイント・スプリントポイント
export const KOM_PTS = { HC: [20, 15, 12, 10, 8, 6, 4, 2], 1: [10, 8, 6, 4, 2, 1], 2: [5, 3, 2, 1], 3: [2, 1], 4: [1] };
export const SPRINT_PTS = [20, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
export const FINISH_PTS = {
  flat: [50, 30, 20, 18, 16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2],
  hilly: [30, 25, 22, 19, 17, 15, 13, 11, 9, 7, 6, 5, 4, 3, 2],
  mountain: [20, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  itt: [20, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  ttt: [],
};

// チーム (架空)。ジャージの色
export const TEAMS = [
  ['#1565c0', '#ffffff'], ['#c62828', '#111111'], ['#00897b', '#ffffff'], ['#262626', '#e0e0e0'], ['#6a1b9a', '#ffeb3b'],
  ['#4fc3f7', '#0d47a1'], ['#ec407a', '#212121'], ['#90a4ae', '#b71c1c'], ['#9ccc65', '#33691e'], ['#ff7043', '#3e2723'],
  ['#fdd835', '#1a237e'], ['#ffffff', '#d32f2f'], ['#283593', '#ff8f00'], ['#2e7d32', '#ffffff'], ['#5d4037', '#ffcc80'],
  ['#e53935', '#ffffff'], ['#00acc1', '#004d40'], ['#8e24aa', '#ffffff'], ['#f4511e', '#263238'], ['#3949ab', '#c0ca33'],
  ['#d81b60', '#fff59d'], ['#43a047', '#1b5e20'],
];
export const PLAYER_TEAM = ['#ff7a00', '#1a237e'];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Race {
  constructor(course, opts = {}) {
    this.c = course;
    const st = course.stage;
    this.st = st;
    this.L = course.L;
    this.half = course.roadHalf;
    this.t = 0;
    this.R = rng(st.no * 9973 + 17);
    this.P = { d: 0, u: 0, v: 0, lat: 0, stamina: 100, dashLock: false, draft: 0, crashT: 0, ghostT: 0, grazeCd: 0, finished: false, dashing: false };
    this.riders = [];
    this.obst = [];   // 中央分離帯・テレビのバイク・はみ出す観客
    this.events = []; // 画面に出すできごと
    this.done = { kom: {}, sprint: false, feed: false };
    this.kom = 0; this.pts = 0; this.komLog = []; this.sprintRank = null;
    this.makeField();
    this.makeObstacles();
    this.total = this.riders.length;
    this.sortRiders();
  }

  // ---- 前を走る選手たち ----
  makeField() {
    const R = this.R, L = this.L, st = this.st;
    const half = this.half;
    // 集団は道の端を少し空けて走る (端から追い上げられる)。横の間隔は 1.7m 以上
    const inner = half - 1.0;
    const lanesN = Math.max(2, Math.floor((inner * 2) / 1.7) + 1);
    const laneU = (k) => lanesN === 1 ? 0 : -inner + (k * (inner * 2)) / (lanesN - 1);
    let id = 0;
    // 追いつく地点 c (0..1) と速さ f から、スタート時の差を決める (プレイヤーの平均を自動の1.1倍とみる)
    const gapFor = (c, f) => c * L * (1 - f / 1.1);
    const add = (d, u, f, team, extra = {}) => {
      this.riders.push({ id: id++, d, u, slot: u, f, v: f * vAuto(this.c.grade(d)), team, ph: R() * 6.28, wob: 0.08 + R() * 0.12, wf: 0.6 + R() * 0.8, ahead: true, laneT: R() * 20, kind: extra.kind || 'pack', num: 1 + Math.floor(R() * 220), ...extra });
    };
    const pack = (n, headD, f, fill = 0.6, spacing = 3.4, kind = 'pack') => {
      let row = 0, placed = 0;
      while (placed < n) {
        for (let k = 0; k < lanesN && placed < n; k++) {
          if (R() > fill && row > 0) continue;
          const u = laneU(k) + (R() - 0.5) * 0.3 + (row % 2 ? 0.4 : -0.4);
          add(headD - row * spacing - R() * 0.6, Math.max(-half + 0.5, Math.min(half - 0.5, u)), f * (0.995 + R() * 0.01), Math.floor(R() * TEAMS.length), { kind });
          placed++;
        }
        row++;
      }
      return headD;
    };
    const line = (n, headD, f, u0, team, kind) => { for (let k = 0; k < n; k++) add(headD - k * 2.1, u0 + (k % 2 ? 0.3 : -0.3) * 0, f, team, { kind }); };
    if (st.type === 'itt') {
      // 個人TT: 1人ずつ時間差で先にスタートした選手
      const n = 70;
      for (let k = 0; k < n; k++) {
        const f = 0.82 + R() * 0.14;
        const c = 0.04 + (k / n) * 1.15;
        add(Math.max(15, gapFor(c, f)), (R() - 0.5) * half, f, Math.floor(R() * TEAMS.length), { kind: 'tt' });
      }
    } else if (st.type === 'ttt') {
      // チームTT: 先にスタートした21チーム (6人の列)
      for (let k = 0; k < 21; k++) {
        const f = 0.84 + R() * 0.12;
        const c = 0.05 + (k / 21) * 1.1;
        line(6, Math.max(20, gapFor(c, f)), f, (k % 2 ? 1 : -1) * half * 0.35, k, 'ttt');
      }
    } else {
      // 遅れた選手 (ばらばら)
      for (let k = 0; k < 16; k++) { const f = 0.74 + R() * 0.08; add(gapFor(0.03 + R() * 0.3, f), (R() - 0.5) * (half * 2 - 1.4), f, Math.floor(R() * TEAMS.length), { kind: 'solo' }); }
      // グルペット (スプリンターたちの集団)
      pack(26, gapFor(0.38, 0.79), 0.79, 0.6, 3.4, 'grupetto');
      // メイン集団 (プロトン)
      const big = st.type === 'mountain' ? 70 : 105;
      pack(big, gapFor(0.64, 0.86), 0.86, 0.62, 3.2, 'peloton');
      if (st.type === 'mountain') pack(28, gapFor(0.78, 0.88), 0.885, 0.6, 3.4, 'chase');
      else pack(10, gapFor(0.8, 0.885), 0.885, 0.6, 3.4, 'chase');
      // 逃げ集団
      pack(st.type === 'flat' ? 4 : 6, gapFor(0.93, 0.9), 0.9, 0.7, 3.2, 'break');
      // ゴールまでに追いつけないかもしれない、ひとり逃げ
      add(gapFor(1.02, 0.905), 0, 0.905, Math.floor(R() * TEAMS.length), { kind: 'solo' });
    }
    for (const r of this.riders) { r.d = Math.max(8, r.d); r.u = Math.max(-half + 0.45, Math.min(half - 0.45, r.u)); r.slot = r.u; }
    // スタート地点のすぐ前は空ける
  }

  // ---- 障害物 ----
  makeObstacles() {
    const c = this.c, L = this.L, half = this.half, st = this.st, R = this.R;
    // 中央分離帯 (町の中・平坦路)。道幅が広いときだけ
    if (half >= 3.7) {
      let d = 120;
      while (d < L - 260) {
        const city = c.inCity(d);
        const p = city ? 0.5 : (st.type === 'flat' || st.type === 'itt' ? 0.16 : 0.08);
        if (R() < p && Math.abs(c.grade(d)) < 0.04) this.obst.push({ kind: 'island', d, u: 0, len: 9, w: 0.75 });
        d += 140 + R() * 220;
      }
    }
    // 坂で道にはみ出してくる観客
    for (const cl of c.climbs) {
      const steepStart = cl.start + cl.len * 0.3;
      for (let d = steepStart; d < cl.top - 10; d += 3) {
        const g = c.grade(d);
        const dens = (cl.cat === 'HC' ? 0.18 : cl.cat === '1' ? 0.13 : 0.07) * Math.min(1, g * 14);
        if (R() < dens) {
          const side = R() < 0.5 ? -1 : 1;
          this.obst.push({ kind: 'fan', d, u: side * (half - 0.35 - R() * 0.9), home: side * (half + 0.9), side, w: 0.3, len: 0.6, shy: R() < 0.65, col: Math.floor(R() * 8) });
        }
      }
    }
    // テレビ中継のバイク (逃げ集団とメイン集団の前)
    if (st.type !== 'itt' && st.type !== 'ttt') {
      for (const kind of ['break', 'peloton']) {
        const head = this.riders.filter((r) => r.kind === kind).reduce((a, r) => (a && a.d > r.d ? a : r), null);
        if (head) this.obst.push({ kind: 'moto', d: head.d + 18, u: (R() < 0.5 ? -1 : 1) * half * 0.45, w: 0.45, len: 2.1, f: head.f, follow: head.id });
      }
    }
    this.obst.sort((a, b) => a.d - b.d);
    // 補給所のスタッフ (右側)
    this.feedStaff = [];
    if (c.feed) for (let k = 0; k < 6; k++) this.feedStaff.push({ d: c.feed + k * 9, u: half + 0.35, got: false });
  }

  sortRiders() { this.riders.sort((a, b) => a.d - b.d); }

  // d に近い選手の範囲 (並んでいる配列を二分探索)
  near(d, back, fwd) {
    const a = this.riders;
    let lo = 0, hi = a.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].d < d - back) lo = m + 1; else hi = m; }
    const out = [];
    for (let i = lo; i < a.length && a[i].d <= d + fwd; i++) out.push(a[i]);
    return out;
  }

  passedCount() { let n = 0; for (const r of this.riders) if (r.d < this.P.d) n++; return n; }
  rank() { return this.total - this.passedCount() + 1; }

  // ---- 1コマ進める ----
  // input: { steer: -1..1, dash: bool, brake: bool }
  step(dt, input) {
    this.t += dt;
    const P = this.P, c = this.c, half = this.half;
    // 選手
    for (const r of this.riders) {
      if (r.d > this.L + 120) { r.v = 6; r.d += r.v * dt; continue; }
      const g = c.grade(r.d);
      let vt = r.f * vAuto(g);
      if (r.d > this.L) vt = Math.max(5, vt * 0.5); // ゴール後はゆっくり
      if (c.onCobble(r.d)) vt *= 0.95;
      r.v += Math.max(-2, Math.min(1.2, vt - r.v)) * dt * 1.5;
      r.d += r.v * dt;
      // 横のゆれと車線の移動
      r.laneT -= dt;
      if (r.laneT <= 0) {
        r.laneT = 6 + hash(r.id, Math.floor(this.t)) * 18;
        const nu = r.slot + (hash(r.id * 3, Math.floor(this.t)) < 0.5 ? -1 : 1) * (0.6 + hash(r.id * 7, Math.floor(this.t)) * 0.6);
        if (Math.abs(nu) < half - 0.9 && this.laneFree(r, nu)) r.slot = nu;
      }
      const target = r.slot + Math.sin(this.t * r.wf + r.ph) * r.wob;
      r.u += Math.max(-0.5 * dt, Math.min(0.5 * dt, target - r.u));
    }
    this.sortRiders();
    // テレビのバイク: 集団の先頭の前を走る
    for (const o of this.obst) {
      if (o.kind === 'moto') {
        const g = c.grade(o.d);
        o.v = o.f * vAuto(g);
        o.d += o.v * dt;
      } else if (o.kind === 'fan') {
        // プレイヤーが近づくと下がる観客もいる
        const dd = o.d - P.d;
        if (o.shy && dd < 9 && dd > -3) o.u += (o.home - o.u) * Math.min(1, dt * 2.5);
      }
    }
    // プレイヤー
    this.stepPlayer(dt, input);
  }

  laneFree(r, nu) {
    for (const o of this.near(r.d, 3.5, 3.5)) if (o !== r && Math.abs(o.slot - nu) < 0.8) return false;
    return true;
  }

  stepPlayer(dt, input) {
    const P = this.P, c = this.c, half = this.half;
    if (P.finished) {
      P.v = Math.max(4, P.v - 3 * dt); P.d += P.v * dt; P.u += (0 - P.u) * dt * 0.5; return;
    }
    if (P.crashT > 0) {
      P.crashT -= dt;
      P.v = Math.max(0, P.v - 18 * dt);
      P.d += P.v * dt;
      if (P.crashT <= 0) this.respawn();
      return;
    }
    if (P.ghostT > 0) P.ghostT -= dt;
    if (P.grazeCd > 0) P.grazeCd -= dt;
    // 横の動き (速いほどよく曲がる)
    const latMax = Math.min(3.4, 1.4 + P.v * 0.14);
    P.lat += (input.steer * latMax - P.lat) * Math.min(1, dt * 9);
    const oldU = P.u;
    P.u += P.lat * dt;
    const edge = half + 0.7;
    if (P.u < -edge) { P.u = -edge; P.lat = 0; }
    if (P.u > edge) { P.u = edge; P.lat = 0; }
    const offRoad = Math.abs(P.u) > half;
    // スリップストリーム: すぐ前 (1.8〜9m) に選手がいる
    P.draft = 0;
    if (this.st.type !== 'itt') {
      for (const r of this.near(P.d, -1.8, 9)) {
        if (r.d - P.d > 1.8 && Math.abs(r.u - P.u) < 0.6) {
          const s = (1 - Math.abs(r.u - P.u) / 0.6) * (r.d - P.d < 5 ? 1 : (9 - (r.d - P.d)) / 4);
          P.draft = Math.max(P.draft, s);
        }
      }
    }
    // 前の動き: 40km/h までは自動でこぐ (体力は使わない)。ダッシュで 40km/h を超えるときだけ体力を使う
    const cruise = offRoad ? V_CRUISE * 0.55 : (P.draft > 0.3 ? V_DRAFT : V_CRUISE);
    let a = 0;
    if (P.v < cruise) a += Math.min((cruise - P.v) * 3, 1 + 2 * (1 - P.v / cruise));
    const wantDash = input.dash && !input.brake;
    if (!wantDash) P.dashLock = false;
    const vmax = offRoad ? V_CRUISE * 0.7 : V_DASH;
    const free = P.v < cruise;
    const dashing = wantDash && (free || (P.stamina > 0 && !P.dashLock));
    if (dashing) {
      if (P.v < vmax) a += 3.2;
      if (!free) {
        P.stamina = Math.max(0, P.stamina - DASH_DRAIN * dt);
        if (P.stamina <= 0) { P.dashLock = true; this.ev('noStamina'); }
      }
    }
    if (!(dashing && !free)) P.stamina = Math.min(100, P.stamina + (DASH_RECOVER + DRAFT_RECOVER * P.draft) * dt);
    P.dashing = dashing && !free;
    const g = c.grade(P.d);
    a -= 9.8 * g * G_AMP;
    a -= DRAG * P.v * P.v * (1 - 0.45 * P.draft) + 0.05;
    if (!dashing && P.v > cruise) a -= (P.v - cruise) * 0.3 * Math.min(1, Math.max(0, (g + 0.012) / 0.012));
    if (input.brake) a -= 8;
    if (c.onCobble(P.d) && P.v > 1) { a -= 0.7; P.cobble = true; } else P.cobble = false;
    if (offRoad && P.v > 2) a -= 1.5;
    P.v = Math.max(0, P.v + a * dt);
    const oldD = P.d;
    P.d += P.v * dt;
    // 当たり判定
    if (P.ghostT <= 0) this.collide(oldU);
    // 補給
    for (const s of this.feedStaff) {
      if (!s.got && P.d > s.d - 1 && P.d < s.d + 1.5 && P.u > half - 1.0) {
        s.got = true;
        if (!this.done.feed) { this.done.feed = true; P.stamina = 100; this.ev('feed'); }
      }
    }
    // チェックポイント
    this.checkpoints(oldD, P.d);
    if (P.d >= this.L && !P.finished) {
      P.finished = true;
      this.finishT = Math.max(0, this.t - (P.d - this.L) / Math.max(1, P.v));
      this.finishRank = this.rankAt(this.L);
      this.ev('finish');
    }
  }

  // その地点を通ったときの順位 (前にいる選手の数 + 1)
  rankAt() { return this.rank(); }

  collide(oldU) {
    const P = this.P;
    // 選手
    for (const r of this.near(P.d, BIKE_L, BIKE_L)) {
      const du = Math.abs(r.u - P.u), dd = Math.abs(r.d - P.d);
      if (dd >= BIKE_L) continue;
      if (du < HIT_W) {
        // 後ろから速い速度で突っ込んだら落車。並んで走っていて横から触れただけなら押し合って減速
        if (r.d > P.d && P.v - r.v > 2.5) { this.crash('rider', r); return; }
        const side = P.u >= r.u ? 1 : -1;
        P.u = r.u + side * HIT_W; P.lat = 0;
        if (r.d > P.d) P.v = Math.min(P.v, r.v);
        this.graze(r);
        continue;
      }
      if (du < GRAZE_W) this.graze(r);
    }
    // 障害物
    for (const o of this.obst) {
      if (o.d > P.d + 12) break;
      const len = o.len || 1;
      if (P.d < o.d - BIKE_L * 0.5 || P.d > o.d + len + BIKE_L * 0.5) continue;
      if (o.kind === 'island' && Math.abs(P.u - o.u) < o.w + 0.25) { this.crash('island', o); return; }
      if (o.kind === 'moto' && Math.abs(P.u - o.u) < o.w + 0.25) { this.crash('moto', o); return; }
      if (o.kind === 'fan') {
        const du = Math.abs(P.u - o.u);
        if (du < 0.42) { this.crash('fan', o); return; }
        if (du < 0.62) this.graze(o);
      }
    }
  }
  graze() {
    const P = this.P;
    if (P.grazeCd > 0) return;
    P.grazeCd = 0.8;
    P.v *= GRAZE_SLOW;
    this.ev('graze');
  }
  crash(by) {
    const P = this.P;
    P.crashT = 1.8;
    P.crashBy = by;
    P.lat = 0;
    this.crashes = (this.crashes || 0) + 1;
    this.ev('crash', by);
  }
  // 接触事故: その地点からやり直し (空いている所から、少しのあいだ当たらない)
  respawn() {
    const P = this.P, half = this.half;
    // 中央分離帯の途中で止まったら、分離帯を過ぎた所から再スタートする (分離帯の上や係の人の中から始めない)
    for (const o of this.obst) if (o.kind === 'island' && P.d > o.d - 3 && P.d < o.d + o.len + 3) P.d = o.d + o.len + 3;
    let best = 0, bestScore = -Infinity;
    for (let k = 0; k <= 12; k++) {
      const u = -half + 0.6 + (k / 12) * (half * 2 - 1.2);
      let score = 99;
      for (const r of this.near(P.d, 6, 30)) score = Math.min(score, Math.abs(r.u - u) + Math.max(0, r.d - P.d - 4) / 8);
      for (const o of this.obst) {
        if (o.kind === 'fan' || P.d < o.d - 14 || P.d > o.d + (o.len || 1) + 6) continue;
        const du = Math.abs(o.u - u) - (o.w || 0.4);
        score = Math.min(score, du < 0.6 ? -1 : du);
      }
      if (score > bestScore) { bestScore = score; best = u; }
    }
    P.u = best; P.v = 0; P.lat = 0; P.ghostT = 2.5; P.stamina = Math.max(P.stamina, 50);
    this.ev('respawn');
  }

  checkpoints(d0, d1) {
    const c = this.c;
    for (const cl of c.climbs) {
      if (!this.done.kom[cl.top] && d0 < cl.top && d1 >= cl.top) {
        this.done.kom[cl.top] = true;
        const rank = this.rank();
        const tbl = KOM_PTS[cl.cat] || [];
        let p = tbl[rank - 1] || 0;
        if (cl.final && cl.cat !== '4') p *= 2;
        this.kom += p;
        this.komLog.push({ name: cl.name, cat: cl.cat, rank, pts: p });
        this.ev('kom', { name: cl.name, cat: cl.cat, rank, pts: p });
      }
    }
    if (c.sprint && !this.done.sprint && d0 < c.sprint && d1 >= c.sprint) {
      this.done.sprint = true;
      const rank = this.rank();
      const p = SPRINT_PTS[rank - 1] || 0;
      this.pts += p; this.sprintRank = rank;
      this.ev('sprint', { rank, pts: p });
    }
  }

  ev(type, data) { this.events.push({ type, data }); }

  // 集団の情報 (画面用): 近くの前の集団まで何 m・何人
  groupsAhead(maxN = 4) {
    const a = this.riders, P = this.P;
    const out = [];
    let cur = null;
    for (let i = a.length - 1; i >= 0; i--) {
      const r = a[i];
      if (r.d <= P.d || r.d > this.L) continue;
      if (cur && cur.tail - r.d < 15) { cur.n++; cur.tail = r.d; continue; }
      cur = { head: r.d, tail: r.d, n: 1, kind: r.kind };
      out.push(cur);
    }
    // 近い順
    out.reverse();
    return out.slice(0, maxN);
  }

  // ---- セーブ ----
  save() {
    const P = this.P;
    return {
      t: this.t, P: { d: P.d, u: P.u, v: P.v, stamina: P.stamina },
      r: this.riders.map((r) => [r.id, +r.d.toFixed(2), +r.u.toFixed(2), +r.v.toFixed(2)]),
      m: this.obst.filter((o) => o.kind === 'moto').map((o) => +o.d.toFixed(2)),
      done: this.done, kom: this.kom, pts: this.pts, komLog: this.komLog, sprintRank: this.sprintRank,
      feed: this.feedStaff.map((s) => s.got), crashes: this.crashes || 0,
    };
  }
  load(s) {
    this.t = s.t;
    Object.assign(this.P, s.P);
    const byId = new Map(this.riders.map((r) => [r.id, r]));
    for (const [id, d, u, v] of s.r) { const r = byId.get(id); if (r) { r.d = d; r.u = u; r.slot = u; r.v = v; } }
    let k = 0;
    for (const o of this.obst) if (o.kind === 'moto' && s.m[k] != null) o.d = s.m[k++];
    this.done = s.done; this.kom = s.kom; this.pts = s.pts; this.komLog = s.komLog || []; this.sprintRank = s.sprintRank;
    (s.feed || []).forEach((g, i) => { if (this.feedStaff[i]) this.feedStaff[i].got = g; });
    this.crashes = s.crashes || 0;
    this.sortRiders();
    this.P.ghostT = 2;
  }
}
