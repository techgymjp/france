// コース: 実際の高低図 (1/10) から、道の中心線 (x, y, z) と勾配を作る
// d = スタート地点からの距離 (m, ゲーム内)、u = 道の中心からの横の位置 (m, 右がプラス)
export const SCALE = 0.1;

export function hash(i, s = 0) {
  let t = Math.imul((i | 0) ^ Math.imul((s | 0) + 1, 0x27d4eb2d), 0x85ebca6b);
  t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); t ^= t >>> 16;
  return (t >>> 0) / 4294967296;
}
// なめらかなノイズ (1次元)
export function noise1(x, s = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1;
}
// 2次元のなめらかなノイズ (-1..1)
export function noise2(x, y, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a * 7919 + b * 104729, s);
  const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}

const STEP = 1; // 1m ごとに持つ

export class Course {
  constructor(stage) {
    this.stage = stage;
    const L = Math.round(stage.km * 1000 * SCALE);
    this.L = L;
    this.roadHalf = stage.roadW / 2;
    const N = L + 401; // ゴールの先も少し作る
    this.N = N;
    // ---- 標高 (ゲーム内の m。実際の標高の 1/10) ----
    const pts = stage.pts.map((p) => [p[0] * 1000 * SCALE, p[1] * SCALE]);
    const elev = new Float32Array(N);
    let k = 0;
    for (let i = 0; i < N; i++) {
      const d = Math.min(i, L);
      while (k < pts.length - 2 && pts[k + 1][0] < d) k++;
      const [d0, e0] = pts[k], [d1, e1] = pts[k + 1];
      const t = Math.max(0, Math.min(1, (d - d0) / Math.max(1, d1 - d0)));
      elev[i] = e0 + (e1 - e0) * t;
    }
    // 小さな起伏 (平坦でも少しうねる)
    const amp = { flat: 0.5, hilly: 0.8, mountain: 0.8, itt: 0.6, ttt: 0.5 }[stage.type] || 0.6;
    for (let i = 0; i < N; i++) elev[i] += amp * (noise1(i / 90, stage.no) + 0.5 * noise1(i / 37, stage.no + 50));
    // なめらかに (勾配の折れ目をなくす)
    const sm = new Float32Array(N);
    const W = 12;
    for (let i = 0; i < N; i++) {
      let s = 0, c = 0;
      for (let j = -W; j <= W; j++) { const q = Math.min(N - 1, Math.max(0, i + j)); s += elev[q]; c++; }
      sm[i] = s / c;
    }
    this.y = sm;
    this.gr = new Float32Array(N);
    for (let i = 0; i < N - 1; i++) this.gr[i] = sm[i + 1] - sm[i];
    this.gr[N - 1] = this.gr[N - 2];
    // ---- 曲がり (くねり具合 + ヘアピン) ----
    const curv = new Float32Array(N);
    const cv = stage.curvy || 1;
    for (let i = 0; i < N; i++) {
      // 急な坂ほど曲がりくねる
      const g = Math.abs(this.gr[i]);
      const c = cv * (0.0016 * noise1(i / 140, stage.no + 7) + 0.0026 * noise1(i / 61, stage.no + 9) * Math.min(1, g * 14));
      curv[i] = c;
    }
    // ゴール前とスタート直後はまっすぐ
    for (let i = 0; i < N; i++) {
      if (i < 60 || (i > L - 250 && i < L + 150)) curv[i] *= 0.1;
    }
    this.hairpins = [];
    for (const [a, b, n] of stage.hairpins || []) {
      const s0 = a * 1000 * SCALE, s1 = b * 1000 * SCALE;
      const gap = (s1 - s0) / n;
      const R = 9; // ヘアピンの半径
      const arc = Math.PI * R;
      for (let h = 0; h < n; h++) {
        const c0 = Math.round(s0 + gap * (h + 0.5) - arc / 2);
        const sign = h % 2 ? -1 : 1;
        for (let i = Math.max(0, c0 - Math.round(gap / 2)); i < Math.min(N, c0 + Math.round(gap / 2) + arc); i++) curv[i] = 0;
        for (let i = 0; i < Math.round(arc); i++) if (c0 + i < N) curv[c0 + i] = sign * Math.PI / Math.round(arc);
        this.hairpins.push({ d: c0 + arc / 2, no: n - h, sign });
      }
    }
    // ---- 中心線 ----
    this.x = new Float32Array(N); this.z = new Float32Array(N); this.h = new Float32Array(N);
    let hd = 0, x = 0, z = 0;
    for (let i = 0; i < N; i++) {
      this.x[i] = x; this.z[i] = z; this.h[i] = hd;
      hd += curv[i] * STEP;
      x += Math.sin(hd) * STEP; z += Math.cos(hd) * STEP;
    }
    // ---- 峠 (山岳ポイント) ----
    this.climbs = [];
    stage.pts.forEach((p, j) => {
      if (!p[2] || j === 0) return;
      const top = Math.min(L, p[0] * 1000 * SCALE);
      const s = Math.round(stage.pts[j - 1][0] * 1000 * SCALE);
      this.climbs.push({ name: p[2], cat: String(p[3]), top, start: s, len: top - s, gain: sm[Math.round(top)] - sm[s], final: top >= L - 1 });
    });
    for (const c of this.climbs) c.avg = c.len > 0 ? (c.gain / c.len) * 100 : 0;
    this.cobbles = (stage.cobbles || []).map(([a, b]) => [a * 1000 * SCALE, b * 1000 * SCALE]);
    this.city = (stage.city || []).map(([a, b]) => [a * 1000 * SCALE, b * 1000 * SCALE]);
    this.sprint = stage.sprint ? stage.sprint * 1000 * SCALE : null;
    this.feed = stage.type === 'itt' || stage.type === 'ttt' ? null : Math.round(L * 0.52);
    // ---- 近くの道を探すための格子 ----
    this.cell = 40;
    this.grid = new Map();
    for (let i = 0; i < N; i += 4) {
      const key = this.key(Math.floor(this.x[i] / this.cell), Math.floor(this.z[i] / this.cell));
      let a = this.grid.get(key);
      if (!a) this.grid.set(key, (a = []));
      a.push(i);
    }
    // 遠くの点用の粗い格子
    this.cell2 = 250;
    this.grid2 = new Map();
    for (let i = 0; i < N; i += 25) {
      const key = this.key(Math.floor(this.x[i] / this.cell2), Math.floor(this.z[i] / this.cell2));
      let a = this.grid2.get(key);
      if (!a) this.grid2.set(key, (a = []));
      a.push(i);
    }
    // 道ばた (路肩の地面) の幅: ヘアピンでは狭く
    this.shW = new Float32Array(N).fill(20);
    for (const hp of this.hairpins) for (let i = Math.max(0, Math.round(hp.d - 80)); i < Math.min(N, hp.d + 80); i++) this.shW[i] = 5;
    // 起伏の大きさ (まわりの景色の高さに使う) 0.15〜1
    this.relief = new Float32Array(N);
    const RW = 900;
    for (let i = 0; i < N; i += 50) {
      let mn = Infinity, mx = -Infinity;
      for (let j = Math.max(0, i - RW); j < Math.min(N, i + RW); j += 10) { mn = Math.min(mn, sm[j]); mx = Math.max(mx, sm[j]); }
      const v = Math.max(0.15, Math.min(1, (mx - mn) / 70));
      for (let j = i; j < Math.min(N, i + 50); j++) this.relief[j] = v;
    }
  }
  nearestCoarse(x, z) {
    const cx = Math.floor(x / this.cell2), cz = Math.floor(z / this.cell2);
    let best = -1, bd = Infinity;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const arr = this.grid2.get(this.key(cx + a, cz + b));
      if (!arr) continue;
      for (const i of arr) { const dx = this.x[i] - x, dz = this.z[i] - z, q = dx * dx + dz * dz; if (q < bd) { bd = q; best = i; } }
    }
    if (best < 0) return null;
    const hd = this.h[best], fx = Math.sin(hd), fz = Math.cos(hd);
    const side = (-fz * (x - this.x[best]) + fx * (z - this.z[best])) >= 0 ? 1 : -1;
    return { i: best, dist: Math.sqrt(bd), side, y: this.y[best] };
  }
  key(cx, cz) { return cx * 73856093 ^ cz * 19349663; }
  idx(d) { return Math.max(0, Math.min(this.N - 2, d)); }
  elev(d) { const c = this.idx(d), i = Math.floor(c), f = c - i; return this.y[i] + (this.y[i + 1] - this.y[i]) * f; }
  grade(d) { const c = this.idx(d), i = Math.floor(c); return this.gr[i]; }
  // 曲がり具合 (1m あたりの向きの変化、+ は左カーブ。前後 4m の平均)
  curv(d) { const a = this.idx(d - 4), b = this.idx(d + 4); return b > a ? (this.heading(b) - this.heading(a)) / (b - a) : 0; }
  heading(d) { const c = this.idx(d), i = Math.floor(c), f = c - i; return this.h[i] + (this.h[i + 1] - this.h[i]) * f; }
  // d, u の位置 (世界座標)
  world(d, u = 0, out = {}) {
    const c = this.idx(d), i = Math.floor(c), f = c - i;
    const hd = this.h[i] + (this.h[i + 1] - this.h[i]) * f;
    const fx = Math.sin(hd), fz = Math.cos(hd);
    // 前 (fx, 0, fz)、上 (0, 1, 0) → 右 = (-fz, 0, fx)
    out.x = this.x[i] + (this.x[i + 1] - this.x[i]) * f - fz * u;
    out.z = this.z[i] + (this.z[i + 1] - this.z[i]) * f + fx * u;
    out.y = this.y[i] + (this.y[i + 1] - this.y[i]) * f;
    out.fx = fx; out.fz = fz; out.hd = hd;
    if (d < 0) { out.x += fx * d; out.z += fz * d; }
    return out;
  }
  // (x, z) にいちばん近い道の点 (見つからなければ null)
  nearest(x, z, maxCells = 3) {
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= maxCells; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const arr = this.grid.get(this.key(cx + a, cz + b));
        if (!arr) continue;
        for (const i of arr) {
          const dx = this.x[i] - x, dz = this.z[i] - z, q = dx * dx + dz * dz;
          if (q < bd) { bd = q; best = i; }
        }
      }
      if (best >= 0 && r >= 1) break;
    }
    if (best < 0) return null;
    // 道のどちら側か (右 = +)
    const hd = this.h[best], fx = Math.sin(hd), fz = Math.cos(hd);
    const side = (-fz * (x - this.x[best]) + fx * (z - this.z[best])) >= 0 ? 1 : -1;
    return { i: best, dist: Math.sqrt(bd), side, y: this.y[best] };
  }
  climbAt(d) { for (const c of this.climbs) if (d >= c.start && d <= c.top) return c; return null; }
  onCobble(d) { for (const [a, b] of this.cobbles) if (d >= a && d <= b) return true; return false; }
  inCity(d) { for (const [a, b] of this.city) if (d >= a - 20 && d <= b + 20) return true; return false; }
  // 実際の km (表示用)
  realKm(d) { return d / SCALE / 1000; }
}
