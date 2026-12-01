// 名所 (ノルマンディー・ロワール・ブルターニュ・大西洋・ボルドー): 実物の写真に似せて作る。1 つの名所 = 1 つの関数 (THREE.Object3D を返す)。
// 原点は建物の足もと、+z が道路の方 (正面)。大きさは実物どおり (m)。
import * as THREE from '../../vendor/three.module.min.js';
import { Builder, canvasTex, vTex, gothicTex, latticeTex, drawBrickBay } from '../models.js';

// ---------- 共通の道具 ----------
const lam = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map, color, ...extra });
const SLATE = '#4c5562', SLATE2 = '#5a6370', TUF = '#ede6d3', CUPRUM = '#5f9a84';

// 切妻屋根 (棟は x 方向)。長さ L、幅 W、高さ H。底は y=0。UV は 2m ごと
function gableGeo(L, W, H, hip = 0) {
  const a = L / 2, b = W / 2, r = Math.max(0, a - hip); // hip: 寄棟で棟を短く
  const v = [];
  const tri = (p, q, s) => v.push(...p, ...q, ...s);
  const A = [-a, 0, b], B = [a, 0, b], C = [a, 0, -b], D = [-a, 0, -b], E = [-r, H, 0], F = [r, H, 0];
  tri(A, B, F); tri(A, F, E); // 前の斜面
  tri(C, D, E); tri(C, E, F); // 後ろの斜面
  tri(D, A, E); tri(B, C, F); // 端 (妻または寄棟)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 2 + p.getZ(i) * 0.0, (p.getY(i) + Math.abs(p.getZ(i))) / 2);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// スレートの屋根の絵
function slateTex() {
  return vTex(128, 128, (g, W, H) => {
    g.fillStyle = '#3e4652'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 6; x < W; x += 12) { const v = 70 + Math.random() * 30; g.fillStyle = `rgb(${v},${v + 8},${v + 20})`; g.fillRect(x, y, 11, 7); }
  }, 1, 1);
}
function tileTex() {
  return vTex(128, 128, (g, W, H) => {
    g.fillStyle = '#a5543a'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 12) for (let y = 0; y < H; y += 24) { const v = Math.random() * 30; g.fillStyle = `rgb(${190 + v},${95 + v * 0.5},${60})`; g.fillRect(x + 1, y, 10, 22); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 22, 12, 2); }
  }, 1, 1);
}
// ルネサンス・古典の石の壁と窓 (1 スパン 1 階)
function classicTex(rx, ry, o = {}) {
  return vTex(128, 192, (g, W, H) => {
    g.fillStyle = o.stone || TUF; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, y, W, 1); for (let x = ((y / 12) % 2) * 16; x < W; x += 32) g.fillRect(x, y, 1, 12); }
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.04)`; g.fillRect(Math.random() * W, Math.random() * H, 6, 4); }
    if (o.pilaster) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, 0, 11, H); g.fillRect(W - 11, 0, 11, H); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(11, 0, 2, H); g.fillRect(W - 2, 0, 2, H); }
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(0, H - 12, W, 3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, H - 15, W, 3);
    if (o.blank) return;
    const ww = W * (o.wide || 0.38), wh = H * (o.tall || 0.52), x0 = (W - ww) / 2, y0 = H * 0.2;
    g.fillStyle = o.frame || '#e2d9c3'; g.fillRect(x0 - 6, y0 - 6, ww + 12, wh + 12);
    if (o.pediment) { g.beginPath(); g.moveTo(x0 - 10, y0 - 8); g.lineTo(W / 2, y0 - 26); g.lineTo(x0 + ww + 10, y0 - 8); g.fill(); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x0 - 10, y0 - 9, ww + 20, 2); }
    const gl = g.createLinearGradient(0, y0, W * 0.6, y0 + wh); gl.addColorStop(0, '#6d8396'); gl.addColorStop(0.5, '#9db2c2'); gl.addColorStop(0.55, '#4d6274'); gl.addColorStop(1, '#2b3743');
    g.fillStyle = gl;
    if (o.arch) { g.beginPath(); g.rect(x0, y0 + ww / 2, ww, wh - ww / 2); g.arc(W / 2, y0 + ww / 2, ww / 2, Math.PI, 0); g.fill(); } else g.fillRect(x0, y0, ww, wh);
    g.fillStyle = o.frame || '#e2d9c3';
    if (o.cross) { g.fillRect(W / 2 - 3, y0, 6, wh); g.fillRect(x0, y0 + wh * 0.35, ww, 6); }
    else { g.fillStyle = '#f2efe6'; g.fillRect(W / 2 - 1.5, y0, 3, wh); for (let k = 1; k < 4; k++) g.fillRect(x0, y0 + (wh * k) / 4, ww, 2); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, y0, ww, 3); g.fillRect(x0, y0, 3, wh);
    if (o.balcony) { g.fillStyle = '#1e1e1e'; g.fillRect(x0 - 6, y0 + wh - 18, ww + 12, 3); for (let x = x0 - 6; x < x0 + ww + 6; x += 5) g.fillRect(x, y0 + wh - 18, 1.5, 18); }
    if (o.arcade) { g.fillStyle = '#3a3a3a'; g.beginPath(); g.rect(x0 - 6, H * 0.42, ww + 12, H * 0.5); g.arc(W / 2, H * 0.42, ww / 2 + 6, Math.PI, 0); g.fill(); }
  }, rx, ry);
}
// 同じ作り方・同じ繰り返しの素材は 1 つにまとめる (素材の数を減らす)
const MEMO = new WeakMap();
function memo(fn, ...args) {
  let m = MEMO.get(fn); if (!m) MEMO.set(fn, (m = new Map()));
  const k = args.map(String).join('|');
  if (!m.has(k)) m.set(k, fn(...args));
  return m.get(k);
}
// 箱 (正面・側面に壁の絵、上は屋上の色)。mk(rx, ry) は壁の素材を作る関数、bay はスパンの幅 (m)、fl は階の高さ (m)
function wallBox(grp, w, h, d, x, y, z, mk, bay = 4, fl = 5, top = '#7d7a70', ry = 0) {
  const ny = Math.max(1, Math.round(h / fl));
  const mz = memo(mk, Math.max(1, Math.round(w / bay)), ny), mx = memo(mk, Math.max(1, Math.round(d / bay)), ny), mt = memo(lam, null, top);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mx, mx, mt, mt, mz, mz]);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry;
  grp.add(m);
  return m;
}
function roofMesh(grp, L, W, H, x, y, z, ry = 0, hip = 0, tex = null, color = '#ffffff') {
  const m = new THREE.Mesh(gableGeo(L, W, H, hip), tex ? lam(tex, color, { side: THREE.DoubleSide }) : memo(() => lam(slateTex(), color, { side: THREE.DoubleSide }), color));
  m.position.set(x, y, z); m.rotation.y = ry;
  grp.add(m);
  return m;
}
// 円い塔 (石の円柱 + とんがり屋根)
function roundTower(b, x, z, r, h, roofH, wall = TUF, roof = SLATE, seg = 16) {
  b.cyl(r, r * 1.03, h, wall, x, h / 2, z, seg);
  b.cyl(r * 1.06, r * 1.06, 0.8, '#d8d0bb', x, h, z, seg);
  if (roofH > 0) { b.cone(r * 1.12, roofH, roof, x, h + roofH / 2 + 0.3, z, seg); b.cyl(0.08, 0.08, 2.5, '#2b2b2b', x, h + roofH + 1.4, z, 4); }
}
// 屋根窓 (ルネサンス風)
function dormer(b, x, y, z, ry = 0, w = 1.6, h = 2.6, stone = TUF) {
  const c = Math.cos(ry), s = Math.sin(ry);
  b.box(w, h, 0.9, stone, x, y + h / 2, z, 0, ry, 0);
  b.box(w * 0.6, h * 0.55, 0.2, '#3d4c5a', x + s * 0.5, y + h * 0.45, z + c * 0.5, 0, ry, 0);
  b.cone(w * 0.62, h * 0.7, stone, x, y + h + h * 0.33, z, 4, ry + Math.PI / 4);
}
// 水面
function water(grp, w, d, x, z, y = 0.3, color = '#5f8fae') {
  const t = vTex(128, 128, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`; g.fillRect(Math.random() * W, Math.random() * H, 8 + Math.random() * 14, 1.5); g.fillStyle = `rgba(0,30,60,${Math.random() * 0.12})`; g.fillRect(Math.random() * W, Math.random() * H, 10, 2); } }, w / 30, d / 30);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshPhongMaterial({ map: t, color, shininess: 90, specular: '#cfe4f2' }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); grp.add(m);
  return m;
}
// 石灰岩・花崗岩・チョークの絵
function rockTex(base, rx, ry, bands = null) {
  return vTex(128, 128, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 500; k++) { const v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},0.06)`; g.fillRect(Math.random() * W, Math.random() * H, 3 + Math.random() * 10, 2 + Math.random() * 6); }
    if (bands) for (let y = 4; y < H; y += 9 + Math.random() * 6) { g.fillStyle = bands; g.fillRect(0, y, W, 1.5); }
    for (let k = 0; k < 10; k++) { const x = Math.random() * W; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(90,80,60,0)'); gr.addColorStop(1, 'rgba(90,80,60,0.15)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + Math.random() * 8, H); }
  }, rx, ry);
}

// ---------- ゴシックの大聖堂 (共通の部品) ----------
const GOTH = (rx, ry) => lam(gothicTex(rx, ry, { tall: true }));
const GOTHO = (rx, ry) => lam(gothicTex(rx, ry, { tall: true, open: true }));
function gothicNave(grp, b, L, W, H, z, roofH, stone) {
  wallBox(grp, W, H, L, 0, 0, z, GOTH, 7, H, '#8a8676');
  roofMesh(grp, L, W + 1.5, roofH, 0, H, z, Math.PI / 2);
  for (let k = 0; k < Math.floor(L / 9); k++) for (const sx of [-1, 1]) {
    const zz = z + L / 2 - 6 - k * 9;
    b.box(1.8, H * 0.65, 2, stone, sx * (W / 2 + 5), H * 0.32, zz);
    b.box(1.0, 1.0, 6.5, stone, sx * (W / 2 + 2.2), H * 0.78, zz, 0.55 * sx, Math.PI / 2, 0);
    b.cone(0.9, 4, stone, sx * (W / 2 + 5), H * 0.65 + 2, zz, 4);
  }
}

export const LM_WEST = {
  // ---------- ルーアン大聖堂 ----------
  rouen() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#d3cab6', CU = CUPRUM, IRON = '#2a2d31';
    // 身廊と翼廊 (切妻の屋根)
    gothicNave(grp, b, 120, 32, 30, -72, 20, S);
    wallBox(grp, 70, 28, 24, 0, 0, -60, GOTH, 7, 28);
    roofMesh(grp, 70, 25.5, 18, 0, 28, -60, 0);
    // 正面 (西のファサード)
    wallBox(grp, 44, 40, 6, 0, 0, 0, GOTH, 6.3, 14);
    for (let k = -3; k <= 3; k++) { b.cone(1.8, 12 + (k % 2 ? 0 : 6), S, k * 6.4, 46 + (k % 2 ? 0 : 3), 3.2, 4); b.box(1.4, 12, 1.4, S, k * 6.4, 34, 3.6); }
    b.cone(9, 16, S, 0, 49, 3.2, 3);
    b.add(new THREE.CylinderGeometry(6, 6, 0.6, 24), '#5a4e70', 0, 26, 3.4, Math.PI / 2, 0, 0);
    b.add(new THREE.CylinderGeometry(6.6, 6.6, 0.4, 24), S, 0, 26, 3.2, Math.PI / 2, 0, 0);
    for (const [x, w] of [[0, 9], [-13, 6], [13, 6]]) { b.box(w + 3, 15, 1.2, '#c4b9a2', x, 7.5, 3.6); b.box(w, 12, 1.4, '#2f2a26', x, 6, 3.8); b.cone(w * 0.62, 8, '#c4b9a2', x, 18, 3.6, 3); }
    // サン・ロマン塔 (左): スレートのとがった屋根
    wallBox(grp, 14, 62, 14, -30, 0, -1, GOTHO, 7, 15.5);
    b.add(new THREE.CylinderGeometry(0.4, 9.6, 26, 4, 1), SLATE, -30, 75, -1, 0, Math.PI / 4, 0);
    for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) b.cone(1.2, 8, S, -30 + dx, 66, -1 + dz, 4);
    // バターの塔 (右): 八角形の王冠
    wallBox(grp, 16, 56, 16, 30, 0, -1, GOTH, 8, 14);
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 18, 8, 1, true), lam(gothicTex(8, 1, { tall: true, open: true }), '#ffffff', { side: THREE.DoubleSide }));
    oct.position.set(30, 65, -1); grp.add(oct);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.cone(1.0, 7, S, 30 + Math.cos(a) * 7.4, 77.5, -1 + Math.sin(a) * 7.4, 4); }
    for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { b.box(1.6, 10, 1.6, S, 30 + dx, 61, -1 + dz); b.cone(1.4, 8, S, 30 + dx, 70, -1 + dz, 4); }
    // 交差部の塔 + 緑青の小塔 + 鋳鉄の尖塔 (151m)
    wallBox(grp, 18, 34, 18, 0, 36, -60, GOTHO, 6, 17);
    for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { b.cyl(1.6, 1.8, 16, CU, dx, 78, -60 + dz, 8); b.cone(1.9, 12, CU, dx, 92, -60 + dz, 8); }
    b.cyl(7, 8.5, 14, CU, 0, 77, -60, 8);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 6.2, 68, 8, 1, true), new THREE.MeshLambertMaterial({ map: latticeTex(), color: IRON, alphaTest: 0.4, side: THREE.DoubleSide }));
    spire.position.set(0, 118, -60); grp.add(spire);
    b.cyl(0.2, 2.6, 66, IRON, 0, 117, -60, 8);
    b.box(0.25, 5, 0.25, '#3a3d41', 0, 154, -60); b.box(2, 0.25, 0.25, '#3a3d41', 0, 155, -60);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- カーンの男子修道院 (サン・テティエンヌ教会): ロマネスクの正面と 2 本の細い尖塔 ----------
  caen() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#e4d8bd';
    const roman = (rx, ry) => lam(classicTex(rx, ry, { stone: S, arch: true, wide: 0.3, tall: 0.55 }));
    gothicNave(grp, b, 85, 24, 26, -48, 14, S);
    wallBox(grp, 30, 34, 6, 0, 0, 0, roman, 7.5, 11);                 // 平らな正面 (3 段の半円アーチの窓)
    for (const x of [-7.5, 7.5]) b.box(1.6, 34, 1.4, '#d8cbad', x, 17, 3.4);     // 控え壁
    for (const x of [-11, 11]) {
      wallBox(grp, 9, 50, 9, x, 0, -1, roman, 4.5, 8.5);             // 四角い塔 (ロマネスク)
      b.box(9.6, 1, 9.6, '#d8cbad', x, 50, -1);
      b.add(new THREE.CylinderGeometry(0.3, 4.6, 32, 8, 1), '#c9bc9e', x, 66.5, -1); // 八角形のゴシックの尖塔
      for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { b.cyl(0.8, 0.9, 6, S, x + dx, 53, -1 + dz, 6); b.cone(1.0, 7, '#c9bc9e', x + dx, 59.5, -1 + dz, 6); }
    }
    b.box(5, 9, 1.4, '#3a332c', 0, 4.5, 3.6); b.box(6.4, 10.5, 1.2, '#d0c3a5', 0, 5.2, 3.5); // 入口
    // 交差部の八角形の塔
    b.cyl(7, 7.5, 16, S, 0, 34, -78, 8); b.add(new THREE.CylinderGeometry(0.2, 6, 14, 8, 1), SLATE, 0, 49, -78);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- エトルタ: 白い断崖、アヴァルの門 (ゾウの鼻のようなアーチ)、針岩 (エギーユ) ----------
  etretat() {
    const grp = new THREE.Group(), b = new Builder();
    const chalkT = rockTex('#ece9de', 1 / 28, 1 / 28, 'rgba(70,70,70,0.28)');
    const chalk = lam(chalkT), grassM = lam(null, '#6f9a4a');
    // 本土の断崖 (平面図を押し出す、高さ 80m)。上は草
    const plan = new THREE.Shape([[-220, 0], [-150, 6], [-90, -2], [-40, 8], [10, 4], [45, 14], [60, 30], [60, 150], [-220, 150]].map(([x, z]) => new THREE.Vector2(x, z)));
    const cg = new THREE.ExtrudeGeometry(plan, { depth: 80, bevelEnabled: false, curveSegments: 4 });
    const cliff = new THREE.Mesh(cg, [grassM, chalk]); cliff.rotation.x = Math.PI / 2; cliff.position.y = 80; cliff.scale.z = 1; grp.add(cliff);
    // ↑ rotation.x = 90° で shape の y が -z になる。押し出し (z) は下向き
    // アヴァルの門: 正面から見たアーチを押し出す (厚さ 34m)
    const arch = new THREE.Shape();
    arch.moveTo(55, 0); arch.lineTo(62, 40); arch.lineTo(58, 80); arch.quadraticCurveTo(110, 76, 145, 58); arch.quadraticCurveTo(162, 44, 160, 24);
    arch.quadraticCurveTo(160, 8, 154, 0); arch.lineTo(136, 0); arch.quadraticCurveTo(140, 30, 128, 44); arch.quadraticCurveTo(110, 62, 92, 50); arch.quadraticCurveTo(80, 40, 82, 0); arch.lineTo(55, 0);
    const ag = new THREE.ExtrudeGeometry(arch, { depth: 34, bevelEnabled: true, bevelThickness: 3, bevelSize: 2, bevelSegments: 2, curveSegments: 8 });
    const am = new THREE.Mesh(ag, chalk); am.position.z = -48; grp.add(am);
    b.add(new THREE.BoxGeometry(50, 1.4, 34), '#6f9a4a', 82, 79, -31, 0, 0, -0.08);
    // 針岩 (エギーユ、高さ 51m)
    const needle = new THREE.Mesh(new THREE.ConeGeometry(9, 54, 7, 4), lam(rockTex('#e6e2d4', 2, 3, 'rgba(60,60,60,0.25)')));
    needle.position.set(205, 26, -20); needle.rotation.z = -0.06; grp.add(needle);
    // 断崖の下の崩れた岩
    for (let k = 0; k < 14; k++) b.add(new THREE.DodecahedronGeometry(3 + (k % 4), 0), '#d8d4c6', -200 + k * 18, 1.5, -2 + (k % 3) * 2, k, k * 2, 0, 1, 0.6, 1);
    // 小石の浜と海
    b.box(300, 1.2, 30, '#cfc7b4', -80, 0.6, 18);
    grp.add(b.mesh());
    water(grp, 520, 260, 60, 70, 0.4, '#3f7fa6');
    return grp;
  },

  // ---------- ノルマンディー橋: 逆 Y 字の主塔と扇形のケーブル (主径間 856m) ----------
  pontnormandie() {
    const b = new Builder();
    const C = '#e9e6dd', DECK = '#9a9892';
    const span = 856, hD = 52;
    // 橋桁 (ゆるく反る)
    for (let k = -40; k < 40; k++) {
      const x0 = k * 26, y = hD + 6 * Math.cos((x0 / 1100) * Math.PI / 2) - 6 * (Math.abs(x0) > 600 ? (Math.abs(x0) - 600) / 500 : 0);
      b.box(26.5, 3, 23, DECK, x0 + 13, y, 0);
      b.box(26.5, 1.1, 0.3, '#888', x0 + 13, y + 2, 11.4); b.box(26.5, 1.1, 0.3, '#888', x0 + 13, y + 2, -11.4);
    }
    // 取り付けの高架の橋脚
    for (let k = 0; k < 14; k++) for (const s of [-1, 1]) { const x = s * (span / 2 + 60 + k * 45); b.box(6, hD - 4 - k * 3, 12, C, x, (hD - 4 - k * 3) / 2, 0); }
    // 主塔 (逆 Y 字、高さ 215m)
    for (const s of [-1, 1]) {
      const x = s * span / 2;
      for (const z of [-1, 1]) b.add(new THREE.BoxGeometry(8, 162, 7), C, x, 80, z * 9, z * -0.11, 0, 0);
      b.box(8, 58, 8, C, x, 186, 0);
      b.box(8, 4, 34, C, x, hD - 4, 0);
      // 扇形のケーブル (両側へ)
      for (let k = 1; k <= 23; k++) for (const dir of [-1, 1]) for (const z of [-1, 1]) {
        const dx = dir * k * 17.5, top = 160 + k * 2.2, len = Math.hypot(dx, top - hD - 2);
        b.add(new THREE.CylinderGeometry(0.4, 0.4, len, 3), '#f6f6f6', x + dx / 2, (top + hD + 2) / 2, z * 10, 0, 0, -Math.atan2(dx, top - hD - 2));
      }
    }
    const grp = new THREE.Group();
    grp.add(b.mesh());
    water(grp, 2300, 500, 0, 0, 0.4, '#6a8b8e');
    return grp;
  },

  // ---------- オルレアンのサント・クロワ大聖堂: 2 つの塔の上の王冠のような透かし ----------
  orleans() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#ded6c4';
    gothicNave(grp, b, 110, 30, 32, -62, 20, S);
    wallBox(grp, 50, 44, 6, 0, 0, 0, GOTH, 6, 14.5);
    for (const [x, w] of [[0, 10], [-17, 7], [17, 7]]) { b.box(w + 3, 18, 1.2, '#cfc6b1', x, 9, 3.6); b.box(w, 14, 1.4, '#2f2a26', x, 7, 3.8); b.cone(w * 0.7, 10, '#cfc6b1', x, 21, 3.6, 3); }
    b.add(new THREE.CylinderGeometry(5.5, 5.5, 0.6, 24), '#5a4e70', 0, 31, 3.4, Math.PI / 2, 0, 0);
    for (const x of [-18, 18]) {
      wallBox(grp, 15, 56, 15, x, 0, -1, GOTHO, 7.5, 14);
      // 王冠のような透かしの 2 段 (円い柱の輪)
      for (const [y, r, n] of [[56, 7.2, 16], [66, 5.4, 12]]) {
        b.cyl(r + 0.6, r + 0.6, 1, S, x, y, -1, 24);
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; b.cyl(0.35, 0.35, 8, S, x + Math.cos(a) * r, y + 4.5, -1 + Math.sin(a) * r, 5); b.cone(0.6, 3, S, x + Math.cos(a) * r, y + 10, -1 + Math.sin(a) * r, 4); }
        b.cyl(r + 0.4, r + 0.4, 0.8, S, x, y + 8.6, -1, 24);
      }
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; b.add(new THREE.BoxGeometry(0.8, 6, 0.8), S, x + Math.cos(a) * 3, 78, -1 + Math.sin(a) * 3, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
      b.sphere(1.2, S, x, 81, -1);
    }
    // 交差部の細い尖塔 (114m)
    b.add(new THREE.CylinderGeometry(0.25, 4.5, 70, 8, 1), '#b9b1a0', 0, 72, -70);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- シャンボール城: 円い大きな塔、屋根の上の煙突と小塔の森、中央のランタン ----------
  chambord() {
    const grp = new THREE.Group(), b = new Builder();
    const fac = (rx, ry) => lam(classicTex(rx, ry, { pilaster: true, cross: true, tall: 0.55 }));
    // 外まわりの棟と 4 隅の大きな円塔
    wallBox(grp, 156, 18, 14, 0, 0, -10, fac, 6, 6);
    roofMesh(grp, 156, 15, 7, 0, 18, -10, 0);
    for (const x of [-78, 78]) { b.cyl(11, 11.5, 22, TUF, x, 11, -10, 24); b.cone(12.5, 14, SLATE, x, 29.5, -10, 24); b.cyl(2.2, 2.2, 6, TUF, x, 39, -10, 10); b.cone(2.8, 5, SLATE, x, 44.5, -10, 10); }
    // 主塔 (ドンジョン): 四角い本体 + 4 つの円塔
    const D = 44;
    wallBox(grp, D, 26, D, 0, 0, +0, fac, 5.5, 6.5);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = dx * D / 2, z = +0 + dz * D / 2;
      b.cyl(9.5, 10, 28, TUF, x, 14, z, 24); b.cyl(10, 10, 1, '#d8d0bb', x, 28, z, 24);
      b.cone(10.8, 12, SLATE, x, 34.5, z, 24);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; b.box(1.6, 7, 1.6, TUF, x + Math.cos(a) * 6, 36, z + Math.sin(a) * 6); b.cone(1.3, 2.5, SLATE, x + Math.cos(a) * 6, 40.5, z + Math.sin(a) * 6, 4); }
      b.cyl(1.8, 1.8, 7, TUF, x, 42, z, 10); b.cone(2.4, 5, SLATE, x, 48, z, 10);
    }
    roofMesh(grp, D, D, 10, 0, 26, +0, 0, D / 2);
    // 屋根の上の森 (煙突・小塔・屋根窓)
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, r = 12 + (k % 3) * 4, x = Math.cos(a) * r, z = +0 + Math.sin(a) * r, h = 7 + (k % 4) * 2.5;
      b.box(2, h, 2, TUF, x, 28 + h / 2, z); b.box(2.4, 0.5, 2.4, '#d8d0bb', x, 28 + h, z);
      if (k % 3 === 0) { b.cyl(1.2, 1.2, 3, TUF, x, 29.5 + h, z, 8); b.cone(1.5, 3, SLATE, x, 32.5 + h, z, 8); }
    }
    for (let k = 0; k < 8; k++) dormer(b, -18 + k * 5.2, 26, +0 + D / 2 - 1.5, 0, 2.2, 4);
    // 中央のランタン (二重らせん階段の上)
    b.cyl(5.5, 5.5, 14, TUF, 0, 33, +0, 16);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(1.2, 14, 1.2, '#e2dac6', Math.cos(a) * 5.8, 33, +0 + Math.sin(a) * 5.8); }
    b.dome(5.8, SLATE, 0, 40, +0, 16); b.cyl(2, 2.4, 7, TUF, 0, 48, +0, 10); b.cone(2.6, 4, SLATE, 0, 53.5, +0, 10);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.cyl(0.4, 0.4, 3, TUF, Math.cos(a) * 1.8, 57, +0 + Math.sin(a) * 1.8, 5); }
    b.cone(1.2, 4, SLATE, 0, 60.5, +0, 8); b.box(0.2, 3, 0.2, '#555', 0, 63.5, +0); b.sphere(0.6, '#c9a03a', 0, 65, +0);
    grp.add(b.mesh());
    water(grp, 230, 34, 0, 52, 0.3);
    return grp;
  },

  // ---------- ブロワ城: フランソワ1世棟の外階段 (八角形のらせん)、ルイ12世棟のレンガ ----------
  blois() {
    const grp = new THREE.Group(), b = new Builder();
    const fac = (rx, ry) => lam(classicTex(rx, ry, { pilaster: true, cross: true, tall: 0.55 }));
    // フランソワ1世棟 (正面、石、付け柱)
    wallBox(grp, 70, 18, 14, 0, 0, -10, fac, 5, 6);
    roofMesh(grp, 70, 15, 9, 0, 18, -10, 0, 3);
    for (let k = 0; k < 9; k++) dormer(b, -32 + k * 8, 18, -3.4, 0, 2.4, 4.5);
    for (let k = 0; k < 5; k++) b.box(1.4, 6, 1.4, '#cfc6b1', -28 + k * 14, 26, -12);
    // 八角形のらせん階段 (外に開いた手すり)
    b.cyl(5, 5.2, 24, TUF, 6, 12, -1, 8);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(0.8, 24, 0.8, '#e6dcc6', 6 + Math.cos(a) * 5.4, 12, -1 + Math.sin(a) * 5.4); }
    for (let k = 0; k < 6; k++) { const y = 3 + k * 3.6; b.add(new THREE.TorusGeometry(5.3, 0.35, 4, 8, Math.PI * 1.1), '#e6dcc6', 6, y, -1, Math.PI / 2, 0, k * 0.9); }
    for (let k = 0; k < 6; k++) b.box(7, 0.4, 0.8, '#3a332c', 6, 3.5 + k * 3.6, 4.2, 0, 0, 0.45); // 開いた窓 (斜め)
    b.cone(5.6, 5, SLATE, 6, 26.5, -1, 8); b.sphere(0.5, '#c9a03a', 6, 29.5, -1);
    // ルイ12世棟 (赤レンガと白い石、ダイヤ模様)
    const brick = (rx, ry) => lam(vTex(128, 160, (g, W, H) => {
      g.fillStyle = '#a9493a'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 6) for (let x = ((y / 6) % 2) * 8; x < W; x += 16) { g.fillStyle = (x + y) % 32 < 16 ? '#9a3e32' : '#b5533f'; g.fillRect(x + 1, y + 1, 14, 4); }
      g.strokeStyle = 'rgba(40,30,40,0.5)'; g.lineWidth = 3; for (let k = -H; k < W + H; k += 24) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
      g.fillStyle = '#ece4d0'; g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillRect(0, H - 12, W, 12);
      g.fillStyle = '#ece4d0'; g.fillRect(W / 2 - 22, 36, 44, 74); g.fillStyle = '#3d4c5a'; g.fillRect(W / 2 - 16, 42, 32, 62); g.fillStyle = '#ece4d0'; g.fillRect(W / 2 - 2, 42, 4, 62); g.fillRect(W / 2 - 16, 64, 32, 4);
    }, rx, ry));
    wallBox(grp, 14, 15, 56, -42, 0, 18, brick, 5, 7.5);
    roofMesh(grp, 56, 15, 9, -42, 15, 18, Math.PI / 2);
    for (let k = 0; k < 6; k++) dormer(b, -34.8, 15, -2 + k * 8, Math.PI / 2, 2, 3.6, '#ece4d0');
    b.box(70, 0.3, 60, '#cfc5ad', 0, 0.15, 20);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- アンボワーズ城: ロワール川の上の城壁、ミニムの大きな円い塔、王の棟とサン・ユベール礼拝堂 ----------
  amboise() {
    const grp = new THREE.Group(), b = new Builder();
    const rampart = (rx, ry) => lam(rockTex('#d9d0bb', rx, ry, 'rgba(0,0,0,0.08)'));
    wallBox(grp, 180, 22, 80, 0, 0, -40, rampart, 30, 22, '#7f9a52');     // 川の上の城壁 (台地)
    // ミニムの塔 (大きな円塔、低い屋根)
    b.cyl(11, 11.5, 40, '#ddd4bf', 40, 20, 2, 28); b.cyl(11.5, 11.5, 1.2, '#cfc6b1', 40, 40, 2, 28); b.cone(12, 6, SLATE, 40, 43.5, 2, 28);
    for (let k = 0; k < 6; k++) b.box(1.6, 3, 0.4, '#3d4c5a', 40 + Math.sin(k) * 0.1, 8 + k * 5.5, 13.4);
    // 王の棟 (ゴシックの高い屋根と飾りの屋根窓)
    wallBox(grp, 70, 16, 14, -10, 22, -14, (rx, ry) => lam(classicTex(rx, ry, { cross: true, tall: 0.55, stone: '#e8e0cc' })), 5, 8);
    roofMesh(grp, 70, 15, 13, -10, 38, -14, 0, 2);
    for (let k = 0; k < 7; k++) { const x = -38 + k * 9.3; b.box(2.4, 6, 1, '#e8e0cc', x, 41, -6.6); b.box(1.4, 3.2, 0.3, '#3d4c5a', x, 41, -6); b.cone(1.6, 5, '#e8e0cc', x, 46.5, -6.6, 4, Math.PI / 4); b.cone(0.3, 2.5, '#e8e0cc', x - 1.3, 45.5, -6.6, 4); b.cone(0.3, 2.5, '#e8e0cc', x + 1.3, 45.5, -6.6, 4); }
    for (let k = 0; k < 4; k++) { b.box(2.2, 8, 2.2, '#d8cfba', -40 + k * 20, 44, -18); }
    // サン・ユベール礼拝堂 (小さなゴシック、尖塔)
    b.box(10, 9, 16, '#e5ddc8', -60, 26.5, 0); b.add(new THREE.CylinderGeometry(0.01, 8, 6, 4, 1), SLATE, -60, 34, 0, 0, Math.PI / 4, 0, 0.9, 1, 1.4);
    b.add(new THREE.CylinderGeometry(0.2, 1.8, 14, 8, 1), SLATE, -60, 43, 0);
    for (let k = 0; k < 6; k++) b.cone(0.5, 3, '#e5ddc8', -64 + k * 1.6, 32.5, 8.2, 4);
    grp.add(b.mesh());
    water(grp, 230, 50, 0, 32, 0.3, '#7a9aa6');
    return grp;
  },

  // ---------- シュノンソー城: シェール川をまたぐアーチのギャラリー、小塔の本館、マルクの塔 ----------
  chenonceau() {
    const grp = new THREE.Group(), b = new Builder();
    const fac = (rx, ry) => lam(classicTex(rx, ry, { cross: true, tall: 0.55, stone: '#f1ece0' }));
    // 川は x 方向に流れ、城は z 方向 (道から奥へ) にのびる
    water(grp, 120, 150, 0, -30, 0.3, '#6b93a8');
    // 本館 (正方形、四隅の小塔)
    b.box(22, 4, 22, '#d9d2c0', 0, 2, 0);
    wallBox(grp, 20, 14, 20, 0, 4, 0, fac, 4, 7);
    roofMesh(grp, 20, 20, 11, 0, 18, 0, 0, 4);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(2.2, 2.2, 15, '#f1ece0', dx * 10.4, 11.5, dz * 10.4, 12); b.cone(2.7, 8, SLATE, dx * 10.4, 23, dz * 10.4, 12); b.box(0.15, 2, 0.15, '#333', dx * 10.4, 28, dz * 10.4); }
    for (const x of [-5, 0, 5]) dormer(b, x, 18, 9.6, 0, 1.8, 3.6, '#f1ece0');
    b.box(2.5, 5, 1, '#3a332c', 0, 6.5, 10.6);
    // 川をまたぐ 2 階建てのギャラリー (60m、5 つのアーチ)
    for (let k = 0; k < 6; k++) { b.box(4.5, 5.5, 13, '#e6dfcd', 0, 2.75, -14 - k * 12); b.cone(2.8, 3, '#e6dfcd', 0, 1.5, -14 - k * 12 + 6.8, 3); }
    for (let k = 0; k < 5; k++) b.box(7.4, 1.6, 13, '#e6dfcd', 0, 4.7, -20 - k * 12);
    wallBox(grp, 12, 11, 60, 0, 5.5, -48, fac, 4, 5.5);
    roofMesh(grp, 60, 12.5, 6, 0, 16.5, -48, Math.PI / 2, 0.5);
    for (let k = 0; k < 9; k++) { dormer(b, 5.6, 16.3, -22 - k * 6.4, Math.PI / 2, 1.4, 2.8, '#f1ece0'); dormer(b, -5.6, 16.3, -22 - k * 6.4, -Math.PI / 2, 1.4, 2.8, '#f1ece0'); }
    // マルクの塔 (前の島に立つ円塔)
    b.cyl(9, 9, 2, '#d9d2c0', -26, 1, 22, 20);
    b.cyl(4.5, 4.7, 15, '#efe8d8', -26, 9.5, 22, 18); b.cone(5.1, 8, SLATE, -26, 21, 22, 18); b.cyl(0.8, 0.8, 3, '#efe8d8', -26, 25.5, 22, 8); b.cone(1, 2, SLATE, -26, 28, 22, 8);
    b.box(10, 4.2, 30, '#d9d2c0', 0, 2.1, 30); // 前庭への橋
    grp.add(b.mesh());
    return grp;
  },

  // ---------- トゥールのサン・ガシアン大聖堂: フランボワイヤンの正面、ルネサンスの丸屋根の塔 ----------
  tours() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#e3dccb';
    gothicNave(grp, b, 100, 28, 30, -55, 18, S);
    wallBox(grp, 44, 38, 6, 0, 0, 0, GOTH, 6, 12.5);
    for (const [x, w] of [[0, 10], [-15, 7], [15, 7]]) { b.box(w + 3, 17, 1.2, '#d6cdb9', x, 8.5, 3.6); b.box(w, 13, 1.4, '#2f2a26', x, 6.5, 3.8); b.cone(w * 0.75, 12, '#d6cdb9', x, 23, 3.6, 3); for (const dx of [-w / 2 - 1.2, w / 2 + 1.2]) b.cone(0.6, 6, S, x + dx, 22, 3.8, 4); }
    b.add(new THREE.CylinderGeometry(5, 5, 0.6, 24), '#5a4e70', 0, 28, 3.4, Math.PI / 2, 0, 0);
    for (let k = -3; k <= 3; k++) b.cone(0.9, 7, S, k * 6.2, 41.5, 3.2, 4);
    for (const x of [-17, 17]) {
      wallBox(grp, 12, 56, 12, x, 0, -1, GOTHO, 6, 14);
      // ルネサンスのランタン: 八角形 + 丸屋根 + 小さな頂塔
      b.cyl(5.2, 5.6, 9, S, x, 60.5, -1, 8);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(0.7, 9, 0.7, '#d4cbb6', x + Math.cos(a) * 5.6, 60.5, -1 + Math.sin(a) * 5.6); }
      b.dome(5.3, '#8f8f88', x, 65, -1, 16);
      b.cyl(1.2, 1.4, 3.5, S, x, 71.5, -1, 8); b.dome(1.3, '#8f8f88', x, 73.2, -1, 10); b.box(0.15, 2, 0.15, '#333', x, 75.5, -1);
    }
    grp.add(b.mesh());
    return grp;
  },

  // ---------- サン＝マロの城壁: 花崗岩の城壁と稜堡、背の高い石の家並み、大聖堂の尖塔 ----------
  ramparts() {
    const grp = new THREE.Group(), b = new Builder();
    const gran = (rx, ry) => lam(rockTex('#8f8b83', rx, ry, 'rgba(0,0,0,0.12)'));
    wallBox(grp, 320, 14, 10, 0, 0, 0, gran, 20, 14, '#7a756c');
    for (let k = -3; k <= 3; k++) { b.cyl(9, 10, 15, '#8a867e', k * 50, 7.5, 3, 16); b.cyl(9.6, 9.6, 1.2, '#7f7b73', k * 50, 15.3, 3, 16); }
    // 大きな門 (2 つの円塔)
    for (const x of [-8, 8]) { b.cyl(5, 5.2, 20, '#8a867e', x, 10, 3, 14); b.cone(5.6, 6, SLATE, x, 23, 3, 14); }
    b.box(8, 8, 3, '#3a3631', 0, 4, 5.2);
    // 花崗岩の家並み (5 階、急な屋根、たくさんの煙突)
    const house = (rx, ry) => lam(classicTex(rx, ry, { stone: '#a9a49a', tall: 0.55, frame: '#cfcabf' }));
    for (let k = 0; k < 13; k++) {
      const x = -150 + k * 24, h = 21 + (k % 2) * 2;
      wallBox(grp, 22, h, 14, x, 14, -14, house, 4.4, 4.2);
      roofMesh(grp, 22, 15, 8, x, 14 + h, -14, 0);
      for (const dx of [-8, 0, 8]) { b.box(1.4, 5, 3, '#9a958b', x + dx, 14 + h + 7, -14); b.box(1.6, 0.5, 3.2, '#8a857b', x + dx, 14 + h + 9.6, -14); }
      for (const dx of [-6, 0, 6]) dormer(b, x + dx, 14 + h, -7, 0, 1.6, 2.6, '#b5b0a5');
    }
    // サン・ヴァンサン大聖堂の尖塔
    b.box(9, 24, 9, '#9a958b', 30, 46, -40); b.add(new THREE.CylinderGeometry(0.2, 5.2, 34, 8, 1), '#6f6a62', 30, 75, -40);
    // 砂浜と海
    b.box(340, 0.6, 40, '#e0d3b3', 0, 0.3, 26);
    grp.add(b.mesh());
    water(grp, 380, 80, 0, 80, 0.35, '#3f86a3');
    return grp;
  },

  // ---------- 灯台 (フレエル岬): 四角い花崗岩の塔と赤い屋根のランタン、ヒースの岬 ----------
  lighthouse() {
    const grp = new THREE.Group(), b = new Builder();
    // ピンクの砂岩の断崖とヒース (紫と黄色)
    const plan = new THREE.Shape([[-80, -10], [-50, 4], [-20, -2], [0, 12], [25, 6], [50, 14], [75, -4], [80, -110], [-80, -110]].map(([x, z]) => new THREE.Vector2(x, -z)));
    const cliff = new THREE.Mesh(new THREE.ExtrudeGeometry(plan, { depth: 40, bevelEnabled: false }), [lam(null, '#6f7a45'), lam(rockTex('#b07c66', 1 / 20, 1 / 20, 'rgba(60,30,20,0.2)'))]);
    cliff.rotation.x = -Math.PI / 2; cliff.position.y = 0; grp.add(cliff);
    for (let k = 0; k < 12; k++) b.add(new THREE.DodecahedronGeometry(3 + (k % 3), 0), '#9c6b58', -70 + k * 12, 1.5, 12 + (k % 3) * 3, k, k, 0);
    for (let k = 0; k < 120; k++) { const x = (Math.random() - 0.5) * 110, z = -50 + (Math.random() - 0.5) * 90; b.sphere(1.2 + Math.random(), Math.random() < 0.55 ? '#8a5a9a' : '#d9b83a', x, 40.4, z, 1.4, 0.45, 1.2, 6); }
    // 灯台 (四角い塔、高さ 33m)
    const tower = (rx, ry) => lam(vTex(64, 128, (g, W, H) => { g.fillStyle = '#9a968c'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 8; x < W; x += 16) { const v = 140 + Math.random() * 30; g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(x + 1, y + 1, 14, 6); } g.fillStyle = '#2c3540'; g.fillRect(W / 2 - 5, 40, 10, 18); g.fillStyle = '#d8d4ca'; g.fillRect(W / 2 - 7, 38, 14, 2); }, rx, ry));
    wallBox(grp, 8, 33, 8, 10, 40, -10, tower, 8, 11, '#7f7b73');
    b.box(10, 1, 10, '#6f6b63', 10, 73.5, -10);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.box(0.12, 1.2, 0.12, '#222', 10 + Math.cos(a) * 4.6, 74.6, -10 + Math.sin(a) * 4.6); }
    b.cyl(2.6, 2.6, 4, '#f4f0d0', 10, 76, -10, 16); b.cyl(2.8, 2.8, 0.4, '#c8302e', 10, 74.2, -10, 16);
    b.dome(2.9, '#c8302e', 10, 78, -10, 16); b.box(0.2, 1.6, 0.2, '#222', 10, 81.2, -10);
    // ヴォーバンの古い灯台 (小さな丸い塔)
    b.cyl(3, 3.4, 15, '#a8a397', -28, 47.5, -30, 12); b.cyl(3.6, 3.6, 1, '#8f8a80', -28, 55.5, -30, 12);
    b.box(14, 6, 10, '#d9d4c7', 22, 43, -10); roofMesh(grp, 14, 10.5, 4, 22, 46, -10, 0, 0, null);
    grp.add(b.mesh());
    water(grp, 260, 140, 0, 82, 0.35, '#2f7fa0');
    return grp;
  },

  // ---------- カルナックの巨石の列 ----------
  menhir() {
    const b = new Builder();
    const geo = new THREE.DodecahedronGeometry(1, 0);
    for (let row = 0; row < 8; row++) for (let k = 0; k < 16; k++) {
      const h = 3.6 - k * 0.17 + Math.sin(row * 3 + k) * 0.5, x = -45 + k * 6 + (row % 2) * 2, z = -row * 6;
      const c = ['#8f8c84', '#9a968c', '#85827a', '#a19c90'][(row + k) % 4];
      b.add(geo, c, x, h * 0.48, z, 0.1 * Math.sin(k), k, 0.06 * Math.cos(row + k), 0.55 + 0.15 * Math.sin(k * 7), h * 0.52, 0.42);
      if ((row + k) % 3 === 0) b.add(geo, '#b8b27a', x + 0.2, h * 0.6, z + 0.35, 0, k, 0, 0.3, 0.3, 0.1); // 地衣類
    }
    const grp = new THREE.Group(); grp.add(b.mesh());
    const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), lam(null, '#8aa255')); g.rotation.x = -Math.PI / 2; g.position.set(0, 0.05, -20); grp.add(g);
    return grp;
  },

  // ---------- ラ・ロシェル旧港: サン・ニコラの塔、ラ・シェーヌの塔、ランタンの塔 ----------
  larochelle() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#ddd2b6', R = '#c7b996';
    water(grp, 220, 70, -20, 20, 0.3, '#4f8db0');
    // 旧港の入口の 2 つの塔 (左右)
    // サン・ニコラの塔 (大きく、少し傾いた円塔 + 角塔、狭間)
    b.cyl(13, 14, 36, S, 40, 18, -10, 24); b.box(10, 42, 10, S, 48, 21, -18);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; if (k % 2) b.box(2, 2.2, 1.4, R, 40 + Math.cos(a) * 13.4, 37.1, -10 + Math.sin(a) * 13.4, 0, -a, 0); }
    b.cyl(4, 4.2, 10, S, 34, 41, -6, 12); b.cone(4.5, 4, R, 34, 48, -6, 12);
    for (let k = 0; k < 5; k++) b.box(0.6, 2.2, 0.3, '#2c2c2c', 40, 8 + k * 6, 4.1);
    // ラ・シェーヌの塔 (低い円塔、小さな円屋根)
    b.cyl(9, 9.4, 22, S, -40, 11, -10, 22); b.cyl(9.6, 9.6, 1.4, R, -40, 22.4, -10, 22); b.cone(6, 4, '#8f6a52', -40, 25, -10, 22);
    for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2; if (k % 2) b.box(1.8, 1.8, 1.2, R, -40 + Math.cos(a) * 9.4, 23.6, -10 + Math.sin(a) * 9.4, 0, -a, 0); }
    // ランタンの塔 (ゴシックの八角形の尖塔、高さ 55m)
    b.cyl(6, 6.5, 26, S, -95, 13, -40, 16); b.cyl(6.6, 6.6, 1, R, -95, 26, -40, 16);
    b.cyl(3.6, 4.2, 10, S, -95, 31, -40, 8); b.add(new THREE.CylinderGeometry(0.2, 4.2, 22, 8, 1), S, -95, 47, -40);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.cone(0.5, 4, S, -95 + Math.cos(a) * 4.6, 38, -40 + Math.sin(a) * 4.6, 4); }
    // 岸壁と白い家並み
    const tiles = tileTex();
    const quay = (rx, ry) => lam(classicTex(rx, ry, { stone: '#ece6d6', tall: 0.5, frame: '#ffffff' }));
    for (let k = 0; k < 8; k++) { const x = -70 + k * 18; wallBox(grp, 17, 14, 12, x, 1.5, -60, quay, 4, 4.6); roofMesh(grp, 17, 12.5, 5, x, 15.5, -60, 0, 0, tiles); }
    b.box(300, 1.6, 20, '#cfc5ad', 0, 0.8, -46);
    for (let k = 0; k < 7; k++) { const x = -50 + k * 15, z = -20 + (k % 2) * 8; b.box(3, 1.4, 9, '#ffffff', x, 0.9, z); b.cyl(0.1, 0.12, 12, '#cccccc', x, 7, z, 4); b.add(new THREE.ConeGeometry(2.4, 9, 3), '#f5f5f5', x + 1.2, 6, z, 0, 0, 0, 0.1, 1, 1); }
    grp.add(b.mesh());
    return grp;
  },

  // ---------- コニャック城: シャラント川沿いの石の城 (円塔と高い屋根) ----------
  cognac() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#e0d6bd';
    water(grp, 300, 60, 0, 30, 0.3, '#6c8f88');
    b.box(120, 5, 8, '#cfc4a8', 0, 2.5, 4); // 川岸の石垣
    wallBox(grp, 54, 18, 16, 0, 3, -10, (rx, ry) => lam(classicTex(rx, ry, { cross: true, tall: 0.5, stone: S })), 5, 6);
    roofMesh(grp, 54, 17, 11, 0, 21, -10, 0, 3, tileTex());
    for (const x of [-30, 30]) { b.cyl(6, 6.4, 26, S, x, 13, -4, 18); b.cone(6.8, 9, '#8f5a40', x, 30.5, -4, 18); }
    b.box(10, 30, 10, S, 12, 15, -20); b.box(10.6, 1, 10.6, '#cfc4a8', 12, 30, -20);
    for (let k = 0; k < 8; k++) if (k % 2) b.box(1.6, 1.6, 0.8, S, 7.5 + k * 1.3, 31.2, -14.6);
    for (let k = 0; k < 5; k++) dormer(b, -16 + k * 8, 21, -2.4, 0, 1.8, 3, S);
    // 樽の並ぶ倉庫
    for (let k = 0; k < 6; k++) b.cyl(0.8, 0.8, 1.5, '#7a4a2a', -45 + k * 2.2, 5.9, 6, 10, 0, 0, Math.PI / 2);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ボルドーのワインのシャトー (柱のある正面とブドウ畑) ----------
  winechateau() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#efe7d3';
    wallBox(grp, 46, 12, 18, 0, 0, -30, (rx, ry) => lam(classicTex(rx, ry, { tall: 0.62, stone: S, pediment: true })), 4.6, 6);
    roofMesh(grp, 46, 19, 4.5, 0, 12, -30, 0, 6, slateTex(), '#cdd2d8');
    // 正面の柱廊 (イオニア式 4 本柱と三角の破風)
    b.box(16, 1, 6, '#e2dac6', 0, 0.5, -18.5);
    for (let k = 0; k < 4; k++) { b.cyl(0.6, 0.7, 10.5, '#f6f1e6', -5.4 + k * 3.6, 6.25, -17, 12); b.box(1.6, 0.5, 1.6, '#e2dac6', -5.4 + k * 3.6, 11.6, -17); }
    b.box(15, 1.4, 4, '#efe7d3', 0, 12.4, -17.5);
    b.add(new THREE.CylinderGeometry(0.01, 8.5, 3.5, 3, 1), '#efe7d3', 0, 14.8, -17.5, 0, 0, 0, 1, 1, 0.45);
    for (const x of [-26, 26]) { wallBox(grp, 8, 9, 14, x, 0, -28, (rx, ry) => lam(classicTex(rx, ry, { tall: 0.55, stone: S })), 4, 4.5); roofMesh(grp, 14, 8.5, 3, x, 9, -28, Math.PI / 2, 2, slateTex(), '#cdd2d8'); }
    // 砂利の道とブドウ畑の畝
    b.box(8, 0.2, 60, '#d9cfb2', 0, 0.1, 15);
    for (let r = 0; r < 22; r++) for (const s of [-1, 1]) { const x = s * (8 + r * 2.4); b.box(0.7, 1.2, 56, ['#4f7f2f', '#5a8a35', '#47752a'][r % 3], x, 0.6, 15); }
    for (const [x, z] of [[-30, -52], [-18, -56], [20, -54], [32, -50]]) { b.cyl(0.5, 0.6, 8, '#5a4632', x, 4, z, 6); b.sphere(5, '#3f6a2c', x, 11, z, 1, 1.2, 1); }
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ボルドーのピエール橋: 17 のアーチ、レンガと石、メダイヨン、街灯 ----------
  pontdepierre() {
    const grp = new THREE.Group(), b = new Builder();
    const L = 487, n = 17, sp = L / n;
    water(grp, 560, 120, 0, 0, 0.3, '#7a7258');
    // 橋桁と欄干
    b.box(L, 2.2, 15, '#d9cdb2', 0, 13.6, 0);
    b.box(L, 1.1, 0.5, '#e6dcc6', 0, 15.2, 7.3); b.box(L, 1.1, 0.5, '#e6dcc6', 0, 15.2, -7.3);
    // レンガの壁 (アーチの上) と石のアーチ・橋脚・メダイヨン
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + sp * (k + 0.5);
      for (const z of [-7.2, 7.2]) {
        b.box(sp, 4.5, 0.7, '#a85a40', x, 10.4, z);                                         // レンガ
        b.add(new THREE.TorusGeometry(sp * 0.38, 1.1, 6, 16, Math.PI), '#ebe2cc', x, 4.2, z);  // 石のアーチ
      }
      b.box(sp * 0.76, 0.6, 14, '#4a4436', x, 4.2 + sp * 0.38, 0); // アーチの下 (影)
    }
    for (let k = 0; k <= n; k++) {
      const x = -L / 2 + sp * k;
      b.box(4.2, 12.5, 16, '#e6dcc6', x, 6.2, 0); b.cone(3, 4, '#e6dcc6', x, 2, 9, 3);
      for (const z of [-8.1, 8.1]) { b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 16), '#f2ecdc', x, 10.6, z, Math.PI / 2, 0, 0); b.sphere(0.8, '#e6dcc6', x, 10.6, z * 1.03, 1, 1, 0.5); }
      for (const z of [-7.4, 7.4]) { b.cyl(0.1, 0.12, 4, '#2b2b2b', x, 17.8, z, 5); b.sphere(0.32, '#fff3c8', x, 20, z); }
    }
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ボルドーのブルス広場: U 字の古典の建物、マンサード屋根、三美神の噴水 ----------
  bourse() {
    const grp = new THREE.Group(), b = new Builder();
    const S = '#e9dfc6';
    const fac = (rx, ry) => lam(classicTex(rx, ry, { stone: S, arch: true, tall: 0.6, pilaster: true, balcony: true }));
    // 中央の棟 (背面) と左右の棟 (広場に向けて少し開く)
    wallBox(grp, 60, 17, 16, 0, 0, -50, fac, 4.4, 5.6);
    roofMesh(grp, 60, 16.5, 7, 0, 17, -50, 0, 6);
    b.box(26, 4, 1.5, S, 0, 19, -41.6); b.add(new THREE.CylinderGeometry(0.01, 14, 5, 3, 1), S, 0, 23, -41.8, 0, 0, 0, 1, 1, 0.3);
    for (const sx of [-1, 1]) {
      const g2 = new THREE.Group();
      wallBox(g2, 90, 17, 16, 0, 0, 0, fac, 4.4, 5.6);
      roofMesh(g2, 90, 16.5, 7, 0, 17, 0, 0, 6);
      g2.position.set(sx * 70, 0, -20); g2.rotation.y = -sx * 0.32;
      grp.add(g2);
    }
    for (let k = 0; k < 9; k++) dormer(b, -24 + k * 6, 17, -43.5, 0, 1.6, 2.8, S);
    // 三美神の噴水 (円い池、台座、3 人の像)
    b.cyl(9, 9, 0.8, '#cfc6b1', 0, 0.4, 5, 28); b.cyl(8, 8, 0.6, '#7fa6c2', 0, 0.75, 5, 28);
    b.cyl(1.6, 2.2, 6, '#d9d0bb', 0, 3.6, 5, 12);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; b.cyl(0.35, 0.45, 2.4, '#6b6a66', Math.cos(a) * 0.6, 7.8, 5 + Math.sin(a) * 0.6, 8); b.sphere(0.32, '#6b6a66', Math.cos(a) * 0.6, 9.2, 5 + Math.sin(a) * 0.6); }
    b.cyl(0.8, 0.8, 0.5, '#6b6a66', 0, 10.4, 5, 10);
    b.box(200, 0.15, 100, '#c9bfa8', 0, 0.08, -10);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- 水鏡: 薄い水を張った花崗岩の広場 ----------
  miroir() {
    const grp = new THREE.Group(), b = new Builder();
    b.box(132, 0.2, 44, '#3a3d42', 0, 0.1, 0);
    for (let k = 0; k < 40; k++) b.box(0.3, 0.05, 0.3, '#c9d2d8', -64 + k * 3.3, 0.22, 0);
    grp.add(b.mesh());
    const m = new THREE.Mesh(new THREE.PlaneGeometry(130, 42), new THREE.MeshPhongMaterial({ color: '#9fb8c8', shininess: 120, specular: '#ffffff', transparent: true, opacity: 0.85 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.24; grp.add(m);
    // ミスト (霧)
    const mist = new THREE.Mesh(new THREE.BoxGeometry(110, 1.5, 30), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false }));
    mist.position.set(0, 1, 0); grp.add(mist);
    return grp;
  },

  // ---------- ノルマンディーの牛 (白に茶・黒のぶち、目のまわりの「めがね」) ----------
  cows() {
    const grp = new THREE.Group();
    const patch = (seed) => canvasTex(128, 64, (g, W, H) => {
      g.fillStyle = '#f4efe6'; g.fillRect(0, 0, W, H);
      let a = seed;
      const R = () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let k = 0; k < 9; k++) { g.fillStyle = R() < 0.6 ? '#6b3a22' : '#2a1d16'; g.beginPath(); g.ellipse(R() * W, R() * H, 8 + R() * 18, 6 + R() * 12, R() * 3, 0, Math.PI * 2); g.fill(); }
    });
    const white = lam(null, '#f4efe6'), dark = lam(null, '#4a2a1a'), pink = lam(null, '#e8b4a4'), hornM = lam(null, '#e8dcc0');
    const pats = [lam(patch(5)), lam(patch(82)), lam(patch(159))];
    for (let k = 0; k < 7; k++) {
      const cow = new THREE.Group(), mat = pats[k % 3];
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); body.scale.set(0.75, 0.72, 1.25); body.position.y = 1.25; cow.add(body);
      const hip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.4), mat); hip.position.set(0, 1.35, -0.6); cow.add(hip);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.9, 10), mat); neck.position.set(0, 1.55, 1.25); neck.rotation.x = 1.0; cow.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.75), white); head.position.set(0, 1.45 - (k % 2) * 0.6, 1.75); head.rotation.x = 0.5 + (k % 2) * 0.6; cow.add(head);
      for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), dark); eye.position.set(s * 0.22, 0.12, 0.05); head.add(eye); const ear = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.14), mat); ear.position.set(s * 0.35, 0.2, -0.2); head.add(ear); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), hornM); horn.position.set(s * 0.16, 0.32, -0.25); head.add(horn); }
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.2), pink); muzzle.position.set(0, -0.12, 0.42); head.add(muzzle);
      for (const [x, z] of [[-0.42, 0.75], [0.42, 0.75], [-0.42, -0.95], [0.42, -0.95]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 1.0, 8), white); leg.position.set(x, 0.5, z); cow.add(leg); const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.22), dark); hoof.position.set(x, 0.06, z); cow.add(hoof); }
      const udder = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), pink); udder.position.set(0, 0.62, -0.7); cow.add(udder);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), white); tail.position.set(0, 1.2, -1.75); tail.rotation.x = 0.2; cow.add(tail);
      cow.position.set((k * 13) % 40 - 20, 0, -((k * 7) % 25)); cow.rotation.y = k * 1.3;
      grp.add(cow);
    }
    // リンゴの木 (ノルマンディーの果樹園)
    const b = new Builder();
    for (const [x, z] of [[-26, -20], [24, -8], [-8, -30], [12, -34]]) { b.cyl(0.25, 0.3, 2, '#5a4632', x, 1, z, 6); b.sphere(2.4, '#5a8a38', x, 3.6, z, 1, 0.8, 1); for (let k = 0; k < 6; k++) b.sphere(0.12, '#c8282a', x + Math.cos(k) * 2, 3 + Math.sin(k * 2) * 0.8, z + Math.sin(k) * 2); }
    grp.add(b.mesh());
    return grp;
  },
};
