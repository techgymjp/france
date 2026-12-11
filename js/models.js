// 3D モデル (選手・名所・バナー)。単純な形を組み合わせて、色は頂点カラーで 1 つのメッシュにまとめる
import * as THREE from '../vendor/three.module.min.js';
import { LM_PARIS } from './lm/paris.js';
import { LM_WEST } from './lm/west.js';
import { LM_SOUTH } from './lm/south.js';
import { LM_EAST } from './lm/east.js';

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
  // ---------- スペシャルステージ (さいたま) の名所 ----------
  superarena(b) { // さいたまスーパーアリーナ: 銀色の大きな箱 + ガラスの正面 + 端の高い棟
    b.box(170, 40, 110, '#c3c7cc', 0, 20, 0);
    b.box(176, 4, 116, '#e3e6ea', 0, 41, 0, 0.05, 0, 0);
    b.box(60, 66, 64, '#aeb4bb', -62, 33, -12); b.box(62, 3, 66, '#d9dde1', -62, 67, -12);
    b.box(150, 32, 2, '#6f94b4', 10, 17, 56);
    for (let k = 0; k < 16; k++) b.box(1.2, 32, 3, '#e8eaec', -65 + k * 10, 17, 57);
    b.box(150, 3, 6, '#e8eaec', 10, 34, 56);
    b.box(130, 2, 34, '#d6d1c7', 10, 1, 74);
    for (const x of [-40, 0, 40]) { b.box(1, 9, 1, '#555', x, 4.5, 88); b.box(8, 3, 0.5, '#1d4f9a', x, 8, 88); }
  },
  arenathru(b) { // さいたまスーパーアリーナの中を通り抜ける (道をまたぐ。x は道の横、z は道の向き)
    const S = '#c3c7cc', IN = '#8d9298';
    for (const sx of [-1, 1]) {
      b.box(70, 40, 130, S, sx * 47, 20, 0);
      b.box(1, 9.6, 128, IN, sx * 12.2, 4.8, 0);                       // 中の壁
      b.box(68, 32, 2, '#6f94b4', sx * 47, 17, -66);                  // ガラスの正面
      for (let k = 0; k < 7; k++) b.box(1.2, 32, 3, '#e8eaec', sx * (16 + k * 10), 17, -67);
      for (let k = 0; k < 8; k++) b.box(0.8, 3, 0.8, '#1d4fa3', sx * 11, 1.5, -60 + k * 16); // 中の柱
    }
    b.box(24, 30, 130, S, 0, 25, 0);
    b.box(24, 0.6, 128, '#5f646a', 0, 9.9, 0);                         // 天井
    for (let k = 0; k < 12; k++) b.box(18, 0.2, 1.2, '#fff6d8', 0, 9.5, -60 + k * 11); // 照明
    b.box(176, 4, 140, '#e3e6ea', 0, 42, 0, 0.05, 0, 0);
    b.box(60, 66, 64, '#aeb4bb', -62, 33, -20); b.box(62, 3, 66, '#d9dde1', -62, 67, -20);
    b.box(26, 4, 1.5, '#1d4fa3', 0, 12, -66); b.box(26, 4, 1.5, '#1d4fa3', 0, 12, 66); // 入口の青い帯
  },
  shintoshin(b) { // さいたま新都心のガラスのビル群
    for (const [x, z, h, w] of [[-45, 0, 135, 34], [5, -25, 115, 32], [50, 8, 98, 30], [-5, 38, 64, 40], [85, -30, 80, 28]]) {
      b.box(w, h, w * 0.85, '#8ea8bc', x, h / 2, z);
      for (let y = 6; y < h; y += 4) b.box(w + 0.4, 0.5, w * 0.85 + 0.4, '#d5dce2', x, y, z);
      b.box(w * 0.6, 6, w * 0.5, '#c9ced3', x, h + 3, z);
    }
  },
  keyaki(b) { // けやきひろば: 2 階の高さの広場にケヤキの木がならぶ
    b.box(100, 7, 70, '#b9b2a6', 0, 3.5, 0);
    b.box(104, 1.2, 74, '#d9d4ca', 0, 7.4, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const x = -40 + i * 16, z = -24 + j * 16;
      b.cyl(0.5, 0.7, 6, '#5a4a3a', x, 10.5, z, 6);
      b.sphere(5.5, j % 2 ? '#4f7f3a' : '#5c8c42', x, 16, z, 1, 0.8, 1, 8);
    }
    b.box(90, 34, 26, '#9db4c6', 0, 17, -50);
  },
  torii(b) { // 氷川神社の大鳥居
    const R = '#c8442c', K = '#232323';
    for (const x of [-9, 9]) { b.cyl(1.0, 1.15, 16, R, x, 8, 0, 12); b.cyl(1.5, 1.5, 1.2, K, x, 0.6, 0, 12); }
    b.box(27, 1.4, 2.4, K, 0, 16.9, 0); b.box(24, 1.1, 2.0, R, 0, 15.7, 0);
    b.box(22, 0.9, 1.2, R, 0, 12.6, 0); b.box(1.2, 2.6, 0.7, R, 0, 14.1, 0);
    for (let k = 0; k < 6; k++) for (const x of [-16, 16]) { b.cyl(0.4, 0.5, 5, '#5a4a3a', x, 2.5, -10 - k * 12, 6); b.sphere(4.5, '#3f6f32', x, 7.5, -10 - k * 12, 1, 1.1, 1, 8); }
  },
  // ---------- 新しいステージの名所 ----------
  versailles(b) { // ヴェルサイユ宮殿: 横に長い石造りの宮殿 + 金色の門
    const S = '#e6dcc2', R = '#4b5560';
    b.box(240, 22, 30, S, 0, 11, -60); b.box(242, 5, 32, R, 0, 24.5, -60);
    for (const x of [-100, 100]) { b.box(30, 22, 90, S, x, 11, -10); b.box(32, 5, 92, R, x, 24.5, -10); }
    b.box(60, 26, 34, S, 0, 13, -40); b.box(62, 6, 36, R, 0, 29, -40);
    for (let k = -11; k <= 11; k++) { b.box(4, 7, 0.5, '#5f7387', k * 10, 9, -44.6); b.box(4, 7, 0.5, '#5f7387', k * 10, 17, -44.6); }
    b.box(120, 0.2, 80, '#cfc3a5', 0, 0.1, 20); // 石畳の前庭
    for (let k = -14; k <= 14; k++) b.box(0.25, 3.4, 0.25, '#2b2b2b', k * 2.2, 1.7, 62); // 黒い柵
    for (let k = -14; k <= 14; k++) b.cone(0.18, 0.5, '#d4af37', k * 2.2, 3.6, 62, 4);
    b.box(10, 6, 0.6, '#d4af37', 0, 4.5, 62); b.box(2, 1.6, 0.6, '#d4af37', 0, 8.2, 62); // 金の門
    b.box(6, 4, 6, '#9a8a6e', 0, 2, 25); b.box(2, 4, 2, '#7a6a50', 0, 6, 25); b.box(3.2, 3, 2, '#7a6a50', 0, 9, 25); // ルイ14世の騎馬像の台
  },
  rouen(b) { // ルーアン大聖堂: ゴシックの正面と鋳鉄の尖塔
    const S = '#cfc3a5';
    b.box(36, 30, 110, S, 0, 15, -40); b.add(new THREE.CylinderGeometry(0.01, 26, 18, 4, 1), '#5d6670', 0, 39, -40, 0, Math.PI / 4, 0, 1, 1, 3.0);
    b.box(56, 44, 12, S, 0, 22, 18);
    for (const x of [-22, 22]) { b.box(12, 64, 12, S, x, 32, 18); b.box(13, 2, 13, '#bfb08d', x, 64, 18); }
    for (let k = -3; k <= 3; k++) b.cone(1.2, 10, S, k * 6, 49, 24, 4);
    b.cyl(9, 9, 3, '#6a5a8a', 0, 30, 24.2, 16, Math.PI / 2, 0, 0); // バラ窓
    b.box(14, 30, 14, '#bfb08d', 0, 45, -10); b.cyl(1.5, 7, 80, '#3d4148', 0, 100, -10, 8); // 鋳鉄の尖塔
  },
  etretat(b) { // エトルタ: 白い断崖とアーチ (ポルト・ダヴァル) と針岩
    const W = '#ece9df', G = '#6f9e44';
    b.box(420, 80, 220, W, -120, 40, -120); b.box(422, 3, 222, G, -120, 81.5, -120);
    b.box(80, 80, 60, W, 140, 40, 20); b.box(82, 3, 62, G, 140, 81.5, 20);
    b.box(30, 46, 60, W, 140, 57, -30); b.box(30, 22, 60, W, 140, 11, -45); // アーチの上と足
    b.cone(9, 70, W, 175, 35, -70, 6); // 針岩 (エギーユ)
    b.box(600, 1.5, 120, '#d8d2c0', 0, 0.75, 90); // 小石の浜
  },
  pontnormandie(b) { // ノルマンディー橋: 斜張橋
    b.box(1600, 3, 24, '#d9d9d9', 0, 52, 0);
    for (const x of [-430, 430]) {
      b.box(6, 215, 6, '#ece8dd', x - 6, 107, 0, 0, 0, 0.03); b.box(6, 215, 6, '#ece8dd', x + 6, 107, 0, 0, 0, -0.03);
      for (let k = 1; k <= 12; k++) { const L = k * 32; b.box(0.6, Math.hypot(L, 160), 0.6, '#f4f4f4', x + L / 2, 132, 0, 0, 0, Math.atan2(L, 160)); b.box(0.6, Math.hypot(L, 160), 0.6, '#f4f4f4', x - L / 2, 132, 0, 0, 0, -Math.atan2(L, 160)); }
    }
    for (let k = -7; k <= 7; k++) b.box(8, 50, 10, '#cfcfcf', k * 100, 25, 0);
  },
  chambord(b) { // シャンボール城: 円塔と、屋根の上にたくさんの小塔・煙突
    const S = '#efe9da', R = '#4b5560';
    b.box(150, 20, 110, S, 0, 10, -20);
    for (const [x, z] of [[-75, -75], [75, -75], [-75, 35], [75, 35]]) { b.cyl(13, 13, 28, S, x, 14, z, 16); b.cone(15, 18, R, x, 37, z, 16); b.cyl(2, 2, 10, S, x, 50, z, 8); b.cone(2.4, 5, R, x, 57, z, 8); }
    b.box(70, 30, 70, S, 0, 15, -20);
    for (const [x, z] of [[-30, -50], [30, -50], [-30, 10], [30, 10]]) { b.cyl(11, 11, 34, S, x, 17, z, 14); b.cone(12, 14, R, x, 41, z, 14); }
    for (let k = 0; k < 26; k++) { const x = -32 + (k % 7) * 11, z = -48 + Math.floor(k / 7) * 18; const h = 6 + (k % 3) * 4; b.box(2.4, h, 2.4, S, x, 44 + h / 2, z); b.cone(1.8, 3, R, x, 46 + h, z, 4); }
    b.cyl(8, 8, 14, S, 0, 50, -20, 12); b.cone(6, 10, R, 0, 62, -20, 12); b.cyl(1.5, 1.5, 12, S, 0, 72, -20, 8);
    b.box(240, 0.2, 60, '#7aa5c9', 0, 0.1, 70);
  },
  chenonceau(b) { // シュノンソー城: 川をまたぐアーチのギャラリー
    const S = '#f1ecdf', R = '#4b5560';
    b.box(400, 0.3, 120, '#6f9cbf', 0, 0.1, 0); // 川
    b.box(110, 13, 16, S, 0, 12, 0); b.box(112, 5, 18, R, 0, 20.5, 0);
    for (let k = 0; k < 6; k++) b.box(8, 7, 16, S, -45 + k * 18, 3.5, 0);
    for (let k = 0; k < 12; k++) b.box(2.5, 2.5, 0.4, '#5f7387', -50 + k * 9, 13, 8.1);
    b.box(30, 22, 30, S, -70, 11, 0); b.add(new THREE.CylinderGeometry(0.01, 22, 14, 4, 1), R, -70, 29, 0, 0, Math.PI / 4, 0, 1, 1, 1);
    for (const [x, z] of [[-85, -15], [-55, -15], [-85, 15], [-55, 15]]) { b.cyl(4, 4, 22, S, x, 11, z, 12); b.cone(5, 10, R, x, 27, z, 12); }
    b.cyl(7, 7, 24, S, -110, 12, 10, 14); b.cone(8, 12, R, -110, 30, 10, 14); // マルクの塔
  },
  ramparts(b) { // サン＝マロの城壁と旧市街
    const G = '#8f8a80';
    b.box(300, 14, 10, G, 0, 7, 0);
    for (let k = -3; k <= 3; k++) { b.cyl(8, 9, 18, G, k * 48, 9, 2, 12); }
    for (let k = 0; k < 14; k++) { const x = -140 + k * 21; b.box(18, 24, 18, '#b9b2a4', x, 12, -18); b.add(new THREE.CylinderGeometry(0.01, 14, 8, 4, 1), '#4b5560', x, 28, -18, 0, Math.PI / 4, 0, 1, 1, 1); b.box(2, 5, 2, '#b9b2a4', x + 5, 30, -18); }
    b.box(14, 20, 40, '#a8a095', 20, 34, -40); b.cone(6, 40, '#4b5560', 20, 64, -55, 8); // サン＝ヴァンサン大聖堂の尖塔
  },
  lighthouse(b) { // 灯台 (白と赤)
    b.box(30, 8, 30, '#8a857a', 0, 4, 0);
    for (let k = 0; k < 6; k++) b.cyl(5 - k * 0.4, 5.2 - k * 0.4, 7, k % 2 ? '#d22' : '#fafafa', 0, 8 + 3.5 + k * 7, 0, 14);
    b.cyl(3.2, 3.2, 4, '#eeeeee', 0, 52, 0, 12); b.cyl(3, 3, 3, '#ffeeaa', 0, 55.5, 0, 12); b.cone(3.6, 3, '#333', 0, 58.5, 0, 12);
  },
  menhir(b) { for (let k = 0; k < 6; k++) b.box(1.6 + (k % 2), 4 + (k % 3) * 1.5, 1.2, '#8d8a82', k * 6 - 15, 2.5, (k % 3) * 3, 0.05 * k, k, 0.03 * (k - 3)); },
  larochelle(b) { // ラ・ロシェル旧港の2つの塔
    const S = '#d8cdb3';
    b.box(200, 0.3, 80, '#5b8fb5', 0, 0.1, 20);
    b.cyl(12, 13, 34, S, -40, 17, 20, 16); b.cyl(11, 11, 6, S, -40, 37, 20, 16); b.box(4, 6, 4, S, -36, 42, 20); // サン・ニコラの塔
    b.cyl(9, 10, 26, S, 40, 13, 20, 16); b.cone(9, 14, '#6b6b6b', 40, 33, 20, 16); b.cyl(2, 2, 10, S, 40, 45, 20, 8); // ラ・シェーヌの塔
    b.cyl(4, 5, 70, S, -110, 35, -20, 8); b.cone(5, 14, S, -110, 77, -20, 8); // ランタンの塔
    for (let k = 0; k < 6; k++) { b.box(2, 0.8, 7, '#ffffff', -10 + k * 5, 0.5, 40); b.cyl(0.1, 0.1, 9, '#ccc', -10 + k * 5, 5, 40, 5); }
  },
  sernin(b) { // サン・セルナン大聖堂: レンガの八角形の鐘楼
    const B = '#c9785a';
    b.box(40, 22, 110, B, 0, 11, -20); b.add(new THREE.CylinderGeometry(0.01, 26, 10, 4, 1), '#a6553a', 0, 27, -20, 0, Math.PI / 4, 0, 1, 1, 3.2);
    b.box(70, 18, 26, B, 0, 9, -20);
    for (let k = 0; k < 5; k++) b.cyl(11 - k * 1.6, 11.5 - k * 1.6, 9, k % 2 ? '#d9886a' : B, 0, 26 + k * 9, -20, 8);
    b.cone(3.5, 18, '#b5654a', 0, 79, -20, 8);
  },
  capitole(b) { // キャピトル: ピンク色の長い正面と柱
    const B = '#d98c74';
    b.box(130, 20, 16, B, 0, 10, 0); b.box(130, 3, 17, '#e8d8c0', 0, 21.5, 0);
    for (let k = -4; k <= 4; k++) b.box(1.6, 14, 1.6, '#efe6d6', k * 5, 9, 8.6);
    b.box(46, 5, 2, '#efe6d6', 0, 18, 8.6);
    b.box(160, 0.15, 70, '#c9b79a', 0, 0.08, 45);
    for (let k = -5; k <= 5; k++) b.box(3, 4, 0.4, '#5f7387', k * 11, 10, 8.3);
  },
  bikes(b) { // オービスク峠の巨大な自転車のオブジェ
    const ring = (x, col) => {
      b.add(new THREE.TorusGeometry(2.2, 0.25, 6, 20), col, x, 2.4, -2.6, 0, Math.PI / 2, 0); b.add(new THREE.TorusGeometry(2.2, 0.25, 6, 20), col, x, 2.4, 2.6, 0, Math.PI / 2, 0);
      b.box(0.4, 0.4, 5, col, x, 4.6, 0, -0.1, 0, 0); b.box(0.4, 3.6, 0.4, col, x, 3.6, -0.8, 0.3, 0, 0); b.box(0.4, 0.4, 1.4, '#111', x, 5.6, -1.4); b.box(1.8, 0.3, 0.3, '#111', x, 5.4, 2.4);
    };
    ring(-5, '#f7d000'); ring(0, '#ffffff'); ring(5, '#1aa04a');
  },
  romanesque(b) { // アンドラのロマネスク様式の教会と鐘楼
    const S = '#8a7d68';
    b.box(10, 8, 20, S, 0, 4, 0); b.add(new THREE.CylinderGeometry(0.01, 8, 3, 4, 1), '#4a4a48', 0, 9.5, 0, 0, Math.PI / 4, 0, 1, 1, 1.9);
    b.cyl(4.5, 4.5, 4, S, 0, 2, 10, 14);
    b.cyl(3, 3, 20, S, 7, 10, -6, 12); b.cone(3.4, 2, '#4a4a48', 7, 21, -6, 12);
    for (let k = 0; k < 3; k++) b.box(0.5, 1.4, 0.4, '#2a2a2a', 7, 9 + k * 4, -3);
  },
  flamingos(b) {
    b.box(200, 0.2, 100, '#8fb4c9', 0, 0.1, 0);
    for (let k = 0; k < 30; k++) { const x = ((k * 37) % 120) - 60, z = ((k * 53) % 60) - 30; b.box(0.05, 0.9, 0.05, '#e88a9a', x, 0.55, z); b.sphere(0.32, '#f4a3b4', x, 1.15, z, 0.8, 0.7, 1.4); b.box(0.05, 0.55, 0.05, '#f4a3b4', x, 1.55, z + 0.3, 0.3, 0, 0); b.sphere(0.1, '#f4a3b4', x, 1.85, z + 0.4); }
  },
  pontdugard(b) { // ポン・デュ・ガール: 3段のアーチの水道橋
    const S = '#d9c28f';
    b.box(400, 1, 60, '#6f9a86', 0, 0.5, 0);
    const tier = (y, h, n, w) => { const sp = 360 / n; b.box(360, h * 0.25, 7, S, 0, y + h * 0.875, 0); for (let k = 0; k <= n; k++) b.box(sp - w, h * 0.75, 7, S, -180 + k * sp, y + h * 0.375, 0); };
    tier(0, 22, 6, 18); tier(22, 20, 11, 15); tier(42, 7, 35, 7.5);
    b.box(360, 2, 3, '#c9b07a', 0, 50, 0);
  },
  lesbaux(b) { // レ・ボー: 岩山の上の城塞跡
    b.box(220, 45, 70, '#cfc3a5', 0, 22, -10, 0, 0.1, 0); b.box(120, 18, 50, '#d8ccb0', -20, 52, -10, 0, 0.05, 0);
    b.box(10, 18, 10, '#c4b796', 20, 68, -10); b.box(30, 8, 6, '#c4b796', -30, 64, 10);
    for (let k = 0; k < 7; k++) { b.box(8, 7, 8, '#e6d6b4', -80 + k * 10, 48, 15); b.add(new THREE.CylinderGeometry(0.01, 6, 2.5, 4, 1), '#c4664a', -80 + k * 10, 52.8, 15, 0, Math.PI / 4, 0, 1, 1, 1); }
  },
  papes(b) { // アヴィニョン教皇庁宮殿: 巨大なゴシックの要塞
    const S = '#d6c8a6';
    b.box(110, 40, 90, S, 0, 20, -30);
    for (const [x, z, h] of [[-55, 15, 52], [55, 15, 50], [-55, -75, 48], [55, -75, 55], [0, 15, 46], [-20, -75, 60]]) { b.box(14, h, 14, S, x, h / 2, z); for (let k = -1; k <= 1; k++) b.box(3, 3, 14.2, S, x + k * 5, h + 1.5, z); }
    for (let k = -4; k <= 4; k++) b.box(6, 30, 1, '#c8b993', k * 12, 15, 15.2);
    b.box(30, 38, 30, '#cdbf9c', 80, 19, -40); b.cyl(4, 4, 12, '#cdbf9c', 80, 44, -40, 10); b.sphere(3, '#d4af37', 80, 53, -40); // ドン大聖堂と金の聖母像
  },
  pontavignon(b) { // サン・ベネゼ橋 (途中で切れた橋)
    const S = '#d6c8a6';
    b.box(400, 0.3, 140, '#6f98a8', 0, 0.1, 0);
    for (let k = 0; k < 4; k++) { b.box(32, 4, 8, S, -150 + k * 34, 12, 0); b.box(8, 10, 9, S, -134 + k * 34, 5, 0); }
    b.box(8, 8, 8, S, -150 + 18, 18, 0); b.box(10, 5, 9, '#c9b993', -150 + 18, 23.5, 0); // 礼拝堂
  },
  ventoux(b) { // ヴァントゥー山頂の観測所 (赤と白の塔)
    b.box(26, 10, 18, '#e8e4da', 0, 5, -6);
    b.cyl(5, 6, 24, '#f2f2f2', 0, 22, -6, 14);
    for (let k = 0; k < 5; k++) b.cyl(3 - k * 0.3, 3.1 - k * 0.3, 5, k % 2 ? '#d22' : '#fafafa', 0, 36.5 + k * 5, -6, 12);
    b.cyl(0.4, 0.4, 12, '#999', 0, 66, -6, 6);
    b.box(6, 3, 0.6, '#ffffff', -14, 2, 8); b.box(0.2, 2, 0.2, '#999', -14, 1, 8);
  },
  fourviere(b) { // フルヴィエール大聖堂 (丘の上の白い聖堂、4つの塔)
    b.sphere(120, '#5f8a45', 0, -60, 0, 1.6, 1, 1.2, 12);
    const W = '#f0ece2';
    b.box(36, 24, 66, W, 0, 72, 0); b.add(new THREE.CylinderGeometry(0.01, 26, 8, 4, 1), '#8d8d8a', 0, 88, 0, 0, Math.PI / 4, 0, 1, 1, 2);
    for (const [x, z] of [[-18, 30], [18, 30], [-18, -30], [18, -30]]) { b.box(9, 44, 9, W, x, 82, z); for (let k = -1; k <= 1; k++) b.box(2, 3, 9.2, W, x + k * 3, 105, z); }
    b.cyl(4, 6, 50, '#c9c6bd', 60, 85, 0, 4); // メタリックタワー
  },
  bastille(b) { // グルノーブルのバスティーユとロープウェイの「バブル」
    b.box(200, 120, 100, '#7d8a66', 0, 60, -40, 0, 0.2, 0); b.box(60, 14, 30, '#a8a08c', 20, 127, -40);
    for (let k = 0; k < 4; k++) b.sphere(2.2, '#cfe6f2', -70 + k * 30, 20 + k * 28, 20, 1, 1, 1);
    b.box(0.2, 150, 0.2, '#555', -30, 75, 20, 0, 0, -0.95);
  },
  aiguillemidi(b) { // エギーユ・デュ・ミディ: 鋭い岩峰と展望台
    b.cone(1200, 2400, '#7a7d84', 0, 1200, -200, 6); b.cone(500, 900, '#f4f7fa', 0, 1950, -200, 6);
    b.cone(260, 900, '#6e7178', 300, 2600, -300, 5); b.cone(120, 300, '#f4f7fa', 300, 2900, -300, 5);
    b.cyl(14, 18, 60, '#d6d6d6', 300, 3080, -300, 8); b.cyl(3, 3, 60, '#e8e8e8', 300, 3140, -300, 6);
    b.cone(1400, 3000, '#7d828c', -1800, 1500, -1600, 7); b.cone(800, 1500, '#f6f8fb', -1800, 2250, -1600, 7); // モンブラン本峰
  },
  glacier(b) { // ボソン氷河: 谷へ流れ落ちる白い氷の舌
    b.add(new THREE.BoxGeometry(220, 30, 1400), '#e8f1f8', 0, 400, -700, -0.42, 0, 0); b.add(new THREE.BoxGeometry(120, 34, 400), '#d8e8f4', 0, 120, -60, -0.35, 0, 0);
    for (let k = 0; k < 8; k++) b.box(2, 1.5, 120, '#b8d2e6', -80 + k * 22, 300 + k * 20, -500, -0.42, 0, 0);
  },
  hospices(b) { // オスピス・ド・ボーヌ: 色とりどりのうろこ模様の屋根瓦
    const W = '#efe6d2';
    b.box(70, 10, 18, W, 0, 5, 0); b.box(18, 10, 50, W, 26, 5, -30);
    const tiles = (x, z, w, d, ry) => { for (let i = 0; i < 6; i++) for (let j = 0; j < Math.floor(w / 4); j++) { const c = ['#c8a020', '#2e6b3a', '#a8321e', '#111111'][(i + j * 2) % 4]; b.add(new THREE.BoxGeometry(4, 0.6, d / 6), c, x - w / 2 + 2 + j * 4, 11 + i * 1.6, z - d / 2 + d / 12 + (i * d) / 12, -0.9, ry, 0); } };
    tiles(0, 0, 70, 18, 0);
    for (let k = 0; k < 6; k++) { b.box(4, 5, 4, W, -28 + k * 11, 16, 9); b.cone(3.2, 4, '#a8321e', -28 + k * 11, 20.5, 9, 4); }
    b.box(5, 26, 5, W, -32, 13, -2); b.cone(3.2, 10, '#3d4148', -32, 31, -2, 8);
  },
  champagnehouse(b) { // エペルネのシャンパーニュ大通りの邸宅
    for (let k = 0; k < 4; k++) {
      const x = -90 + k * 60, W = ['#efe7d4', '#f3ead6', '#e9dcc4', '#efe2cc'][k];
      b.box(40, 16, 22, W, x, 8, 0); b.box(42, 6, 24, '#4b5560', x, 19, 0);
      for (let j = -3; j <= 3; j++) { b.box(3, 4.5, 0.4, '#5f7387', x + j * 5.5, 5, 11.1); b.box(3, 4.5, 0.4, '#5f7387', x + j * 5.5, 12, 11.1); }
      b.box(46, 1.6, 0.3, '#2b2b2b', x, 1, 20); b.box(5, 3, 0.4, '#d4af37', x, 1.8, 20.2);
    }
  },
  windmill(b) { // ヴェルズネーの風車
    b.cyl(4, 5, 12, '#ece6d8', 0, 6, 0, 14); b.cone(5, 5, '#6b5a4a', 0, 14.5, 0, 14);
    for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(1.2, 13, 0.3), '#e0d8c8', 0, 13, 5.3, 0, 0, k * Math.PI / 2 + 0.3);
  },
  strasbourg(b) { // ストラスブール大聖堂: 赤い砂岩、片方だけの尖塔
    const R = '#b8735e';
    b.box(40, 34, 110, R, 0, 17, -50); b.add(new THREE.CylinderGeometry(0.01, 30, 12, 4, 1), '#6b4a3e', 0, 40, -50, 0, Math.PI / 4, 0, 1, 1, 3.4);
    b.box(56, 66, 16, R, 0, 33, 10);
    for (let k = -3; k <= 3; k++) b.box(1.2, 44, 0.6, '#a2614d', k * 6, 30, 18.2);
    b.cyl(9, 9, 3, '#6a5a8a', 0, 40, 18.4, 18, Math.PI / 2, 0, 0); // バラ窓
    b.box(16, 26, 16, R, -18, 79, 10); b.cyl(5, 9, 34, R, -18, 109, 10, 8); b.cone(3, 16, R, -18, 134, 10, 8); // 北の尖塔
  },
  koenigsbourg(b) { // オー・クニグスブール城: 山の上の赤い城
    b.cone(700, 520, '#4f7a3c', 0, 260, 0, 9);
    const R = '#b06850';
    b.box(80, 26, 24, R, 0, 530, 0); b.add(new THREE.CylinderGeometry(0.01, 50, 14, 4, 1), '#8a4030', 0, 550, 0, 0, Math.PI / 4, 0, 1, 1, 0.45);
    b.box(12, 50, 12, R, 10, 545, 0); b.cone(8, 12, '#8a4030', 10, 576, 0, 4, Math.PI / 4);
  },
  stanislas(b) { // ナンシーのスタニスラス広場: 金色の鉄柵と市庁舎
    const S = '#e9dfc8';
    b.box(140, 0.15, 110, '#d9cdb4', 0, 0.08, -40);
    b.box(100, 20, 18, S, 0, 10, -100); b.box(102, 2, 19, '#d6caaf', 0, 21, -100);
    for (let k = -6; k <= 6; k++) b.box(3, 6, 0.4, '#5f7387', k * 7, 11, -90.8);
    for (const x of [-62, 62]) { b.box(4, 12, 0.6, '#1d1d1d', x, 6, -10); b.box(12, 1.2, 0.6, '#d4af37', x, 12.5, -10); b.cone(1.2, 3, '#d4af37', x, 14.5, -10, 6); b.box(0.5, 10, 6, '#d4af37', x, 6, -14); }
    b.box(3, 6, 3, '#e0d6c0', 0, 3, -40); b.box(1.6, 3, 1.6, '#4a4a4a', 0, 7.5, -40); // スタニスラス像
  },
  chantilly(b) { // シャンティイ城: 水に浮かぶルネサンスの城
    const S = '#efe7d4', R = '#4b5560';
    b.box(300, 0.3, 200, '#6f9cbf', 0, 0.1, -40);
    b.box(90, 16, 60, S, 0, 9, -60); b.box(92, 6, 62, R, 0, 20, -60);
    for (const [x, z] of [[-45, -30], [45, -30], [-45, -90], [45, -90], [0, -30]]) { b.cyl(6, 6, 24, S, x, 12, z, 12); b.cone(7, 10, R, x, 29, z, 12); }
    b.box(30, 26, 20, S, 20, 13, -95); b.cone(4, 20, R, 20, 36, -95, 8);
    b.box(40, 8, 30, '#d8cdb4', 0, 2, -10); // 石の橋
    b.box(16, 4, 4, '#a8a29a', 0, 4, 20); b.box(2.5, 4, 1.6, '#4a4a4a', 0, 8, 20); // 騎馬像
  },
  notredame(b) { // ノートルダム大聖堂: 2つの四角い塔と尖塔、シテ島
    const S = '#d9cfb6';
    b.box(200, 2, 80, '#bfb6a0', 0, 1, -30);
    b.box(46, 34, 120, S, 0, 17, -60); b.add(new THREE.CylinderGeometry(0.01, 30, 14, 4, 1), '#4b5560', 0, 41, -60, 0, Math.PI / 4, 0, 1, 1, 3.6);
    b.box(46, 44, 16, S, 0, 22, 0);
    for (const x of [-15, 15]) b.box(15, 68, 15, S, x, 34, 0);
    b.cyl(7, 7, 2.5, '#6a5a8a', 0, 30, 8.2, 18, Math.PI / 2, 0, 0);
    for (let k = -2; k <= 2; k++) b.box(5, 9, 0.6, '#7d7465', k * 7.5, 6, 8.2);
    b.cone(4, 40, '#5d6670', 0, 62, -50, 8);
    for (let k = 0; k < 6; k++) b.box(1, 14, 3, S, 23, 18, -30 - k * 14, 0, 0, -0.5); // 飛梁
  },
  lake() {}, sea() {}, river() {}, pyreneesrange() {},
};

export function makeLandmark(kind) {
  // 地域ごとのファイルの名所 (細かく作り直したもの) を優先
  const ex = LM_PARIS[kind] || LM_WEST[kind] || LM_SOUTH[kind] || LM_EAST[kind];
  if (ex) return ex();
  if (kind === 'versailles') return makeVersailles();
  if (kind === 'rouen') return makeRouen();
  const f = LANDMARKS[kind];
  if (!f) return null;
  const b = new Builder();
  f(b);
  if (!b.parts.length) return null;
  return b.mesh();
}

// ---------- ヴェルサイユ宮殿 (大理石の中庭 Cour de Marbre を正面から) ----------
// 赤レンガの壁にクリーム色の石の付け柱と窓枠、アーチの窓と金の枠、胸像の飾り、
// 青いスレートのマンサード屋根と金の飾り・丸い屋根窓、屋根の欄干と彫像、
// 中央の棟の金の時計・金のバルコニー・赤大理石の柱、白黒の大理石の中庭、金の門
export function vTex(w, h, draw, rx = 1, ry = 1) {
  const t = canvasTex(w, h, draw, true);
  t.repeat.set(rx, ry);
  return t;
}
export function drawBrickBay(g, W, H, opts = {}) {
  // レンガ
  g.fillStyle = '#b0503a'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? -10 : 0; x < W; x += 20) { const v = Math.random() * 30 - 15; g.fillStyle = `rgb(${176 + v},${82 + v * 0.6},${58 + v * 0.5})`; g.fillRect(x + 1, y + 1, 18, 6); }
  // 石の付け柱 (左右) と、階の帯
  const P = W * 0.13;
  for (const x of [0, W - P]) { g.fillStyle = '#e9dcc0'; g.fillRect(x, 0, P, H); for (let y = 0; y < H; y += 22) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x, y, P, 2); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + P - 3, 0, 3, H); }
  g.fillStyle = '#e4d6b8'; g.fillRect(0, H - 18, W, 18); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, H - 18, W, 3);
  g.fillStyle = '#e4d6b8'; g.fillRect(0, 0, W, 12);
  // アーチの窓 (金色の枠)
  const ww = W * 0.36, wh = H * 0.56, x0 = (W - ww) / 2, y0 = H * 0.3;
  g.fillStyle = '#e9dcc0'; g.beginPath(); g.rect(x0 - 10, y0, ww + 20, wh + 8); g.arc(W / 2, y0, ww / 2 + 10, Math.PI, 0); g.fill();
  g.fillStyle = '#c99a2e'; g.beginPath(); g.rect(x0 - 3, y0, ww + 6, wh + 2); g.arc(W / 2, y0, ww / 2 + 3, Math.PI, 0); g.fill();
  const gl = g.createLinearGradient(0, y0 - ww / 2, 0, y0 + wh); gl.addColorStop(0, '#5f7488'); gl.addColorStop(0.5, '#8ea2b2'); gl.addColorStop(1, '#2f3c48');
  g.fillStyle = gl; g.beginPath(); g.rect(x0 + 3, y0, ww - 6, wh - 4); g.arc(W / 2, y0, ww / 2 - 3, Math.PI, 0); g.fill();
  g.strokeStyle = '#d9a63a'; g.lineWidth = 3;
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 3, y0 + (wh * k) / 4); g.lineTo(x0 + ww - 3, y0 + (wh * k) / 4); g.stroke(); }
  g.beginPath(); g.moveTo(W / 2, y0 - ww / 2 + 3); g.lineTo(W / 2, y0 + wh); g.stroke();
  // 窓の上の飾り: 胸像 / 要石 (かなめいし)
  g.fillStyle = '#efe4cc'; g.beginPath(); g.moveTo(W / 2 - 12, y0 - ww / 2 - 10); g.lineTo(W / 2 + 12, y0 - ww / 2 - 10); g.lineTo(W / 2 + 8, y0 - ww / 2 + 10); g.lineTo(W / 2 - 8, y0 - ww / 2 + 10); g.fill();
  if (opts.bust) {
    for (const bx of [P + (x0 - P) / 2, W - P - (x0 - P) / 2]) {
      g.fillStyle = '#e9dcc0'; g.beginPath(); g.ellipse(bx, H * 0.3, 15, 24, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7a6a58'; g.beginPath(); g.ellipse(bx, H * 0.3, 11, 19, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f1e8d6'; g.beginPath(); g.arc(bx, H * 0.27, 6, 0, 7); g.fill(); g.fillRect(bx - 8, H * 0.3, 16, 12);
      g.fillStyle = '#e9dcc0'; g.fillRect(bx - 12, H * 0.37, 24, 5);
    }
  }
  if (opts.balcony) { g.fillStyle = '#1e1a14'; g.fillRect(x0 - 6, y0 + wh - 30, ww + 12, 4); for (let x = x0 - 6; x < x0 + ww + 6; x += 6) g.fillRect(x, y0 + wh - 30, 2, 30); g.fillStyle = '#c99a2e'; for (let x = x0; x < x0 + ww; x += 12) { g.beginPath(); g.arc(x + 6, y0 + wh - 14, 4, 0, 7); g.fill(); } }
}
export function makeVersailles() {
  const grp = new THREE.Group();
  const lam = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map, color, ...extra });
  const BAY = 4.6, FL = 7.2;
  // 壁 (レンガのスパンをくり返す)。正面と裏だけに絵を貼る
  const wall = (w, h, d, x, z, ry, bays, floors, opts) => {
    const t = vTex(256, 400, (g, W, H) => drawBrickBay(g, W, H, opts), bays, floors);
    const side = lam(vTex(256, 400, (g, W, H) => drawBrickBay(g, W, H, opts), Math.max(1, Math.round(d / BAY)), floors));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, lam(null, '#3b4a66'), lam(null, '#b0503a'), lam(t), lam(t)]);
    m.position.set(x, h / 2, z); m.rotation.y = ry;
    grp.add(m);
    return m;
  };
  // 屋根 (マンサード、青いスレートと金の飾り・丸い屋根窓)
  const roofTex = vTex(256, 128, (g, W, H) => {
    g.fillStyle = '#44557a'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 10) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, 0, 2, H); }
    g.fillStyle = '#d4a83a'; g.fillRect(0, 0, W, 10); for (let x = 6; x < W; x += 16) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 5, 0); g.lineTo(x + 10, 10); g.fill(); }
    // 丸い屋根窓 (オイユ・ド・ブフ)
    for (const x of [W * 0.25, W * 0.75]) { g.fillStyle = '#d4a83a'; g.beginPath(); g.arc(x, H * 0.55, 22, 0, 7); g.fill(); g.fillStyle = '#e9dcc0'; g.beginPath(); g.arc(x, H * 0.55, 17, 0, 7); g.fill(); g.fillStyle = '#2f3c48'; g.beginPath(); g.arc(x, H * 0.55, 12, 0, 7); g.fill(); g.fillStyle = '#d4a83a'; g.fillRect(x - 3, H * 0.55 - 34, 6, 12); }
  }, 1, 1);
  const roof = (len, depth, x, y, z, ry) => {
    const t = roofTex.clone(); t.needsUpdate = true; t.repeat.set(len / 9, 1);
    const g = new THREE.CylinderGeometry(depth * 0.32, depth * 0.5, 6, 4, 1);
    g.rotateY(Math.PI / 4);
    const m = new THREE.Mesh(g, [lam(t), lam(null, '#3b4a66'), lam(null, '#3b4a66')]);
    m.scale.set(len / (depth * 0.707), 1, 1);
    m.position.set(x, y + 3, z); m.rotation.y = ry;
    grp.add(m);
    // 金の棟飾り
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(len * 0.45, 0.6, 0.5), lam(null, '#d4a83a'));
    ridge.position.set(x, y + 6.2, z); ridge.rotation.y = ry; grp.add(ridge);
  };
  // 屋根の欄干と彫像
  const balustrade = (len, x, y, z, ry) => {
    const b = new Builder();
    b.box(len, 0.35, 1.2, '#e9dcc0', 0, 0.2, 0); b.box(len, 0.3, 1.3, '#e9dcc0', 0, 1.3, 0);
    for (let k = -len / 2 + 0.4; k < len / 2; k += 0.55) b.cyl(0.15, 0.2, 0.8, '#e6d8bc', k, 0.75, 0, 6);
    for (let k = -len / 2 + 2; k < len / 2; k += 4.6) { b.box(0.9, 0.5, 0.9, '#e9dcc0', k, 1.7, 0); b.cyl(0.32, 0.38, 1.6, '#efe6d2', k, 2.75, 0, 7); b.sphere(0.3, '#efe6d2', k, 3.75, 0); b.box(0.2, 0.9, 0.2, '#efe6d2', k + 0.35, 3.2, 0, 0, 0, -0.5); }
    const m = b.mesh(); m.position.set(x, y, z); m.rotation.y = ry; grp.add(m);
  };
  // ---- 中庭を囲むコの字: 中央の棟 + 左右の翼 ----
  const H2 = FL * 2;
  const cw = 13 * BAY, wl = 12 * BAY, D = 14;
  wall(cw, H2, D, 0, -wl / 2 - D / 2, 0, 13, 2, { bust: true });
  wall(D, H2, wl, -cw / 2 + D / 2, 0, 0, 1, 2, { bust: true });
  wall(D, H2, wl, cw / 2 - D / 2, 0, 0, 1, 2, { bust: true });
  // 翼の中庭側の面 (窓が中庭を向くように、薄い壁を重ねる)
  wall(wl, H2, 0.3, -cw / 2 + D + 0.16, 0, Math.PI / 2, 12, 2, { bust: true });
  wall(wl, H2, 0.3, cw / 2 - D - 0.16, 0, -Math.PI / 2, 12, 2, { bust: true });
  roof(cw, D, 0, H2, -wl / 2 - D / 2, 0);
  roof(wl, D, -cw / 2 + D / 2, H2, 0, Math.PI / 2);
  roof(wl, D, cw / 2 - D / 2, H2, 0, Math.PI / 2);
  balustrade(cw, 0, H2, -wl / 2 - 0.6, 0);
  balustrade(wl, -cw / 2 + D + 0.6, H2, 0, Math.PI / 2);
  balustrade(wl, cw / 2 - D - 0.6, H2, 0, Math.PI / 2);
  // 翼の先 (道に向いた端の小さな棟)
  for (const sx of [-1, 1]) { wall(D + 4, H2 + 2, 10, sx * (cw / 2 - D / 2), wl / 2 + 5, 0, 3, 2, { bust: false }); roof(D + 4, 10, sx * (cw / 2 - D / 2), H2 + 2, wl / 2 + 5, 0); }
  // ---- 中央の棟: 金の時計、金のバルコニー、赤大理石の柱、3 つのアーチの窓 ----
  {
    const cz = -wl / 2 + 1.2;
    wall(3 * BAY + 3, H2 + 3, 3, 0, cz, 0, 3, 2, { balcony: true });
    const b = new Builder();
    for (let k = 0; k < 8; k++) b.cyl(0.45, 0.5, FL - 1.2, '#8a3a3a', -6.3 + k * 1.8, (FL - 1.2) / 2, cz + 2.4, 10); // 赤大理石の柱
    b.box(15, 0.6, 3.2, '#e9dcc0', 0, FL - 0.9, cz + 2.2);
    b.box(15, 1.1, 0.2, '#c99a2e', 0, FL - 0.1, cz + 3.7);                            // 金の手すり
    for (let k = 0; k < 12; k++) b.box(0.12, 1.0, 0.12, '#1e1a14', -6.6 + k * 1.2, FL - 0.1, cz + 3.75);
    b.box(17, 3.5, 3.2, '#e9dcc0', 0, H2 + 4.2, cz);                                   // 時計の台
    b.add(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 24), '#d4a83a', 0, H2 + 4.4, cz + 1.7, Math.PI / 2, 0, 0);
    b.add(new THREE.CylinderGeometry(1.3, 1.3, 0.32, 24), '#1d3a7a', 0, H2 + 4.4, cz + 1.75, Math.PI / 2, 0, 0); // 時計の青い文字盤
    b.box(0.12, 1.0, 0.1, '#d4a83a', 0, H2 + 4.7, cz + 1.95); b.box(0.7, 0.12, 0.1, '#d4a83a', 0.3, H2 + 4.4, cz + 1.95);
    for (const sx of [-1, 1]) { b.cyl(0.5, 0.6, 2.2, '#efe6d2', sx * 4.2, H2 + 7.0, cz + 0.5, 8); b.sphere(0.45, '#efe6d2', sx * 4.2, H2 + 8.4, cz + 0.5); b.box(1.6, 0.4, 0.4, '#efe6d2', sx * 3.4, H2 + 7.6, cz + 0.6, 0, 0, sx * 0.5); }
    b.cone(1.2, 2.2, '#d4a83a', 0, H2 + 7.2, cz, 8); // 金の飾り
    grp.add(b.mesh());
  }
  // ---- 白黒の大理石の中庭と石段 ----
  const marble = vTex(128, 128, (g, W) => { const s = W / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#2b2b2e' : '#eeeae2'; g.save(); g.translate(x * s + s / 2, y * s + s / 2); g.rotate(Math.PI / 4); g.fillRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72); g.restore(); } }, 18, 18);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(cw - 2 * D, wl), lam(marble, '#ffffff'));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 1.25, 0); grp.add(court);
  const steps = new Builder();
  for (let k = 0; k < 5; k++) steps.box(cw - 2 * D + 6 - k * 0.8, 0.25, 1.2, '#d9d2c2', 0, 0.12 + k * 0.25, wl / 2 + 4 - k * 1.2);
  steps.box(cw - 2 * D, 1.2, wl, '#cfc8b8', 0, 0.6, 0);
  grp.add(steps.mesh());
  // 石畳の前庭 (王の広場)
  const paving = vTex(64, 64, (g, W) => { g.fillStyle = '#c9c1ad'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let k = 0; k < W; k += 8) { g.beginPath(); g.moveTo(0, k); g.lineTo(W, k); g.moveTo(k, 0); g.lineTo(k, W); g.stroke(); } }, 36, 16);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), lam(paving));
  sq.rotation.x = -Math.PI / 2; sq.position.set(0, 0.05, wl / 2 + 45); grp.add(sq);
  // ---- 金の門 (王の柵) と、ルイ14世の騎馬像 ----
  {
    const b = new Builder();
    const gz = wl / 2 + 88;
    for (let k = -60; k <= 60; k += 0.7) { b.box(0.08, 3.2, 0.08, '#1e1a14', k, 1.6, gz); b.cone(0.12, 0.35, '#d4a83a', k, 3.35, gz, 4); }
    b.box(120, 0.2, 0.15, '#1e1a14', 0, 0.6, gz); b.box(120, 0.2, 0.15, '#1e1a14', 0, 2.6, gz);
    for (const sx of [-1, 1]) { b.box(1.6, 5, 1.6, '#e9dcc0', sx * 7, 2.5, gz); b.box(2.4, 1.6, 2.4, '#e9dcc0', sx * 7, 5.8, gz); }
    b.box(12, 6, 0.3, '#d4a83a', 0, 3.6, gz); b.box(9, 1.2, 0.3, '#d4a83a', 0, 7.2, gz);
    b.add(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#d4a83a', 0, 7.8, gz); // 王冠
    for (let k = -4; k <= 4; k++) b.box(0.1, 4.5, 0.32, '#1e1a14', k * 1.3, 3.2, gz);
    // 騎馬像
    b.box(5, 3, 2.5, '#d9d2c2', 0, 1.5, gz - 22); b.box(3.6, 1.6, 1.2, '#4a4a46', 0, 4, gz - 22); b.box(0.8, 1.6, 0.8, '#4a4a46', 1.7, 4.8, gz - 22); b.box(0.9, 1.8, 0.8, '#4a4a46', -0.2, 5.4, gz - 22); b.sphere(0.35, '#4a4a46', -0.2, 6.6, gz - 22);
    for (const lx of [-1.3, 1.3]) b.box(0.3, 1.6, 0.3, '#4a4a46', lx, 2.4 + 0.8, gz - 22);
    grp.add(b.mesh());
  }
  // 大きさ: 道から見て正面が +z
  return grp;
}

// ---------- ルーアン大聖堂 ----------
// 左: サン・ロマン塔 (スレートのとがった屋根)、右: バターの塔 (八角形の王冠)、まん中: 小尖塔が林立するゴシックの正面とバラ窓、
// 奥: 交差部の塔 (緑青の小塔) の上に、透かし模様の鋳鉄の尖塔 (151m)
export function gothicTex(rx, ry, opts = {}) {
  return vTex(128, 256, (g, W, H) => {
    g.fillStyle = '#d6cdb9'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 400; k++) { const v = 190 + Math.random() * 50; g.fillStyle = `rgba(${v},${v - 4},${v - 14},0.5)`; g.fillRect(Math.random() * W, Math.random() * H, 3 + Math.random() * 8, 2 + Math.random() * 6); }
    // 控え壁の縦の線
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(6, 0, 3, H);
    // とがったアーチの窓 (ランセット) と石の飾り格子
    const lw = W * 0.42, x0 = (W - lw) / 2, y0 = H * 0.22, lh = H * (opts.tall ? 0.7 : 0.5);
    g.fillStyle = '#b9ae98'; g.beginPath(); g.moveTo(x0 - 6, y0 + lh); g.lineTo(x0 - 6, y0); g.quadraticCurveTo(W / 2, y0 - lw * 0.9, x0 + lw + 6, y0); g.lineTo(x0 + lw + 6, y0 + lh); g.fill();
    g.fillStyle = opts.open ? '#1c1f24' : '#3a4250'; g.beginPath(); g.moveTo(x0, y0 + lh); g.lineTo(x0, y0); g.quadraticCurveTo(W / 2, y0 - lw * 0.8, x0 + lw, y0); g.lineTo(x0 + lw, y0 + lh); g.fill();
    g.strokeStyle = '#c9bfa9'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, y0 - lw * 0.35); g.lineTo(W / 2, y0 + lh); g.stroke();
    g.beginPath(); g.arc(W / 2, y0 - lw * 0.05, lw * 0.18, 0, 7); g.stroke();
    // 小さな尖頭の飾り (上)
    g.fillStyle = '#c9bfa9'; g.beginPath(); g.moveTo(W / 2 - 14, y0 - lw * 0.45); g.lineTo(W / 2, y0 - lw * 0.95); g.lineTo(W / 2 + 14, y0 - lw * 0.45); g.fill();
    // 階の帯と雨だれの汚れ
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, H - 8, W, 3);
    for (let k = 0; k < 8; k++) { const x = Math.random() * W; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(40,40,40,0)'); gr.addColorStop(1, 'rgba(40,40,40,0.18)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + Math.random() * 8, H); }
  }, rx, ry);
}
export function latticeTex() {
  const t = canvasTex(64, 128, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#26292d'; g.lineWidth = 5;
    g.strokeRect(2, 2, W - 4, H - 4);
    for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 32); g.moveTo(W, y); g.lineTo(0, y + 32); g.stroke(); }
    g.lineWidth = 3; for (let y = 16; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  }, true);
  t.repeat.set(2, 14);
  return t;
}
export function makeRouen() {
  const grp = new THREE.Group();
  const lam = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map, color, ...extra });
  const stone = (rx, ry, o) => lam(gothicTex(rx, ry, o));
  const box = (w, h, d, x, y, z, mat, top = '#8a8676') => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, lam(null, top), lam(null, top), mat, mat]); m.position.set(x, y + h / 2, z); grp.add(m); return m; };
  const b = new Builder();
  const S = '#d3cab6', SL = '#4c5462', CU = '#5f9a84', IRON = '#2a2d31';
  // 身廊 (奥へ長い) と屋根
  box(32, 30, 120, 0, 0, -72, stone(8, 2));
  b.add(new THREE.CylinderGeometry(0.01, 23, 22, 4, 1), SL, 0, 41, -72, 0, Math.PI / 4, 0, 1, 1, 3.7);
  // 翼廊 (十字の横)
  box(70, 28, 24, 0, 0, -60, stone(6, 2));
  b.add(new THREE.CylinderGeometry(0.01, 17, 18, 4, 1), SL, 0, 37, -60, 0, Math.PI / 4, 0, 2.9, 1, 1);
  // 正面 (西のファサード): 小尖塔の並ぶ壁、3 つの入口、バラ窓
  box(44, 40, 6, 0, 0, 0, stone(6, 3, { tall: true }));
  for (let k = -3; k <= 3; k++) { b.cone(2.2, 14 + (k % 2 ? 0 : 6), S, k * 6.4, 40 + 7 + (k % 2 ? 0 : 3), 3.2, 4); b.box(1.4, 12, 1.4, S, k * 6.4, 34, 3.6); }
  b.cone(9, 16, S, 0, 49, 3.2, 3);                                                  // 中央の破風
  b.add(new THREE.CylinderGeometry(6, 6, 0.6, 24), '#5a4e70', 0, 26, 3.4, Math.PI / 2, 0, 0); // バラ窓
  b.add(new THREE.CylinderGeometry(6.6, 6.6, 0.4, 24), S, 0, 26, 3.2, Math.PI / 2, 0, 0);
  for (const [x, w] of [[0, 9], [-13, 6], [13, 6]]) { b.box(w + 3, 15, 1.2, '#c4b9a2', x, 7.5, 3.6); b.box(w, 12, 1.4, '#2f2a26', x, 6, 3.8); b.cone(w * 0.62, 8, '#c4b9a2', x, 18, 3.6, 3); }
  // 左: サン・ロマン塔 (四角い塔 + スレートのとがった屋根)
  box(14, 62, 14, -30, 0, -1, stone(3, 5, { tall: true, open: true }));
  b.add(new THREE.CylinderGeometry(0.4, 9.6, 26, 4, 1), SL, -30, 75, -1, 0, Math.PI / 4, 0);
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) b.cone(1.2, 8, S, -30 + dx, 66, -1 + dz, 4);
  b.box(0.3, 4, 0.3, '#333', -30, 90, -1);
  // 右: バターの塔 (四角い塔 + 八角形の王冠)
  box(16, 56, 16, 30, 0, -1, stone(3, 5, { tall: true }));
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 18, 8, 1, true), lam(gothicTex(8, 1, { tall: true, open: true }), '#ffffff', { side: THREE.DoubleSide }));
  oct.position.set(30, 65, -1); grp.add(oct);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.cone(1.0, 7, S, 30 + Math.cos(a) * 7.4, 77.5, -1 + Math.sin(a) * 7.4, 4); }
  for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { b.box(1.6, 10, 1.6, S, 30 + dx, 61, -1 + dz); b.cone(1.4, 8, S, 30 + dx, 70, -1 + dz, 4); }
  // 交差部の塔 (縦長の窓) + 緑青の小塔 + 鋳鉄の尖塔
  box(18, 34, 18, 0, 36, -60, stone(3, 2, { tall: true, open: true }));
  for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { b.cyl(1.6, 1.8, 16, CU, dx, 78, -60 + dz, 8); b.cone(1.9, 12, CU, dx, 92, -60 + dz, 8); }
  b.cyl(7, 8.5, 14, CU, 0, 77, -60, 8);                                             // 緑青の土台
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 6.2, 68, 8, 1, true), new THREE.MeshLambertMaterial({ map: latticeTex(), color: IRON, alphaTest: 0.4, side: THREE.DoubleSide }));
  spire.position.set(0, 84 + 34, -60); grp.add(spire);
  b.cyl(0.2, 2.6, 66, IRON, 0, 117, -60, 8);                                        // 尖塔の芯
  b.box(0.25, 5, 0.25, '#3a3d41', 0, 154, -60); b.box(2, 0.25, 0.25, '#3a3d41', 0, 155, -60); // 十字架
  // 側面のフライング・バットレス
  for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) { b.box(2, 18, 2, S, sx * 22, 9, -20 - k * 14); b.box(1.2, 1.2, 9, S, sx * 19, 22, -20 - k * 14, 0, sx * Math.PI / 2, sx * 0.5); b.cone(1, 5, S, sx * 22, 20.5, -20 - k * 14, 4); }
  grp.add(b.mesh());
  return grp;
}
