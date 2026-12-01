// 名所 (リヨン・アルプス・ブルゴーニュ・山): 実物の写真に似せて作る。1 つの名所 = 1 つの関数 (THREE.Object3D を返す)。
// 原点は建物の足もと、+z が道路の方 (正面)。大きさは実物どおり (m)。
import * as THREE from '../../vendor/three.module.min.js';
import { Builder, canvasTex, vTex, gothicTex } from '../models.js';

// ---------- 共通の部品 ----------
const lam = (map, color = '#ffffff', extra = {}) => new THREE.MeshLambertMaterial({ map: map || null, color, ...extra });
// 絵を貼った箱 (前後左右に side、上下は top の色)
function tbox(grp, w, h, d, x, y, z, side, top = '#777', ry = 0) {
  const t = lam(null, top);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, t, t, side, side]);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry;
  grp.add(m);
  return m;
}
// 切妻屋根 (棟は x 方向)。len: 長さ、wid: 奥行き、h: 高さ
function gable(len, wid, h) {
  const g = new THREE.BufferGeometry();
  const L = len / 2, W = wid / 2;
  const p = [
    -L, 0, W, L, 0, W, L, h, 0, -L, 0, W, L, h, 0, -L, h, 0,
    L, 0, -W, -L, 0, -W, -L, h, 0, L, 0, -W, -L, h, 0, L, h, 0,
    -L, 0, -W, -L, 0, W, -L, h, 0, L, 0, W, L, 0, -W, L, h, 0,
  ];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const uv = [0, 0, len / 6, 0, len / 6, 1, 0, 0, len / 6, 1, 0, 1, 0, 0, len / 6, 0, len / 6, 1, 0, 0, len / 6, 1, 0, 1, 0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1];
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// 石の壁 (窓の並び)
function windowWall(opts = {}) {
  const { wall = '#e6dcc6', win = '#3a4552', frame = '#f4efe4', shutter = null, arch = false, rx = 4, ry = 2, stone = true } = opts;
  return lam(vTex(128, 128, (g, W, H) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    if (stone) for (let y = 0; y < H; y += 10) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, y, W, 1); for (let x = (y / 10) % 2 ? 0 : 16; x < W; x += 32) g.fillRect(x, y, 1, 10); }
    for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * H, 6, 4); }
    const ww = W * 0.32, wh = H * 0.55, x0 = (W - ww) / 2, y0 = H * 0.2;
    g.fillStyle = frame; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
    g.fillStyle = win; g.beginPath(); if (arch) { g.rect(x0, y0 + ww / 2, ww, wh - ww / 2); g.arc(W / 2, y0 + ww / 2, ww / 2, Math.PI, 0); } else g.rect(x0, y0, ww, wh); g.fill();
    g.fillStyle = frame; g.fillRect(W / 2 - 1.5, y0, 3, wh); g.fillRect(x0, y0 + wh * 0.45, ww, 3);
    if (shutter) { g.fillStyle = shutter; g.fillRect(x0 - ww / 2 - 6, y0, ww / 2, wh); g.fillRect(x0 + ww + 6, y0, ww / 2, wh); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 - 6, y0 + wh + 5, ww + 12, 3);
  }, rx, ry));
}
function slateMat(rx = 6, ry = 3, base = '#4f5964') {
  return lam(vTex(64, 64, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 5; x < W; x += 10) { const v = Math.random() * 20 - 10; g.fillStyle = `rgba(${128 + v},${128 + v},${140 + v},0.18)`; g.fillRect(x, y, 9, 5); } }, rx, ry), '#ffffff', { side: THREE.DoubleSide });
}
function tileMat(rx = 6, ry = 3) {
  return lam(vTex(64, 64, (g, W, H) => { g.fillStyle = '#9a4a30'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 6) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y, W, 1); for (let x = (y / 6) % 2 ? 0 : 4; x < W; x += 8) { g.fillStyle = `rgba(255,200,160,${Math.random() * 0.15})`; g.fillRect(x, y + 1, 7, 4); } } }, rx, ry), '#ffffff', { side: THREE.DoubleSide });
}
// でこぼこの山 (高さ h、幅 r)。雪線より上は白く、岩は灰色、下は緑
function mountain(r, h, opts = {}) {
  const { seg = 28, rings = 12, snow = 0.55, rock = '#7c7a76', grass = '#5f7a45', snowCol = '#f4f7fb', seed = 1, sharp = 1, rough = 0.45, wob = 0.12 } = opts;
  const g = new THREE.CylinderGeometry(0, 1, 1, seg, rings, false);
  g.translate(0, 0.5, 0);
  const P = g.attributes.position;
  const col = [];
  const n = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + (n(Math.round(a * 40), Math.round(y * 40), seed) - 0.5) * rough + Math.sin(a * 3 + seed) * wob;
    const yy = Math.pow(y, sharp);
    P.setXYZ(i, x * r * k, yy * h * (1 + (y < 0.999 ? (n(a, y, 2) - 0.5) * 0.06 : 0)), z * r * k);
    const c = new THREE.Color(y > snow + (n(a * 3, y, 7) - 0.5) * 0.12 ? snowCol : y > 0.22 ? rock : grass);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

export const LM_EAST = {
  // ---------- フルヴィエール大聖堂 (丘の上の白い聖堂、八角形の 4 つの塔、聖母像の鐘楼) + メタリックタワー ----------
  fourviere() {
    const grp = new THREE.Group();
    const hill = mountain(260, 120, { snow: 2, rock: '#5d7a45', grass: '#4f7038', seed: 3, sharp: 0.8 });
    hill.position.set(0, -10, -60); grp.add(hill);
    const top = 108;
    // 木々に覆われた斜面の家並み (下のほう)
    const b0 = new Builder();
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 1.2 - 0.1, rr = 150 + (k % 4) * 30; const x = Math.cos(a) * rr, z = Math.sin(a) * rr - 60; b0.box(12, 9 + (k % 4) * 3, 10, ['#e8d8bc', '#f0e2c6', '#e2c8a6', '#efd9b2'][k % 4], x, Math.max(0, (1 - rr / 270) * 110) - 2, z); }
    grp.add(b0.mesh());
    const W = '#f2efe6';
    const wall = lam(gothicTex(4, 2, { tall: true }), '#fbf8f0');
    tbox(grp, 36, 30, 66, 0, top, -60, wall, '#d9d4c8');
    const b = new Builder();
    // 4 つの八角形の塔 (上に手すりの冠)
    for (const [x, z] of [[-17, -28], [17, -28], [-17, -92], [17, -92]]) {
      b.cyl(5, 5.5, 46, W, x, top + 23, z, 8); b.cyl(5.6, 5.6, 2, '#e6e1d4', x, top + 30, z, 8); b.cyl(5.8, 5.8, 1.5, '#e6e1d4', x, top + 46.5, z, 8);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(0.6, 3, 0.6, W, x + Math.cos(a) * 5.4, top + 49, z + Math.sin(a) * 5.4); }
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 8; b.box(1.2, 4, 0.2, '#3a4250', x + Math.cos(a) * 5.1, top + 12 + r * 11, z + Math.sin(a) * 5.1, 0, -a, 0); }
    }
    // 正面の柱廊と破風
    for (let k = 0; k < 6; k++) b.cyl(1.1, 1.2, 14, '#e4ded0', -12.5 + k * 5, top + 7, 6, 10);
    b.box(32, 3, 8, W, 0, top + 15.5, 3); b.add(new THREE.CylinderGeometry(0.01, 17, 7, 3, 1), W, 0, top + 20.5, 3, Math.PI / 2, 0, Math.PI / 2, 1, 0.5, 1);
    b.box(0.6, 6, 0.6, '#d4af37', 0, top + 27, 3);
    // 屋根 (グレー) とドーム風の後陣
    b.add(new THREE.CylinderGeometry(0.01, 24, 12, 4, 1), '#8b8d8c', 0, top + 36, -60, 0, Math.PI / 4, 0, 0.75, 1, 1.9);
    b.dome(13, W, 0, top + 30, -95, 14);
    // 聖母像のある鐘楼 (後ろの古い礼拝堂) と金の聖母像
    b.box(8, 22, 8, '#e8e0cc', 24, top + 11, -110); b.cyl(3, 3.5, 6, '#e8e0cc', 24, top + 25, -110, 10); b.dome(3.2, '#c9b98a', 24, top + 28, -110);
    b.cyl(0.8, 1.0, 5, '#d4af37', 24, top + 33, -110, 8); b.sphere(0.8, '#d4af37', 24, top + 36, -110);
    grp.add(b.mesh());
    // メタリックタワー (エッフェル塔に似た細い鉄塔)
    const t = new Builder();
    const tx = 90, tz = -120;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.box(1.2, 60, 1.2, '#9ea3a8', tx + sx * 4, top + 30, tz + sz * 4, sz * -0.06, 0, sx * 0.06);
    for (let k = 0; k < 6; k++) t.box(9 - k * 1.1, 0.5, 9 - k * 1.1, '#9ea3a8', tx, top + 8 + k * 10, tz);
    t.cyl(0.5, 1.5, 26, '#a8adb2', tx, top + 73, tz, 6); t.box(6, 1.5, 6, '#b8bcc0', tx, top + 62, tz);
    grp.add(t.mesh());
    return grp;
  },

  // ---------- リヨンのサン・ジャン大聖堂 (平らな頂の 2 つの塔、バラ窓、ソーヌ川のほとり) ----------
  lyon() {
    const grp = new THREE.Group();
    const stone = lam(gothicTex(4, 3, { tall: true }), '#f0e6d2');
    tbox(grp, 34, 26, 80, 0, 0, -45, lam(gothicTex(8, 2), '#efe4cf'), '#8a8270');
    const roof = new THREE.Mesh(gable(80, 34, 12), slateMat(10, 2));
    roof.rotation.y = Math.PI / 2; roof.position.set(0, 26, -45); grp.add(roof);
    // 正面 (塔の高さまで平らに続く)
    tbox(grp, 44, 40, 6, 0, 0, 0, stone, '#cfc3ab');
    const b = new Builder();
    const S = '#e9dfca';
    for (const sx of [-1, 1]) { b.box(10, 44, 8, S, sx * 17, 22, 0); b.box(11, 1.6, 9, '#d8ccb2', sx * 17, 44.8, 0); for (let k = 0; k < 4; k++) b.box(1.2, 2.2, 1.2, S, sx * 17 + (k - 1.5) * 2.8, 46.6, 3.8); for (let k = 0; k < 2; k++) b.box(2.4, 9, 0.5, '#3a4250', sx * 17 + (k - 0.5) * 4, 34, 4.1); }
    // 3 つの入口 (とがったアーチ)
    for (const [x, w] of [[0, 9], [-11.5, 6], [11.5, 6]]) { b.box(w + 3, 14, 1.4, '#d7cab0', x, 7, 3.5); b.box(w, 11, 1.6, '#2d2824', x, 5.5, 3.6); b.add(new THREE.CylinderGeometry(0.01, w * 0.7, 7, 3), '#d7cab0', x, 16, 3.6, 0, 0, 0, 1, 1, 0.3); }
    // バラ窓
    b.add(new THREE.CylinderGeometry(6.2, 6.2, 0.6, 28), '#d8ccb2', 0, 27, 3.3, Math.PI / 2, 0, 0);
    b.add(new THREE.CylinderGeometry(5.2, 5.2, 0.7, 28), '#4a3e66', 0, 27, 3.4, Math.PI / 2, 0, 0);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.box(0.35, 5, 0.3, '#d8ccb2', Math.cos(a) * 2.5, 27 + Math.sin(a) * 2.5, 3.8, 0, 0, a + Math.PI / 2); }
    // 上の回廊 (アーケード) と破風
    for (let k = 0; k < 9; k++) b.box(1.6, 4, 0.5, '#3a4250', -10 + k * 2.5, 37, 3.4);
    b.add(new THREE.CylinderGeometry(0.01, 8, 6, 3), S, 0, 43, 1.5, 0, 0, 0, 1, 1, 0.4);
    grp.add(b.mesh());
    // ソーヌ川と河岸
    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 70), lam(null, '#4f7e8e'));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.15, 60); grp.add(water);
    const quay = new Builder(); quay.box(400, 1.6, 4, '#bdb09a', 0, 0.8, 24); quay.box(400, 1.6, 4, '#bdb09a', 0, 0.8, 96);
    for (let k = 0; k < 14; k++) quay.box(14, 12 + (k % 3) * 4, 10, ['#e8c9a0', '#f0d7b0', '#e3b18e', '#efe0c0', '#d9a77e'][k % 5], -100 + k * 15.5, 6 + (k % 3) * 2, 104);
    grp.add(quay.mesh());
    return grp;
  },

  // ---------- グルノーブルのバスティーユ (丘の上の要塞) と丸いロープウェイ ----------
  bastille() {
    const grp = new THREE.Group();
    const hill = mountain(340, 260, { snow: 2, rock: '#6f7c5a', grass: '#56743e', seed: 9, sharp: 0.9 });
    hill.position.set(0, -5, -260); grp.add(hill);
    const b = new Builder();
    const S = '#b9ae96', S2 = '#a99d84';
    const fy = 235, fz = -250;
    // 段になった要塞の城壁 (斜面に沿って)
    for (let k = 0; k < 5; k++) { b.box(110 - k * 12, 9, 5, S, -10, 60 + k * 40, -90 - k * 32, 0, 0.15 * (k % 2 ? 1 : -1), 0); b.box(4, 30, 4, S2, 40 - k * 6, 60 + k * 40, -90 - k * 32); }
    b.box(70, 18, 40, S, 0, fy, fz); b.box(72, 3, 42, S2, 0, fy + 10.5, fz);
    for (let k = 0; k < 8; k++) b.box(3, 2, 1, S2, -30 + k * 8.5, fy + 13, fz + 21);
    b.box(24, 12, 20, '#c3b79e', 20, fy + 16, fz - 6);
    // ロープウェイ: 下の駅、ケーブル、5 つの丸い「バブル」
    const s0 = new THREE.Vector3(-60, 6, 60), s1 = new THREE.Vector3(10, fy + 4, fz + 30);
    b.box(16, 10, 12, '#d8d8d8', s0.x, 5, s0.z); b.box(14, 8, 10, '#d8d8d8', s1.x, s1.y, s1.z);
    const dir = s1.clone().sub(s0), len = dir.length();
    const mid = s0.clone().add(s1).multiplyScalar(0.5);
    for (const off of [-1.2, 1.2]) b.add(new THREE.CylinderGeometry(0.12, 0.12, len, 4), '#333333', mid.x + off, mid.y + 5, mid.z, 0, 0, 0);
    grp.add(b.mesh());
    // ケーブルの向きをそろえる
    const cables = grp.children[grp.children.length - 1];
    void cables;
    const cb = new Builder();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const cg = new THREE.CylinderGeometry(0.15, 0.15, len, 4);
    cg.applyQuaternion(q); cg.translate(mid.x, mid.y + 5, mid.z);
    cb.add(cg, '#2a2a2a', 0, 0, 0);
    const cg2 = cg.clone(); cg2.translate(2.4, 0, 0); cb.add(cg2, '#2a2a2a', 0, 0, 0);
    for (let k = 1; k <= 5; k++) { const p = s0.clone().lerp(s1, k / 6); cb.sphere(2.6, '#bfe0ef', p.x + 1.2, p.y + 1.5, p.z, 1, 1, 1, 12); cb.box(0.2, 2.5, 0.2, '#555', p.x + 1.2, p.y + 4.2, p.z); }
    grp.add(cb.mesh());
    // 中間の鉄塔
    const pl = s0.clone().lerp(s1, 0.5), pyl = new Builder();
    pyl.box(2.5, pl.y + 5, 2.5, '#888888', pl.x, (pl.y + 5) / 2, pl.z); pyl.box(6, 1, 2, '#888888', pl.x + 1.2, pl.y + 5, pl.z);
    grp.add(pyl.mesh());
    // 下の町 (イゼール川沿い)
    const town = new Builder();
    for (let k = 0; k < 16; k++) town.box(14, 14 + (k % 4) * 4, 12, ['#e8d8bc', '#f0e2c6', '#d9c3a0', '#e6d0b2'][k % 4], -120 + k * 16, 7 + (k % 4) * 2, 90);
    grp.add(town.mesh());
    const river = new THREE.Mesh(new THREE.PlaneGeometry(500, 40), lam(null, '#5d8a8e')); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.2, 40); grp.add(river);
    return grp;
  },

  // ---------- モンブラン山群 (はるか遠くから。丸い雪のドームの頂上、氷河、岩の尖塔) ----------
  montblanc() {
    const grp = new THREE.Group();
    // 主峰: 横に広い雪のドーム
    const main = mountain(3200, 3000, { snow: 0.42, seed: 2, sharp: 0.75, rock: '#6c6e74' });
    main.scale.set(1.25, 1, 0.9); grp.add(main);
    // ドーム・デュ・グーテ、モン・モディなど (となりの雪の峰)
    const left = mountain(2200, 2500, { snow: 0.45, seed: 5, sharp: 0.8, rock: '#707278' }); left.position.set(-2600, 0, 500); grp.add(left);
    const right = mountain(2000, 2350, { snow: 0.48, seed: 7, sharp: 0.85, rock: '#6a6c72' }); right.position.set(2400, 0, 300); grp.add(right);
    // 岩の尖塔 (エギーユ群)
    for (let k = 0; k < 6; k++) { const a = mountain(260 + (k % 3) * 60, 1700 + (k % 3) * 250, { snow: 0.86, seed: 11 + k, sharp: 1.6, rock: '#5d5a58', seg: 8, rings: 6 }); a.position.set(3200 + k * 420, 0, 1200 - (k % 2) * 300); grp.add(a); }
    return grp;
  },

  // ---------- エギーユ・デュ・ミディ (鋭い花崗岩の尖塔と、頂上の展望台・塔) ----------
  aiguillemidi() {
    const grp = new THREE.Group();
    // 下の岩山と氷河
    const base = mountain(1400, 2200, { snow: 0.55, seed: 21, sharp: 0.9, rock: '#6f6d6a' }); base.position.set(0, 0, -300); grp.add(base);
    // 尖塔 (細く鋭い花崗岩)
    const needle = mountain(330, 1100, { snow: 0.9, seed: 23, sharp: 1.15, rock: '#8a7f72', seg: 9, rings: 8, rough: 0.3 }); needle.position.set(150, 1650, -350); grp.add(needle);
    const n2 = mountain(160, 800, { snow: 0.95, seed: 24, sharp: 1.3, rock: '#7d7468', seg: 8, rings: 6 }); n2.position.set(480, 1600, -250); grp.add(n2);
    // 頂上の展望台・電波塔
    const b = new Builder();
    const ty = 2735;
    b.box(70, 18, 40, '#cfd2d4', 150, ty, -350); b.box(40, 10, 30, '#b8bcc0', 150, ty + 14, -350);
    b.cyl(5, 6, 70, '#e6e6e6', 150, ty + 48, -350, 8); b.cyl(3, 3, 14, '#d64545', 150, ty + 88, -350, 8); b.cyl(1, 1, 30, '#cccccc', 150, ty + 108, -350, 6);
    // ロープウェイのケーブル (シャモニーから)
    const s0 = new THREE.Vector3(-900, 200, 800), s1 = new THREE.Vector3(150, ty, -330);
    const dir = s1.clone().sub(s0), len = dir.length(), mid = s0.clone().add(s1).multiplyScalar(0.5);
    const cg = new THREE.CylinderGeometry(2, 2, len, 4); cg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())); cg.translate(mid.x, mid.y, mid.z);
    b.add(cg, '#3a3a3a', 0, 0, 0);
    const cab = s0.clone().lerp(s1, 0.7); b.box(16, 14, 22, '#c8352f', cab.x, cab.y - 10, cab.z);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ボソン氷河 (森の斜面のあいだを流れ落ちる、割れ目のある氷の舌) ----------
  glacier() {
    const grp = new THREE.Group();
    // 谷の両側の山 (下は森の緑)
    const base = mountain(2700, 2400, { snow: 0.62, seed: 33, rough: 0.06, wob: 0.0, grass: '#2f5a33', rock: '#6c6a66', seg: 40, rings: 16 }); base.position.set(0, 0, -2700); grp.add(base);
    for (const sx of [-1, 1]) { const m = mountain(900, 1900, { snow: 0.75, seed: 30 + sx, sharp: 0.85, grass: '#2f5a33', rock: '#6c6a66' }); m.position.set(sx * 1300, 0, -1300); grp.add(m); }
    // 氷の舌: 谷の斜面にそって流れ落ちる帯 (クレバスの青い線)
    const ice = lam(vTex(64, 128, (g, W, H) => { g.fillStyle = '#eef5fa'; g.fillRect(0, 0, W, H); for (let y = 6; y < H; y += 10) { g.fillStyle = 'rgba(70,130,180,0.55)'; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x * 0.3 + y) * 2); g.lineTo(W, y + 2); g.lineTo(0, y + 2); g.fill(); } for (let k = 0; k < 80; k++) { g.fillStyle = 'rgba(160,200,230,0.4)'; g.fillRect(Math.random() * W, Math.random() * H, 3, 1); } }, 3, 14), '#ffffff', { side: THREE.DoubleSide });
    const N = 24, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, w = 320 - t * 140, cx = Math.sin(t * 3) * 60, z = -60 - t * 2200, y = -z * 0.889;
      pos.push(cx - w / 2, y + 30, z, cx + w / 2, y + 30, z, cx, y + 55, z);
      uv.push(0, t, 1, t, 0.5, t);
      if (i) { const q = i * 3, p0 = q - 3; idx.push(p0, q, p0 + 2, p0 + 2, q, q + 2, p0 + 2, q + 2, p0 + 1, p0 + 1, q + 2, q + 1); }
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
    grp.add(new THREE.Mesh(tg, ice));
    // 舌の先 (青い氷のかたまり) と、ふもとの森
    const b = new Builder();
    for (let k = 0; k < 8; k++) b.sphere(26, '#cfe5f3', -80 + k * 22, 30, -60 - (k % 3) * 12, 1, 0.8, 1, 8);
    for (let k = 0; k < 90; k++) { const x = (k % 2 ? 1 : -1) * (200 + (k * 37) % 260), z = -60 - (k * 53) % 1000; b.cone(9, 28, '#2e5631', x, 10 + (-z) * 0.889 * (1 - Math.abs(x) / 2700), z, 6); }
    b.box(600, 2, 200, '#8a8478', 0, 1, 40); // ふもとの石ころ
    grp.add(b.mesh());
    return grp;
  },

  // ---------- アヌシーのパレ・ド・リル (ティウ運河の中の小島に建つ、船の舳先の形の石の館) ----------
  annecy() {
    const grp = new THREE.Group();
    // 運河 (x 方向に流れる。上流は -x)
    const water = new THREE.Mesh(new THREE.PlaneGeometry(110, 30), lam(null, '#3c8f8c'));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.3, 0); grp.add(water);
    // 島と館: 舳先 (細い三角) が上流 -x を向く
    const foot = (s, x0, x1, xp, hw) => { s.moveTo(x1, -hw); s.lineTo(x0, -hw); s.lineTo(xp, 0); s.lineTo(x0, hw); s.lineTo(x1, hw); s.closePath(); };
    const isl = new THREE.Shape(); foot(isl, -12, 22, -30, 8);
    const ig = new THREE.ExtrudeGeometry(isl, { depth: 1.4, bevelEnabled: false }); ig.rotateX(-Math.PI / 2);
    grp.add(new THREE.Mesh(ig, lam(null, '#b5a88e')));
    const hs = new THREE.Shape(); foot(hs, -10, 20, -26, 6.5);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 11, bevelEnabled: false }); hg.rotateX(-Math.PI / 2);
    const P = hg.attributes.position, uv = hg.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + P.getZ(i)) / 4.2, P.getY(i) / 3.9);
    const body = new THREE.Mesh(hg, windowWall({ wall: '#d9ccb1', win: '#2f3740', shutter: '#8a5a3a', rx: 1, ry: 1 })); body.position.y = 1.4; grp.add(body);
    const b = new Builder();
    // 急な屋根: 舳先の三角に合わせた屋根 (ピラミッド) + 胴の切妻
    b.add(new THREE.CylinderGeometry(0.01, 7.6, 6.5, 3, 1), '#5e5850', -16, 15.6, 0, 0, Math.PI, 0, 1.9, 1, 1);
    b.add(new THREE.CylinderGeometry(0.01, 9.2, 7, 4, 1), '#5e5850', 5, 15.9, 0, 0, Math.PI / 4, 0, 2.3, 1, 1);
    // 塔 (船尾、運河の下流側) と小さな鐘楼
    b.box(6, 19, 6, '#d0c2a6', 17, 9.5 + 1.4, 0); b.add(new THREE.CylinderGeometry(0.01, 4.8, 6, 4, 1), '#5e5850', 17, 24.4, 0, 0, Math.PI / 4, 0);
    b.box(1.4, 2.2, 0.3, '#2f3740', 17, 15, 3.1); b.box(1.4, 2.2, 0.3, '#2f3740', 17, 15, -3.1);
    b.box(0.3, 2.6, 0.3, '#333', -2, 21, 0); b.cone(0.9, 2, '#5e5850', -2, 22.8, 0, 6);
    // 窓辺の赤い花
    for (let k = 0; k < 6; k++) for (const sz of [-1, 1]) { b.box(2.2, 0.5, 0.7, '#7a4a2a', -6 + k * 4.2, 5.3, sz * 6.8); b.sphere(0.6, '#e0283c', -6 + k * 4.2, 5.8, sz * 7.0, 1.6, 0.6, 0.8, 6); }
    // 両岸の石の河岸
    b.box(110, 1.6, 5, '#c9bea6', 0, 0.8, -17.5); b.box(110, 1.6, 5, '#c9bea6', 0, 0.8, 17.5);
    // 島へ渡る小さな橋 (花の手すり) と、運河をまたぐ橋
    for (const sz of [-1, 1]) { b.box(4, 1, 7, '#bfb196', 14, 2.2, sz * 11.5); for (let k = 0; k < 3; k++) b.sphere(0.5, '#e0283c', 15.8, 3, sz * (9 + k * 2), 1, 0.7, 1, 6); b.box(0.2, 1, 7, '#2a2a2a', 15.9, 2.8, sz * 11.5); }
    b.box(6, 1.2, 35, '#bfb196', 44, 2.4, 0); for (let k = 0; k < 8; k++) b.sphere(0.55, k % 2 ? '#e0283c' : '#ff7a8a', 46.9, 3.4, -15 + k * 4.3, 1, 0.7, 1, 6);
    grp.add(b.mesh());
    // 両岸の色とりどりの旧市街の家 (アーケードの 1 階)
    const cols = ['#e8b88a', '#f1d8a8', '#d98c6e', '#efe0c0', '#e6c27a', '#c9d6a8', '#f0c0a0'];
    for (const sz of [-1, 1]) for (let k = 0; k < 8; k++) {
      const x = -48 + k * 13.5, h = sz > 0 ? 10 + (k % 2) * 3 : 13 + (k % 3) * 3;
      if (sz > 0 && x > -40 && x < 30) continue; // 手前の岸は館の前を空けて見通す
      tbox(grp, 12.6, h, 10, x, 0, sz * 26, windowWall({ wall: cols[(k + (sz > 0 ? 3 : 0)) % cols.length], shutter: ['#5a7a8a', '#7a5a3a', '#6a8a5a'][k % 3], rx: 3, ry: Math.round(h / 3.4) }), '#8a5a40');
      const r = new THREE.Mesh(gable(13, 11, 4), tileMat(2, 1)); r.position.set(x, h, sz * 26); grp.add(r);
    }
    return grp;
  },

  // ---------- オスピス・ド・ボーヌ (中庭と、うろこ模様の色鮮やかな釉薬瓦の屋根、屋根窓、木の回廊) ----------
  hospices() {
    const grp = new THREE.Group();
    // ブルゴーニュの瓦の模様 (黄・緑・赤茶・黒のひし形)
    const tiles = lam(vTex(128, 128, (g, W, H) => {
      const cols = ['#d6a41c', '#2c6a3a', '#9c2f1c', '#1d1d1d'];
      const s = 16;
      for (let y = 0; y < H; y += s / 2) for (let x = ((y / (s / 2)) % 2) * (s / 2); x < W; x += s) {
        const i = Math.floor(x / s + y / s * 2) % 4; g.fillStyle = cols[(Math.floor(Math.abs(x - W / 2) / s) + Math.floor(y / s)) % 2 ? i : (i + 2) % 4];
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + s / 2, y + s / 2); g.lineTo(x, y + s); g.lineTo(x - s / 2, y + s / 2); g.fill();
      }
    }, 4, 2), '#ffffff', { side: THREE.DoubleSide });
    const wall = windowWall({ wall: '#efe7d4', win: '#3a4552', rx: 8, ry: 1 });
    // 中庭を囲むコの字 (中庭が道の方 +z に開く)
    const body = [[0, -24, 70, 10], [-30, 0, 10, 44], [30, 0, 10, 44]];
    for (const [x, z, w, d] of body) {
      tbox(grp, w, 7, d, x, 0, z, wall, '#9a8a70');
      const r = new THREE.Mesh(gable(Math.max(w, d), Math.min(w, d) + 1.5, 9), tiles);
      if (d > w) r.rotation.y = Math.PI / 2;
      r.position.set(x, 7, z); grp.add(r);
    }
    const b = new Builder();
    // 屋根窓 (とがった屋根の小さな窓、たくさん)
    for (let k = 0; k < 7; k++) { const x = -24 + k * 8; b.box(2.6, 3, 2, '#efe7d4', x, 10, -18.8); b.box(1.5, 2, 0.3, '#3a4552', x, 10, -17.7); b.cone(2.2, 3.4, '#9c2f1c', x, 13.2, -18.8, 4, Math.PI / 4); b.cone(0.25, 1.6, '#d6a41c', x, 15.5, -18.8, 4); }
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const z = -14 + k * 9; b.box(2, 3, 2.6, '#efe7d4', sx * 24.8, 10, z); b.cone(2.2, 3.4, '#2c6a3a', sx * 24.8, 13.2, z, 4, Math.PI / 4); }
    // 木の回廊 (1 階の柱とバルコニー)
    for (let k = 0; k < 14; k++) b.box(0.5, 7, 0.5, '#6b4a2e', -26 + k * 4, 3.5, -18.5);
    b.box(56, 0.4, 2.4, '#6b4a2e', 0, 3.6, -18.4); b.box(56, 0.8, 0.3, '#6b4a2e', 0, 4.4, -17.3);
    // 高い尖塔 (道側の棟のスレート屋根の小尖塔) と中庭の井戸
    b.box(6, 4, 6, '#efe7d4', -30, 16, -24); b.cone(3.2, 22, '#3e4148', -30, 29, -24, 8); b.cone(0.3, 3, '#d6a41c', -30, 41, -24, 4);
    b.cyl(1.6, 1.6, 1.2, '#cfc6b2', 6, 0.6, 2, 12); b.box(0.2, 4, 0.2, '#2a2a2a', 4.6, 3, 2); b.box(0.2, 4, 0.2, '#2a2a2a', 7.4, 3, 2); b.box(3.2, 0.2, 0.2, '#2a2a2a', 6, 5, 2);
    b.box(52, 0.2, 40, '#cfc6b2', 0, 0.1, 0);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- クロ・ヴージョ城 (石垣に囲まれたブドウ畑の中のルネサンスの館) ----------
  closvougeot() {
    const grp = new THREE.Group();
    const wall = windowWall({ wall: '#dccfb4', win: '#3a4552', rx: 7, ry: 2 });
    tbox(grp, 50, 11, 16, 0, 0, 0, wall, '#8a8170');
    const r1 = new THREE.Mesh(gable(50, 17, 10), tileMat(8, 3)); r1.position.set(0, 11, 0); grp.add(r1);
    for (const sx of [-1, 1]) { tbox(grp, 14, 11, 30, sx * 27, 0, -7, windowWall({ wall: '#d6c9ae', rx: 3, ry: 2 }), '#8a8170'); const r = new THREE.Mesh(gable(30, 15, 9), tileMat(5, 3)); r.rotation.y = Math.PI / 2; r.position.set(sx * 27, 11, -7); grp.add(r); }
    const b = new Builder();
    // 階段塔 (正面中央の四角い塔) と煙突
    b.box(8, 20, 8, '#d6c9ae', 0, 10, 8); b.add(new THREE.CylinderGeometry(0.01, 6.5, 8, 4, 1), '#5a5550', 0, 24, 8, 0, Math.PI / 4, 0);
    b.box(2.6, 2.4, 0.4, '#3a4552', 0, 12, 12.1); b.box(3, 5, 0.4, '#4a3020', 0, 2.5, 12.1);
    for (const x of [-15, 12]) b.box(1.6, 6, 1.6, '#b9ab90', x, 19, 0);
    // ブドウ畑を囲む石垣と門
    b.box(240, 2.4, 1.2, '#cfc3a8', 0, 1.2, 90); b.box(1.2, 2.4, 160, '#cfc3a8', -120, 1.2, 10); b.box(1.2, 2.4, 160, '#cfc3a8', 120, 1.2, 10);
    b.box(6, 5, 1.5, '#cfc3a8', -6, 2.5, 90); b.box(6, 5, 1.5, '#cfc3a8', 6, 2.5, 90); b.box(16, 1.2, 1.6, '#cfc3a8', 0, 5.6, 90);
    // ブドウの畝 (道と平行)
    for (let r = 0; r < 26; r++) for (const sx of [-1, 1]) b.box(70, 1.1, 0.8, r % 2 ? '#4f7f2f' : '#5a8a35', sx * 75, 0.6, 22 + r * 2.6);
    for (let r = 0; r < 12; r++) b.box(200, 1.1, 0.8, '#4f7f2f', 0, 0.6, -40 - r * 2.6);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- ディジョンのブルゴーニュ公宮殿 (リベラシオン広場の半円の古典様式の正面 + フィリップ善良公の塔) ----------
  dijon() {
    const grp = new THREE.Group();
    const wall = windowWall({ wall: '#ece3cf', win: '#3d4a58', rx: 1, ry: 3, arch: true });
    const b = new Builder();
    // 半円の正面 (広場を囲む) : 区切った壁を弧に並べる
    const R = 60, N = 18;
    for (let k = 0; k <= N; k++) {
      const a = Math.PI * (k / N);
      const x = Math.cos(a) * R, z = -Math.sin(a) * R * 0.75 + 10;
      tbox(grp, 11, 12, 9, x, 0, z, wall, '#8d8676', -Math.atan2(Math.sin(a) * 0.75, Math.cos(a)) + Math.PI / 2);
      const rr = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 10), lam(null, '#d8cfba')); rr.position.set(x, 12.4, z); rr.rotation.y = -Math.atan2(Math.sin(a) * 0.75, Math.cos(a)) + Math.PI / 2; grp.add(rr);
      for (let j = -1; j <= 1; j++) b.box(1.2, 1.4, 1.2, '#e6dcc6', x + j * 3 * Math.sin(a), 13.5, z + j * 3 * Math.cos(a) * 0.75);
    }
    // 中央の宮殿本体 (三角の破風) と、後ろのフィリップ善良公の塔 (46m)
    tbox(grp, 44, 18, 18, 0, 0, -58, windowWall({ wall: '#ece3cf', win: '#3d4a58', rx: 7, ry: 3 }), '#8d8676');
    b.add(new THREE.CylinderGeometry(0.01, 12, 6, 3, 1), '#e2d8c2', 0, 21, -48.6, Math.PI / 2, 0, Math.PI / 2, 1, 0.45, 1);
    b.add(new THREE.CylinderGeometry(0.01, 30, 9, 4, 1), '#5a6068', 0, 22.5, -58, 0, Math.PI / 4, 0, 1, 1, 0.42);
    b.box(11, 46, 11, '#d3c4a4', 14, 23, -78); b.box(12, 2, 12, '#c4b38f', 14, 46.5, -78);
    for (let k = 0; k < 4; k++) b.box(2.2, 2.2, 1.2, '#c4b38f', 14 + (k - 1.5) * 3, 48.4, -72.3);
    for (let y = 0; y < 5; y++) b.box(2, 3.5, 0.4, '#3a4250', 14, 10 + y * 8, -72.4);
    b.cone(1.4, 4, '#5a6068', 14, 51, -78, 6);
    // 広場の石畳と噴水
    b.add(new THREE.CylinderGeometry(R, R, 0.2, 32, 1, false, 0, Math.PI), '#d2c8b4', 0, 0.1, 10, 0, Math.PI / 2, 0, 1, 1, 0.75);
    for (let k = 0; k < 9; k++) b.cyl(0.08, 0.12, 2.4, '#e8f4ff', -16 + k * 4, 1.2, 0, 4);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- 村の教会 (石の身廊、スレートの尖塔がのった四角い鐘楼、時計) ----------
  church() {
    const grp = new THREE.Group();
    const stone = lam(gothicTex(3, 1), '#e9e0cc');
    tbox(grp, 11, 10, 24, 0, 0, -12, stone, '#8a8270');
    const roof = new THREE.Mesh(gable(25, 12, 6.5), slateMat(5, 2)); roof.rotation.y = Math.PI / 2; roof.position.set(0, 10, -12); grp.add(roof);
    tbox(grp, 6, 18, 6, 0, 0, 2, lam(gothicTex(1, 2, { open: true }), '#e2d8c2'), '#8a8270');
    const b = new Builder();
    b.add(new THREE.CylinderGeometry(0.15, 4.4, 14, 8, 1), '#4c5662', 0, 25, 2, 0, Math.PI / 8, 0); // 八角の尖塔
    b.box(0.2, 2.2, 0.2, '#2a2a2a', 0, 33, 2); b.box(1.2, 0.2, 0.2, '#2a2a2a', 0, 33.4, 2); b.sphere(0.3, '#c9a227', 0, 34.4, 2);
    b.add(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 18), '#f4f1ea', 0, 13, 5.1, Math.PI / 2, 0, 0); // 時計
    b.add(new THREE.CylinderGeometry(1.45, 1.45, 0.15, 18), '#2a2a2a', 0, 13, 5.05, Math.PI / 2, 0, 0);
    b.box(0.12, 1.0, 0.1, '#111', 0, 13.35, 5.25); b.box(0.7, 0.12, 0.1, '#111', 0.28, 13, 5.25);
    b.box(2.4, 3.6, 0.3, '#5a3a24', 0, 1.8, 5.1); b.cone(1.6, 1.6, '#d8cdb4', 0, 4.4, 5.05, 3);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) b.box(1.2, 4, 1.5, '#d8cdb4', sx * 5.9, 2, -4 - k * 8);
    // 墓地の石垣と糸杉
    b.box(30, 1.2, 0.6, '#cfc3a8', 0, 0.6, 9); b.cone(1.2, 9, '#2f5a33', -10, 4.5, 6, 6); b.cone(1.2, 8, '#2f5a33', 10, 4, 6, 6);
    grp.add(b.mesh());
    return grp;
  },

  // ---------- スキーリゾート (平らな所に集まる山小屋風の集合住宅、リフトの駅、チェアリフトとロープウェイ、夏の緑のゲレンデ) ----------
  // 山そのものはゲームの地形が作るので、ここでは町だけ (道から約 80m)
  skistation() {
    const grp = new THREE.Group();
    // 山小屋風の集合住宅の壁: 石の土台の上に木の壁、各階に木のバルコニー
    const chalet = (rx, ry) => lam(vTex(64, 64, (g, W, H) => {
      g.fillStyle = '#9a6a42'; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 5) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x, 0, 1, H); }
      g.fillStyle = '#2f3740'; g.fillRect(W * 0.2, H * 0.12, W * 0.24, H * 0.5); g.fillRect(W * 0.56, H * 0.12, W * 0.24, H * 0.5);
      g.fillStyle = '#e8e2d6'; g.fillRect(W * 0.31, H * 0.12, 2, H * 0.5); g.fillRect(W * 0.67, H * 0.12, 2, H * 0.5);
      g.fillStyle = '#5a3a20'; g.fillRect(0, H * 0.66, W, 4); for (let x = 1; x < W; x += 5) g.fillRect(x, H * 0.7, 2, H * 0.22); g.fillRect(0, H * 0.9, W, 3);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H * 0.93, W, 3);
    }, rx, ry));
    const stoneBase = lam(vTex(64, 32, (g, W, H) => { g.fillStyle = '#9a948a'; g.fillRect(0, 0, W, H); for (let k = 0; k < 40; k++) { const v = 120 + Math.random() * 60; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(Math.random() * W, Math.random() * H, 8 + Math.random() * 8, 5 + Math.random() * 4); } }, 6, 1));
    const b = new Builder();
    // 集合住宅 (4〜7 階、急な暗い屋根、木の破風)
    const blocks = [[-60, -10, 40, 7], [-14, -22, 36, 5], [30, -8, 34, 6], [-48, -60, 34, 4], [10, -66, 38, 5], [56, -50, 30, 4]];
    for (const [x, z, w, fl] of blocks) {
      const h = fl * 3;
      tbox(grp, w, 4, 15, x, 0, z, stoneBase, '#6a645c');
      tbox(grp, w, h, 15, x, 4, z, chalet(Math.round(w / 4), fl), '#4a4038');
      const r = new THREE.Mesh(gable(w + 3, 19, 8), slateMat(Math.round(w / 6), 2, '#3e3a36')); r.position.set(x, 4 + h, z); grp.add(r);
      for (const ex of [-1, 1]) b.add(new THREE.CylinderGeometry(0.01, 9, 7.5, 3, 1), '#8a6440', x + ex * (w / 2 + 0.2), 4 + h + 3.6, z, Math.PI / 2, 0, Math.PI / 2, 0.1, 1, 1);
      b.box(1.4, 3, 1.4, '#7a746c', x - w * 0.25, 4 + h + 7, z);
    }
    // リフトの駅 (チェアリフトの下の駅) と、ロープウェイの駅
    b.box(22, 8, 14, '#d6d0c4', 10, 4, 30); b.box(24, 1, 16, '#3e3a36', 10, 8.5, 30); b.box(10, 3, 10, '#8a8a8a', 10, 10.5, 30);
    b.box(16, 10, 12, '#c8c2b6', -40, 5, 34); b.box(18, 1, 14, '#3e3a36', -40, 10.5, 34);
    const line = (s0, s1, pyl, chairCol, gondola) => {
      const dir = s1.clone().sub(s0), len = dir.length(), mid = s0.clone().add(s1).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      for (const off of gondola ? [-1, 1] : [-2.5, 2.5]) { const cg = new THREE.CylinderGeometry(0.1, 0.1, len, 4); cg.applyQuaternion(q); cg.translate(mid.x + off, mid.y, mid.z); b.add(cg, '#2a2a2a', 0, 0, 0); }
      const n = Math.max(2, Math.round(len / 60));
      for (let k = 1; k < n; k++) { const p = s0.clone().lerp(s1, k / n); const ph = p.y - (s0.y + (s1.y - s0.y) * 0) * 0; b.box(1.2, ph, 1.2, '#7a7a7a', p.x, ph / 2 - 0.1 + (s0.y - 12) * 0, p.z); b.box(gondola ? 4 : 7, 0.8, 0.8, '#7a7a7a', p.x, p.y + 0.4, p.z); }
      if (gondola) { const c = s0.clone().lerp(s1, 0.35); b.box(0.2, 3, 0.2, '#333', c.x, c.y - 1.5, c.z); b.box(4, 3, 3, '#c8352f', c.x, c.y - 4.5, c.z); b.box(4.1, 1, 3.1, '#bfe0ef', c.x, c.y - 4, c.z); }
      else for (let k = 1; k < 14; k++) { const p = s0.clone().lerp(s1, k / 14), off = k % 2 ? -2.5 : 2.5; b.box(0.12, 2.2, 0.12, '#333', p.x + off, p.y - 1.1, p.z); b.box(1.8, 0.35, 0.8, chairCol, p.x + off, p.y - 2.3, p.z); b.box(1.8, 0.8, 0.15, chairCol, p.x + off, p.y - 1.8, p.z - 0.35); }
    };
    // チェアリフト (奥へゆるやかに上る) とロープウェイ
    line(new THREE.Vector3(10, 12, 26), new THREE.Vector3(18, 48, -190), true, '#1d4fa3', false);
    line(new THREE.Vector3(-40, 13, 30), new THREE.Vector3(-70, 62, -220), true, '#c8352f', true);
    // 夏のゲレンデ (刈った草の明るい帯)
    const piste = new THREE.Mesh(new THREE.PlaneGeometry(36, 200), lam(null, '#a8cf6e'));
    piste.rotation.x = -Math.PI / 2 + Math.atan2(36, 200); piste.position.set(16, 0.6 + 18, -92); grp.add(piste);
    // 駐車場の車と旗
    const carCols = ['#c62828', '#1d4fa3', '#eeeeee', '#2a2a2a', '#8a8a8a', '#2e7d32'];
    for (let k = 0; k < 10; k++) { const x = -70 + k * 6, z = 52; b.box(2, 1.2, 4.3, carCols[k % 6], x, 0.8, z); b.box(1.8, 0.7, 2.2, '#3a4552', x, 1.7, z - 0.2); for (const wx of [-1, 1]) for (const wz of [-1.4, 1.4]) b.cyl(0.35, 0.35, 0.3, '#111', x + wx * 1.0, 0.35, z + wz, 8, 0, 0, Math.PI / 2); }
    b.box(70, 0.1, 12, '#5a5a5a', -43, 0.05, 52);
    for (let k = 0; k < 5; k++) { b.cyl(0.1, 0.1, 8, '#dddddd', 26 + k * 4, 4, 44, 5); b.box(0.05, 1.4, 2.2, ['#0055a4', '#ffffff', '#ef4135', '#ffd400', '#2a9d3c'][k], 26 + k * 4, 7.2, 45.1); }
    grp.add(b.mesh());
    return grp;
  },
};
