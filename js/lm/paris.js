// 名所 (パリ・イル＝ド＝フランス・北東部): 実物の写真に似せて作る。1 つの名所 = 1 つの関数 (THREE.Object3D を返す)。
// 原点は建物の足もと、+z が道路の方 (正面)。大きさは実物どおり (m)。
import * as THREE from '../../vendor/three.module.min.js';
import { Builder, canvasTex } from '../models.js';

// ---------- 共通の道具 ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map: map || null, color, ...extra });
const C = (color) => new THREE.MeshLambertMaterial({ color });
// テクスチャのくり返しを変えた複製 (絵は共有)
function rep(t, rx, ry) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; }
function add(grp, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); grp.add(m); return m;
}
// 箱 (y は足もと)。front: +z と -z の面、side: ±x の面
function boxF(grp, w, h, d, x, y, z, front, side = front, top = '#77736a', ry = 0) {
  const tm = C(top);
  return add(grp, new THREE.BoxGeometry(w, h, d), [side, side, tm, tm, front, front], x, y + h / 2, z, 0, ry, 0);
}
// 壁のテクスチャを、幅・高さ (m) に合わせてくり返して貼った箱
function wallBox(grp, tex, bayW, flH, w, h, d, x, y, z, top, ry = 0) {
  const f = M(rep(tex, Math.max(1, Math.round(w / bayW)), Math.max(1, Math.round(h / flH))));
  const s = M(rep(tex, Math.max(1, Math.round(d / bayW)), Math.max(1, Math.round(h / flH))));
  return boxF(grp, w, h, d, x, y, z, f, s, top, ry);
}
// 切妻屋根 (棟は z 方向)。押し出しの UV は m 単位
function prismGeo(w, h, len) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g;
}
// マンサード屋根の断面を押し出す
function mansardGeo(w, h, len) {
  const s = new THREE.Shape(); const i = w * 0.16;
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2 - i, h * 0.75); s.lineTo(w / 2 - i * 1.6, h); s.lineTo(-w / 2 + i * 1.6, h); s.lineTo(-w / 2 + i, h * 0.75); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g;
}
// 四角錐・八角錐の屋根
function pyramidGeo(r, h, seg = 4) { const g = new THREE.ConeGeometry(r, h, seg, 1); g.rotateY(Math.PI / seg); g.translate(0, h / 2, 0); return g; }
// 2 点を結ぶ角材
function beam(grp, a, b, w, d, mat) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, d), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  grp.add(m); return m;
}

// ---- テクスチャ (一度だけ作って使い回す) ----
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const noise = (g, W, H, n, base, amp, a = 0.5) => { for (let k = 0; k < n; k++) { const v = base + Math.random() * amp; g.fillStyle = `rgba(${v},${v - 4},${v - 12},${a})`; g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 8, 2 + Math.random() * 5); } };
// 石積み
const stoneTex = (col) => once('stone' + col, () => canvasTex(128, 128, (g, W, H) => {
  g.fillStyle = col; g.fillRect(0, 0, W, H); noise(g, W, H, 300, 180, 70, 0.25);
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 16) { g.fillRect(0, y, W, 1.5); for (let x = (y / 16) % 2 ? 0 : 32; x < W; x += 64) g.fillRect(x, y, 1.5, 16); }
}, true));
// スレートの屋根 (青灰色)
const slateTex = (col = '#4d5664') => once('slate' + col, () => canvasTex(128, 128, (g, W, H) => {
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? -6 : 0; x < W; x += 12) { const v = Math.random() * 24 - 12; g.fillStyle = `rgba(${128 + v},${128 + v},${140 + v},0.18)`; g.fillRect(x + 1, y + 1, 10, 6); }
}, true));
// 古典的な正面 (1 スパン × 1 階): 石の壁・窓・窓の上の飾り (三角 / 弓形)
function classicTex(key, o) {
  return once('classic' + key, () => canvasTex(128, 160, (g, W, H) => {
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H); noise(g, W, H, 160, 190, 60, 0.18);
    g.fillStyle = 'rgba(0,0,0,0.1)'; for (let y = 0; y < H; y += 14) g.fillRect(0, y, W, 1);
    if (o.pilaster) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(10, 0, 2, H); }
    if (o.brick) { g.fillStyle = o.brick; g.fillRect(14, 0, W - 28, H); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 6) g.fillRect(14, y, W - 28, 1); }
    const ww = W * (o.ww || 0.4), wh = H * (o.wh || 0.55), x0 = (W - ww) / 2, y0 = H * (o.wy || 0.25);
    g.fillStyle = o.frame || '#efe7d4'; g.fillRect(x0 - 6, y0 - 6, ww + 12, wh + 10);
    if (o.arch) { g.beginPath(); g.arc(W / 2, y0, ww / 2 + 6, Math.PI, 0); g.fill(); }
    const gl = g.createLinearGradient(0, y0, 0, y0 + wh); gl.addColorStop(0, '#6f8599'); gl.addColorStop(0.5, '#9db1c2'); gl.addColorStop(1, '#2e3b48');
    g.fillStyle = gl; g.fillRect(x0, y0, ww, wh); if (o.arch) { g.beginPath(); g.arc(W / 2, y0, ww / 2, Math.PI, 0); g.fill(); }
    g.fillStyle = '#f1ece2'; g.fillRect(W / 2 - 1.5, y0, 3, wh); for (let k = 1; k < 4; k++) g.fillRect(x0, y0 + (wh * k) / 4, ww, 2);
    if (o.pediment === 'tri') { g.fillStyle = o.frame || '#efe7d4'; g.beginPath(); g.moveTo(x0 - 10, y0 - 8); g.lineTo(W / 2, y0 - 24); g.lineTo(x0 + ww + 10, y0 - 8); g.fill(); }
    if (o.pediment === 'seg') { g.fillStyle = o.frame || '#efe7d4'; g.beginPath(); g.ellipse(W / 2, y0 - 8, ww / 2 + 10, 10, 0, Math.PI, 0); g.fill(); }
    if (o.rail) { g.fillStyle = '#1e1e1e'; g.fillRect(x0 - 6, y0 + wh - 18, ww + 12, 3); for (let x = x0 - 6; x < x0 + ww + 6; x += 5) g.fillRect(x, y0 + wh - 18, 1.5, 18); }
    if (o.balustrade) { g.fillStyle = o.frame || '#efe7d4'; g.fillRect(x0 - 8, y0 + wh, ww + 16, 4); for (let x = x0 - 6; x < x0 + ww + 6; x += 7) { g.beginPath(); g.ellipse(x + 3, y0 + wh + 10, 3, 6, 0, 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, H - 4, W, 4);
  }, true));
}
// ゴシックの壁 (とがった窓・控え壁)
function gothicWallTex(key, stone, opts = {}) {
  return once('goth' + key, () => canvasTex(128, 256, (g, W, H) => {
    g.fillStyle = stone; g.fillRect(0, 0, W, H); noise(g, W, H, 400, 170, 80, 0.22);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(8, 0, 3, H);
    const lw = W * 0.5, x0 = (W - lw) / 2, y0 = H * (opts.y0 || 0.2), lh = H * (opts.h || 0.62);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(x0 - 6, y0 + lh); g.lineTo(x0 - 6, y0); g.quadraticCurveTo(W / 2, y0 - lw * 0.95, x0 + lw + 6, y0); g.lineTo(x0 + lw + 6, y0 + lh); g.fill();
    // ステンドグラス (青と赤)
    const gl = g.createLinearGradient(0, y0 - lw * 0.5, 0, y0 + lh); gl.addColorStop(0, opts.open ? '#151515' : '#34406a'); gl.addColorStop(0.5, opts.open ? '#1c1c1c' : '#5a3a5c'); gl.addColorStop(1, opts.open ? '#101010' : '#2a3456');
    g.fillStyle = gl; g.beginPath(); g.moveTo(x0, y0 + lh); g.lineTo(x0, y0); g.quadraticCurveTo(W / 2, y0 - lw * 0.85, x0 + lw, y0); g.lineTo(x0 + lw, y0 + lh); g.fill();
    if (!opts.open) for (let k = 0; k < 40; k++) { g.fillStyle = ['rgba(200,40,40,0.45)', 'rgba(60,90,200,0.45)', 'rgba(220,190,60,0.35)'][k % 3]; g.fillRect(x0 + Math.random() * lw, y0 + Math.random() * lh, 4, 4); }
    g.strokeStyle = stone; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, y0 - lw * 0.3); g.lineTo(W / 2, y0 + lh); g.stroke();
    g.beginPath(); g.arc(W / 2, y0 - lw * 0.08, lw * 0.17, 0, 7); g.stroke();
    if (opts.louver) { g.fillStyle = '#4a4a48'; for (let y = y0; y < y0 + lh; y += 8) g.fillRect(x0 + 2, y, lw - 4, 3); }
    for (let k = 0; k < 6; k++) { const x = Math.random() * W, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(40,40,40,0)'); gr.addColorStop(1, 'rgba(40,40,40,0.2)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + Math.random() * 6, H); }
  }, true));
}
// バラ窓
function roseTex(stone) {
  return once('rose' + stone, () => canvasTex(256, 256, (g, W) => {
    const c = W / 2; g.fillStyle = stone; g.fillRect(0, 0, W, W);
    g.fillStyle = '#20284a'; g.beginPath(); g.arc(c, c, c * 0.92, 0, 7); g.fill();
    for (let k = 0; k < 400; k++) { const a = Math.random() * 7, r = Math.random() * c * 0.9; g.fillStyle = ['#b02030', '#2848b0', '#d8b030', '#3a7a40', '#6030a0'][k % 5]; g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 5, 5); }
    g.strokeStyle = stone; g.lineWidth = 5;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); g.stroke(); }
    for (const r of [0.2, 0.5, 0.9]) { g.beginPath(); g.arc(c, c, c * r, 0, 7); g.stroke(); }
    for (let k = 0; k < 16; k++) { const a = ((k + 0.5) / 16) * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.7, c + Math.sin(a) * c * 0.7, c * 0.12, 0, 7); g.stroke(); }
  }));
}
// 「王の回廊」などの彫像の列
function statuesTex(stone) {
  return once('stat' + stone, () => canvasTex(256, 64, (g, W, H) => {
    g.fillStyle = stone; g.fillRect(0, 0, W, H);
    for (let x = 4; x < W; x += 21) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(x, H - 4); g.lineTo(x, 14); g.quadraticCurveTo(x + 8, 2, x + 17, 14); g.lineTo(x + 17, H - 4); g.fill(); g.fillStyle = '#ece6d8'; g.fillRect(x + 5, 22, 7, 34); g.beginPath(); g.arc(x + 8.5, 18, 4, 0, 7); g.fill(); }
  }, true));
}
// ゴシックの入口 (とがったアーチ + 彫刻)
function portalTex(stone) {
  return once('portal' + stone, () => canvasTex(128, 192, (g, W, H) => {
    g.fillStyle = stone; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 5; k++) { const inset = k * 9; g.fillStyle = k % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(inset, H); g.lineTo(inset, H * 0.45); g.quadraticCurveTo(W / 2, -10 + inset * 1.4, W - inset, H * 0.45); g.lineTo(W - inset, H); g.fill(); }
    g.fillStyle = '#3a2e26'; g.fillRect(W * 0.32, H * 0.55, W * 0.36, H * 0.45);
    g.fillStyle = '#d8ceb8'; g.fillRect(W * 0.48, H * 0.55, W * 0.04, H * 0.45);
    for (let y = H * 0.32; y < H * 0.5; y += 9) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(W * 0.3, y, W * 0.4, 2); }
    for (const x of [6, W - 20]) for (let y = H * 0.5; y < H - 10; y += 26) { g.fillStyle = '#ece6d8'; g.fillRect(x, y, 12, 22); }
  }));
}

// ゴシックの大聖堂の部品
function gothicNave(grp, o) {
  // 身廊 (奥へ長い)、屋根、フライング・バットレス、後陣 (丸い奥)
  const wt = gothicWallTex(o.key, o.stone);
  wallBox(grp, wt, 9, o.navH, o.navW, o.navH, o.len, 0, 0, o.z0 - o.len / 2, o.roofCol);
  add(grp, prismGeo(o.navW + 1, o.navW * 0.62, o.len), M(rep(slateTex(o.roofCol), 0.25, 0.25), '#ffffff'), 0, o.navH, o.z0 - o.len / 2);
  // 側廊
  for (const sx of [-1, 1]) wallBox(grp, wt, 9, o.navH * 0.5, 8, o.navH * 0.5, o.len, sx * (o.navW / 2 + 4), 0, o.z0 - o.len / 2, '#6a6a68');
  // 後陣
  const apse = add(grp, new THREE.CylinderGeometry(o.navW / 2, o.navW / 2, o.navH, 12, 1, false, Math.PI / 2, Math.PI), M(rep(wt, 4, 1)), 0, o.navH / 2, o.z0 - o.len);
  apse.rotation.y = Math.PI;
  add(grp, new THREE.ConeGeometry(o.navW / 2 + 0.5, o.navW * 0.55, 12, 1, false, Math.PI / 2, Math.PI), M(null, o.roofCol), 0, o.navH + o.navW * 0.27, o.z0 - o.len).rotation.y = Math.PI;
  // 翼廊
  if (o.transept) {
    wallBox(grp, wt, 9, o.navH, o.transept, o.navH, o.navW, 0, 0, o.z0 - o.len * 0.62, o.roofCol);
    add(grp, prismGeo(o.navW + 1, o.navW * 0.62, o.transept), M(rep(slateTex(o.roofCol), 0.25, 0.25)), 0, o.navH, o.z0 - o.len * 0.62, 0, Math.PI / 2, 0);
    for (const sx of [-1, 1]) add(grp, new THREE.CircleGeometry(o.navW * 0.3, 24), M(roseTex(o.stone)), sx * (o.transept / 2 + 0.1), o.navH * 0.62, o.z0 - o.len * 0.62, 0, sx * Math.PI / 2, 0);
  }
  // フライング・バットレス
  const b = new Builder();
  const n = Math.floor(o.len / 10);
  for (let k = 1; k < n; k++) for (const sx of [-1, 1]) {
    const z = o.z0 - k * 10;
    b.box(2.2, o.navH * 0.75, 2.6, o.stone, sx * (o.navW / 2 + 9), o.navH * 0.375, z);
    b.add(new THREE.BoxGeometry(1.0, 1.0, o.navW * 0.32), o.stone, sx * (o.navW / 2 + 5), o.navH * 0.82, z, 0, Math.PI / 2, sx * -0.55);
    b.cone(1.1, 5, o.stone, sx * (o.navW / 2 + 9), o.navH * 0.75 + 2.5, z, 4);
  }
  grp.add(b.mesh());
}
// 西の正面 (2 つの塔の間の壁): 入口 3 つ・バラ窓・王の回廊
function gothicFront(grp, o) {
  const wt = gothicWallTex(o.key + 'f', o.stone, { y0: 0.25, h: 0.45 });
  wallBox(grp, wt, 10, o.h, o.w, o.h, 6, 0, 0, 0, '#6a6a68');
  const pt = M(portalTex(o.stone));
  const pw = o.portalW || 11;
  add(grp, new THREE.PlaneGeometry(pw, pw * 1.5), pt, 0, pw * 0.75, 3.05);
  if (o.side3 !== false) for (const sx of [-1, 1]) add(grp, new THREE.PlaneGeometry(pw * 0.8, pw * 1.2), pt, sx * (o.w / 2 + (o.towerW || 0) / 2 - 0.5) * (o.portalsOnTowers ? 1 : 0.65), pw * 0.6, 3.05 + (o.portalsOnTowers ? (o.towerD || 0) / 2 - 3 : 0));
  add(grp, new THREE.CircleGeometry(o.roseR, 32), M(roseTex(o.stone)), 0, o.roseY, 3.06);
  if (o.kingsY) add(grp, new THREE.PlaneGeometry(o.w + (o.towerW || 0) * 2, 5), M(rep(statuesTex(o.stone), (o.w + (o.towerW || 0) * 2) / 12, 1)), 0, o.kingsY, 3.08 + (o.towerD ? o.towerD / 2 - 3 : 0));
}

// ---------- 名所 ----------
export const LM_PARIS = {
  // エッフェル塔 (330m): 鉄の格子の 4 本の脚、1 階のアーチ、2 つの展望台、頂上とアンテナ
  eiffel() {
    const grp = new THREE.Group();
    const lt = canvasTex(64, 128, (g, W, H) => {
      g.clearRect(0, 0, W, H); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 0, W - 6, H);
      g.lineWidth = 3.5; for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(3, y); g.lineTo(W - 3, y + 32); g.moveTo(W - 3, y); g.lineTo(3, y + 32); g.stroke(); }
      g.lineWidth = 4; for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }, true);
    const IRON = '#6e553f';
    const lm = (rx, ry) => new THREE.MeshLambertMaterial({ map: rep(lt, rx, ry), color: IRON, alphaTest: 0.35, side: THREE.DoubleSide });
    // 格子の柱 (中が透けて見える)。中心線 a → b、太さ w0 → w1
    const tower = (a, b, w0, w1, ry) => {
      const len = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(w1 * 0.7071, w0 * 0.7071, len, 4, 1, true); g.rotateY(Math.PI / 4);
      const m = new THREE.Mesh(g, lm(2, Math.max(2, Math.round(len / 9))));
      m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      m.rotateY(ry); grp.add(m);
    };
    // 4 本の脚: 根元 (中心から 52m) から 2 階 (中心から 16m・115m) まで曲がりながら
    const pts = [[0, 52, 24], [30, 42, 20], [57, 33, 16], [86, 24, 13], [115, 16, 11]];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      for (let k = 0; k < pts.length - 1; k++) {
        const [y0, d0, w0] = pts[k], [y1, d1, w1] = pts[k + 1];
        tower(V(sx * d0, y0, sz * d0), V(sx * d1, y1, sz * d1), w0, w1, 0);
      }
    }
    // 1 階の展望台 (57m) と飾りのアーチ
    const solid = C(IRON);
    boxF(grp, 72, 7, 72, 0, 53, 0, M(rep(lt, 8, 1), IRON, { alphaTest: 0.35, side: THREE.DoubleSide }), M(rep(lt, 8, 1), IRON, { alphaTest: 0.35, side: THREE.DoubleSide }), '#5e4a38');
    add(grp, new THREE.BoxGeometry(70, 1.2, 70), solid, 0, 53, 0);
    for (const [ry, sx] of [[0, 0], [Math.PI / 2, 0]]) {
      for (const s of [-1, 1]) {
        const arc = new THREE.TorusGeometry(37, 1.6, 6, 32, Math.PI);
        const m = add(grp, arc, solid, ry ? s * 40 : 0, 10, ry ? 0 : s * 40, 0, ry, 0);
        m.scale.set(1, 1.15, 1); void sx;
      }
    }
    // 2 階 (115m)
    add(grp, new THREE.BoxGeometry(42, 6, 42), M(rep(lt, 5, 1), IRON, { alphaTest: 0.35, side: THREE.DoubleSide }), 0, 117, 0);
    add(grp, new THREE.BoxGeometry(40, 1, 40), solid, 0, 115, 0);
    // 上の塔 (115m → 276m): 4 本の柱がだんだん 1 本に
    const top = [[115, 15, 9], [160, 10, 7], [200, 6.5, 6], [240, 4, 5], [276, 3, 4.5]];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 0; k < top.length - 1; k++) {
      const [y0, d0, w0] = top[k], [y1, d1, w1] = top[k + 1];
      tower(V(sx * d0 * 0.7, y0, sz * d0 * 0.7), V(sx * d1 * 0.7, y1, sz * d1 * 0.7), w0, w1, 0);
    }
    // 頂上の展望台・灯台・アンテナ
    add(grp, new THREE.BoxGeometry(16.5, 5, 16.5), C('#7d6450'), 0, 279, 0);
    add(grp, new THREE.CylinderGeometry(4, 6, 10, 8), C('#7d6450'), 0, 287, 0);
    add(grp, new THREE.CylinderGeometry(2.2, 3, 8, 8), C('#d8d3c8'), 0, 296, 0);
    add(grp, new THREE.CylinderGeometry(0.8, 1.4, 30, 6), C('#c9c4b8'), 0, 315, 0);
    // 足もとの広場
    add(grp, new THREE.PlaneGeometry(160, 160), C('#cfc6ae'), 0, 0.05, 0, -Math.PI / 2);
    return grp;
  },

  // 凱旋門 (高さ 50m・幅 45m・奥行き 22m): 大きなアーチ、横のアーチ、浮き彫り、アティック (上の帯)
  arc() {
    const grp = new THREE.Group();
    const st = stoneTex('#ddd2b8');
    const W = 45, H = 50, D = 22, aw = 14.6, ah = 29.2;
    const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
    const hole = new THREE.Path(); hole.moveTo(-aw / 2, 0); hole.lineTo(-aw / 2, ah - aw / 2); hole.absarc(0, ah - aw / 2, aw / 2, Math.PI, 0, true); hole.lineTo(aw / 2, 0); hole.lineTo(-aw / 2, 0);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }); g.translate(0, 0, -D / 2);
    const sm = M(rep(st, 1 / 8, 1 / 8));
    add(grp, g, sm);
    // 横のアーチ (左右の面に暗いくぼみ)
    const side = new THREE.Shape(); const sw = 8.4, sh = 18.7;
    side.moveTo(-sw / 2, 0); side.lineTo(-sw / 2, sh - sw / 2); side.absarc(0, sh - sw / 2, sw / 2, Math.PI, 0, true); side.lineTo(sw / 2, 0); side.lineTo(-sw / 2, 0);
    for (const sx of [-1, 1]) add(grp, new THREE.ShapeGeometry(side), C('#3d3a34'), sx * (W / 2 + 0.05), 0, 0, 0, sx * Math.PI / 2, 0);
    // 柱の浮き彫り (前後に 2 つずつ) と、アーチの上の浮き彫り・アティックの盾の帯
    const relief = canvasTex(128, 160, (gg, w, h) => { gg.fillStyle = '#d6cab0'; gg.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) { gg.fillStyle = `rgba(80,70,55,${0.25 + Math.random() * 0.3})`; gg.beginPath(); gg.ellipse(20 + Math.random() * 90, 30 + Math.random() * 110, 6 + Math.random() * 10, 14 + Math.random() * 20, Math.random(), 0, 7); gg.fill(); } gg.strokeStyle = 'rgba(0,0,0,0.3)'; gg.lineWidth = 4; gg.strokeRect(3, 3, w - 6, h - 6); });
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) add(grp, new THREE.PlaneGeometry(9, 12), M(relief), sx * 15.2, 8, sz * (D / 2 + 0.06), 0, sz > 0 ? 0 : Math.PI, 0);
    const frieze = canvasTex(256, 32, (gg, w, h) => { gg.fillStyle = '#d6cab0'; gg.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { gg.fillStyle = `rgba(80,70,55,${0.2 + Math.random() * 0.35})`; gg.fillRect(x, 6 + Math.random() * 6, 4, 18); } });
    const shields = canvasTex(256, 32, (gg, w, h) => { gg.fillStyle = '#ddd2b8'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#c4b799'; for (let x = 10; x < w; x += 24) { gg.beginPath(); gg.arc(x, h / 2, 8, 0, 7); gg.fill(); } });
    for (const sz of [-1, 1]) {
      add(grp, new THREE.PlaneGeometry(W, 3), M(rep(frieze, 3, 1)), 0, 37, sz * (D / 2 + 0.06), 0, sz > 0 ? 0 : Math.PI, 0);
      add(grp, new THREE.PlaneGeometry(W, 3.2), M(rep(shields, 2, 1)), 0, 45, sz * (D / 2 + 0.06), 0, sz > 0 ? 0 : Math.PI, 0);
    }
    const b = new Builder();
    b.box(W + 1.6, 1.4, D + 1.6, '#d2c6aa', 0, 40.5, 0); b.box(W + 0.8, 0.8, D + 0.8, '#d2c6aa', 0, H - 0.4, 0); // 軒の張り出し
    b.box(W + 2, 1.2, D + 2, '#cfc3a6', 0, 0.6, 0); // 台座
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(1.2, 26, 1.2, '#d8ccb0', sx * (aw / 2 + 0.6), 13, sz * (D / 2 + 0.4)); // アーチの縁
    grp.add(b.mesh());
    // 無名戦士の墓の炎
    add(grp, new THREE.CylinderGeometry(1.2, 1.2, 0.3, 12), C('#5a5a58'), 0, 0.15, 0);
    add(grp, new THREE.ConeGeometry(0.4, 1.2, 6), new THREE.MeshBasicMaterial({ color: '#ff9a2a' }), 0, 0.9, 0);
    return grp;
  },

  // ルーヴル美術館: ガラスのピラミッドと、ナポレオンの中庭を囲む 3 つの翼 (マンサード屋根の館)
  louvre() {
    const grp = new THREE.Group();
    const fac = classicTex('louvre', { wall: '#e6dcc4', pilaster: true, arch: false, pediment: 'tri', ww: 0.36, wh: 0.5 });
    const roofM = M(rep(slateTex('#4f5966'), 0.25, 0.25));
    const wing = (w, d, x, z, ry) => {
      const m = wallBox(grp, fac, 7, 7.5, w, 22, d, x, 0, z, '#5f6974', ry);
      void m;
      add(grp, mansardGeo(d + 1, 9, w), roofM, x, 22, z, 0, ry + Math.PI / 2, 0);
    };
    const pav = (x, z, h = 32) => {
      wallBox(grp, fac, 7, 7.5, 26, h, 26, x, 0, z, '#5f6974');
      const r = add(grp, pyramidGeo(19, 14, 4), roofM, x, h, z); r.scale.set(1, 1, 1);
      add(grp, new THREE.BoxGeometry(6, 3, 6), C('#5f6974'), x, h + 15, z);
    };
    // 奥 (シュリー翼) と左右 (リシュリュー翼・ドゥノン翼)
    wing(150, 22, 0, -100, 0); pav(0, -100, 36);
    wing(180, 22, -86, -10, Math.PI / 2); wing(180, 22, 86, -10, Math.PI / 2);
    pav(-86, -100); pav(86, -100); pav(-86, 40, 30); pav(86, 40, 30);
    // 中庭の石畳と噴水
    add(grp, new THREE.PlaneGeometry(150, 170), C('#d4cbb5'), 0, 0.05, -15, -Math.PI / 2);
    for (const [x, z] of [[-35, 0], [35, 0], [0, 40]]) add(grp, new THREE.BoxGeometry(28, 0.6, 18), C('#4d7f9a'), x, 0.3, z);
    // ガラスのピラミッド (高さ 21.6m・底 35m): 菱形の格子
    const glass = canvasTex(256, 256, (g, W, H) => {
      const gl = g.createLinearGradient(0, 0, W, H); gl.addColorStop(0, '#9fc0d4'); gl.addColorStop(0.5, '#d8e6ee'); gl.addColorStop(1, '#7f9fb4');
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#5a6670'; g.lineWidth = 2;
      for (let k = -W; k < W * 2; k += 14) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + W, H); g.stroke(); g.beginPath(); g.moveTo(k, H); g.lineTo(k + W, 0); g.stroke(); }
    });
    add(grp, pyramidGeo(35 * 0.7071, 21.6, 4), M(glass, '#ffffff', { transparent: true, opacity: 0.88 }), 0, 0, 0);
    for (const [x, z] of [[-26, 2], [26, 2], [0, -26]]) add(grp, pyramidGeo(5.5, 5, 4), M(glass, '#ffffff', { transparent: true, opacity: 0.88 }), x, 0, z);
    return grp;
  },

  // ノートルダム大聖堂 (パリ): 2 つの四角い塔 (69m)、入口 3 つ、王の回廊、バラ窓、尖塔 (96m)、フライング・バットレス
  notredame() {
    const grp = new THREE.Group();
    const S = '#d8cdb4';
    const tw = 15, td = 15, th = 69, fw = 13;
    gothicFront(grp, { key: 'nd', stone: S, w: fw, h: 45, roseR: 4.8, roseY: 29, kingsY: 19.5, towerW: tw, towerD: td, portalsOnTowers: true, portalW: 10 });
    const tt = gothicWallTex('ndt', S, { open: true, louver: true, y0: 0.18, h: 0.7 });
    for (const sx of [-1, 1]) {
      wallBox(grp, gothicWallTex('ndb', S, { y0: 0.3, h: 0.4 }), 7.5, 22, tw, 46, td, sx * (fw / 2 + tw / 2), 0, -td / 2 + 3, '#6a6a68');
      wallBox(grp, tt, 5, th - 46, tw, th - 46, td, sx * (fw / 2 + tw / 2), 46, -td / 2 + 3, '#6a6a68');
      const b = new Builder();
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.8, 2.2, 0.8, S, sx * (fw / 2 + tw / 2) + dx * (tw / 2 - 0.5), th + 1.1, -td / 2 + 3 + dz * (td / 2 - 0.5));
      for (let k = -6; k <= 6; k++) b.box(0.4, 1.2, 0.4, S, sx * (fw / 2 + tw / 2) + k * 1.1, th + 0.6, 3 + 0.0);
      grp.add(b.mesh());
    }
    // 塔をつなぐ上の回廊 (キマイラの回廊)
    const b = new Builder();
    for (let k = -18; k <= 18; k++) b.box(0.4, 3.5, 0.4, S, k * 1.15, 47.5, 3.2);
    b.box(fw + tw * 2, 0.8, 2, S, 0, 45.5, 2.6); b.box(fw + tw * 2, 0.6, 2, S, 0, 49.4, 2.6);
    grp.add(b.mesh());
    gothicNave(grp, { key: 'nd', stone: S, navW: 14, navH: 33, len: 110, z0: -td + 3, roofCol: '#55606c', transept: 48 });
    // 尖塔 (鉛の灰色、八角形、96m)
    const sp = new Builder();
    sp.cyl(2.6, 3.6, 12, '#7a7f86', 0, 39, -70, 8); sp.cone(3.2, 50, '#6e737a', 0, 70, -70, 8);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; sp.cone(0.5, 9, '#6e737a', Math.cos(a) * 3.8, 48, -70 + Math.sin(a) * 3.8, 4); }
    sp.box(0.3, 4, 0.3, '#d4af37', 0, 97, -70);
    grp.add(sp.mesh());
    // セーヌ川の岸の木
    return grp;
  },

  // サクレ・クール寺院: 白いトラバーチン、卵形の大ドーム、4 つの小ドーム、鐘楼、3 つのアーチの玄関と騎馬像、丘と階段
  sacrecoeur() {
    const grp = new THREE.Group();
    const W = '#f4f1ea', W2 = '#e9e4d8';
    const wt = classicTex('sc', { wall: W, arch: true, ww: 0.3, wh: 0.5, frame: '#e2ddd0' });
    // 丘と階段
    add(grp, new THREE.CylinderGeometry(62, 90, 20, 24), C('#6f9a50'), 0, 10, -40);
    const b = new Builder();
    for (let k = 0; k < 10; k++) b.box(34 - k * 1.2, 2, 3, '#dad5c8', 0, 1 + k * 2, 48 - k * 2.6);
    grp.add(b.mesh());
    const base = 20;
    // 本体 (ギリシャ十字) と玄関
    wallBox(grp, wt, 6, 8, 46, 26, 70, 0, base, -40, '#e4dfd3');
    wallBox(grp, wt, 6, 8, 70, 22, 30, 0, base, -40, '#e4dfd3');
    wallBox(grp, wt, 6, 8, 34, 20, 12, 0, base, -2, '#e4dfd3');
    const p = new Builder();
    for (let k = -1; k <= 1; k++) { p.box(9, 13, 1.2, '#3a3936', k * 10.5, base + 6.5, 4.2); p.add(new THREE.CylinderGeometry(4.5, 4.5, 1.2, 16, 1, false, 0, Math.PI), '#3a3936', k * 10.5, base + 13, 4.2, Math.PI / 2, 0, Math.PI / 2); }
    p.box(36, 2, 3, W2, 0, base + 20.5, 4); p.add(new THREE.ConeGeometry(14, 6, 3), W, 0, base + 24, 3.5, 0, 0, 0, 1, 1, 0.2);
    // 玄関の上の騎馬像 (青銅・緑青)
    for (const sx of [-1, 1]) { p.box(4, 2.4, 1.5, '#4f7a66', sx * 13, base + 23, 4); p.box(1, 2.2, 1, '#4f7a66', sx * 13 - 0.5, base + 25, 4); p.sphere(0.5, '#4f7a66', sx * 13 - 0.5, base + 26.6, 4); }
    grp.add(p.mesh());
    // 大ドーム (卵形) とドラム、明かり取り
    const dr = 15;
    add(grp, new THREE.CylinderGeometry(dr, dr, 18, 24), M(rep(wt, 10, 2)), 0, base + 26 + 9, -40);
    const prof = []; for (let k = 0; k <= 16; k++) { const t = k / 16; prof.push(new THREE.Vector2(dr * Math.sin(Math.acos(t)) * (1 - t * 0.1), t * 30)); }
    prof.push(new THREE.Vector2(0, 30.5));
    const dome = new THREE.LatheGeometry(prof, 28);
    add(grp, dome, C(W), 0, base + 44, -40);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; const r = add(grp, new THREE.TorusGeometry(dr * 0.99, 0.25, 4, 24, Math.PI / 2), C(W2), 0, base + 44, -40, 0, a, 0); r.rotation.order = 'YXZ'; r.rotation.set(0, a, Math.PI / 2); }
    add(grp, new THREE.CylinderGeometry(2.2, 2.6, 8, 12), C(W), 0, base + 76, -40);
    add(grp, new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), C(W), 0, base + 80, -40);
    add(grp, new THREE.CylinderGeometry(0.3, 0.6, 5, 6), C(W2), 0, base + 84, -40);
    // 4 つの小ドーム
    for (const [x, z] of [[-17, -22], [17, -22], [-17, -58], [17, -58]]) {
      add(grp, new THREE.CylinderGeometry(5, 5, 8, 16), M(rep(wt, 4, 1)), x, base + 30, z);
      add(grp, new THREE.LatheGeometry(prof.map((v) => v.clone().multiplyScalar(0.34)), 16), C(W), x, base + 34, z);
      add(grp, new THREE.CylinderGeometry(0.6, 0.9, 3, 8), C(W), x, base + 45, z);
    }
    // 鐘楼 (後ろ、91m)
    wallBox(grp, wt, 5, 8, 11, 48, 11, 0, base, -82, '#e4dfd3');
    add(grp, new THREE.CylinderGeometry(4.5, 4.5, 6, 12), C(W), 0, base + 51, -82);
    add(grp, new THREE.LatheGeometry(prof.map((v) => v.clone().multiplyScalar(0.3)), 16), C(W), 0, base + 54, -82);
    return grp;
  },

  // シャンティイ城: 堀に囲まれたルネサンスの城 (丸い塔とスレートの屋根) と、大厩舎
  chantilly() {
    const grp = new THREE.Group();
    const S = '#ece4cf';
    const fac = classicTex('chant', { wall: S, pilaster: true, pediment: 'tri', ww: 0.34, wh: 0.5 });
    const roofM = M(rep(slateTex('#4b5562'), 0.25, 0.25));
    // 堀 (水)
    add(grp, new THREE.PlaneGeometry(190, 150), C('#4f7f99'), 0, 0.3, -30, -Math.PI / 2);
    // 大きな城 (三角形の中庭を囲む): 3 つの翼 + 丸い塔
    const wing = (w, d, x, z, ry, h = 16) => { wallBox(grp, fac, 6, 6, w, h, d, x, 0, z, '#5f6974', ry); add(grp, prismGeo(d + 1, d * 0.75, w), roofM, x, h, z, 0, ry + Math.PI / 2, 0); };
    wing(80, 16, 0, -70, 0, 18); wing(70, 16, -38, -38, Math.PI / 2.6); wing(70, 16, 38, -38, -Math.PI / 2.6);
    const tower = (x, z, r, h) => { add(grp, new THREE.CylinderGeometry(r, r, h, 16), M(rep(fac, 4, 3)), x, h / 2, z); add(grp, new THREE.ConeGeometry(r * 1.1, r * 1.6, 16), roofM, x, h + r * 0.8, z); add(grp, new THREE.CylinderGeometry(0.4, 0.6, 3, 6), C('#5f6974'), x, h + r * 1.7, z); };
    tower(-45, -75, 7, 22); tower(45, -75, 7, 22); tower(-60, -10, 6, 20); tower(60, -10, 6, 20); tower(0, -82, 6, 26);
    // 礼拝堂の尖塔
    const b = new Builder();
    b.cone(2.5, 18, '#4b5562', -20, 34, -70, 8);
    for (let k = 0; k < 14; k++) b.box(1.2, 4, 1.4, '#d8cdb5', -36 + k * 5.5, 20, -70 + 0); // 煙突・屋根窓
    // 前のテラスと騎馬像 (オマール公)
    b.box(60, 3, 20, '#d9d0bb', 0, 1.5, 10); b.box(4, 4, 2, '#d2c8b2', 0, 5, 10); b.box(3.4, 1.6, 1.2, '#4a5a50', 0, 7.8, 10); b.box(0.9, 1.8, 0.9, '#4a5a50', 0.3, 9.3, 10); b.sphere(0.4, '#4a5a50', 0.3, 10.5, 10);
    grp.add(b.mesh());
    // 大厩舎 (右に長く、まん中にドームの館)
    wallBox(grp, classicTex('ecur', { wall: '#e6dcc4', arch: true, ww: 0.42, wh: 0.55 }), 7, 9, 180, 16, 16, 130, 0, -20, '#5f6974', Math.PI / 2);
    add(grp, prismGeo(17, 10, 180), roofM, 130, 16, -20);
    wallBox(grp, fac, 6, 8, 30, 26, 22, 130, 0, -20, '#5f6974');
    add(grp, new THREE.SphereGeometry(12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), roofM, 130, 26, -20);
    add(grp, new THREE.CylinderGeometry(1.5, 2, 6, 8), C('#e6dcc4'), 130, 39, -20);
    return grp;
  },

  // コンピエーニュ城: 横に長い新古典様式の宮殿 (平らな屋根と欄干、柱の玄関)
  compiegne() {
    const grp = new THREE.Group();
    const S = '#e9e0cc';
    const fac = classicTex('comp', { wall: S, pilaster: true, pediment: 'seg', ww: 0.38, wh: 0.55, frame: '#f1ead9' });
    wallBox(grp, fac, 5.5, 7, 190, 20, 24, 0, 0, -12, '#c9c0ab');
    for (const sx of [-1, 1]) wallBox(grp, fac, 5.5, 7, 24, 20, 70, sx * 83, 0, 23, '#c9c0ab');
    const b = new Builder();
    // 屋根の欄干と壺
    for (let x = -95; x <= 95; x += 1.2) b.box(0.4, 1.2, 0.4, '#e2d8c2', x, 20.6, 0.2);
    b.box(190, 0.4, 1.2, '#e2d8c2', 0, 21.3, 0.2);
    for (let x = -90; x <= 90; x += 12) { b.cyl(0.4, 0.6, 1.4, '#e2d8c2', x, 22.2, 0.2, 8); b.sphere(0.5, '#e2d8c2', x, 23.2, 0.2); }
    // まん中の玄関 (柱 6 本と三角の破風)
    for (let k = 0; k < 6; k++) b.cyl(0.8, 0.9, 16, '#f1ead9', -10 + k * 4, 8, 2.5, 12);
    b.box(26, 2.2, 4, '#e8dfca', 0, 17, 2.4); b.add(new THREE.ConeGeometry(14, 5, 3), '#e8dfca', 0, 20.5, 2.4, 0, 0, 0, 1, 1, 0.15);
    b.box(40, 0.4, 30, '#cfc6b0', 0, 0.2, 18); // 前庭
    grp.add(b.mesh());
    // 低いスレートの屋根 (欄干のうしろ)
    add(grp, prismGeo(22, 4, 186), M(rep(slateTex('#5a636e'), 0.25, 0.25)), 0, 20, -12, 0, Math.PI / 2, 0);
    return grp;
  },

  // ソワソン大聖堂: 南側に 1 つだけの塔 (66m、北の塔はない)、バラ窓、入口 3 つ、丸い南の翼廊
  soissons() {
    const grp = new THREE.Group();
    const S = '#d6ccb4';
    gothicFront(grp, { key: 'soi', stone: S, w: 24, h: 34, roseR: 5, roseY: 22, portalW: 9 });
    // 南 (右) の塔だけ
    wallBox(grp, gothicWallTex('soit', S, { open: true, louver: true, y0: 0.2, h: 0.65 }), 6, 22, 14, 66, 14, 19, 0, -4, '#6a6a68');
    const b = new Builder();
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cone(0.9, 4, S, 19 + dx * 6.5, 68, -4 + dz * 6.5, 4);
    for (let k = -5; k <= 5; k++) b.box(0.4, 1.2, 0.4, S, 19 + k * 1.2, 66.6, 3);
    // 北側: 塔のない低い壁と破風
    b.box(12, 30, 10, S, -18, 15, -2); b.cone(6, 8, S, -18, 34, 2.5, 3);
    grp.add(b.mesh());
    gothicNave(grp, { key: 'soi', stone: S, navW: 13, navH: 30, len: 100, z0: -5, roofCol: '#56606b', transept: 46 });
    // 丸い南の翼廊
    add(grp, new THREE.CylinderGeometry(10, 10, 28, 14), M(rep(gothicWallTex('soi', S), 5, 1)), 23, 14, -67);
    add(grp, new THREE.ConeGeometry(10.5, 8, 14), C('#56606b'), 23, 32, -67);
    return grp;
  },

  // サン＝ジェルマン＝アン＝レー城: レンガと石のルネサンス様式、五角形の中庭、平らな屋根と欄干・壺、大きな煙突、礼拝堂
  stgermain() {
    const grp = new THREE.Group();
    const fac = classicTex('sgl', { wall: '#e8dcc0', brick: '#b65a43', pilaster: true, arch: true, ww: 0.32, wh: 0.5, frame: '#efe4cc' });
    const H = 22;
    // 五角形の 5 つの翼
    const R = 45, n = 5;
    const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + Math.PI / 2; pts.push([Math.cos(a) * R, -Math.sin(a) * R - 45]); }
    const b = new Builder();
    for (let k = 0; k < n; k++) {
      const [x1, z1] = pts[k], [x2, z2] = pts[(k + 1) % n];
      const len = Math.hypot(x2 - x1, z2 - z1), ry = -Math.atan2(z2 - z1, x2 - x1);
      wallBox(grp, fac, 5.5, 7.3, len, H, 14, (x1 + x2) / 2, 0, (z1 + z2) / 2, '#cfc3a8', ry);
      // 欄干と壺
      for (let t = 0.04; t < 1; t += 0.035) b.box(0.45, 1.1, 0.45, '#efe4cc', x1 + (x2 - x1) * t, H + 0.55, z1 + (z2 - z1) * t);
      for (let t = 0.1; t < 1; t += 0.2) { b.cyl(0.4, 0.7, 1.4, '#efe4cc', x1 + (x2 - x1) * t, H + 1.8, z1 + (z2 - z1) * t, 8); }
      // 大きなレンガの煙突
      b.box(3, 6, 1.6, '#b65a43', x1 + (x2 - x1) * 0.5, H + 3, z1 + (z2 - z1) * 0.5);
    }
    // 角の四角い塔 (主塔) と鐘楼
    wallBox(grp, fac, 5.5, 7.3, 12, 34, 12, pts[1][0], 0, pts[1][1], '#cfc3a8');
    b.box(6, 6, 6, '#efe4cc', pts[1][0], 37, pts[1][1]); b.cone(4, 5, '#4f5a66', pts[1][0], 42.5, pts[1][1], 4, Math.PI / 4);
    // 礼拝堂 (サント・シャペル風、とがった窓)
    wallBox(grp, gothicWallTex('sgch', '#ddd0b5'), 6, 18, 12, 18, 26, pts[3][0] - 5, 0, pts[3][1] - 6, '#5a636e');
    add(grp, prismGeo(13, 8, 26), M(rep(slateTex(), 0.25, 0.25)), pts[3][0] - 5, 18, pts[3][1] - 6);
    // 空堀と前の庭
    b.box(130, 0.3, 40, '#b8b09a', 0, 0.1, 18);
    grp.add(b.mesh());
    return grp;
  },

  // ランス大聖堂: 尖塔のない 2 つの塔 (81m)、豪華な 3 つの入口と破風、バラ窓、王の回廊、天使の小尖塔のフライング・バットレス
  reims() {
    const grp = new THREE.Group();
    const S = '#d4c9ae';
    const fw = 16, tw = 14, td = 14;
    gothicFront(grp, { key: 'rei', stone: S, w: fw, h: 52, roseR: 6, roseY: 33, kingsY: 51, towerW: tw, towerD: td, portalsOnTowers: true, portalW: 12 });
    const ttLow = gothicWallTex('reib', S, { y0: 0.25, h: 0.5 }), ttUp = gothicWallTex('reiu', S, { open: true, y0: 0.12, h: 0.8 });
    const b = new Builder();
    for (const sx of [-1, 1]) {
      const x = sx * (fw / 2 + tw / 2);
      wallBox(grp, ttLow, 7, 26, tw, 52, td, x, 0, -td / 2 + 3, '#6a6a68');
      wallBox(grp, ttUp, 4.6, 29, tw - 1, 29, td - 1, x, 52, -td / 2 + 3, '#6a6a68');
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box(1.4, 29, 1.4, S, x + dx * (tw / 2 - 0.4), 52 + 14.5, -td / 2 + 3 + dz * (td / 2 - 0.4)); b.cone(1.2, 7, S, x + dx * (tw / 2 - 0.4), 84.5, -td / 2 + 3 + dz * (td / 2 - 0.4), 8); }
    }
    // 入口の上のとがった破風 (3 つ) と小尖塔
    for (const [x, w, h] of [[0, 13, 14], [-(fw / 2 + tw / 2), 10, 11], [fw / 2 + tw / 2, 10, 11]]) { b.add(new THREE.ConeGeometry(w / 2 + 1, h, 3), S, x, 20 + h / 2, 3.6, 0, 0, 0, 1, 1, 0.12); b.cone(0.8, 5, S, x, 20 + h + 2.5, 3.6, 4); }
    for (let k = -4; k <= 4; k++) b.cone(0.9, 6, S, k * 5, 21, 3.8, 4);
    grp.add(b.mesh());
    gothicNave(grp, { key: 'rei', stone: S, navW: 15, navH: 38, len: 130, z0: -td + 3, roofCol: '#4f5966', transept: 56 });
    // 屋根の上の天使 (金)
    add(grp, new THREE.ConeGeometry(1.2, 3, 6), C('#d4af37'), 0, 38 + 15 * 0.62 + 1.5, -120);
    return grp;
  },

  // メス大聖堂: 金色がかったジョモン石、とても高い身廊 (41m) と大きなステンドグラス、尖塔のあるミュットの塔 (88m)
  metz() {
    const grp = new THREE.Group();
    const S = '#d8b86a';
    const wt = gothicWallTex('metz', S, { y0: 0.08, h: 0.85 });
    // 高い身廊 (横向き: 正面が +z の長い側面)
    wallBox(grp, wt, 9, 41, 120, 41, 16, 0, 0, -8, '#55606a');
    add(grp, prismGeo(17, 11, 120), M(rep(slateTex('#57616b'), 0.25, 0.25)), 0, 41, -8, 0, Math.PI / 2, 0);
    for (const sz of [-1, 1]) wallBox(grp, gothicWallTex('metzs', S, { y0: 0.2, h: 0.6 }), 9, 18, 120, 18, 8, 0, 0, -8 + sz * 12, '#6a6a68');
    const b = new Builder();
    for (let k = -5; k <= 5; k++) for (const sz of [-1, 1]) { b.box(2, 30, 2.4, S, k * 11, 15, -8 + sz * 18); b.add(new THREE.BoxGeometry(1, 1, 8), S, k * 11, 34, -8 + sz * 13.5, sz * 0.6, 0, 0); b.cone(1, 5, S, k * 11, 32.5, -8 + sz * 18, 4); }
    // ミュットの塔 (尖塔、88m) と参事会の塔 (低い)
    wallBox(grp, gothicWallTex('metzt', S, { open: true, y0: 0.2, h: 0.65 }), 6, 18, 12, 60, 12, -20, 0, 4, '#6a6a68');
    b.cyl(4.5, 5.5, 10, S, -20, 65, 4, 8); b.cone(5.5, 22, S, -20, 81, 4, 8);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.cone(0.6, 5, S, -20 + Math.cos(a) * 5.5, 70, 4 + Math.sin(a) * 5.5, 4); }
    wallBox(grp, gothicWallTex('metzt2', S, { open: true }), 6, 14, 11, 46, 11, 30, 0, 4, '#6a6a68');
    b.box(11.4, 1.2, 11.4, S, 30, 46.6, 4);
    // 横の入口
    grp.add(b.mesh());
    add(grp, new THREE.PlaneGeometry(10, 15), M(portalTex(S)), 0, 7.5, 4.1);
    add(grp, new THREE.CircleGeometry(4, 24), M(roseTex(S)), 60.1, 30, -8, 0, Math.PI / 2, 0);
    return grp;
  },

  // ナンシーのスタニスラス広場: 市庁舎 (古典様式・欄干と壺)、金色の鉄柵と噴水、スタニスラス王の像
  stanislas() {
    const grp = new THREE.Group();
    const S = '#ece2c9';
    // 広場の石畳 (斜めの線)
    const pv = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8f8676'; g.lineWidth = 3; for (let k = -W; k < W * 2; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + W, H); g.stroke(); g.beginPath(); g.moveTo(k, H); g.lineTo(k + W, 0); g.stroke(); } });
    add(grp, new THREE.PlaneGeometry(106, 124), M(rep(pv, 4, 4)), 0, 0.05, -40, -Math.PI / 2);
    // 市庁舎
    const fac = classicTex('stan', { wall: S, pilaster: true, rail: true, pediment: 'seg', ww: 0.4, wh: 0.58, frame: '#f2ead8' });
    wallBox(grp, fac, 5, 6.2, 98, 19, 16, 0, 0, -105, '#cfc6b0');
    const b = new Builder();
    for (let x = -48; x <= 48; x += 1.1) b.box(0.4, 1.3, 0.4, S, x, 19.65, -97);
    b.box(98, 0.5, 1.4, S, 0, 20.5, -97);
    for (let x = -45; x <= 45; x += 9) { b.cyl(0.5, 0.8, 1.6, S, x, 21.6, -97, 8); b.cone(0.5, 1.2, S, x, 23, -97, 8); }
    b.add(new THREE.ConeGeometry(12, 5, 3), S, 0, 22.5, -97, 0, 0, 0, 1, 1, 0.12); b.sphere(1.5, '#d4af37', 0, 25, -97); // 破風と金の飾り
    // スタニスラス王の像
    b.box(4, 5, 4, '#e4dbc6', 0, 2.5, -40); b.box(1.6, 3.2, 1.2, '#4f5a50', 0, 6.6, -40); b.sphere(0.6, '#4f5a50', 0, 8.6, -40);
    grp.add(b.mesh());
    // 金色の鉄柵 (4 つの角) と噴水
    const gold = C('#d9ad3a'), iron = C('#1d1d1d');
    for (const [x, z, ry] of [[-50, -100, Math.PI / 4], [50, -100, -Math.PI / 4], [-50, 18, -Math.PI / 4], [50, 18, Math.PI / 4]]) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; grp.add(g);
      for (let k = -12; k <= 12; k++) add(g, new THREE.BoxGeometry(0.15, 8, 0.15), iron, k * 0.8, 4, 0);
      add(g, new THREE.BoxGeometry(21, 0.6, 0.3), gold, 0, 2, 0); add(g, new THREE.BoxGeometry(21, 0.6, 0.3), gold, 0, 7.5, 0);
      add(g, new THREE.TorusGeometry(6, 0.35, 6, 24, Math.PI), gold, 0, 8, 0);
      for (let k = 0; k < 9; k++) add(g, new THREE.SphereGeometry(0.6, 8, 6), gold, -8 + k * 2, 9 + Math.sin((k / 8) * Math.PI) * 3, 0);
      add(g, new THREE.ConeGeometry(1, 2.5, 6), gold, 0, 14.5, 0);
      add(g, new THREE.CylinderGeometry(4, 4.5, 1.2, 16), C('#cfc6b0'), 0, 0.6, 4);
      add(g, new THREE.CylinderGeometry(3.6, 3.6, 0.3, 16), C('#5a8aa8'), 0, 1.25, 4);
      add(g, new THREE.CylinderGeometry(0.6, 1, 4, 8), C('#d9cfb8'), 0, 3, 4);
    }
    // 両側の建物 (低い)
    for (const sx of [-1, 1]) wallBox(grp, fac, 5, 6.2, 16, 13, 60, sx * 62, 0, -40, '#cfc6b0');
    return grp;
  },

  // ストラスブール大聖堂: 赤い砂岩、竪琴の弦のような細い柱の正面、バラ窓、北側だけの透かし彫りの尖塔 (142m)
  strasbourg() {
    const grp = new THREE.Group();
    const S = '#c48a76';
    const harp = canvasTex(128, 256, (g, W, H) => {
      g.fillStyle = S; g.fillRect(0, 0, W, H); noise(g, W, H, 300, 150, 70, 0.2);
      g.fillStyle = 'rgba(40,20,15,0.45)'; for (let x = 4; x < W; x += 8) g.fillRect(x, 0, 3, H);
      g.fillStyle = 'rgba(255,220,200,0.25)'; for (let x = 7; x < W; x += 8) g.fillRect(x, 0, 1.5, H);
      for (let y = 40; y < H; y += 80) { g.fillStyle = 'rgba(40,20,15,0.4)'; for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 20, x + 16, y); g.lineTo(x + 16, y + 3); g.quadraticCurveTo(x + 8, y - 17, x, y + 3); g.fill(); } }
    }, true);
    const fw = 50, fh = 66;
    boxF(grp, fw, fh, 14, 0, 0, -7, M(rep(harp, 6, 3)), M(rep(harp, 2, 3)), '#6b4a3e');
    add(grp, new THREE.CircleGeometry(7, 32), M(roseTex(S)), 0, 38, 0.06);
    const pt = M(portalTex(S));
    add(grp, new THREE.PlaneGeometry(11, 17), pt, 0, 8.5, 0.07); for (const sx of [-1, 1]) add(grp, new THREE.PlaneGeometry(9, 13), pt, sx * 16, 6.5, 0.07);
    const b = new Builder();
    for (const [x, w, h] of [[0, 13, 12], [-16, 10, 9], [16, 10, 9]]) b.add(new THREE.ConeGeometry(w / 2, h, 3), S, x, 17 + h / 2, 0.6, 0, 0, 0, 1, 1, 0.1);
    // 北の塔: 八角形の塔 + 透かし彫りの尖塔
    const nx = -fw / 4 - 1;
    add(grp, new THREE.CylinderGeometry(6.5, 7.2, 34, 8, 1, true), M(rep(harp, 8, 2), '#ffffff', { side: THREE.DoubleSide }), nx, fh + 17, -7);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; b.cyl(1.3, 1.5, 34, S, nx + Math.cos(a) * 7.6, fh + 17, -7 + Math.sin(a) * 7.6, 8); }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 6.5, 42, 8, 1, true), new THREE.MeshLambertMaterial({ map: rep(harp, 8, 4), color: '#ffffff', side: THREE.DoubleSide }));
    spire.position.set(nx, fh + 34 + 21, -7); grp.add(spire);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (let j = 0; j < 4; j++) b.cone(0.6, 3, S, nx + Math.cos(a) * (6 - j * 1.4), fh + 37 + j * 9, -7 + Math.sin(a) * (6 - j * 1.4), 4); }
    b.box(0.3, 3, 0.3, '#5a3a30', nx, fh + 77.5, -7);
    // 南の塔は途中まで (平らな展望台)
    b.box(15, 6, 14, S, fw / 4 + 1, fh + 3, -7);
    grp.add(b.mesh());
    gothicNave(grp, { key: 'stra', stone: S, navW: 16, navH: 32, len: 100, z0: -14, roofCol: '#6b4a3e', transept: 46 });
    return grp;
  },

  // オー・クニグスブール城: 森の丘の上の赤い砂岩の城 (四角い主塔、大きな稜堡、色とりどりの瓦屋根)
  koenigsbourg() {
    const grp = new THREE.Group();
    // 森の丘 (木のでこぼこ)
    add(grp, new THREE.ConeGeometry(190, 70, 24, 4), C('#3f6a34'), 0, 35, 0);
    const trees = new Builder();
    for (let k = 0; k < 160; k++) { const a = Math.random() * 7, r = 75 + Math.random() * 110; const h = 70 * (1 - r / 190); trees.cone(5 + Math.random() * 3, 14, Math.random() < 0.5 ? '#2f5a2c' : '#3a6a34', Math.cos(a) * r, h + 10, Math.sin(a) * r, 6); }
    grp.add(trees.mesh());
    const R = '#b8644c', top = 70;
    const g = new THREE.Group(); g.position.y = top - 2; grp.add(g);
    const wt = canvasTex(128, 128, (c, W, H) => { c.fillStyle = R; c.fillRect(0, 0, W, H); noise(c, W, H, 200, 130, 60, 0.3); c.fillStyle = 'rgba(0,0,0,0.15)'; for (let y = 0; y < H; y += 12) c.fillRect(0, y, W, 1.5); c.fillStyle = '#2a2420'; for (let x = 20; x < W; x += 48) c.fillRect(x, 40, 10, 18); }, true);
    const tile = canvasTex(64, 64, (c, W, H) => { const cols = ['#a83a2a', '#3a6a3a', '#d8a83a', '#2a2a2a']; for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { c.fillStyle = cols[((x + y) / 8) % 4]; c.fillRect(x, y, 8, 8); } }, true);
    // 尾根にそって長い城壁と建物
    wallBox(g, wt, 8, 8, 110, 22, 28, 0, 0, 0, '#6a5a50');
    add(g, prismGeo(29, 16, 110), M(rep(tile, 6, 2)), 0, 22, 0, 0, Math.PI / 2, 0);
    wallBox(g, wt, 8, 8, 40, 30, 24, -20, 0, 18, '#6a5a50');
    add(g, prismGeo(25, 14, 40), M(rep(tile, 3, 2)), -20, 30, 18, 0, Math.PI / 2, 0);
    // 四角い主塔 (62m)
    wallBox(g, wt, 6, 8, 14, 50, 14, 10, 0, 0, '#6a5a50');
    add(g, pyramidGeo(11, 12, 4), M(rep(tile, 2, 2)), 10, 50, 0);
    // 西の大きな稜堡 (丸い)
    add(g, new THREE.CylinderGeometry(20, 22, 20, 20), M(rep(wt, 6, 2)), -65, 10, 0);
    add(g, new THREE.ConeGeometry(21, 8, 20), C('#7a3a2a'), -65, 24, 0);
    // 東の門の塔
    add(g, new THREE.CylinderGeometry(7, 7.5, 26, 14), M(rep(wt, 3, 3)), 60, 13, 6);
    add(g, new THREE.ConeGeometry(8, 12, 14), C('#7a3a2a'), 60, 32, 6);
    return grp;
  },

  // アルザスの木組みの家並み: 道に妻を向けた色とりどりの家、急な屋根、張り出し窓、花、コウノトリの巣
  alsace() {
    const grp = new THREE.Group();
    const cols = ['#f2d49a', '#e9a49a', '#cfe2c2', '#f6e6b4', '#d8c2e4', '#a9cfe0', '#f0c8a0', '#f4b4b4'];
    const timber = '#4e3220';
    let x = -42;
    for (let k = 0; k < 8; k++) {
      const w = 8.5 + (k % 3) * 1.5, h = 7 + (k % 2) * 3.5, d = 12, wall = cols[k];
      const front = canvasTex(128, 192, (g, W, H) => {
        g.fillStyle = wall; g.fillRect(0, 0, W, H);
        g.strokeStyle = timber; g.fillStyle = timber; g.lineWidth = 5;
        const fl = H / 3;
        for (let f = 0; f <= 3; f++) g.fillRect(0, H - f * fl - 3, W, 6);
        g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
        for (let f = 0; f < 3; f++) { const y0 = H - (f + 1) * fl; g.beginPath(); g.moveTo(6, y0 + fl); g.lineTo(W * 0.28, y0); g.moveTo(W - 6, y0 + fl); g.lineTo(W * 0.72, y0); g.stroke(); if (f > 0) { g.beginPath(); g.moveTo(W * 0.35, y0 + fl * 0.8); g.lineTo(W * 0.5, y0 + fl * 0.55); g.lineTo(W * 0.65, y0 + fl * 0.8); g.stroke(); } }
        for (let f = 0; f < 3; f++) { const y0 = H - (f + 1) * fl + fl * 0.28; for (const wx of [W * 0.18, W * 0.62]) { g.fillStyle = '#efe9dc'; g.fillRect(wx - 3, y0 - 3, W * 0.22, fl * 0.48); g.fillStyle = '#3b4b5c'; g.fillRect(wx, y0, W * 0.16, fl * 0.42); g.fillStyle = '#3f7a2a'; g.fillRect(wx - 4, y0 + fl * 0.42, W * 0.24, 5); for (let q = 0; q < 6; q++) { g.fillStyle = q % 2 ? '#e0283c' : '#ff6a7a'; g.beginPath(); g.arc(wx + q * 5, y0 + fl * 0.42, 3, 0, 7); g.fill(); } } }
        if (k % 3 === 0) { g.fillStyle = '#6b4a2e'; g.fillRect(W * 0.4, H - fl * 0.7, W * 0.2, fl * 0.7); }
      });
      const m = boxF(grp, w, h, d, x + w / 2, 0, 0, M(front), C(wall), '#7a3a26');
      void m;
      // 道に向いた妻壁 (三角) と急な屋根
      const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, w * 1.05); tri.lineTo(-w / 2, 0);
      add(grp, new THREE.ShapeGeometry(tri), C(wall), x + w / 2, h, d / 2 + 0.02);
      const tb = new Builder();
      tb.box(0.3, w * 1.05, 0.2, timber, x + w / 2, h + w * 0.52, d / 2 + 0.08); tb.box(w, 0.3, 0.2, timber, x + w / 2, h + w * 0.35, d / 2 + 0.08);
      tb.box(1.4, 1.2, 0.3, '#3b4b5c', x + w / 2, h + w * 0.5, d / 2 + 0.1);
      grp.add(tb.mesh());
      add(grp, prismGeo(w + 1, w * 1.05, d + 1.2), M(rep(canvasTex(32, 32, (g) => { g.fillStyle = '#a24a30'; g.fillRect(0, 0, 32, 32); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < 32; y += 4) g.fillRect(0, y, 32, 1); }, true), 0.5, 0.5)), x + w / 2, h, 0, 0, 0, 0);
      // 張り出し窓 (2 階)
      if (k % 2 === 1) { const o = new Builder(); o.box(3, 3.5, 1.4, wall, x + w / 2, h * 0.55, d / 2 + 0.7); o.box(2.4, 2.4, 0.1, '#3b4b5c', x + w / 2, h * 0.58, d / 2 + 1.45); o.cone(2.1, 1.2, '#7a3a26', x + w / 2, h * 0.55 + 2.35, d / 2 + 0.7, 4, Math.PI / 4); grp.add(o.mesh()); }
      if (k === 4) { const s = new Builder(); s.cyl(1.2, 1.0, 0.6, '#6b4a2e', x + w / 2, h + w * 1.05 + 0.3, 0, 10); s.sphere(0.35, '#ffffff', x + w / 2, h + w * 1.05 + 0.9, 0, 1, 0.8, 1.6); s.box(0.08, 0.6, 0.08, '#e05020', x + w / 2, h + w * 1.05 + 1.3, 0.5); grp.add(s.mesh()); }
      x += w + 0.3;
    }
    add(grp, new THREE.PlaneGeometry(100, 20), C('#9a958a'), 0, 0.04, 14, -Math.PI / 2);
    return grp;
  },

  // エペルネのシャンパーニュ大通りの邸宅: 白い石の館、マンサード屋根、鉄の門と庭
  champagnehouse() {
    const grp = new THREE.Group();
    const walls = ['#efe8d6', '#f3ecda', '#e9dcc4', '#eee3cd'];
    const roofM = M(rep(slateTex('#4c5663'), 0.25, 0.25));
    for (let k = 0; k < 4; k++) {
      const x = -96 + k * 64, w = 38 + (k % 2) * 6;
      const fac = classicTex('ch' + k, { wall: walls[k], pilaster: true, rail: k % 2 === 0, pediment: k % 2 ? 'tri' : 'seg', ww: 0.4, wh: 0.56 });
      wallBox(grp, fac, 5, 6, w, 14, 20, x, 0, -14, '#cfc6b0');
      add(grp, mansardGeo(21, 7, w), roofM, x, 14, -14, 0, Math.PI / 2, 0);
      const b = new Builder();
      // 屋根窓と煙突
      for (let q = -2; q <= 2; q++) { b.box(1.6, 2.2, 1.2, walls[k], x + q * (w / 5.5), 16.5, -3.5); b.box(1.0, 1.4, 0.1, '#3b4b5c', x + q * (w / 5.5), 16.4, -2.85); }
      b.box(1.4, 4, 1.4, '#c9876a', x - w / 3, 20, -14); b.box(1.4, 4, 1.4, '#c9876a', x + w / 3, 20, -14);
      // 中央の玄関と階段
      b.box(10, 1, 3, '#ddd5c2', x, 0.5, -2.5); b.box(6, 8, 0.6, '#3a3a3a', x, 4.5, -3.8);
      // 前庭と鉄の門 (金の先)
      b.box(w + 10, 0.2, 18, '#cfc6b0', x, 0.1, 6);
      for (let q = -(w + 10) / 2; q <= (w + 10) / 2; q += 0.7) { b.box(0.08, 2.6, 0.08, '#1d1d1d', x + q, 1.3, 15); b.cone(0.1, 0.3, '#d4af37', x + q, 2.75, 15, 4); }
      b.box(2, 3.4, 2, walls[k], x - 4, 1.7, 15); b.box(2, 3.4, 2, walls[k], x + 4, 1.7, 15);
      for (let q = 0; q < 6; q++) b.sphere(1.2, '#4f7f3a', x - w / 2 + 2 + q * (w / 5), 1.4, 10);
      grp.add(b.mesh());
    }
    return grp;
  },

  // ヴェルズネーの風車: ブドウ畑の丘の上の木造の風車 (4 枚の羽根)
  windmill() {
    const grp = new THREE.Group();
    const b = new Builder();
    // 石の台と、木の小屋 (風車の本体)
    b.cyl(3.4, 3.8, 2.4, '#b9ae98', 0, 1.2, 0, 14);
    b.box(5.2, 5.5, 6, '#8a6a4a', 0, 5.2, 0);
    for (let y = 2.6; y < 8; y += 0.45) b.box(5.3, 0.06, 6.1, '#6e5238', 0, y, 0);
    b.add(new THREE.ConeGeometry(4.6, 3, 4), '#5a4a3a', 0, 9.4, 0, 0, Math.PI / 4, 0, 1, 1, 1.1);
    b.box(1.2, 2.2, 0.1, '#3a2a1e', 0, 3.9, 3.05); // 戸
    b.box(1, 1, 0.1, '#2f3b47', 1.6, 6.3, 3.05);
    // 支えの柱と尾の棒
    b.box(0.4, 0.4, 9, '#6e5238', 0, 3, -6, -0.45, 0, 0);
    b.cyl(0.3, 0.3, 2.2, '#5a4a3a', 0, 6.8, 3.6, 8, Math.PI / 2, 0, 0);
    grp.add(b.mesh());
    // 4 枚の羽根 (格子)
    const sail = canvasTex(64, 256, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#efe6d2'; g.fillRect(8, 0, W - 16, H); g.strokeStyle = '#6e5238'; g.lineWidth = 3; for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(8, y); g.lineTo(W - 8, y); g.stroke(); } g.strokeRect(8, 0, W - 16, H); });
    const hub = new THREE.Group(); hub.position.set(0, 6.8, 4.7); hub.rotation.z = 0.35; grp.add(hub);
    for (let k = 0; k < 4; k++) {
      const arm = new THREE.Group(); arm.rotation.z = (k / 4) * Math.PI * 2; hub.add(arm);
      add(arm, new THREE.BoxGeometry(0.3, 9.5, 0.3), C('#5a4a3a'), 0, 4.75, 0);
      add(arm, new THREE.PlaneGeometry(1.8, 7.5), M(sail, '#ffffff', { side: THREE.DoubleSide, alphaTest: 0.3 }), 1.05, 5.5, 0.1);
    }
    // ブドウ畑の列
    const v = new Builder();
    for (let r = -6; r <= 6; r++) for (let c = -1; c <= 1; c++) if (Math.abs(r) > 1 || c !== 0) v.box(0.7, 1.1, 9, '#4f7f2f', r * 2.4, 0.55, c * 11 + 14);
    grp.add(v.mesh());
    return grp;
  },

  // グラン・バロンの頂上: 白い測地線ドームのレーダー、コンクリートの建物、山岳兵の記念碑、方位盤
  radar() {
    const grp = new THREE.Group();
    const b = new Builder();
    b.cyl(6.5, 7, 9, '#cfcfc8', 0, 4.5, -6, 16);
    b.box(16, 4, 10, '#bdbab2', 0, 2, -6);
    b.box(10, 0.6, 2, '#9a978f', 0, 9.3, -6);
    grp.add(b.mesh());
    const dome = add(grp, new THREE.IcosahedronGeometry(8.5, 2), new THREE.MeshLambertMaterial({ color: '#f6f6f2', flatShading: true }), 0, 13.5, -6);
    dome.scale.y = 0.95;
    // 山岳兵 (青い悪魔) の記念碑: 石の台と碑
    const m = new Builder();
    m.box(5, 1.2, 5, '#9a9488', 16, 0.6, 6); m.box(3.4, 5, 2.2, '#8a857a', 16, 3.7, 6); m.box(2.2, 1.4, 1.2, '#5a6a8a', 16, 6.9, 6);
    // 方位盤
    m.cyl(1.2, 1.4, 1.1, '#8a857a', -12, 0.55, 8, 12); m.cyl(1.1, 1.1, 0.1, '#c9b06a', -12, 1.15, 8, 16);
    grp.add(m.mesh());
    return grp;
  },
};
