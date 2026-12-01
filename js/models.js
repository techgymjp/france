// 3D モデル (選手・名所・バナー)。単純な形を組み合わせて、色は頂点カラーで 1 つのメッシュにまとめる
import * as THREE from '../vendor/three.module.min.js';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const col = new THREE.Color();

// 形のリスト → 1 つのジオメトリ
export class Builder {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    tmpE.set(rx, ry, rz); tmpQ.setFromEuler(tmpE); tmpS.set(sx, sy, sz); tmpP.set(x, y, z);
    tmpM.compose(tmpP, tmpQ, tmpS);
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(tmpM);
    this.parts.push([g, color]);
    return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(rt, rb, h, color, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz); }
  cone(r, h, color, x, y, z, seg = 8, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y, z, 0, ry, 0); }
  sphere(r, color, x, y, z, sx = 1, sy = 1, sz = 1, seg = 8) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(4, seg >> 1)), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  dome(r, color, x, y, z, seg = 10) { return this.add(new THREE.SphereGeometry(r, seg, 6, 0, Math.PI * 2, 0, Math.PI / 2), color, x, y, z); }
  build() {
    let n = 0;
    for (const [g] of this.parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3);
    let o = 0;
    for (const [g, c] of this.parts) {
      const p = g.attributes.position.array, nn = g.attributes.normal.array;
      pos.set(p, o * 3); nor.set(nn, o * 3);
      col.set(c);
      for (let i = 0; i < g.attributes.position.count; i++) { cl[(o + i) * 3] = col.r; cl[(o + i) * 3 + 1] = col.g; cl[(o + i) * 3 + 2] = col.b; }
      o += g.attributes.position.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    geo.computeBoundingSphere();
    return geo;
  }
  mesh(mat = VMAT) { return new THREE.Mesh(this.build(), mat); }
}
export const VMAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const VMAT_DS = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

// ---------- 選手 ----------
// 前が +z、上が +y。原点は地面 (2 つの車輪の真ん中)
const SKIN = '#e9b48a', SHORTS = '#151515', TIRE = '#1a1a1a', FRAME = '#d0d0d0';
const riderGeoCache = new Map();
export function riderBodyGeo(c1, c2, frameCol = FRAME) {
  const key = c1 + c2 + frameCol;
  if (riderGeoCache.has(key)) return riderGeoCache.get(key);
  const b = new Builder();
  const wheel = new THREE.TorusGeometry(0.33, 0.028, 5, 18);
  b.add(wheel, TIRE, 0, 0.34, 0.5, 0, Math.PI / 2, 0);
  b.add(wheel, TIRE, 0, 0.34, -0.5, 0, Math.PI / 2, 0);
  // ホイール (ディスク風に薄く)
  b.cyl(0.3, 0.3, 0.02, '#555', 0, 0.34, 0.5, 12, 0, 0, Math.PI / 2);
  b.cyl(0.3, 0.3, 0.02, '#555', 0, 0.34, -0.5, 12, 0, 0, Math.PI / 2);
  // フレーム
  b.box(0.04, 0.04, 0.62, frameCol, 0, 0.62, 0.05, -0.18, 0, 0);
  b.box(0.04, 0.5, 0.04, frameCol, 0, 0.58, -0.12, 0.3, 0, 0);
  b.box(0.04, 0.04, 0.55, frameCol, 0, 0.42, -0.27, 0.35, 0, 0);
  b.box(0.04, 0.45, 0.04, frameCol, 0, 0.55, 0.42, -0.35, 0, 0);
  b.box(0.06, 0.04, 0.24, '#111', 0, 0.86, -0.2);           // サドル
  b.box(0.42, 0.035, 0.035, '#111', 0, 0.84, 0.48);          // ハンドル
  // 体 (前かがみ)
  b.box(0.36, 0.2, 0.62, c1, 0, 1.08, 0.08, 0.42, 0, 0);       // 胴 (ジャージ)
  b.box(0.38, 0.08, 0.3, c2, 0, 1.2, 0.0, 0.42, 0, 0);          // 胸のライン
  b.box(0.34, 0.22, 0.22, SHORTS, 0, 0.92, -0.18);              // お尻
  b.box(0.08, 0.08, 0.36, c1, 0.2, 1.08, 0.36, 0.9, 0, 0);      // 腕
  b.box(0.08, 0.08, 0.36, c1, -0.2, 1.08, 0.36, 0.9, 0, 0);
  b.box(0.06, 0.06, 0.2, SKIN, 0.2, 0.94, 0.48, 1.2, 0, 0);
  b.box(0.06, 0.06, 0.2, SKIN, -0.2, 0.94, 0.48, 1.2, 0, 0);
  b.sphere(0.12, SKIN, 0, 1.36, 0.42);                          // 頭
  b.sphere(0.15, c2, 0, 1.42, 0.38, 1, 0.75, 1.35);              // ヘルメット
  b.box(0.2, 0.05, 0.05, '#222', 0, 1.36, 0.53);                // サングラス
  // 影
  b.cyl(0.42, 0.42, 0.005, '#000', 0, 0.01, 0, 10);
  const g = b.build();
  riderGeoCache.set(key, g);
  return g;
}
let legGeo = null;
export function riderLegGeo() {
  if (legGeo) return legGeo;
  const b = new Builder();
  // 腰を原点に、ペダルへ向かう足 (太もも + すね + 靴)
  b.box(0.13, 0.42, 0.15, SHORTS, 0, -0.18, 0.06, 0.25, 0, 0);
  b.box(0.1, 0.4, 0.1, SKIN, 0, -0.5, 0.0, -0.15, 0, 0);
  b.box(0.1, 0.07, 0.22, '#fafafa', 0, -0.72, 0.05);
  legGeo = b.build();
  return legGeo;
}
// 選手 1 人 (体 + 左右の足)
export function makeRider(c1, c2, frameCol) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(riderBodyGeo(c1, c2, frameCol), VMAT);
  g.add(body);
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(riderLegGeo(), VMAT);
    l.position.set(0.11 * s, 0.92, -0.16);
    g.add(l);
    legs.push(l);
  }
  g.userData = { body, legs, c1, c2 };
  return g;
}
export function setRiderColors(g, c1, c2, frameCol) {
  if (g.userData.c1 === c1 && g.userData.c2 === c2) return;
  g.userData.body.geometry = riderBodyGeo(c1, c2, frameCol);
  g.userData.c1 = c1; g.userData.c2 = c2;
}
export function pedal(g, phase) {
  const [a, b] = g.userData.legs;
  a.rotation.x = Math.sin(phase) * 0.55;
  b.rotation.x = Math.sin(phase + Math.PI) * 0.55;
  a.position.y = 0.92 + Math.cos(phase) * 0.03;
  b.position.y = 0.92 - Math.cos(phase) * 0.03;
}

// ---------- テクスチャ ----------
export function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
// 横断幕
export function bannerTex(text, bg, fg, style = '') {
  return canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (style === 'polka') { g.fillStyle = '#d6001c'; for (let y = 10; y < h; y += 26) for (let x = (y / 26) % 2 ? 22 : 8; x < w; x += 30) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }
    if (style === 'checker') { const s = 16; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#111' : '#fff'; g.fillRect(x, y, s, s); } g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(70, 18, w - 140, h - 36); }
    g.fillStyle = fg; g.font = 'bold 54px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (style === 'polka') { g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeText(text, w / 2, h / 2 + 3, w - 24); }
    g.fillText(text, w / 2, h / 2 + 3, w - 24);
  });
}

// アーチ (道をまたぐ横断幕)。幅 w の道の上
export function makeArch(w, text, bg, fg, style, h = 5.2) {
  const g = new THREE.Group();
  const b = new Builder();
  b.box(0.35, h, 0.35, '#e8e8e8', -w / 2 - 0.4, h / 2, 0);
  b.box(0.35, h, 0.35, '#e8e8e8', w / 2 + 0.4, h / 2, 0);
  g.add(b.mesh());
  const tex = bannerTex(text, bg, fg, style);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 1.2, 0.3), [VMAT_side(bg), VMAT_side(bg), VMAT_side(bg), VMAT_side(bg), new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex })]);
  m.position.y = h - 0.4;
  g.add(m);
  return g;
}
const sideMats = new Map();
function VMAT_side(c) { if (!sideMats.has(c)) sideMats.set(c, new THREE.MeshLambertMaterial({ color: c })); return sideMats.get(c); }
// フラム・ルージュ (残り1km): 赤い三角の旗
export function makeFlammeRouge(w, text) {
  const g = makeArch(w, text, '#d6001c', '#fff', '', 5.0);
  const b = new Builder();
  b.add(new THREE.ConeGeometry(0.9, 1.6, 3), '#d6001c', 0, 3.3, 0, Math.PI, 0, 0, 1, 1, 0.15);
  g.add(b.mesh());
  return g;
}
// 看板 (道ばた)
export function makeSign(text, bg = '#ffffff', fg = '#111', w = 2.2, h = 1.1, pole = 1.6) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, pole + h / 2, 6), VMAT_side('#888'));
  p.position.y = (pole + h / 2) / 2;
  g.add(p);
  const tex = canvasTex(256, 128, (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = fg; c.font = 'bold 44px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = String(text).split('\n');
    lines.forEach((ln, i) => c.fillText(ln, W / 2, H / 2 + (i - (lines.length - 1) / 2) * 46, W - 20));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.position.y = pole + h / 2;
  g.add(m);
  return g;
}

// ---------- 名所 ----------
// 原点が建物の足もと。+z が道の方を向くように置く
const STONE = '#d9cdb0', STONE2 = '#c4b38f', ROOF = '#5b6770', SLATE = '#4a5560', WHITE = '#f4f1ea', RED = '#b5462c';
function castleTower(b, x, z, r, h, wall = STONE2, roof = SLATE, coneRoof = true) {
  b.cyl(r, r * 1.05, h, wall, x, h / 2, z, 10);
  if (coneRoof) b.cone(r * 1.25, r * 2.4, roof, x, h + r * 1.2, z, 10);
  else { b.cyl(r * 1.12, r * 1.12, 0.8, wall, x, h + 0.4, z, 10); }
}
export const LANDMARKS = {
  // サグラダ・ファミリア: 細長い尖塔がたくさん
  sagrada(b) {
    b.box(40, 30, 60, '#c9b48d', 0, 15, 0);
    const sp = [[-14, -24, 95], [-5, -26, 105], [5, -26, 105], [14, -24, 95], [-14, 24, 98], [-5, 26, 107], [5, 26, 107], [14, 24, 98], [0, 0, 172], [-12, 8, 135], [12, 8, 135], [-12, -8, 135], [12, -8, 135], [0, 18, 138]];
    for (const [x, z, h] of sp) { b.cyl(2.2, 4, h * 0.82, '#bfa77c', x, h * 0.41, z, 8); b.cone(2.6, h * 0.22, '#a88f62', x, h * 0.82 + h * 0.11, z, 8); }
    b.sphere(3, '#e9e0c8', 0, 176, 0);
  },
  harbor(b) {
    for (let k = 0; k < 5; k++) { b.box(3, 1.2, 12, '#f5f5f5', -20 + k * 10, 0.6, 30); b.cyl(0.12, 0.12, 14, '#ddd', -20 + k * 10, 7, 30, 5); }
    b.cyl(1.4, 1.8, 60, '#9a8a70', 0, 30, -10, 10); b.sphere(2.8, '#c4a970', 0, 62, -10); // コロンブスの塔
  },
  palau(b) { // モンジュイックの国立宮殿
    b.box(70, 22, 30, '#d8c9a3', 0, 11, 0); b.dome(12, '#bfae86', 0, 22, 0); b.cyl(1.5, 1.5, 6, '#bfae86', 0, 33, 0);
    for (const x of [-30, 30, -20, 20]) { b.cyl(2.5, 2.5, 30, '#d8c9a3', x, 15, -10, 8); b.cone(3, 6, '#bfae86', x, 33, -10, 8); }
    for (let k = 0; k < 8; k++) b.box(70 - k * 4, 1, 3, '#cfc2a3', 0, k * 0.6, 17 + k * 3);
  },
  tower(b) { // 通信塔 (モンジュイック)
    b.cyl(0.8, 1.2, 70, '#f2f2f2', 0, 35, 0, 8, 0.32, 0, 0);
    b.box(8, 1, 1, '#e6e6e6', 0, 3, 8);
  },
  arena(b) { b.cyl(40, 40, 22, '#b8664a', 0, 11, 0, 32); b.cyl(36, 36, 23, '#d9a17c', 0, 11.5, 0, 32); for (const x of [-30, 30]) { b.cyl(2, 2, 34, '#d9a17c', x, 17, 20, 8); b.cone(2.5, 6, RED, x, 37, 20, 8); } },
  amphitheater(b) { // タラゴナのローマ円形劇場
    for (let k = 0; k < 5; k++) b.add(new THREE.CylinderGeometry(30 - k * 4, 30 - k * 4, 2, 24, 1, true, 0, Math.PI), '#d4be93', 0, k * 2 + 1, 0);
    b.box(60, 1, 20, '#c9b38a', 0, 0.5, 10);
  },
  monastery(b) { b.box(50, 18, 30, '#cbb990', 0, 9, 0); b.box(52, 3, 32, '#9a5a40', 0, 19, 0, 0, 0, 0); b.box(8, 40, 8, '#cbb990', 20, 20, 0); b.cone(6, 10, '#9a5a40', 20, 45, 0, 4, Math.PI / 4); b.box(60, 60, 40, '#a18e6d', 0, 30, -40); },
  fort(b) { b.box(80, 8, 80, '#a89878', 0, 4, 0); for (const [x, z] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) b.cyl(7, 8, 10, '#a89878', x, 5, z, 5); },
  skistation(b) {
    for (let k = 0; k < 6; k++) { const x = -40 + k * 16, h = 8 + (k % 3) * 4; b.box(12, h, 10, '#8d6e53', x, h / 2, -k * 4); b.add(new THREE.CylinderGeometry(0.01, 9, 5, 4, 1), '#4e4e4e', x, h + 2.5, -k * 4, 0, Math.PI / 4, 0, 1, 1, 0.8); }
    for (let k = 0; k < 8; k++) b.cyl(0.25, 0.3, 12, '#777', 60 + k * 2, 6 + k * 9, -60 - k * 22, 5);
  },
  cite(b) { // カルカソンヌのシテ: 城壁 + とんがり屋根の塔がたくさん
    b.box(260, 4, 160, '#a89a7c', 0, 2, -60);
    const ring = [];
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; ring.push([Math.cos(a) * 110, Math.sin(a) * 60 - 60]); }
    for (let k = 0; k < ring.length; k++) {
      const [x, z] = ring[k], [x2, z2] = ring[(k + 1) % ring.length];
      const len = Math.hypot(x2 - x, z2 - z);
      b.box(len, 14, 3.5, STONE, (x + x2) / 2, 11, (z + z2) / 2, 0, -Math.atan2(z2 - z, x2 - x), 0);
      castleTower(b, x, z, 4.5, 20, STONE, SLATE);
    }
    const ring2 = [];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ring2.push([Math.cos(a) * 80, Math.sin(a) * 42 - 60]); }
    for (const [x, z] of ring2) castleTower(b, x, z, 5, 26, STONE2, SLATE);
    b.box(40, 22, 30, STONE2, 10, 15, -60); castleTower(b, 30, -50, 6, 34, STONE2, SLATE); castleTower(b, -8, -70, 5, 30, STONE2, SLATE);
    b.box(30, 18, 14, STONE2, -40, 13, -60); b.cone(10, 16, SLATE, -40, 30, -60, 4, Math.PI / 4); // 大聖堂
  },
  foix(b) { // 岩山の上のフォワ城 (3つの塔)
    b.sphere(45, '#7b7563', 0, 0, 0, 1, 0.9, 0.8, 10);
    b.box(40, 10, 14, STONE2, 0, 42, 0);
    castleTower(b, -18, 0, 5, 26, STONE2, SLATE, false);
    b.box(10, 30, 10, STONE2, 2, 50, 0); b.box(11, 2, 11, STONE2, 2, 66, 0);
    castleTower(b, 20, 2, 6, 34, STONE2, SLATE, false);
  },
  castle(b) { b.box(30, 14, 20, STONE, 0, 7, 0); castleTower(b, -15, -10, 4, 20); castleTower(b, 15, -10, 4, 20); castleTower(b, -15, 10, 4, 18); castleTower(b, 15, 10, 4, 18); b.add(new THREE.CylinderGeometry(0.01, 15, 8, 4, 1), SLATE, 0, 18, 0, 0, Math.PI / 4, 0, 1, 1, 0.7); },
  chateaupau(b) { b.box(50, 20, 22, STONE, 0, 10, 0); castleTower(b, -25, 0, 7, 32, STONE2, SLATE); castleTower(b, 25, 0, 6, 26, STONE2, SLATE); b.box(30, 26, 10, STONE2, 0, 13, -10); },
  picdumidi(b) { // ピック・デュ・ミディの天文台 (山の上)
    b.cone(900, 1300, '#7a7a7a', 0, 650, 0, 9); b.cone(330, 480, '#f5f7fa', 0, 1060, 0, 9);
    b.cyl(30, 30, 40, '#e8e8e8', 0, 1300, 0, 10); b.dome(22, '#ffffff', -20, 1320, 0); b.dome(16, '#ffffff', 25, 1320, 10); b.cyl(4, 6, 110, '#dddddd', 0, 1370, -10, 8);
  },
  giant(b) { // トゥールマレーの頂上の自転車選手の像
    b.box(3, 2, 3, '#777', 0, 1, 0);
    b.box(0.6, 2.4, 3.2, '#aaaaaa', 0, 3.2, 0, 0.1, 0, 0);
    b.add(new THREE.TorusGeometry(1.0, 0.12, 5, 14), '#999', 0, 3.2, 1.6, 0, Math.PI / 2, 0); b.add(new THREE.TorusGeometry(1.0, 0.12, 5, 14), '#999', 0, 3.2, -1.6, 0, Math.PI / 2, 0);
    b.box(0.9, 2, 1.2, '#999', 0, 5, 0.2, 0.5, 0, 0); b.sphere(0.5, '#999', 0, 6.4, 0.9);
  },
  cirque(b) { // ガヴァルニー圏谷: 巨大な岩壁の半円 + 滝
    for (let k = 0; k < 16; k++) {
      const a = Math.PI * (0.1 + 0.8 * (k / 15));
      const x = Math.cos(a) * 1200, z = -Math.sin(a) * 900;
      b.box(260, 900 + (k % 3) * 80, 160, k % 2 ? '#8a8578' : '#958f80', x, 450, z, 0, -a + Math.PI / 2, 0);
      b.box(262, 120, 162, '#f2f4f7', x, 940 + (k % 3) * 80, z, 0, -a + Math.PI / 2, 0);
    }
    b.box(18, 800, 6, '#e8f4ff', 60, 420, -840);
  },
  bourse(b) { // ボルドーのブルス広場 (横に長い18世紀の建物)
    b.box(220, 16, 20, '#e3d7bb', 0, 8, 0); b.box(222, 6, 18, ROOF, 0, 19, -1, 0, 0, 0);
    b.box(40, 22, 22, '#e3d7bb', 0, 11, 2); b.box(40, 4, 20, ROOF, 0, 24, 2);
    for (let k = -10; k <= 10; k++) b.box(3, 5, 0.5, '#7d8a98', k * 10, 8, 10.3);
    b.cyl(1.6, 2.2, 22, '#dccfb2', 0, 11, 40, 10); // 三美神の噴水
  },
  miroir(b) { b.box(130, 0.08, 40, '#9fc3dd', 0, 0.04, 0); },
  pontdepierre(b) { // ガロンヌ川にかかる石の橋 (アーチが並ぶ)
    b.box(500, 2.5, 15, '#b88a63', 0, 11, 0);
    for (let k = 0; k < 17; k++) b.box(6, 10, 15, '#c09670', -240 + k * 30, 5, 0);
    for (let k = 0; k < 34; k++) b.cyl(0.25, 0.25, 4, '#333', -245 + k * 15, 14, 7, 5);
  },
  domes(b) { // ペリグーのサン・フロン大聖堂 (ビザンチン風のドーム)
    b.box(60, 18, 60, '#e8e0c8', 0, 9, 0);
    for (const [x, z] of [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]]) { b.dome(9, '#d9d0b8', x, 18, z); b.cyl(1.3, 1.3, 4, '#d9d0b8', x, 28, z, 8); b.cone(1.6, 3, '#d9d0b8', x, 31.5, z, 8); }
    b.box(10, 50, 10, '#e2d9bf', -30, 25, 28); b.cone(6, 14, '#e2d9bf', -30, 57, 28, 10);
  },
  church(b) { b.box(12, 10, 24, STONE, 0, 5, 0); b.add(new THREE.CylinderGeometry(0.01, 9, 6, 4, 1), SLATE, 0, 13, 0, 0, Math.PI / 4, 0, 1, 1, 1.9); b.box(5, 22, 5, STONE, 0, 11, 13); b.cone(3.6, 12, SLATE, 0, 28, 13, 8); },
  cathedral(b) { b.box(30, 26, 80, '#cdbf9e', 0, 13, 0); b.add(new THREE.CylinderGeometry(0.01, 22, 14, 4, 1), SLATE, 0, 33, 0, 0, Math.PI / 4, 0, 1, 1, 3.4); b.box(16, 52, 16, '#cdbf9e', 0, 26, 42); b.box(17, 3, 17, '#bfb08d', 0, 53, 42); },
  opera(b) { b.box(70, 18, 30, '#efe6cc', 0, 9, 0); b.dome(10, '#8aa59a', -20, 18, 0); b.dome(10, '#8aa59a', 20, 18, 0); },
  viaduct(b) { b.box(400, 4, 8, '#9e9686', 0, 60, 0); for (let k = 0; k < 9; k++) b.box(6, 60, 8, '#a39b8b', -180 + k * 45, 30, 0); },
  puymary(b) { // ピュイ・マリー (ピラミッドのような緑の火山)
    b.cone(700, 900, '#6f8f4a', 0, 450, 0, 5); b.cone(180, 220, '#7c8c5a', 0, 790, 0, 5); b.cone(800, 600, '#5e7d3c', 900, 300, -400, 7);
  },
  cows(b) {
    for (let k = 0; k < 7; k++) { const x = (k * 13) % 40 - 20, z = -(k * 7) % 25; const c = k % 3 ? '#8b3a1e' : '#f1ece2'; b.box(1, 1, 2, c, x, 1, z); b.box(0.6, 0.6, 0.7, c, x, 1.4, z + 1.2); for (const [a, bb] of [[-0.35, -0.7], [0.35, -0.7], [-0.35, 0.7], [0.35, 0.7]]) b.box(0.18, 0.6, 0.18, '#3b2a20', x + a, 0.3, z + bb); }
  },
  circuit(b) { // マニクールのサーキット: グランドスタンド
    b.box(140, 14, 18, '#b0b8c0', 0, 7, -10, 0.3, 0, 0); b.box(142, 1, 22, '#e53935', 0, 16, -12, 0.0, 0, 0);
    for (let k = 0; k < 14; k++) b.box(8, 2, 0.3, k % 2 ? '#e53935' : '#ffffff', -65 + k * 10, 1, 4);
    b.box(30, 6, 8, '#eeeeee', 80, 3, 0);
  },
  lion(b) { // ベルフォールのライオン (城塞の岩に彫られた巨大な赤砂岩のライオン)
    b.box(80, 40, 30, '#8b6b52', 0, 20, -10);
    const L = '#b3674a';
    b.box(22, 8, 6, L, 0, 22, 6); b.sphere(6, L, 12, 30, 7, 1.2, 1.4, 0.7); b.sphere(4.5, L, 16, 29, 9, 1, 1, 0.6);
    b.box(14, 5, 6, L, -6, 28, 6); b.box(4, 10, 5, L, 13, 21, 8); b.box(4, 6, 5, L, -9, 20, 8); b.cyl(1, 1, 12, L, -15, 25, 7, 6, 0, 0, 0.8);
  },
  citadel(b) { b.box(160, 30, 60, '#8b7d68', 0, 15, -20); b.box(70, 14, 40, '#a39480', 0, 37, -30); b.box(6, 14, 6, '#ffffff', 30, 51, -30); },
  alsace(b) { // アルザスの木組みの家
    for (let k = 0; k < 6; k++) { const x = -40 + k * 15, c = ['#f3d9a4', '#e9b8a8', '#cfe3c4', '#f6e7b8', '#d9c4e6', '#f2c9a0'][k]; b.box(11, 10, 10, c, x, 5, 0); b.add(new THREE.CylinderGeometry(0.01, 8.5, 7, 4, 1), '#8f3b24', x, 13.5, 0, 0, Math.PI / 4, 0, 1, 1, 0.85); for (const y of [3, 7]) b.box(11.1, 0.4, 10.1, '#5a3a24', x, y, 0); }
  },
  radar(b) { b.cyl(4, 5, 10, '#dddddd', 0, 5, 0, 10); b.sphere(6, '#ffffff', 0, 13, 0); },
  montblanc(b) { // モンブラン山群 (はるか遠く)
    b.cone(2600, 2400, '#8a8f99', 0, 1200, 0, 9); b.cone(1500, 1400, '#f6f8fb', 0, 1700, 0, 9);
    b.cone(1800, 1700, '#8a8f99', -2600, 850, 400, 7); b.cone(900, 800, '#f6f8fb', -2600, 1300, 400, 7);
    b.cone(1600, 1900, '#7d828c', 2400, 950, 300, 6); b.cone(700, 850, '#f6f8fb', 2400, 1480, 300, 6);
  },
  meije(b) { b.cone(1600, 2200, '#73767d', 0, 1100, 0, 5); b.cone(800, 1100, '#f6f8fb', 0, 1650, 0, 5); b.cone(1200, 1600, '#6b6e75', 1700, 800, 200, 6); b.cone(500, 700, '#f6f8fb', 1700, 1250, 200, 6); },
  ecrinspeak(b) { b.cone(1500, 2000, '#7a7d84', 0, 1000, 0, 6); b.cone(700, 900, '#f6f8fb', 0, 1550, 0, 6); },
  granier(b) { // グラニエ山の切り立った石灰岩の崖
    b.box(600, 450, 200, '#c9c3b2', 0, 225, -100, 0, 0.1, 0); b.box(620, 30, 220, '#5f7d3e', 0, 460, -100, 0, 0.1, 0);
  },
  cross(b) { b.box(0.5, 8, 0.5, '#555', 0, 4, 0); b.box(3, 0.5, 0.5, '#555', 0, 6, 0); b.box(3, 2, 3, '#888', 0, 1, 0); },
  desgrange(b) { // ガリビエのアンリ・デグランジュ記念碑
    b.box(3, 1.2, 2, '#9d9789', 0, 0.6, 0); b.box(1.6, 4, 1, '#bdb6a6', 0, 3, 0); b.box(1.2, 1.2, 0.2, '#6d6555', 0, 3.6, 0.6);
  },
  leman(b) { // レマン湖の対岸 (スイスの山々)
    for (let k = 0; k < 9; k++) { const x = -4000 + k * 1000, h = 1100 + (k % 3) * 350; b.cone(900, h, '#7d8a8f', x, h / 2, -2000 - (k % 2) * 500, 7); b.cone(330, h * 0.33, '#f2f5f8', x, h * 0.84, -2000 - (k % 2) * 500, 7); }
  },
  palace(b) { b.box(70, 22, 24, '#f1ead6', 0, 11, 0); b.box(72, 6, 26, '#8a6b55', 0, 25, 0); for (const x of [-30, 30]) { b.box(10, 34, 10, '#f1ead6', x, 17, 0); b.cone(7, 10, '#8a6b55', x, 39, 0, 4, Math.PI / 4); } },
  chateau(b) { b.box(80, 16, 24, '#e7dcc4', 0, 8, 0); b.box(82, 6, 26, SLATE, 0, 19, 0); for (const x of [-40, 40]) { b.box(14, 22, 26, '#e7dcc4', x, 11, 0); b.box(15, 8, 27, SLATE, x, 26, 0); } },
  eiffel(b) { // エッフェル塔
    const C = '#7a5c45';
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(6, 62, 6, C, sx * 24, 28, sz * 24, sz * -0.38, 0, sx * 0.38);
    b.box(52, 4, 52, C, 0, 57, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(4, 62, 4, C, sx * 12, 88, sz * 12, sz * -0.18, 0, sx * 0.18);
    b.box(26, 3, 26, C, 0, 116, 0);
    b.cyl(2.5, 9, 150, C, 0, 190, 0, 4, 0, Math.PI / 4, 0);
    b.cyl(1.2, 1.2, 20, C, 0, 274, 0, 6);
    for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.add(new THREE.TorusGeometry(18, 2, 4, 12, Math.PI), C, sx * 25, 0, sz * 25, 0, sz ? 0 : Math.PI / 2, 0);
  },
  arc(b) { // 凱旋門 (道をまたぐ)
    const C = '#e2d8bf';
    b.box(9, 34, 22, C, -14, 17, 0); b.box(9, 34, 22, C, 14, 17, 0); b.box(37, 16, 22, C, 0, 42, 0); b.box(38, 2, 23, '#d4c8aa', 0, 34, 0);
    b.box(37, 1.5, 22.5, '#d0c4a6', 0, 49.5, 0);
  },
  sacrecoeur(b) { // サクレ・クール寺院 (白いドーム)
    const C = '#f6f3ec';
    b.box(60, 30, 70, '#c9c4b8', 0, 15, 0);
    b.box(40, 22, 50, C, 0, 41, 0); b.cyl(10, 12, 16, C, 0, 60, 0, 12); b.dome(12, C, 0, 68, 0); b.cyl(2, 2, 10, C, 0, 82, 0, 8); b.cone(2.5, 6, C, 0, 90, 0, 8);
    for (const [x, z] of [[-15, 18], [15, 18], [-15, -18], [15, -18]]) { b.cyl(4, 4, 8, C, x, 56, z, 10); b.dome(4.2, C, x, 60, z); }
    b.box(8, 50, 8, C, 0, 47, -30); b.dome(5, C, 0, 72, -30);
  },
  louvre(b) { b.box(240, 22, 24, '#ddd2b6', 0, 11, -40); b.box(242, 6, 26, SLATE, 0, 25, -40); b.add(new THREE.ConeGeometry(25, 21, 4), '#a9c7d8', 0, 10.5, 30, 0, Math.PI / 4, 0); },
  lake() {}, sea() {}, river() {}, pyreneesrange() {},
};

export function makeLandmark(kind) {
  const f = LANDMARKS[kind];
  if (!f) return null;
  const b = new Builder();
  f(b);
  if (!b.parts.length) return null;
  return b.mesh();
}
