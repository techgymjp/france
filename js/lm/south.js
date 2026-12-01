// 名所 (南西部・ピレネー・地中海・プロヴァンス): 実物の写真に似せて作る。1 つの名所 = 1 つの関数 (THREE.Object3D を返す)。
// 原点は建物の足もと、+z が道路の方 (正面)。大きさは実物どおり (m)。
import * as THREE from '../../vendor/three.module.min.js';
import { Builder, canvasTex, vTex, gothicTex, latticeTex, drawBrickBay } from '../models.js';

// ---------- 共通の部品 ----------
const lam = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map, color, ...extra });
// 足もとが原点の箱 (側面に絵、上はふつうの色)
function tbox(grp, w, h, d, x, y, z, side, top = '#8a8070', ry = 0, front = null) {
  const tm = lam(null, top);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, tm, tm, front || side, front || side]);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry;
  grp.add(m); return m;
}
// 足もとが原点の円柱 (側面に絵)
function tcyl(grp, rt, rb, h, x, y, z, side, top = '#8a8070', seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1), [side, lam(null, top), lam(null, top)]);
  m.position.set(x, y + h / 2, z); grp.add(m); return m;
}
// 切妻屋根 (棟は z 方向)。幅 w・長さ len・高さ h
function gable(b, w, len, h, color, x, y, z, ry = 0) {
  // 三角柱 (断面が三角形、棟は z 方向)
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  b.add(g, color, x, y, z, 0, ry, 0);
}
// 屋根瓦 (南仏の丸瓦の色)
const ROOF = '#b5603a', BRICK = '#c56a4a', STONE = '#e2d6b8', LIME = '#e9e2cf';

// レンガの壁の絵 (窓あり / なし)
function brickTex(rx, ry, opts = {}) {
  return vTex(128, 128, (g, W, H) => {
    g.fillStyle = opts.base || '#c46848'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? -8 : 0; x < W; x += 16) { const v = Math.random() * 34 - 17; g.fillStyle = `rgb(${196 + v},${104 + v * 0.7},${72 + v * 0.5})`; g.fillRect(x + 1, y + 1, 14, 4); }
    if (opts.window) {
      const ww = W * 0.28, wh = H * 0.42, x0 = (W - ww) / 2, y0 = H * 0.3;
      g.fillStyle = '#e6d8bc'; g.beginPath(); g.rect(x0 - 4, y0, ww + 8, wh + 4); g.arc(W / 2, y0, ww / 2 + 4, Math.PI, 0); g.fill();
      g.fillStyle = '#2a2622'; g.beginPath(); g.rect(x0, y0, ww, wh); g.arc(W / 2, y0, ww / 2, Math.PI, 0); g.fill();
    }
    if (opts.arcade) { // ロマネスクの小さなアーチの帯 (ロンバルディア帯)
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = 0; x < W; x += 16) { g.beginPath(); g.arc(x + 8, 10, 7, Math.PI, 0); g.lineTo(x + 15, 14); g.lineTo(x + 1, 14); g.fill(); }
    }
  }, rx, ry);
}
// 石の壁の絵 (切石。窓なし / ローマのアーチ)
function stoneTex(rx, ry, base = '#e1d3ad', opts = {}) {
  return vTex(128, 128, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const bh = opts.bh || 16, bw = opts.bw || 32;
    for (let y = 0; y < H; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < W; x += bw) { const v = Math.random() * 26 - 13; const c = new THREE.Color(base); g.fillStyle = `rgb(${c.r * 255 + v},${c.g * 255 + v},${c.b * 255 + v - 3})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    for (let k = 0; k < 6; k++) { const x = Math.random() * W; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(60,50,40,0)'); gr.addColorStop(1, 'rgba(60,50,40,0.18)'); g.fillStyle = gr; g.fillRect(x, 0, 5 + Math.random() * 10, H); }
    if (opts.arch) { // ローマのアーチ (中が暗い)
      const aw = W * 0.62, x0 = (W - aw) / 2, top = H * 0.32;
      g.fillStyle = '#d2c299'; g.beginPath(); g.rect(x0 - 6, top, aw + 12, H - top); g.arc(W / 2, top, aw / 2 + 6, Math.PI, 0); g.fill();
      g.fillStyle = '#2c241c'; g.beginPath(); g.rect(x0, top, aw, H - top); g.arc(W / 2, top, aw / 2, Math.PI, 0); g.fill();
      g.fillStyle = opts.pilaster || '#cdbd94'; g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H); g.fillRect(0, 0, W, 8);
    }
    if (opts.slit) { g.fillStyle = '#2a241e'; g.fillRect(W / 2 - 3, H * 0.3, 6, H * 0.3); }
    if (opts.gothicWin) {
      const ww = W * 0.3, x0 = (W - ww) / 2, y0 = H * 0.25, wh = H * 0.55;
      g.fillStyle = '#2b2a2e'; g.beginPath(); g.moveTo(x0, y0 + wh); g.lineTo(x0, y0); g.quadraticCurveTo(W / 2, y0 - ww, x0 + ww, y0); g.lineTo(x0 + ww, y0 + wh); g.fill();
    }
  }, rx, ry);
}
// 胸壁 (のこぎりの歯のような城の壁の上)
function crenels(b, len, depth, y, color, x, z, ry = 0, step = 2.2) {
  const n = Math.max(2, Math.floor(len / step));
  const fx = Math.cos(ry), fz = -Math.sin(ry);
  for (let k = 0; k < n; k += 2) {
    const t = -len / 2 + (k + 0.5) * (len / n);
    b.box(len / n, 1.4, depth, color, x + fx * t, y + 0.7, z + fz * t, 0, ry, 0);
  }
}
function crenelRing(b, r, y, color, x, z, n = 16) {
  for (let k = 0; k < n; k += 2) { const a = (k / n) * Math.PI * 2; b.box((2 * Math.PI * r) / n, 1.3, 0.8, color, x + Math.cos(a) * r, y + 0.65, z + Math.sin(a) * r, 0, -a + Math.PI / 2, 0); }
}

export const LM_SOUTH = {
  // ---------- サン・セルナン大聖堂 (トゥールーズ): レンガのロマネスク、十字形、交差部の八角形 5 層の鐘楼と尖塔 ----------
  sernin() {
    const grp = new THREE.Group(), b = new Builder();
    const wallM = lam(brickTex(10, 2, { window: true }));
    const nave = 115, nw = 32;
    tbox(grp, nw, 21, nave, 0, 0, -20, wallM, BRICK);                       // 身廊 (側廊つきの低い部分)
    tbox(grp, 14, 31, nave, 0, 0, -20, lam(brickTex(10, 2, { window: true })), BRICK); // 中央の高い身廊
    gable(b, 15, nave, 6, ROOF, 0, 31, -20);
    for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(10, 0.5, nave), ROOF, sx * 12, 22.6, -20, 0, 0, sx * -0.25);
    // 翼廊
    tbox(grp, 66, 29, 26, 0, 0, -32, lam(brickTex(8, 2, { window: true })), BRICK);
    gable(b, 26, 66, 6, ROOF, 0, 29, -32, Math.PI / 2);
    // 東の後陣と放射状の小礼拝堂 (丸い)
    tcyl(grp, 12, 12, 26, 0, 0, -78, lam(brickTex(5, 2, { window: true })), BRICK, 18);
    b.add(new THREE.ConeGeometry(12.6, 6, 18), ROOF, 0, 29, -78);
    for (let k = 0; k < 5; k++) { const a = Math.PI * (0.15 + 0.7 * (k / 4)); const x = Math.cos(a) * 15, z = -78 - Math.sin(a) * 13; tcyl(grp, 4.2, 4.2, 12, x, 0, z, lam(brickTex(2, 1, { window: true })), BRICK, 12); b.add(new THREE.ConeGeometry(4.6, 3, 12), ROOF, x, 13.5, z); }
    // 西の正面 (未完の低い塔)
    tbox(grp, 34, 22, 6, 0, 0, 39, lam(brickTex(4, 2, { window: true })), BRICK);
    // 交差部の八角形の鐘楼: 5 層 (下 3 層はロマネスクのアーチ、上 2 層はゴシックのミトル形の開口)
    let y = 31, r = 9;
    for (let k = 0; k < 5; k++) {
      const h = 8.5 - k * 0.6;
      const tex = vTex(128, 128, (g, W, H) => {
        g.fillStyle = '#c86c4a'; g.fillRect(0, 0, W, H);
        for (let yy = 0; yy < H; yy += 6) for (let x = (yy / 6) % 2 ? -8 : 0; x < W; x += 16) { const v = Math.random() * 30 - 15; g.fillStyle = `rgb(${200 + v},${108 + v * 0.7},${76 + v * 0.5})`; g.fillRect(x + 1, yy + 1, 14, 4); }
        g.fillStyle = '#e8dcc0'; g.fillRect(0, H - 10, W, 10);
        const ow = W * 0.24;
        for (const cx of [W * 0.3, W * 0.7]) {
          g.fillStyle = '#e8dcc0';
          if (k < 3) { g.beginPath(); g.rect(cx - ow / 2 - 3, H * 0.35, ow + 6, H * 0.5); g.arc(cx, H * 0.35, ow / 2 + 3, Math.PI, 0); g.fill(); g.fillStyle = '#231a14'; g.beginPath(); g.rect(cx - ow / 2, H * 0.35, ow, H * 0.5); g.arc(cx, H * 0.35, ow / 2, Math.PI, 0); g.fill(); }
          else { g.beginPath(); g.moveTo(cx - ow / 2 - 3, H * 0.85); g.lineTo(cx - ow / 2 - 3, H * 0.4); g.lineTo(cx, H * 0.12); g.lineTo(cx + ow / 2 + 3, H * 0.4); g.lineTo(cx + ow / 2 + 3, H * 0.85); g.fill(); g.fillStyle = '#231a14'; g.beginPath(); g.moveTo(cx - ow / 2, H * 0.85); g.lineTo(cx - ow / 2, H * 0.42); g.lineTo(cx, H * 0.18); g.lineTo(cx + ow / 2, H * 0.42); g.lineTo(cx + ow / 2, H * 0.85); g.fill(); }
        }
      }, 8, 1);
      tcyl(grp, r - 0.6, r, h, 0, y, -32, lam(tex), BRICK, 8);
      y += h; r -= 0.8;
    }
    b.add(new THREE.CylinderGeometry(0.4, r + 0.6, 14, 8), '#a8a49a', 0, y + 7, -32, 0, 0, 0); // 尖塔 (灰色)
    b.cone(0.6, 3, '#8a8476', 0, y + 15, -32, 8);
    b.box(0.25, 3, 0.25, '#555', 0, y + 17.5, -32);
    // 広場
    b.box(60, 0.2, 24, '#d9c8a8', 0, 0.1, 52);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- キャピトル (トゥールーズ市庁舎): ピンクのレンガと白い石、8 本のピンク大理石の柱、ペディメント、旗、オクシタンの十字の広場 ----------
  capitole() {
    const grp = new THREE.Group(), b = new Builder();
    const L = 128, H = 20;
    const facade = vTex(256, 256, (g, W, Hh) => {
      g.fillStyle = '#d98e72'; g.fillRect(0, 0, W, Hh);
      for (let y = 0; y < Hh; y += 7) for (let x = (y / 7) % 2 ? -9 : 0; x < W; x += 18) { const v = Math.random() * 26 - 13; g.fillStyle = `rgb(${220 + v},${146 + v * 0.7},${118 + v * 0.6})`; g.fillRect(x + 1, y + 1, 16, 5); }
      // 1 階は白い石のアーケード
      g.fillStyle = '#f1e6d2'; g.fillRect(0, Hh * 0.62, W, Hh * 0.38);
      for (const cx of [W * 0.25, W * 0.75]) { g.fillStyle = '#4a4440'; g.beginPath(); g.rect(cx - 22, Hh * 0.74, 44, Hh * 0.26); g.arc(cx, Hh * 0.74, 22, Math.PI, 0); g.fill(); }
      // 上の階の窓 (白い枠)
      for (const cx of [W * 0.25, W * 0.75]) { g.fillStyle = '#f1e6d2'; g.fillRect(cx - 20, Hh * 0.14, 40, Hh * 0.38); g.fillStyle = '#3d4652'; g.fillRect(cx - 14, Hh * 0.18, 28, Hh * 0.3); g.fillStyle = '#f1e6d2'; g.fillRect(cx - 24, Hh * 0.1, 48, 6); g.fillRect(cx - 24, Hh * 0.52, 48, 5); }
      g.fillStyle = '#f1e6d2'; g.fillRect(0, 0, W, 10); g.fillRect(0, Hh * 0.58, W, 8);
    }, 12, 1);
    tbox(grp, L, H, 14, 0, 0, -6, lam(facade), '#7a7068', 0);
    b.box(L + 1, 1.4, 15, '#f1e6d2', 0, H + 0.7, -6);
    // 屋根の欄干
    for (let x = -L / 2 + 1; x < L / 2; x += 1.1) b.cyl(0.18, 0.22, 1.2, '#f1e6d2', x, H + 2, 1.2, 6);
    b.box(L, 0.4, 0.6, '#f1e6d2', 0, H + 2.8, 1.2);
    // 中央部: 8 本のピンク大理石の柱とペディメント
    b.box(36, H + 4, 1.5, '#f1e6d2', 0, (H + 4) / 2, 1.8);
    for (let k = 0; k < 8; k++) { const x = -15.75 + k * 4.5; b.cyl(0.85, 0.95, 13, '#c9707a', x, 7 + 6.5, 3.2, 12); b.box(2.2, 0.8, 2.2, '#f1e6d2', x, 20.4, 3.2); b.box(2.2, 1.0, 2.2, '#f1e6d2', x, 6.5, 3.2); }
    b.box(37, 6.5, 3, '#ece0ca', 0, 3.25, 3.2);                         // 1 階の土台
    for (const x of [-9, 0, 9]) b.box(3.6, 4.6, 0.4, '#3d3630', x, 2.3, 4.75);
    b.box(37, 1.6, 3.4, '#f1e6d2', 0, 21.6, 3.2);
    // 三角のペディメント (中央の柱の上)。外枠と、少しへこんだ中の三角 (ティンパヌム)
    { const tri = (w, h, d, col, z) => { const t = new THREE.Shape(); t.moveTo(-w / 2, 0); t.lineTo(w / 2, 0); t.lineTo(0, h); t.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(t, { depth: d, bevelEnabled: false }); b.add(g, col, 0, 22.4, z); };
      tri(38, 6.4, 3.4, '#f4ead8', 1.5); tri(33, 4.9, 0.3, '#e6d8bf', 4.95); b.box(38.6, 0.7, 3.8, '#f4ead8', 0, 22.4, 3.2); }
    b.cyl(0.08, 0.08, 7, '#888', -3, 31.5, 3.0, 6); b.box(0.05, 1.6, 2.4, '#1d3fa3', -3, 34, 4.2); b.box(0.05, 1.6, 2.4, '#f4f4f4', -3, 34, 6.6);
    b.cyl(0.08, 0.08, 7, '#888', 3, 31.5, 3.0, 6); b.box(0.05, 1.6, 3.2, '#c8102e', 3, 34, 4.6); b.box(0.06, 0.7, 0.7, '#f6c600', 3.03, 34, 4.6);
    // 広場とオクシタンの十字 (床の模様)
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(130, 50), lam(vTex(256, 256, (g, W) => {
      g.fillStyle = '#d6c6a8'; g.fillRect(0, 0, W, W);
      g.strokeStyle = '#b7a684'; g.lineWidth = 1; for (let k = 0; k < W; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, W); g.moveTo(0, k); g.lineTo(W, k); g.stroke(); }
      g.save(); g.translate(W / 2, W / 2); g.fillStyle = '#b8892e';
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-10, 8); g.lineTo(10, 8); g.lineTo(24, 70); g.lineTo(-24, 70); g.fill(); g.beginPath(); g.arc(24, 70, 5, 0, 7); g.arc(0, 74, 5, 0, 7); g.arc(-24, 70, 5, 0, 7); g.fill(); }
      g.restore();
    })));
    sq.rotation.x = -Math.PI / 2; sq.position.set(0, 0.3, 30); sq.material.polygonOffset = true; sq.material.polygonOffsetFactor = -2; sq.material.polygonOffsetUnits = -2; grp.add(sq);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ポー城: 中世の城をルネサンスに改装。レンガの天守ガストン・フェビュス塔、スレート屋根、石の棟 ----------
  chateaupau() {
    const grp = new THREE.Group(), b = new Builder();
    const SL = '#4a525c';
    const stoneW = lam(stoneTex(6, 2, '#ddd0b0', { bh: 12, bw: 26, slit: false }));
    // 本館 (石・ルネサンスの窓・スレート屋根)
    const win = vTex(128, 128, (g, W, H) => { g.fillStyle = '#ddd0b2'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 12) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y, W, 1); } g.fillStyle = '#eee4cc'; g.fillRect(W * 0.32, H * 0.2, W * 0.36, H * 0.55); g.fillStyle = '#3b4552'; g.fillRect(W * 0.37, H * 0.25, W * 0.26, H * 0.45); g.fillStyle = '#eee4cc'; g.fillRect(W * 0.49, H * 0.25, 4, H * 0.45); g.fillRect(W * 0.37, H * 0.42, W * 0.26, 4); }, 10, 3);
    tbox(grp, 70, 22, 16, 0, 0, -10, lam(win), SL);
    gable(b, 16, 70, 10, SL, 0, 22, -10);
    for (let k = -3; k <= 3; k++) { b.box(2.6, 3.4, 2, '#e8dcc2', k * 9, 24, -1.6); b.add(new THREE.ConeGeometry(2, 2, 4), SL, k * 9, 26.6, -1.6, 0, Math.PI / 4, 0); }
    // 両翼
    for (const sx of [-1, 1]) { tbox(grp, 16, 20, 34, sx * 36, 0, 6, lam(win), SL); gable(b, 16, 34, 9, SL, sx * 36, 20, 6, Math.PI / 2 * 0); }
    // 角の丸い塔 (スレートの円すい屋根)
    for (const [x, z] of [[-44, -18], [44, -18], [-44, 22], [44, 22]]) { tcyl(grp, 5, 5.4, 24, x, 0, z, stoneW, SL, 16); b.add(new THREE.ConeGeometry(6, 11, 16), SL, x, 29.5, z); b.cyl(0.15, 0.15, 3, '#666', x, 36, z, 5); }
    // ガストン・フェビュス塔 (レンガの四角い天守、平らな胸壁)
    tbox(grp, 15, 33, 15, -20, 0, -30, lam(brickTex(3, 4, { base: '#b86a4c' })), '#8a6450');
    crenels(b, 15, 1.2, 33, '#b86a4c', -20, -22.8);
    crenels(b, 15, 1.2, 33, '#b86a4c', -20, -37.2);
    crenels(b, 15, 1.2, 33, '#b86a4c', -27.2, -30, Math.PI / 2);
    crenels(b, 15, 1.2, 33, '#b86a4c', -12.8, -30, Math.PI / 2);
    // 中庭・入口の橋
    b.box(10, 1, 18, '#cfc2a2', 0, 0.5, 30);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- オービスク峠の巨大な自転車 (黄・緑・水玉) ----------
  bikes() {
    const b = new Builder();
    const bike = (x, z, col, polka, ry) => {
      const R = 2.6, wb = 6.4;
      const ry2 = ry;
      const at = (lx, ly, lz) => [x + Math.cos(ry2) * lx + Math.sin(ry2) * lz, ly, z - Math.sin(ry2) * lx + Math.cos(ry2) * lz];
      for (const lz of [-wb / 2, wb / 2]) { const [px, py, pz] = at(0, R + 0.4, lz); b.add(new THREE.TorusGeometry(R, 0.28, 8, 28), '#222', px, py, pz, 0, Math.PI / 2 + ry2, 0); for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.1, R * 2, 0.1), '#bbb', px, py, pz, (k / 6) * Math.PI, ry2, 0); }
      const tube = (a, c, r = 0.32) => { const A = new THREE.Vector3(...at(...a)), C = new THREE.Vector3(...at(...c)); const len = A.distanceTo(C); const g = new THREE.CylinderGeometry(r, r, len, 8); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), C.clone().sub(A).normalize())); g.translate(A.x, A.y, A.z); b.add(g, col); };
      const BB = [0, 1.9, -0.4], ST = [0, 6.2, -1.9], HT = [0, 6.0, 2.3], RA = [0, R + 0.4, -wb / 2], FA = [0, R + 0.4, wb / 2];
      tube(BB, ST); tube(ST, HT); tube(BB, HT, 0.38); tube(RA, BB); tube(RA, ST, 0.26); tube(HT, FA, 0.3);
      const [sx, sy, sz] = at(0, 6.7, -2.1); b.box(0.8, 0.4, 2, '#222', sx, sy, sz, 0, ry2, 0);
      const [hx, hy, hz] = at(0, 6.8, 2.6); b.box(2.6, 0.3, 0.3, '#222', hx, hy, hz, 0, ry2, 0);
      if (polka) for (let k = 0; k < 10; k++) { const t = k / 10; const p = new THREE.Vector3(...at(...BB)).lerp(new THREE.Vector3(...at(...HT)), t); b.sphere(0.24, '#d6001c', p.x + 0.3, p.y, p.z, 1, 1, 1, 6); }
      b.box(2.4, 0.6, 2.4, '#777', ...at(0, 0.3, -wb / 2)); b.box(2.4, 0.6, 2.4, '#777', ...at(0, 0.3, wb / 2));
    };
    bike(-9, 0, '#f2c400', false, 0.35); bike(0, 2, '#1aa04a', false, 0.05); bike(9, 0, '#ffffff', true, -0.3);
    b.box(30, 0.3, 14, '#9b8f78', 0, 0.15, 0);
    return b.mesh();
  },

  // ---------- アンドラのロマネスク教会 (サン・ジュアン・デ・カゼイェス): 石の身廊、丸い後陣、ロンバルディア帯の四角い鐘楼 ----------
  romanesque() {
    const grp = new THREE.Group(), b = new Builder();
    const st = lam(stoneTex(3, 1, '#9b9080', { bh: 10, bw: 20 }));
    const SL = '#56585a';
    tbox(grp, 9, 7, 16, 0, 0, 0, st, SL);
    gable(b, 10, 17, 3.2, SL, 0, 7, 0);
    tcyl(grp, 4.4, 4.4, 6, 0, 0, -8, lam(stoneTex(4, 1, '#9b9080', { bh: 10, bw: 20 })), SL, 16);
    b.add(new THREE.SphereGeometry(4.6, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), SL, 0, 6, -8, 0, 0, 0, 1, 0.5, 1);
    b.box(9.4, 0.3, 4.4, '#7d6c58', 0, 3.4, 9.6); b.box(0.3, 3.4, 4.4, '#7d6c58', -4.6, 1.7, 9.6); // 木の玄関ポーチ
    // 鐘楼: 3 層、アーチの開口 (1 つ → 2 つ → 3 つ)
    const tw = vTex(128, 512, (g, W, H) => {
      g.fillStyle = '#9b9080'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 10) for (let x = (y / 10) % 2 ? -10 : 0; x < W; x += 20) { const v = Math.random() * 30 - 15; g.fillStyle = `rgb(${155 + v},${144 + v},${128 + v})`; g.fillRect(x + 1, y + 1, 18, 8); }
      const level = (y0, n) => { g.fillStyle = 'rgba(0,0,0,0.3)'; for (let x = 4; x < W; x += 12) { g.beginPath(); g.arc(x + 6, y0, 6, Math.PI, 0); g.fill(); } const ow = (W * 0.7) / n; for (let k = 0; k < n; k++) { const cx = W * 0.15 + ow * (k + 0.5); g.fillStyle = '#1e1a16'; g.beginPath(); g.rect(cx - ow * 0.32, y0 + 26, ow * 0.64, 60); g.arc(cx, y0 + 26, ow * 0.32, Math.PI, 0); g.fill(); } };
      level(40, 3); level(200, 2); level(360, 1);
    }, 1, 1);
    tbox(grp, 5, 20, 5, 3.6, 0, 6, lam(tw), SL);
    b.add(new THREE.ConeGeometry(3.6, 2.4, 4), SL, 3.6, 21.2, 6, 0, Math.PI / 4, 0);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ル・カスティエ (ペルピニャン): 赤レンガの城門、胸壁の塔、ピンクの冠 ----------
  castillet() {
    const grp = new THREE.Group(), b = new Builder();
    const br = lam(brickTex(3, 3, { base: '#b5563c' }));
    // 大きな塔 (四角) と小さな塔
    tbox(grp, 13, 28, 12, 0, 0, 0, br, '#8a4a36');
    tbox(grp, 9, 20, 10, -9, 0, 3, lam(brickTex(2, 2, { base: '#b5563c' })), '#8a4a36');
    // 張り出した見張りの胸壁 (マシクーリ)
    for (const [w, d, y, x, z] of [[14.6, 13.6, 28, 0, 0], [10.4, 11.4, 20, -9, 3]]) {
      b.box(w, 1.6, d, '#a24b33', x, y + 0.8, z);
      for (let k = 0; k < Math.floor(w / 1.2); k++) b.box(0.5, 1.2, 0.5, '#8a3e2a', x - w / 2 + 0.6 + k * 1.2, y - 0.4, z + d / 2 - 0.25);
      crenels(b, w, 0.8, y + 1.6, '#b5563c', x, z + d / 2 - 0.4, 0, 1.6);
      crenels(b, w, 0.8, y + 1.6, '#b5563c', x, z - d / 2 + 0.4, 0, 1.6);
    }
    // ピンクの冠 (上の小塔と鐘のやぐら)
    tcyl(grp, 2.2, 2.4, 5, 4.5, 29.6, -3.5, lam(brickTex(2, 1, { base: '#d48a78' })), '#c9786a', 12);
    b.add(new THREE.ConeGeometry(2.6, 2.5, 12), '#d4867a', 4.5, 35.8, -3.5);
    b.box(0.15, 4, 0.15, '#333', -2, 31.6, 0); b.add(new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#2f2f2f', -2, 33.6, 0);
    // 門 (アーチ) と窓
    b.box(4.4, 6, 0.4, '#2a221c', 0, 3, 6.1); b.add(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 16, 1, false, 0, Math.PI), '#2a221c', 0, 6, 6.1, Math.PI / 2, 0, Math.PI / 2);
    for (const y of [12, 18, 23]) b.box(1.2, 2.2, 0.3, '#2a221c', 2.5, y, 6.1);
    b.box(40, 0.2, 20, '#cdbfa5', 0, 0.1, 14);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- サン・ジュスト大聖堂 (ナルボンヌ): とても高い未完のゴシックの内陣、2 つの四角い塔、飛梁 ----------
  narbonne() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#d8ccb2';
    const g1 = lam(gothicTex(5, 2, { tall: true }));
    // 高い内陣 (41m) と低い側廊
    tbox(grp, 18, 41, 46, 0, 0, -20, g1, '#7a7668');
    gable(b, 18, 46, 6, '#6e6a60', 0, 41, -20);
    tbox(grp, 40, 20, 46, 0, 0, -20, lam(gothicTex(5, 1)), '#8a8676');
    // 後陣 (半円) と放射状の礼拝堂
    tcyl(grp, 9, 9, 41, 0, 0, -43, lam(gothicTex(6, 2, { tall: true })), '#7a7668', 12);
    tcyl(grp, 20, 20, 20, 0, 0, -43, lam(gothicTex(10, 1)), '#8a8676', 16);
    // 飛梁 (2 段)
    for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) {
      const z = -2 - k * 9;
      b.box(2, 26, 2.4, S, sx * 21, 13, z); b.cone(1.2, 6, S, sx * 21, 29, z, 4);
      b.box(11, 1.2, 1.4, S, sx * 15, 30, z, 0, 0, sx * 0.45); b.box(11, 1.2, 1.4, S, sx * 15, 36, z, 0, 0, sx * 0.45);
    }
    // 西側は未完: 途中で切れた壁 (アーチの跡)
    tbox(grp, 40, 18, 2.5, 0, 0, 3.8, lam(stoneTex(4, 2, '#cfc3a6', { arch: true })), '#8a8676');
    // 2 つの四角い塔 (北と南、平らな頂上と小尖塔)
    for (const sx of [-1, 1]) {
      tbox(grp, 11, 58, 11, sx * 24, 0, -40, lam(gothicTex(2, 4, { tall: true, open: true })), '#7a7668');
      for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) b.cone(1.0, 5, S, sx * 24 + dx, 60.5, -40 + dz, 4);
      crenels(b, 11, 0.6, 58, S, sx * 24, -34.7, 0, 1.4);
    }
    grp.add(b.mesh());
    return grp;
  },

  // ---------- オペラ・コメディ (モンペリエ) と三美神の噴水、コメディ広場 ----------
  opera() {
    const grp = new THREE.Group(), b = new Builder();
    const fac = vTex(256, 256, (g, W, H) => {
      g.fillStyle = '#efe5cf'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 14) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, y, W, 1); }
      for (const cx of [W * 0.25, W * 0.75]) {
        g.fillStyle = '#3c4654'; g.beginPath(); g.rect(cx - 18, H * 0.56, 36, H * 0.36); g.arc(cx, H * 0.56, 18, Math.PI, 0); g.fill(); // 1 階のアーチ
        g.fillStyle = '#3c4654'; g.fillRect(cx - 14, H * 0.16, 28, H * 0.26); g.fillStyle = '#efe5cf'; g.fillRect(cx - 18, H * 0.12, 36, 5);
        g.fillStyle = '#1d1d1d'; g.fillRect(cx - 18, H * 0.36, 36, 3); for (let x = cx - 18; x < cx + 18; x += 4) g.fillRect(x, H * 0.36, 1.5, 12);
      }
      g.fillStyle = '#e4d8bc'; g.fillRect(0, H * 0.48, W, 8);
    }, 7, 1);
    tbox(grp, 62, 24, 40, 0, 0, -22, lam(fac), '#6f7780');
    b.box(63, 1.4, 41, '#e4d8bc', 0, 24.7, -22);
    // 正面の柱 (2 階) と彫像、ペディメント風の頂上
    for (let k = 0; k < 8; k++) b.cyl(0.7, 0.75, 9, '#f1e8d4', -21 + k * 6, 16.5, -1.2, 10);
    b.box(50, 1.4, 2, '#e4d8bc', 0, 21.6, -1.2);
    for (let k = 0; k < 4; k++) { b.cyl(0.5, 0.6, 2.4, '#f1e8d4', -15 + k * 10, 26.6, -2, 8); b.sphere(0.45, '#f1e8d4', -15 + k * 10, 28.2, -2); }
    b.box(26, 5, 3, '#efe5cf', 0, 27.5, -3); b.box(18, 2, 3.2, '#e4d8bc', 0, 30.6, -3);
    b.add(new THREE.BoxGeometry(40, 8, 30), '#6f7780', 0, 29, -26); // 屋根
    // 三美神の噴水 (丸い水盤と 3 人の像)
    b.cyl(5, 5.4, 0.9, '#d9cdb2', 0, 0.45, 32, 20); b.cyl(4.4, 4.4, 0.2, '#7fa8c8', 0, 0.95, 32, 20);
    b.cyl(1.4, 1.8, 2.6, '#e8dcc2', 0, 2.2, 32, 10);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const x = Math.cos(a) * 0.7, z = 32 + Math.sin(a) * 0.7; b.cyl(0.35, 0.45, 1.8, '#f2ead8', x, 4.4, z, 8); b.sphere(0.25, '#f2ead8', x, 5.5, z); }
    // 広場 (淡い石畳)
    b.box(80, 0.2, 50, '#e6dcc6', 0, 0.1, 20);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- フラミンゴの群れ (潟湖): 長い脚と首、何羽かは飛んでいる ----------
  flamingos() {
    const b = new Builder();
    b.box(80, 0.15, 44, '#8fb6c6', 0, 0.08, 0);
    b.box(80, 0.1, 10, '#c9b89a', 0, 0.05, 25); // 砂州
    const PINK = '#f29aaa', DEEP = '#e8607a';
    const bird = (x, y, z, ry, fly, sc) => {
      const at = (lx, ly, lz) => [x + (Math.cos(ry) * lx + Math.sin(ry) * lz) * sc, y + ly * sc, z + (-Math.sin(ry) * lx + Math.cos(ry) * lz) * sc];
      b.add(new THREE.SphereGeometry(0.38, 10, 8), PINK, ...at(0, fly ? 0 : 1.25, 0), 0, ry, 0, 0.8 * sc, 0.7 * sc, 1.35 * sc);
      if (fly) {
        // 飛んでいる: 首と脚を前後にのばし、翼を広げる (翼の先は黒)
        b.add(new THREE.CylinderGeometry(0.05, 0.06, 1.3, 6), PINK, ...at(0, 0.05, 0.95), Math.PI / 2, ry, 0, sc, sc, sc);
        b.sphere(0.12, PINK, ...at(0, 0.08, 1.65), sc, sc, sc, 6); b.add(new THREE.ConeGeometry(0.06, 0.25, 5), '#222', ...at(0, 0.03, 1.85), Math.PI / 2, ry, 0, sc, sc, sc);
        b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), DEEP, ...at(0, 0, -1.2), Math.PI / 2, ry, 0, sc, sc, sc);
        for (const s of [-1, 1]) { b.add(new THREE.BoxGeometry(1.5, 0.04, 0.55), DEEP, ...at(s * 0.85, 0.05, 0), 0, ry, s * 0.12, sc, sc, sc); b.add(new THREE.BoxGeometry(0.7, 0.04, 0.45), '#1a1a1a', ...at(s * 1.85, 0.08, -0.05), 0, ry, s * 0.18, sc, sc, sc); }
      } else {
        for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 5), DEEP, ...at(s * 0.09, 0.55, 0.02), 0, ry, 0, sc, sc, sc);
        // S 字の首
        b.add(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 6), PINK, ...at(0, 1.55, 0.38), -0.5, ry, 0, sc, sc, sc);
        b.add(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 6), PINK, ...at(0, 2.0, 0.42), 0.35, ry, 0, sc, sc, sc);
        b.sphere(0.11, PINK, ...at(0, 2.3, 0.32), sc, sc, sc, 6);
        b.add(new THREE.ConeGeometry(0.05, 0.22, 5), '#1a1a1a', ...at(0, 2.22, 0.46), 2.2, ry, 0, sc, sc, sc);
        b.add(new THREE.BoxGeometry(0.5, 0.18, 0.5), DEEP, ...at(0, 1.3, -0.25), 0, ry, 0, sc, sc, sc);
      }
    };
    let s = 7;
    const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let k = 0; k < 40; k++) bird((R() - 0.5) * 60, 0, (R() - 0.5) * 30, R() * 6.28, false, 1.2 + R() * 0.3);
    for (let k = 0; k < 6; k++) bird(-20 + k * 7 + R() * 3, 7 + R() * 4, -6 + R() * 6, 0.6, true, 1.3);
    return b.mesh();
  },

  // ---------- ニームの円形闘技場: 2 層のローマのアーケード (60 のアーチ)、楕円形 ----------
  arena() {
    const grp = new THREE.Group(), b = new Builder();
    const A = 133 / 2, B = 101 / 2, H = 21;
    const arc = lam(stoneTex(60, 2, '#d9c79c', { arch: true, pilaster: '#cfbb8c' }), '#ffffff', { side: THREE.DoubleSide });
    const g = new THREE.CylinderGeometry(1, 1, H, 60, 1, true);
    g.scale(A, 1, B); g.translate(0, H / 2, 0);
    const outer = new THREE.Mesh(g, arc); grp.add(outer);
    // 上の階の帯と、てっぺんの石の手すり (アティック)
    b.add(new THREE.CylinderGeometry(1, 1, 1.0, 60, 1, true), '#cdbb90', 0, 10.4, 0, 0, 0, 0, A + 0.5, 1, B + 0.5);
    b.add(new THREE.CylinderGeometry(1, 1, 2.6, 60, 1, true), '#d6c498', 0, H + 1.3, 0, 0, 0, 0, A, 1, B);
    // 内側の観客席 (段々)
    for (let k = 0; k < 8; k++) { const f = 1 - k * 0.07; b.add(new THREE.CylinderGeometry(1, 1, 2.6, 60, 1), '#c9b68c', 0, H - 2 - k * 2.4, 0, 0, 0, 0, (A - 3) * f, 1, (B - 3) * f); }
    b.add(new THREE.CylinderGeometry(1, 1, 0.3, 40, 1), '#d8c08a', 0, 1.2, 0, 0, 0, 0, 34, 1, 18); // 砂のアリーナ
    b.box(150, 0.2, 120, '#e2d6bb', 0, 0.1, 0);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ポン・デュ・ガール: 3 層 (6 / 11 / 35 アーチ)、高さ 49m、長さ 275m、金色の石灰岩、ガルドン川 ----------
  // 各層は「アーチの穴があいた 1 枚の厚い石の壁」(柱ではない)。下の層ほど厚い
  pontdugard() {
    const grp = new THREE.Group(), b = new Builder();
    // 金色の石灰岩 (切石の目地)。押し出し形の UV は m 単位なので 8m で 1 枚
    const stoneM = () => { const t = vTex(128, 128, (g, W, H) => {
      g.fillStyle = '#d6bb80'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < W; x += 32) { const v = Math.random() * 34 - 17; g.fillStyle = `rgb(${216 + v},${188 + v},${128 + v * 0.8})`; g.fillRect(x + 1, y + 1, 30, 14); }
      for (let k = 0; k < 5; k++) { const x = Math.random() * W; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(90,70,40,0)'); gr.addColorStop(1, 'rgba(90,70,40,0.2)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + Math.random() * 8, H); }
    }, 1, 1); t.repeat.set(1 / 8, 1 / 8); return lam(t); };
    const M = stoneM();
    // 層: 長さ L・高さ H・厚さ D、n 個のアーチ (幅 span、アーチの頂上の高さ top)
    const tier = (y0, L, H, D, n, span, top) => {
      const pier = (L - n * span) / (n + 1), r = span / 2, spring = top - r;
      const sh = new THREE.Shape();
      sh.moveTo(-L / 2, 0); sh.lineTo(-L / 2, H); sh.lineTo(L / 2, H); sh.lineTo(L / 2, 0);
      // 下の辺を右から左へ、アーチの形にくりぬきながらたどる
      for (let k = n - 1; k >= 0; k--) {
        const x1 = -L / 2 + pier + k * (span + pier), x2 = x1 + span;
        sh.lineTo(x2, 0); sh.lineTo(x2, spring);
        sh.absarc(x1 + r, spring, r, 0, Math.PI, false);
        sh.lineTo(x1, 0);
      }
      sh.lineTo(-L / 2, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 10 });
      g.translate(0, y0, -D / 2);
      const m = new THREE.Mesh(g, M); grp.add(m);
      // 層の上のでっぱった石の帯
      b.box(L + 0.6, 0.6, D + 0.6, '#cfb47a', 0, y0 + H - 0.3, 0);
    };
    tier(0, 142, 22, 6.3, 6, 17, 19.5);
    tier(22, 242, 20, 4.6, 11, 17, 17.5);
    tier(42, 275, 5.2, 3.1, 35, 4.6, 4.6);
    // いちばん上の水路 (ふたのある四角い通路)
    b.box(275, 1.8, 3.1, '#d2b77c', 0, 47.2 + 0.9, 0);
    b.box(275.6, 0.5, 3.5, '#c9ad72', 0, 49.2, 0);
    // ガルドン川と岩の岸
    b.box(80, 0.4, 70, '#3d7a90', 0, -0.2, 0);
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) b.box(14 + k * 4, 3 + k * 1.2, 70, ['#cfc6a6', '#c6bb98', '#d8cfb2', '#bfb391'][k], sx * (44 + k * 12), (3 + k * 1.2) / 2 - 0.6, (k % 2) * 3);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- レ・ボー＝ド＝プロヴァンス: 白い石灰岩の岩山の上の城塞跡と村 ----------
  lesbaux() {
    const grp = new THREE.Group(), b = new Builder();
    const ROCK = '#e7e0cc';
    // 岩山 (でこぼこの白い石灰岩)
    const g = new THREE.BoxGeometry(220, 40, 60, 22, 4, 6);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = Math.sin(x * 0.11) * 3 + Math.sin(z * 0.3 + x * 0.05) * 2; P.setXYZ(i, x, y + (y > 0 ? n : 0), z + (Math.abs(z) > 25 ? Math.sin(x * 0.2 + y) * 3 : 0)); }
    g.computeVertexNormals();
    const rock = new THREE.Mesh(g, lam(stoneTex(10, 2, ROCK, { bh: 22, bw: 40 })));
    rock.position.set(0, 20, -20); grp.add(rock);
    // 城塞の天守跡 (崩れた壁)
    const ruin = lam(stoneTex(2, 3, '#d8cfb6', { bh: 10, bw: 18 }));
    tbox(grp, 16, 22, 12, 60, 40, -24, ruin, '#c8bea4');
    tbox(grp, 4, 14, 26, 70, 40, -24, ruin, '#c8bea4');
    tbox(grp, 30, 9, 3, 40, 40, -8, ruin, '#c8bea4');
    for (let k = 0; k < 5; k++) b.box(2, 3 + (k % 2) * 2, 3, '#d8cfb6', 54 + k * 3, 62 + (k % 2), -24);
    // 村 (黄土色の石の家と瓦屋根)
    for (let k = 0; k < 14; k++) {
      const x = -90 + k * 10 + (k % 3) * 2, z = -2 - (k % 2) * 9, w = 7 + (k % 3), h = 6 + (k % 2) * 2;
      b.box(w, h, 7, ['#e3d2ae', '#d9c49c', '#eadcbc'][k % 3], x, 40 + h / 2, z);
      gable(b, 7.4, w + 0.6, 2.2, '#bf7048', x, 40 + h, z, Math.PI / 2);
    }
    // 教会の鐘楼と風車
    tbox(grp, 5, 14, 5, -30, 40, -14, lam(stoneTex(1, 2, '#e3d4b0')), '#c8b694');
    b.cone(3.2, 4, '#bf7048', -30, 56, -14, 4, Math.PI / 4);
    b.box(3, 6, 0.4, '#c9bfa6', 85, 64, -26); // 崩れた壁の窓
    grp.add(b.mesh());
    return grp;
  },

  // ---------- サン・ベネゼ橋 (アヴィニョンの橋): ローヌ川の上に残る 4 つのアーチと礼拝堂 ----------
  pontavignon() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#d9caa4';
    b.box(170, 0.3, 50, '#5e8fa8', 0, 0.15, 0); // ローヌ川
    b.box(20, 6, 40, '#cdbf98', -98, 3, 0);      // 岸 (城壁の足もと)
    // 4 つのアーチ (ゆるい楕円形)、橋脚には水よけ (とがった石)
    const span = 33, h = 12, x0 = -88;
    for (let k = 0; k < 4; k++) {
      const x = x0 + k * span;
      const a = new THREE.Mesh(new THREE.TorusGeometry(span / 2 - 3, 2.2, 6, 20, Math.PI), lam(stoneTex(4, 1, S)));
      a.scale.set(1, 0.55, 2); a.position.set(x + span / 2, 4, 0); grp.add(a);
      b.box(span, 2.2, 4.6, S, x + span / 2, h - 0.6, 0);
      b.box(6, h - 1, 4.6, S, x + span, (h - 1) / 2, 0);
      b.add(new THREE.CylinderGeometry(0.01, 3.2, 6, 3), S, x + span, 3, 3.2, Math.PI / 2, 0, 0, 1, 1, 0.8);
      b.add(new THREE.CylinderGeometry(0.01, 3.2, 6, 3), S, x + span, 3, -3.2, -Math.PI / 2, 0, 0, 1, 1, 0.8);
    }
    b.box(6, h - 1, 4.6, S, x0, (h - 1) / 2, 0);
    // 礼拝堂 (2 つ目の橋脚の上、2 階建て、鐘のやぐら)
    const cx = x0 + span;
    tbox(grp, 6, 7, 8, cx, h, 0, lam(stoneTex(1, 1, '#d4c49c', { slit: true })), '#a8604a');
    gable(b, 6.4, 8.4, 2.4, '#b0664a', cx, h + 7, 0);
    b.box(1.6, 2.4, 0.6, '#d4c49c', cx + 2, h + 9.6, 3.6); b.box(0.5, 0.5, 0.3, '#333', cx + 2, h + 9.4, 3.9);
    // 途中で切れた端
    b.box(4, 2, 4.6, '#cbbb93', x0 + 4 * span + 1, h - 1, 0, 0, 0, 0.3);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- 教皇庁宮殿 (アヴィニョン): 巨大なゴシックの要塞、たくさんの塔 + ドン大聖堂と金の聖母像 ----------
  papes() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#d9c9a2';
    const wallT = (rx, ry) => lam(vTex(128, 256, (g, W, H) => {
      g.fillStyle = S; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 12) for (let x = (y / 12) % 2 ? -14 : 0; x < W; x += 28) { const v = Math.random() * 26 - 13; g.fillStyle = `rgb(${217 + v},${201 + v},${162 + v * 0.8})`; g.fillRect(x + 1, y + 1, 26, 10); }
      // 高いとがったアーチの「くぼみ」 (教皇庁の特徴)
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.moveTo(W * 0.15, H); g.lineTo(W * 0.15, H * 0.2); g.quadraticCurveTo(W / 2, -H * 0.05, W * 0.85, H * 0.2); g.lineTo(W * 0.85, H); g.fill();
      g.fillStyle = '#3a342e'; g.fillRect(W * 0.46, H * 0.35, W * 0.08, H * 0.08); g.fillRect(W * 0.46, H * 0.6, W * 0.08, H * 0.06);
    }, rx, ry));
    // 本体 (新宮殿と旧宮殿)
    tbox(grp, 105, 38, 50, 10, 0, -30, wallT(8, 1), '#a89870');
    tbox(grp, 60, 45, 45, -30, 0, -80, wallT(5, 1), '#a89870');
    crenels(b, 105, 1, 38, S, 10, -5.4, 0, 1.8);
    // 塔 (正面の 2 つの尖塔の小塔、角の大きな塔)
    for (const x of [-12, 12]) { tbox(grp, 6, 50, 6, x, 0, -3, wallT(1, 2), '#a89870'); b.cone(3.6, 12, S, x, 56, -3, 8); }
    b.box(10, 12, 1, '#2a2622', 0, 6, -4.4); // 正門
    for (const [x, z, h, w] of [[62, -10, 50, 14], [62, -50, 46, 14], [-58, -55, 52, 16], [-58, -105, 46, 16], [-5, -100, 60, 18]]) { tbox(grp, w, h, w, x, 0, z, wallT(2, 2), '#a89870'); crenels(b, w, 0.9, h, S, x, z + w / 2 - 0.45, 0, 1.6); crenels(b, w, 0.9, h, S, x, z - w / 2 + 0.45, 0, 1.6); }
    // ドン大聖堂 (左手前の丘の上) の鐘楼と金の聖母像
    const cx = -75, cz = -10;
    tbox(grp, 18, 18, 44, cx, 6, cz - 18, lam(stoneTex(4, 1, '#ddd0ae')), '#b06a4a');
    tbox(grp, 10, 26, 10, cx, 6, cz + 6, wallT(1, 2), '#a89870');
    b.cyl(3.2, 4, 6, S, cx, 6 + 29, cz + 6, 8);
    b.cyl(1.0, 1.4, 4, '#c9a227', cx, 6 + 34, cz + 6, 10); b.sphere(0.9, '#d8b03a', cx, 6 + 36.6, cz + 6); // 金の聖母像
    b.box(60, 6, 60, '#c9bfa3', cx, 3, cz - 10); // ロシェ・デ・ドン (岩の丘)
    // 広場
    b.box(150, 0.2, 30, '#e2d6b8', 0, 0.1, 18);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- モン・ヴァントゥー山頂: 白い石のがれ場、赤白の電波塔、観測所、山頂の看板 ----------
  ventoux() {
    const grp = new THREE.Group(), b = new Builder();
    // がれ場の丸い山頂
    const g = new THREE.SphereGeometry(48, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = 1 + (Math.sin(x * 0.4) * Math.cos(z * 0.37) * 0.04); P.setXYZ(i, x * n, y * 0.32, z * n); }
    g.computeVertexNormals();
    const scree = new THREE.Mesh(g, lam(vTex(128, 128, (gg, W) => { gg.fillStyle = '#ece8de'; gg.fillRect(0, 0, W, W); for (let k = 0; k < 900; k++) { const v = 200 + Math.random() * 55; gg.fillStyle = `rgb(${v},${v - 3},${v - 10})`; gg.fillRect(Math.random() * W, Math.random() * W, 2 + Math.random() * 4, 2 + Math.random() * 3); } }, 8, 4)));
    scree.position.set(0, -8, -20); grp.add(scree);
    // 観測所 (四角い建物) と、赤白しまの電波塔
    tbox(grp, 26, 9, 16, -4, 7, -24, lam(stoneTex(4, 1, '#e4dfd2', { bh: 10, bw: 20 })), '#d8d4ca');
    b.box(27, 1, 17, '#cfcac0', -4, 16.5, -24);
    tcyl(grp, 3.6, 4.4, 14, 6, 16, -24, lam(null, '#efefef'), '#ddd', 16);
    for (let k = 0; k < 8; k++) b.cyl(2.6 - k * 0.12, 2.7 - k * 0.12, 4, k % 2 ? '#d62828' : '#f6f6f6', 6, 32 + k * 4, -24, 16);
    b.cyl(1.6, 1.8, 2, '#f6f6f6', 6, 65, -24, 12);
    for (let k = 0; k < 3; k++) b.box(1.2, 3, 0.6, '#cccccc', 6 + Math.cos(k * 2.1) * 2.6, 54, -24 + Math.sin(k * 2.1) * 2.6, 0, k * 2.1, 0); // パラボラ・アンテナ
    b.cyl(0.25, 0.25, 12, '#999', 6, 72, -24, 6);
    // 山頂の看板 (茶色の板と標識)、石積みの壁
    b.box(4.2, 1.6, 0.25, '#6a4a32', 18, 9.6, 14); b.box(0.2, 2.6, 0.2, '#555', 16.4, 8.3, 14); b.box(0.2, 2.6, 0.2, '#555', 19.6, 8.3, 14);
    b.box(1.6, 0.5, 0.3, '#ffffff', 18, 10, 14.15);
    b.box(30, 1.2, 1.2, '#d8d2c4', -10, 7.6, 10);
    grp.add(b.mesh());
    return grp;
  },
};
