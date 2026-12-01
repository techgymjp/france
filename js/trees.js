// 木: 樹種ごとの形 (先が細くなる幹・枝・でこぼこの葉のかたまり + 半透明の葉っぱの絵)
// 1 種類を 2 つの InstancedMesh (幹と葉のかたまり / 葉っぱの絵) で描く。葉は風で少しゆれる
import * as THREE from '../vendor/three.module.min.js';

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash3 = (x, y, z) => { let h = Math.imul(Math.round(x * 97) ^ Math.imul(Math.round(y * 89), 0x27d4eb2d) ^ Math.imul(Math.round(z * 83), 0x165667b1), 0x9e3779b1); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

// 形を集めて 1 つのジオメトリに (頂点の色つき。color は色または (位置) → 色 の関数)
class TB {
  constructor() { this.parts = []; }
  add(geo, color, m) { this.parts.push([geo.index ? geo.toNonIndexed() : geo, color, m ? m.clone() : new THREE.Matrix4()]); }
  // a → b の先細りの筒
  tube(a, b, r0, r1, color, seg = 7) {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 3, true);
    g.translate(0, len / 2, 0);
    _q.setFromUnitVectors(UP, _v.copy(b).sub(a).normalize());
    this.add(g, color, new THREE.Matrix4().compose(a, _q, new THREE.Vector3(1, 1, 1)));
  }
  build() {
    let n = 0;
    for (const [g] of this.parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    const p = new THREE.Vector3(), nn = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const [g, color, m] of this.parts) {
      nm.getNormalMatrix(m);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      if (typeof color !== 'function') _c.set(color);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(m);
        if (typeof color === 'function') _c.copy(color(p));
        nn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos[(o + i) * 3] = p.x; pos[(o + i) * 3 + 1] = p.y; pos[(o + i) * 3 + 2] = p.z;
        nor[(o + i) * 3] = nn.x; nor[(o + i) * 3 + 1] = nn.y; nor[(o + i) * 3 + 2] = nn.z;
        col[(o + i) * 3] = _c.r; col[(o + i) * 3 + 1] = _c.g; col[(o + i) * 3 + 2] = _c.b;
        if (U) { uv[(o + i) * 2] = U.getX(i); uv[(o + i) * 2 + 1] = U.getY(i); }
      }
      o += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
}

// でこぼこの葉のかたまり (下ほど暗く、上ほど明るい)
function clump(b, cx, cy, cz, r, base, seed, squash = 1, rough = 0.28) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const k = 1 + (hash3(x + seed, y, z) - 0.5) * 2 * rough;
    P.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  const col = new THREE.Color(base), dark = col.clone().multiplyScalar(0.55), light = col.clone().lerp(new THREE.Color('#e8f0c0'), 0.18);
  b.add(g, (p) => { const t = Math.max(0, Math.min(1, (p.y - (cy - r * squash)) / (2 * r * squash))); return _c.copy(dark).lerp(light, t * t * 0.4 + t * 0.6); },
    new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(seed, seed * 2, 0)), new THREE.Vector3(r, r * squash, r)));
}
// 葉っぱの絵の板 (かたまりのまわりに何枚も)
function cards(b, cx, cy, cz, r, n, base, R, size = 1.2, flat = 0) {
  const col = new THREE.Color(base);
  for (let k = 0; k < n; k++) {
    const g = new THREE.PlaneGeometry(size * r, size * r);
    const th = R() * Math.PI * 2, ph = (R() - 0.5) * Math.PI * (1 - flat), d = r * (0.45 + R() * 0.45);
    const pos = new THREE.Vector3(cx + Math.cos(th) * Math.cos(ph) * d, cy + Math.sin(ph) * d * (1 - flat * 0.7), cz + Math.sin(th) * Math.cos(ph) * d);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? -Math.PI / 2 + (R() - 0.5) * 0.8 : (R() - 0.5) * 1.2, R() * Math.PI, (R() - 0.5) * 1.2));
    const shade = 0.75 + (pos.y - cy + r) / (2 * r) * 0.45;
    b.add(g, _c.copy(col).multiplyScalar(shade).getHex(), new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1)));
  }
}
// まだらの樹皮 (プラタナス)
const barkMottled = (p) => { const h = hash3(Math.floor(p.x * 5), Math.floor(p.y * 3), Math.floor(p.z * 5)); return _c.set(h < 0.33 ? '#c8bda0' : h < 0.66 ? '#9a9080' : '#b0a888'); };

// ---------- 樹種 ----------
function species(name) {
  const S = new TB(), C = new TB(); // S: 幹と葉のかたまり、C: 葉っぱの絵
  const R = rand(name.length * 7919 + name.charCodeAt(0));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bark = '#5a4632';
  switch (name) {
    case 'broad': { // ナラ・クリなど: 太い幹から枝が分かれ、丸いかたまり
      S.tube(V(0, 0, 0), V(0.1, 3.2, 0), 0.32, 0.22, bark);
      const tips = [];
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + R(); const tip = V(Math.cos(a) * 1.8, 4.6 + R() * 1.4, Math.sin(a) * 1.8); S.tube(V(0.1, 2.9, 0), tip, 0.16, 0.06, bark, 5); tips.push(tip); }
      clump(S, 0, 6.0, 0, 2.2, '#3f6a2c', 0.3, 0.85);
      for (const t of tips) { clump(S, t.x * 1.05, t.y + 0.4, t.z * 1.05, 1.5 + R() * 0.5, '#46742f', R() * 6, 0.85); cards(C, t.x, t.y + 0.4, t.z, 1.9, 5, '#5a8a3a', R); }
      cards(C, 0, 6.6, 0, 2.4, 8, '#5f9040', R);
      break;
    }
    case 'plane': { // プラタナス: まだらの幹、大きく広がる樹冠
      S.tube(V(0, 0, 0), V(0, 4.2, 0), 0.34, 0.26, barkMottled, 8);
      const tips = [];
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; const tip = V(Math.cos(a) * 2.4, 7 + R(), Math.sin(a) * 2.4); S.tube(V(0, 4, 0), tip, 0.2, 0.08, barkMottled, 6); tips.push(tip); }
      clump(S, 0, 8.4, 0, 2.6, '#4c7a32', 1.1, 0.8);
      for (const t of tips) { clump(S, t.x, t.y + 0.5, t.z, 1.9, '#507e35', R() * 6, 0.8); cards(C, t.x, t.y + 0.6, t.z, 2.2, 6, '#64944a', R); }
      cards(C, 0, 9, 0, 2.6, 8, '#6a9a4a', R);
      break;
    }
    case 'poplar': { // ポプラ: 細長い円柱形
      S.tube(V(0, 0, 0), V(0, 13, 0), 0.22, 0.05, '#6a5a48', 6);
      for (let k = 0; k < 7; k++) { const y = 3.2 + k * 1.55, r = 1.25 - Math.abs(k - 2.5) * 0.13; clump(S, (R() - 0.5) * 0.3, y, (R() - 0.5) * 0.3, r, '#4a7a30', k, 1.1, 0.3); cards(C, 0, y, 0, r * 1.1, 3, '#5f9040', R, 1.1); }
      break;
    }
    case 'fir': case 'larch': { // モミ・カラマツ: 段になって垂れる枝
      const larch = name === 'larch';
      S.tube(V(0, 0, 0), V(0, 15, 0), 0.3, 0.04, '#4e3b2a', 6);
      const tiers = larch ? 7 : 9;
      for (let k = 0; k < tiers; k++) {
        const t = k / (tiers - 1), y = 2 + t * 11.5, r = (larch ? 2.4 : 2.9) * (1 - t * 0.85) + 0.3;
        const g = new THREE.ConeGeometry(r, 2.6, 10, 2, true);
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), yy = P.getY(i), z = P.getZ(i), rr = Math.hypot(x, z) / r; const n = (hash3(x, yy + k, z) - 0.5) * 0.35; P.setXYZ(i, x * (1 + n), yy - rr * rr * 0.5, z * (1 + n)); }
        g.computeVertexNormals();
        const base = new THREE.Color(larch ? '#5f8a3a' : '#25472a');
        S.add(g, (p) => _c.copy(base).multiplyScalar(0.6 + Math.min(1, Math.hypot(p.x, p.z) / (r + 0.01)) * 0.55), new THREE.Matrix4().makeTranslation(0, y, 0));
        cards(C, 0, y - 0.4, 0, r, larch ? 6 : 4, larch ? '#7aa048' : '#355e35', R, 1.0, 0.6);
      }
      break;
    }
    case 'pine': { // 松 (ランドのカイガンショウ・ヨーロッパアカマツ): 高い幹の上に平たい樹冠
      S.tube(V(0, 0, 0), V(0.3, 7, 0), 0.26, 0.17, '#6a4a32', 6);
      S.tube(V(0.3, 7, 0), V(0.2, 10.5, 0.1), 0.17, 0.08, '#b0663e', 6);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + R(); const tip = V(Math.cos(a) * 1.8, 9 + R() * 1.6, Math.sin(a) * 1.8); S.tube(V(0.25, 8.2 + k * 0.4, 0.05), tip, 0.1, 0.04, '#9a5a36', 5); clump(S, tip.x, tip.y + 0.3, tip.z, 1.2 + R() * 0.3, '#2f5a30', R() * 6, 0.55); cards(C, tip.x, tip.y + 0.3, tip.z, 1.4, 4, '#3f6a36', R, 1.1, 0.5); }
      clump(S, 0.2, 11, 0.1, 1.4, '#2f5a30', 2.2, 0.6);
      break;
    }
    case 'umbrella': { // カサマツ (地中海の傘のような松)
      S.tube(V(0, 0, 0), V(0.6, 4, 0.2), 0.32, 0.24, '#6a4a32', 7);
      S.tube(V(0.6, 4, 0.2), V(0.2, 8, 0), 0.24, 0.15, '#7a5236', 7);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; S.tube(V(0.2, 7.8, 0), V(Math.cos(a) * 2.6, 9, Math.sin(a) * 2.6), 0.12, 0.05, '#7a5236', 5); }
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + R() * 0.3, d = k ? 2.6 : 0; clump(S, Math.cos(a) * d, 9.6 + R() * 0.4, Math.sin(a) * d, 1.8, '#355f30', R() * 6, 0.42); }
      cards(C, 0, 9.8, 0, 4.2, 14, '#4a7a3a', R, 0.7, 0.85);
      break;
    }
    case 'cypress': { // イトスギ: 細い炎の形
      S.tube(V(0, 0, 0), V(0, 1.2, 0), 0.2, 0.16, bark, 6);
      const prof = [[0.0, 0.6], [0.7, 1.0], [0.95, 2.5], [0.9, 4.5], [0.7, 6.5], [0.4, 8.2], [0.08, 9.6], [0, 9.8]].map(([r, y]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(prof, 12);
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = 1 + (hash3(x * 2, y * 2, z * 2) - 0.5) * 0.5; P.setXYZ(i, x * n, y, z * n); }
      g.computeVertexNormals();
      S.add(g, (p) => _c.set('#22442a').multiplyScalar(0.75 + p.y / 25));
      for (let k = 0; k < 6; k++) cards(C, 0, 1.6 + k * 1.3, 0, 0.9 - k * 0.08, 3, '#2f5a33', R, 1.3);
      break;
    }
    case 'olive': { // オリーブ: ねじれた何本もの幹、銀色がかった葉
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; S.tube(V(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15), V(Math.cos(a + 0.8) * 0.5, 1.8, Math.sin(a + 0.8) * 0.5), 0.18, 0.1, '#6b6052', 6); S.tube(V(Math.cos(a + 0.8) * 0.5, 1.8, Math.sin(a + 0.8) * 0.5), V(Math.cos(a) * 1.4, 2.8, Math.sin(a) * 1.4), 0.1, 0.05, '#6b6052', 5); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + R(); const d = k ? 1.3 : 0; clump(S, Math.cos(a) * d, 3 + R() * 0.6, Math.sin(a) * d, 1.0, '#7f8f68', R() * 6, 0.8, 0.35); cards(C, Math.cos(a) * d, 3.1, Math.sin(a) * d, 1.2, 3, '#a2ae88', R); }
      break;
    }
    case 'apple': { // リンゴの木 (ノルマンディーの果樹園): 赤い実
      S.tube(V(0, 0, 0), V(0, 1.6, 0), 0.18, 0.14, '#5a4a3a', 6);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.3; S.tube(V(0, 1.5, 0), V(Math.cos(a) * 1.3, 2.6, Math.sin(a) * 1.3), 0.1, 0.05, '#5a4a3a', 5); clump(S, Math.cos(a) * 1.2, 3, Math.sin(a) * 1.2, 1.1, '#4f8235', R() * 6, 0.8); cards(C, Math.cos(a) * 1.2, 3.1, Math.sin(a) * 1.2, 1.3, 3, '#6a9a44', R); }
      clump(S, 0, 3.5, 0, 1.3, '#4f8235', 1.7, 0.8);
      for (let k = 0; k < 18; k++) { const a = R() * Math.PI * 2, d = 1.2 + R() * 0.9; S.add(new THREE.SphereGeometry(0.09, 6, 4), '#c8282a', new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 2.3 + R() * 1.6, Math.sin(a) * d)); }
      break;
    }
    case 'cedar': { // スギ (アトラス杉): 水平に広がる枝の層
      S.tube(V(0, 0, 0), V(0, 13, 0), 0.4, 0.08, '#5a4636', 7);
      for (let k = 0; k < 5; k++) { const y = 4 + k * 2.1, r = 3.6 - k * 0.55; const a = R() * 6; S.tube(V(0, y - 0.3, 0), V(Math.cos(a) * r, y, Math.sin(a) * r), 0.14, 0.05, '#5a4636', 5); clump(S, 0, y, 0, r, '#33553a', k * 1.3, 0.22, 0.4); cards(C, 0, y + 0.1, 0, r, 6, '#45684a', R, 0.9, 0.9); }
      break;
    }
    case 'palm': { // ヤシ
      for (let k = 0; k < 8; k++) S.tube(V(Math.sin(k * 0.12) * 0.4, k, 0), V(Math.sin((k + 1) * 0.12) * 0.4, k + 1, 0), 0.24 - k * 0.01, 0.23 - k * 0.01, k % 2 ? '#8a7258' : '#7a6248', 7);
      const top = V(Math.sin(8 * 0.12) * 0.4, 8, 0);
      for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; const g = new THREE.PlaneGeometry(0.9, 3.4, 1, 4); g.translate(0, 1.7, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, -y * y * 0.12); } g.computeVertexNormals(); C.add(g, '#4f7f36', new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.1, a, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))); }
      break;
    }
    case 'vineRow': { // ブドウ畑の畝 (支柱・針金・葉・房)
      for (const z of [-3.2, 0, 3.2]) S.tube(V(0, 0, z), V(0, 1.5, z), 0.05, 0.04, '#7a6650', 5);
      S.tube(V(0, 0.9, -3.3), V(0, 0.9, 3.3), 0.008, 0.008, '#999', 3);
      for (let k = 0; k < 7; k++) { const z = -3 + k; clump(S, (R() - 0.5) * 0.1, 1.05 + R() * 0.15, z, 0.48, '#4a7a2c', k + 0.5, 1.2, 0.4); cards(C, 0, 1.1, z, 0.55, 2, '#5f8f38', R, 1.2); }
      for (let k = 0; k < 10; k++) { const z = -3 + R() * 6, x = (R() < 0.5 ? -1 : 1) * 0.32; S.add(new THREE.ConeGeometry(0.07, 0.18, 5), '#3a2048', new THREE.Matrix4().compose(V(x, 0.62, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), V(1, 1, 1))); }
      break;
    }
    case 'lavenderRow': { // ラベンダー畑の畝 (こんもりした株)
      for (let k = 0; k < 7; k++) { const z = -3 + k; clump(S, 0, 0.18, z, 0.46, '#5f7a4a', k, 0.5, 0.2); clump(S, 0, 0.42, z, 0.44, '#8a6cc8', k + 9, 0.62, 0.35); cards(C, 0, 0.5, z, 0.5, 2, '#9c7fd8', R, 1.1); }
      break;
    }
    default: return species('broad');
  }
  return { solid: S.build(), cards: C.parts.length ? C.build() : null };
}

// 葉っぱの絵 (広葉樹 / 針葉樹)。白っぽく描き、頂点の色で緑をつける
function leafTexture(needle) {
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d');
  const R = rand(needle ? 77 : 33);
  g.clearRect(0, 0, W, W);
  for (let k = 0; k < (needle ? 420 : 260); k++) {
    const r = W * 0.42 * Math.sqrt(R()), a = R() * Math.PI * 2, x = W / 2 + Math.cos(a) * r, y = W / 2 + Math.sin(a) * r;
    const v = 150 + Math.floor(R() * 105);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.save(); g.translate(x, y); g.rotate(R() * Math.PI * 2);
    g.beginPath();
    if (needle) g.rect(-1.2, -9, 2.4, 18);
    else g.ellipse(0, 0, 5 + R() * 4, 9 + R() * 5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const NEEDLE = new Set(['fir', 'larch', 'pine', 'umbrella', 'cypress', 'cedar']);
export const TREE_TYPES = ['broad', 'plane', 'poplar', 'fir', 'larch', 'pine', 'umbrella', 'cypress', 'olive', 'apple', 'cedar', 'palm', 'vineRow', 'lavenderRow'];

export class Trees {
  constructor(root, isTouch, shadows) {
    this.wind = { value: 0 };
    const texL = leafTexture(false), texN = leafTexture(true);
    const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const cardMat = (tex) => {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uWind = this.wind;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
              float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
            #else
              float ph = 0.0;
            #endif
            transformed.x += sin(uWind * 1.7 + ph + position.y * 0.6) * 0.06 * position.y * 0.15;
            transformed.z += cos(uWind * 1.3 + ph + position.x) * 0.05 * position.y * 0.15;`);
      };
      m.customProgramCacheKey = () => 'leafcard';
      return m;
    };
    const depthMat = (tex) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 });
    const cardL = cardMat(texL), cardN = cardMat(texN), depthL = depthMat(texL), depthN = depthMat(texN);
    this.kinds = {};
    const cap = (k) => (k === 'vineRow' || k === 'lavenderRow' ? 1600 : k === 'broad' || k === 'fir' ? 1100 : 600) * (isTouch ? 0.6 : 1);
    for (const k of TREE_TYPES) {
      const geo = species(k);
      const n = Math.ceil(cap(k));
      const mk = (g, mat) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = shadows; m.receiveShadow = shadows; root.add(m); return m; };
      const solid = mk(geo.solid, solidMat);
      let leaves = null;
      if (geo.cards) { leaves = mk(geo.cards, NEEDLE.has(k) ? cardN : cardL); leaves.customDepthMaterial = NEEDLE.has(k) ? depthN : depthL; }
      this.kinds[k] = { solid, leaves };
    }
  }
  reset() { for (const k in this.kinds) { this.kinds[k].solid.count = 0; if (this.kinds[k].leaves) this.kinds[k].leaves.count = 0; } }
  // 1 本 (tint: 0.8〜1.15 くらいで木ごとの色のちがい)
  put(kind, x, y, z, sc, ry, tint = 1, hue = 0) {
    const K = this.kinds[kind] || this.kinds.broad;
    if (K.solid.count >= K.solid.instanceMatrix.count) return;
    _q.setFromAxisAngle(UP, ry); _m.compose(_v.set(x, y, z), _q, _s.set(sc, sc * (0.9 + hue * 0.2 + 0.1), sc));
    _c.setRGB(tint * (1 + hue * 0.06), tint, tint * (1 - hue * 0.05));
    const i = K.solid.count++;
    K.solid.setMatrixAt(i, _m); K.solid.setColorAt(i, _c);
    if (K.leaves) { K.leaves.count = K.solid.count; K.leaves.setMatrixAt(i, _m); K.leaves.setColorAt(i, _c); }
  }
  commit() {
    for (const k in this.kinds) for (const m of [this.kinds[k].solid, this.kinds[k].leaves]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  update(time) { this.wind.value = time; }
}
