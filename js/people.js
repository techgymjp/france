// 人の 3D モデル: 選手 (関節つきの体・ジャージのデザイン・いろいろな自転車) と観客
import * as THREE from '../vendor/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color();

// 形を集めて 1 つのジオメトリに (色は 1 色、または位置から色を決める関数)
class PB {
  constructor() { this.parts = []; }
  // geo を matrix で置く
  addM(geo, color, matrix) { this.parts.push([geo.index ? geo.toNonIndexed() : geo, color, matrix.clone()]); return this; }
  add(geo, color, pos, rot = [0, 0, 0], scl = [1, 1, 1]) {
    _q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    _m.compose(pos.isVector3 ? pos : V(...pos), _q, V(...scl));
    return this.addM(geo, color, _m);
  }
  // 2 点のあいだの筒 (r1: a 側、r2: b 側)。color は (y 0..1, 角度) → 色 でもよい
  tube(a, b, r1, r2, color, seg = 8, hseg = 1, sx = 1, sz = 1) {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r2, r1, len, seg, hseg);
    g.translate(0, len / 2, 0);
    g.scale(sx, 1, sz);
    _q.setFromUnitVectors(UP, _v.copy(b).sub(a).normalize());
    _m.compose(a, _q, V(1, 1, 1));
    return this.addM(g, typeof color === 'function' ? (p) => color(p.y / len, Math.atan2(p.x, p.z)) : color, _m);
  }
  build() {
    let n = 0;
    for (const [g] of this.parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    const p = new THREE.Vector3(), nn = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const [g, color, m] of this.parts) {
      nm.getNormalMatrix(m);
      const P = g.attributes.position, N = g.attributes.normal;
      if (typeof color !== 'function') _c.set(color);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i);
        if (typeof color === 'function') _c.set(color(p));
        p.applyMatrix4(m);
        nn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos.set([p.x, p.y, p.z], (o + i) * 3); nor.set([nn.x, nn.y, nn.z], (o + i) * 3); col.set([_c.r, _c.g, _c.b], (o + i) * 3);
      }
      o += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }
}
// 2 色の服の素材: インスタンスの色 (1 色目) と iCol2 (2 色目) を aMask で切り替える
const MAT2 = new THREE.MeshLambertMaterial({ vertexColors: true });
MAT2.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aMask;\nattribute vec3 iCol2;')
    .replace('#include <color_vertex>', '#include <color_vertex>\n  vColor.xyz = mix(vColor.xyz, iCol2, aMask);');
};
MAT2.customProgramCacheKey = () => 'twotone';
let FAKE_SHADOW = true;
export function setFakeShadow(v) { FAKE_SHADOW = v; }
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const MAT_DS = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

// ---------- チームのウェア・自転車 ----------
const DESIGNS = ['band', 'sash', 'split', 'stripes', 'side', 'yoke', 'chevron', 'hoops', 'solid', 'fade'];
const FRAMES = ['#111111', '#f2f2f2', '#c8102e', '#1f4e9c', '#2b2b2b', '#e8e8e8', '#ffcc00', '#0a7a5a', '#6b6b6b', '#ff6a00', '#183a6b'];
const WHEELS = ['deep', 'deep', 'mid', 'shallow', 'deep', 'mid'];
export const SKINS = ['#f1c7a6', '#e9b48a', '#d9a066', '#c68a5a', '#a8693e', '#7a4a2a', '#f4d2b8'];
export function makeKit(c1, c2, i, isPlayer = false) {
  const h = (k) => { let t = Math.imul((i + 7) * 2654435761 ^ k * 40503, 2246822519); t ^= t >>> 13; return ((t >>> 0) % 10007) / 10007; };
  const c3 = h(3) < 0.5 ? '#ffffff' : '#111111';
  return {
    c1, c2, c3,
    design: isPlayer ? 'band' : DESIGNS[i % DESIGNS.length],
    shorts: h(1) < 0.65 ? '#141414' : c1,
    helmet: h(2) < 0.5 ? c1 : h(2) < 0.8 ? c2 : '#f5f5f5',
    frame: isPlayer ? '#ffb300' : FRAMES[(i * 7 + 3) % FRAMES.length],
    accent: c2,
    wheels: WHEELS[i % WHEELS.length],
    rim: h(4) < 0.7 ? '#1b1b1b' : '#d8d8d8',
    tape: h(5) < 0.5 ? '#111111' : h(5) < 0.75 ? '#f5f5f5' : c1,
    saddle: h(6) < 0.7 ? '#111111' : '#f5f5f5',
    socks: h(7) < 0.45 ? '#f5f5f5' : h(7) < 0.75 ? '#111111' : c1,
    shoes: h(8) < 0.5 ? '#f5f5f5' : h(8) < 0.8 ? '#111111' : c2,
  };
}
// ジャージの模様: t = 下(腰)0 → 上(肩)1、a = 体のまわりの角度 (前が 0)
function jerseyColor(k) {
  return (t, a) => {
    const front = Math.cos(a) > 0, side = Math.abs(Math.sin(a)) > 0.8;
    switch (k.design) {
      case 'band': return t > 0.45 && t < 0.62 ? k.c2 : k.c1;
      case 'sash': return Math.abs(t - (0.5 + Math.sin(a) * 0.35)) < 0.1 ? k.c2 : k.c1;
      case 'split': return t > 0.55 ? k.c2 : k.c1;
      case 'stripes': return Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? k.c2 : k.c1;
      case 'side': return side ? k.c2 : t > 0.85 ? k.c3 : k.c1;
      case 'yoke': return t > 0.72 ? k.c2 : front && t > 0.3 && t < 0.38 ? k.c3 : k.c1;
      case 'chevron': return Math.abs(t - 0.55 - Math.abs(Math.sin(a)) * 0.2) < 0.08 ? k.c2 : k.c1;
      case 'hoops': return Math.floor(t * 7) % 2 ? k.c2 : k.c1;
      case 'fade': return t > 0.5 + 0.15 * Math.sin(a * 3) ? k.c2 : k.c1;
      default: return t > 0.9 ? k.c2 : k.c1;
    }
  };
}

// ---------- 選手 ----------
// 前 +z、上 +y、原点は 2 つの車輪の真ん中の地面
const BB = V(0, 0.27, -0.09), CRANK = 0.17;
const THIGH = 0.45, SHIN = 0.44;
const unitCyl = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 8, 1); g.translate(0, 0.5, 0); return g; })();
const legCache = new Map();
function legGeos(k, skin) {
  const key = k.shorts + skin + k.socks + k.shoes;
  if (legCache.has(key)) return legCache.get(key);
  // 太もも: 上の 70% がパンツ、下は肌
  let b = new PB();
  const tg = new THREE.CylinderGeometry(0.055, 0.075, 1, 9, 4); tg.translate(0, 0.5, 0);
  b.addM(tg, (p) => (p.y > 0.3 ? k.shorts : skin), new THREE.Matrix4());
  b.add(new THREE.SphereGeometry(0.06, 8, 6), skin, [0, 0, 0]);
  const thigh = b.build();
  // すね: ふくらはぎ・靴下
  b = new PB();
  const sg = new THREE.CylinderGeometry(0.058, 0.038, 1, 9, 5); sg.translate(0, 0.5, 0);
  b.addM(sg, (p) => (p.y > 0.7 ? k.socks : skin), new THREE.Matrix4());
  b.add(new THREE.SphereGeometry(0.052, 8, 6), skin, [0, 0, 0]);
  const shin = b.build();
  // 靴
  b = new PB();
  b.add(new THREE.BoxGeometry(0.085, 0.07, 0.25), k.shoes, [0, 0.0, 0.05]);
  b.add(new THREE.BoxGeometry(0.087, 0.015, 0.25), '#222', [0, -0.035, 0.05]);
  const shoe = b.build();
  const r = { thigh, shin, shoe };
  legCache.set(key, r);
  return r;
}
const wheelCache = new Map();
function wheelGeo(type, rim, accent) {
  const key = type + rim + accent;
  if (wheelCache.has(key)) return wheelCache.get(key);
  const b = new PB();
  const R = 0.335;
  b.add(new THREE.TorusGeometry(R, 0.014, 6, 28), '#1a1a1a', [0, 0, 0], [0, Math.PI / 2, 0]);
  const depth = type === 'disc' ? R - 0.03 : type === 'deep' ? 0.065 : type === 'mid' ? 0.045 : 0.025;
  const ring = new THREE.RingGeometry(R - 0.012 - depth, R - 0.012, 28, 1);
  const rimCol = (p) => { const r = Math.hypot(p.x, p.y); return type !== 'disc' && type !== 'shallow' && r > R - 0.012 - depth * 0.55 && r < R - 0.012 - depth * 0.3 ? accent : rim; };
  b.addM(ring, rimCol, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.012, 0, 0));
  b.addM(ring, rimCol, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-0.012, 0, 0));
  if (type !== 'disc') {
    const n = type === 'shallow' ? 24 : 18;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      b.add(new THREE.BoxGeometry(0.004, R - depth - 0.02, 0.004), '#9a9a9a', [((k % 2) - 0.5) * 0.02, Math.cos(a) * (R - depth) / 2, Math.sin(a) * (R - depth) / 2], [a, 0, 0]);
    }
  }
  b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), '#bbbbbb', [0, 0, 0], [0, 0, Math.PI / 2]);
  const g = b.build();
  wheelCache.set(key, g);
  return g;
}
const crankGeo = (() => {
  const b = new PB();
  b.add(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 22), '#2a2a2a', [0.05, 0, 0], [0, 0, Math.PI / 2]); // チェーンリング
  b.add(new THREE.BoxGeometry(0.022, CRANK, 0.03), '#333', [0.075, CRANK / 2, 0]);
  b.add(new THREE.BoxGeometry(0.022, CRANK, 0.03), '#333', [-0.075, -CRANK / 2, 0]);
  b.add(new THREE.BoxGeometry(0.09, 0.02, 0.07), '#222', [0.12, CRANK, 0]);
  b.add(new THREE.BoxGeometry(0.09, 0.02, 0.07), '#222', [-0.12, -CRANK, 0]);
  return b.build();
})();

// 体 + 自転車 (動かない部分) をまとめたジオメトリ
const bodyCache = new Map();
function bodyGeo(k, skin, tt, glasses) {
  const key = JSON.stringify(k) + skin + tt + glasses;
  if (bodyCache.has(key)) return bodyCache.get(key);
  const b = new PB();
  // --- 自転車 ---
  const RA = V(0, 0.34, -0.5), FA = V(0, 0.34, 0.5);
  const ST = V(0, 0.78, -0.24), HT = V(0, 0.78, 0.37), HB = V(0, 0.66, 0.41);
  const fr = (a, bb2, r) => b.tube(a, bb2, r, r * 0.92, k.frame, 8);
  fr(BB, ST, 0.02); fr(ST, HT, 0.019); fr(BB, HB, 0.026); fr(HB, HT, 0.024);
  b.tube(V(0, 0.48, 0.15), V(0, 0.54, 0.25), 0.027, 0.027, k.accent, 8); // ダウンチューブのロゴ
  for (const s of [-1, 1]) { b.tube(V(s * 0.05, 0.34, -0.5), BB.clone().setX(s * 0.03), 0.011, 0.011, k.frame, 6); b.tube(V(s * 0.05, 0.34, -0.5), ST.clone().setX(s * 0.02), 0.01, 0.01, k.frame, 6); b.tube(V(s * 0.04, 0.34, 0.5), HB.clone().setX(s * 0.025), 0.013, 0.011, k.frame, 6); }
  b.tube(ST, V(0, 0.93, -0.29), 0.014, 0.014, '#222', 6); // シートポスト
  b.add(new THREE.BoxGeometry(0.11, 0.035, 0.27), k.saddle, [0, 0.95, -0.28]);
  b.tube(HT, V(0, 0.82, 0.48), 0.016, 0.016, '#222', 6); // ステム
  if (tt) {
    b.tube(V(-0.2, 0.82, 0.48), V(0.2, 0.82, 0.48), 0.014, 0.014, '#222', 6);
    for (const s of [-1, 1]) { b.tube(V(s * 0.07, 0.86, 0.42), V(s * 0.07, 0.87, 0.74), 0.012, 0.012, '#222', 6); b.add(new THREE.BoxGeometry(0.07, 0.02, 0.1), '#333', [s * 0.07, 0.885, 0.48]); }
  } else {
    b.tube(V(-0.21, 0.82, 0.48), V(0.21, 0.82, 0.48), 0.013, 0.013, k.tape, 6);
    for (const s of [-1, 1]) { b.tube(V(s * 0.21, 0.82, 0.48), V(s * 0.21, 0.8, 0.58), 0.013, 0.013, k.tape, 6); b.tube(V(s * 0.21, 0.8, 0.58), V(s * 0.2, 0.7, 0.55), 0.013, 0.013, k.tape, 6); b.add(new THREE.BoxGeometry(0.03, 0.06, 0.05), '#1a1a1a', [s * 0.21, 0.85, 0.585]); }
  }
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), '#111', [0, 0.42, -0.02], [0.3, 0, 0]); // ボトル
  b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10), k.c1, [0, 0.475, 0.0], [0.3, 0, 0]);
  // --- 選手 (上半身) ---
  const hipC = V(0, 1.0, -0.23);
  const shC = tt ? V(0, 1.2, 0.3) : V(0, 1.35, 0.17);
  // お尻・パンツ
  b.add(new THREE.SphereGeometry(0.15, 10, 8), k.shorts, hipC.clone().add(V(0, 0.0, -0.01)), [0, 0, 0], [1.05, 0.75, 1.0]);
  // 胴 (ジャージの模様を頂点の色で)
  const jc = jerseyColor(k);
  b.tube(hipC.clone().add(V(0, 0.03, 0)), shC, 0.15, 0.17, jc, 14, 10, 1, 0.68);
  b.add(new THREE.SphereGeometry(0.17, 12, 8), (p) => jc(1, Math.atan2(p.x, p.z)), shC, [0, 0, 0], [1, 0.55, 0.7]);
  // ゼッケン (腰の後ろ)
  const bibC = hipC.clone().lerp(shC, 0.32).add(V(0, 0.1, -0.1));
  b.add(new THREE.BoxGeometry(0.16, 0.12, 0.01), '#f4f4f4', bibC, [-0.85, 0, 0]);
  b.add(new THREE.BoxGeometry(0.1, 0.05, 0.012), '#202020', bibC.clone().add(V(0, 0.0, -0.002)), [-0.85, 0, 0]);
  // 首・頭・ヘルメット・サングラス
  const neck = shC.clone().add(tt ? V(0, 0.06, 0.08) : V(0, 0.08, 0.07));
  b.tube(shC, neck, 0.05, 0.045, skin, 8);
  const head = neck.clone().add(tt ? V(0, 0.06, 0.08) : V(0, 0.08, 0.07));
  b.add(new THREE.SphereGeometry(0.1, 12, 10), skin, head, [0, 0, 0], [0.85, 1, 1.02]);
  b.add(new THREE.BoxGeometry(0.03, 0.05, 0.04), skin, head.clone().add(V(0.085, -0.01, 0.0))); // 耳
  b.add(new THREE.BoxGeometry(0.03, 0.05, 0.04), skin, head.clone().add(V(-0.085, -0.01, 0.0)));
  const hel = (p) => (Math.abs(p.x) < 0.02 || (Math.abs(Math.abs(p.x) - 0.055) < 0.012 && p.y > 0.02) ? '#1a1a1a' : k.helmet);
  if (tt) b.add(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), k.helmet, head.clone().add(V(0, 0.03, -0.05)), [-0.25, 0, 0], [0.95, 0.9, 1.9]);
  else b.add(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hel, head.clone().add(V(0, 0.025, -0.01)), [-0.15, 0, 0], [0.95, 0.85, 1.22]);
  b.add(new THREE.ConeGeometry(0.016, 0.045, 6), skin, head.clone().add(V(0, -0.012, 0.1)), [Math.PI / 2 + 0.3, 0, 0]); // 鼻
  b.add(new THREE.BoxGeometry(0.04, 0.008, 0.01), '#7a3e34', head.clone().add(V(0, -0.05, 0.094))); // 口
  b.add(new THREE.SphereGeometry(0.05, 8, 6), skin, head.clone().add(V(0, -0.07, 0.04)), [0, 0, 0], [1.1, 0.7, 1]); // あご
  b.add(new THREE.BoxGeometry(0.17, 0.035, 0.03), glasses, head.clone().add(V(0, 0.015, 0.095)), [0, 0, 0]);
  b.add(new THREE.BoxGeometry(0.17, 0.012, 0.034), '#ffffff', head.clone().add(V(0, 0.035, 0.094)));
  // 腕 (袖・腕・手袋)
  for (const s of [-1, 1]) {
    const sh = shC.clone().add(V(s * 0.17, -0.02, 0));
    const hand = tt ? V(s * 0.07, 0.91, 0.66) : V(s * 0.21, 0.86, 0.585);
    const elbow = tt ? V(s * 0.08, 0.9, 0.44) : sh.clone().lerp(hand, 0.5).add(V(s * 0.05, -0.04, -0.04));
    b.add(new THREE.SphereGeometry(0.058, 8, 6), (p) => jc(1, Math.atan2(p.x * s, p.z)), sh);
    b.tube(sh, sh.clone().lerp(elbow, 0.55), 0.055, 0.048, jc ? (t, a) => (t > 0.8 ? k.c3 : jc(0.9, a)) : k.c1, 8, 3);
    b.tube(sh.clone().lerp(elbow, 0.55), elbow, 0.046, 0.042, skin, 8);
    b.tube(elbow, hand, 0.04, 0.033, skin, 8);
    b.add(new THREE.SphereGeometry(0.04, 8, 6), '#1c1c1c', hand, [0, 0, 0], [1, 0.8, 1.3]);
  }
  // 影 (本物の影を出さないスマホだけ)
  if (FAKE_SHADOW) b.add(new THREE.CircleGeometry(0.55, 16), '#1c1c1c', [0, 0.012, 0], [-Math.PI / 2, 0, 0], [0.38, 1.1, 1]);
  const g = b.build();
  bodyCache.set(key, g);
  return g;
}
const SHADOW_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });

// 選手 1 人。update(phase) で足とホイールを動かす
export class RiderModel {
  constructor() {
    this.g = new THREE.Group();
    this.body = new THREE.Mesh(new THREE.BufferGeometry(), MAT);
    this.g.add(this.body);
    this.wheels = [new THREE.Mesh(new THREE.BufferGeometry(), MAT_DS), new THREE.Mesh(new THREE.BufferGeometry(), MAT_DS)];
    this.wheels[0].position.set(0, 0.34, -0.5); this.wheels[1].position.set(0, 0.34, 0.5);
    this.crank = new THREE.Mesh(crankGeo, MAT); this.crank.position.copy(BB);
    this.g.add(this.wheels[0], this.wheels[1], this.crank);
    this.legs = [];
    for (let s = 0; s < 2; s++) {
      const L = { thigh: new THREE.Mesh(unitCyl, MAT), shin: new THREE.Mesh(unitCyl, MAT), shoe: new THREE.Mesh(unitCyl, MAT) };
      this.g.add(L.thigh, L.shin, L.shoe);
      this.legs.push(L);
    }
    this.key = null;
    this.tt = false;
    this.g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  setLook(kit, skin, tt, glasses = '#151515', rearDisc = false) {
    const key = kit.c1 + kit.c2 + kit.design + skin + tt + glasses + rearDisc + kit.frame;
    if (key === this.key) return;
    this.key = key; this.tt = tt;
    this.body.geometry = bodyGeo(kit, skin, tt, glasses);
    this.wheels[0].geometry = wheelGeo(rearDisc ? 'disc' : kit.wheels, kit.rim, kit.accent);
    this.wheels[1].geometry = wheelGeo(tt ? 'deep' : kit.wheels, kit.rim, kit.accent);
    const lg = legGeos(kit, skin);
    for (const L of this.legs) { L.thigh.geometry = lg.thigh; L.shin.geometry = lg.shin; L.shoe.geometry = lg.shoe; }
    this.hipY = 1.0; this.hipZ = -0.23;
  }
  // phase: クランクの角度、spin: ホイールの角度
  update(phase, spin) {
    this.crank.rotation.x = phase;
    this.wheels[0].rotation.x = spin; this.wheels[1].rotation.x = spin;
    for (let s = 0; s < 2; s++) {
      const L = this.legs[s];
      const th = phase + (s ? Math.PI : 0);
      const x = s ? -0.09 : 0.09;
      const pedal = V(x * 1.2, BB.y + Math.cos(th) * CRANK, BB.z + Math.sin(th) * CRANK);
      const ankle = pedal.clone().add(V(0, 0.065, -0.05));
      const hip = V(x, this.hipY, this.hipZ);
      // 2 本の骨の IK (膝は前に曲がる)
      const dz = ankle.z - hip.z, dy = ankle.y - hip.y;
      let d = Math.hypot(dz, dy);
      d = Math.min(THIGH + SHIN - 0.002, Math.max(0.2, d));
      const psi = Math.atan2(dy, dz);
      const al = Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))));
      const knee = V(x * 1.05, hip.y + Math.sin(psi + al) * THIGH, hip.z + Math.cos(psi + al) * THIGH);
      const ank = V(x * 1.15, knee.y + (dy / Math.hypot(dz, dy)) * 0 + 0, 0);
      // すねの先は膝から足首へ (長さを合わせる)
      const dir = V(0, ankle.y - knee.y, ankle.z - knee.z).normalize();
      ank.y = knee.y + dir.y * SHIN; ank.z = knee.z + dir.z * SHIN;
      setBone(L.thigh, hip, knee);
      setBone(L.shin, knee, ank);
      L.shoe.position.set(pedal.x, pedal.y + 0.035, pedal.z);
      L.shoe.rotation.set(-0.15 + Math.sin(th) * 0.15, 0, 0);
      L.shoe.scale.set(1, 1, 1);
    }
  }
}
function setBone(mesh, a, b) {
  const len = a.distanceTo(b);
  _q.setFromUnitVectors(UP, _v.copy(b).sub(a).normalize());
  mesh.position.copy(a); mesh.quaternion.copy(_q); mesh.scale.set(1, len, 1);
}

// ---------- 観客 ----------
// 部位ごとの形 (色は白。インスタンスごとに色をつける)。正面が +z、足もとが原点、身長 1.7m くらい
function lathe(profile, seg = 12, sz = 0.62) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  g.scale(1, 1, sz);
  return g;
}
function personGeos() {
  const W = '#ffffff';
  const thighs = new PB(), shins = new PB(), shoes = new PB(), skirt = new PB(), torso = new PB(), head = new PB(), face = new PB();
  const hairShort = new PB(), hairLong = new PB(), cap = new PB(), sunhat = new PB(), glasses = new PB(), backpack = new PB();
  const upDown = new PB(), foreDown = new PB(), upUp = new PB(), foreUp = new PB();
  for (const s of [-1, 1]) {
    thighs.tube(V(s * 0.095, 0.9, 0), V(s * 0.085, 0.48, 0.02), 0.08, 0.06, W, 10);
    shins.tube(V(s * 0.085, 0.5, 0.02), V(s * 0.08, 0.08, -0.01), 0.058, 0.04, W, 10);
    shins.add(new THREE.SphereGeometry(0.06, 8, 6), W, [s * 0.085, 0.5, 0.02]);
    shoes.add(new THREE.BoxGeometry(0.1, 0.08, 0.26), W, [s * 0.08, 0.04, 0.04]);
    shoes.add(new THREE.SphereGeometry(0.05, 8, 6), W, [s * 0.08, 0.05, 0.15], [0, 0, 0], [1, 0.8, 1]);
  }
  skirt.addM(lathe([[0.17, 0.98], [0.2, 0.8], [0.27, 0.5], [0.0, 0.5]], 14, 0.8), W, new THREE.Matrix4());
  // 胴 (腰 → くびれ → 胸 → 肩)
  torso.addM(lathe([[0.0, 0.86], [0.16, 0.86], [0.15, 1.0], [0.175, 1.18], [0.2, 1.34], [0.17, 1.42], [0.08, 1.46], [0.0, 1.46]], 14), W, new THREE.Matrix4());
  // 頭・首・鼻・耳 (肌)
  head.tube(V(0, 1.42, -0.01), V(0, 1.53, 0.0), 0.055, 0.05, W, 8);
  head.add(new THREE.SphereGeometry(0.105, 14, 12), W, [0, 1.62, 0.01], [0, 0, 0], [0.86, 1.05, 0.98]);
  head.add(new THREE.SphereGeometry(0.06, 10, 8), W, [0, 1.545, 0.035], [0, 0, 0], [1.1, 0.7, 1]); // あご
  head.add(new THREE.ConeGeometry(0.018, 0.05, 6), W, [0, 1.6, 0.112], [Math.PI / 2 + 0.3, 0, 0]);   // 鼻
  for (const s of [-1, 1]) head.add(new THREE.SphereGeometry(0.025, 6, 6), W, [s * 0.092, 1.615, 0.0], [0, 0, 0], [0.5, 1.1, 0.8]);
  // 顔 (目・まゆ・口): 暗い色
  for (const s of [-1, 1]) {
    face.add(new THREE.SphereGeometry(0.013, 8, 6), W, [s * 0.036, 1.632, 0.094]);
    face.add(new THREE.BoxGeometry(0.04, 0.008, 0.01), W, [s * 0.038, 1.66, 0.098], [0, 0, s * -0.12]);
  }
  face.add(new THREE.BoxGeometry(0.045, 0.01, 0.01), W, [0, 1.566, 0.103]);
  // 髪: 短い / 長い
  hairShort.add(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), W, [0, 1.64, -0.008], [-0.25, 0, 0], [0.92, 1.0, 1.04]);
  hairLong.add(new THREE.SphereGeometry(0.114, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), W, [0, 1.64, -0.008], [-0.25, 0, 0], [0.93, 1.02, 1.05]);
  hairLong.add(new THREE.BoxGeometry(0.2, 0.26, 0.06), W, [0, 1.5, -0.075], [0.1, 0, 0]);
  for (const s of [-1, 1]) hairLong.add(new THREE.BoxGeometry(0.035, 0.2, 0.1), W, [s * 0.095, 1.54, -0.02]);
  // 帽子: キャップ / つばの広い帽子
  cap.add(new THREE.SphereGeometry(0.116, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), W, [0, 1.655, 0], [0, 0, 0], [0.95, 0.82, 1.03]);
  cap.add(new THREE.BoxGeometry(0.17, 0.012, 0.13), W, [0, 1.665, 0.135], [-0.12, 0, 0]);
  sunhat.add(new THREE.CylinderGeometry(0.19, 0.2, 0.012, 18), W, [0, 1.69, 0.0]);
  sunhat.add(new THREE.CylinderGeometry(0.09, 0.115, 0.1, 14), W, [0, 1.74, 0.0]);
  // サングラス
  glasses.add(new THREE.BoxGeometry(0.17, 0.035, 0.02), W, [0, 1.632, 0.1]);
  // リュック
  backpack.add(new THREE.BoxGeometry(0.28, 0.36, 0.14), W, [0, 1.18, -0.17]);
  // 腕 (おろしている): 半袖 + 肌
  for (const s of [-1, 1]) {
    upDown.tube(V(s * 0.2, 1.37, 0), V(s * 0.25, 1.12, 0.02), 0.058, 0.05, W, 9);
    upDown.add(new THREE.SphereGeometry(0.062, 8, 6), W, [s * 0.2, 1.37, 0]);
    foreDown.tube(V(s * 0.25, 1.12, 0.02), V(s * 0.24, 0.86, 0.08), 0.042, 0.034, W, 8);
    foreDown.add(new THREE.SphereGeometry(0.045, 8, 6), W, [s * 0.24, 0.83, 0.09], [0, 0, 0], [0.8, 1.2, 1]);
  }
  // 腕 (上げている): 肩が原点
  for (const s of [-1, 1]) {
    upUp.tube(V(s * 0.2, 0, 0), V(s * 0.32, 0.24, 0.05), 0.058, 0.05, W, 9);
    upUp.add(new THREE.SphereGeometry(0.062, 8, 6), W, [s * 0.2, 0, 0]);
    foreUp.tube(V(s * 0.32, 0.24, 0.05), V(s * 0.37, 0.5, 0.08), 0.042, 0.034, W, 8);
    foreUp.add(new THREE.SphereGeometry(0.046, 8, 6), W, [s * 0.375, 0.54, 0.08], [0, 0, 0], [0.8, 1.2, 1]);
  }
  // 2 色の服 (黒く描いた所が 2 色目: あとで aMask にする)
  const torsoProfile = [[0.0, 0.86], [0.16, 0.86], [0.15, 1.0], [0.175, 1.18], [0.2, 1.34], [0.17, 1.42], [0.08, 1.46], [0.0, 1.46]];
  const tstripe = new PB(), ttank = new PB(), tprint = new PB(), tjacket = new PB();
  const M2 = '#000000';
  tstripe.addM(lathe(torsoProfile, 14), (p) => (Math.floor((p.y - 0.86) / 0.045) % 2 && p.y < 1.4 ? M2 : W), new THREE.Matrix4());   // マリニエール (ボーダー)
  ttank.addM(lathe(torsoProfile, 14), (p) => (p.y > 1.3 && Math.abs(p.x) > 0.07 ? M2 : W), new THREE.Matrix4());                        // タンクトップ (肩は肌)
  tprint.addM(lathe(torsoProfile, 14), (p) => (p.z > 0.06 && Math.abs(p.x) < 0.09 && p.y > 1.08 && p.y < 1.3 ? M2 : W), new THREE.Matrix4()); // 胸のプリント
  tjacket.addM(lathe(torsoProfile, 14), (p) => (p.z > 0.05 && Math.abs(p.x) < 0.06 && p.y < 1.42 ? M2 : W), new THREE.Matrix4());   // 前をあけた上着
  // ひげ・まとめ髪・くせ毛
  const beard = new PB(), bun = new PB(), curly = new PB();
  beard.add(new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), W, [0, 1.585, 0.025], [0, 0, 0], [1.0, 1.0, 1.05]);
  beard.add(new THREE.BoxGeometry(0.06, 0.012, 0.012), W, [0, 1.582, 0.1]);
  bun.add(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), W, [0, 1.64, -0.008], [-0.25, 0, 0], [0.92, 1.0, 1.04]);
  bun.add(new THREE.SphereGeometry(0.055, 8, 6), W, [0, 1.72, -0.09]);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, e = (k % 3) * 0.3; curly.add(new THREE.SphereGeometry(0.045, 6, 5), W, [Math.cos(a) * 0.085 * (1 - e * 0.5), 1.66 + e * 0.05, Math.sin(a) * 0.085 * (1 - e * 0.5) - 0.01]); }
  curly.add(new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), W, [0, 1.66, -0.01]);
  // 腕のポーズ: 拍手 / スマホで撮影 (スマホは 2 色目) / 腰に手
  const upClap = new PB(), foreClap = new PB(), upPhone = new PB(), forePhone = new PB(), upHips = new PB(), foreHips = new PB();
  for (const s2 of [-1, 1]) {
    upClap.tube(V(s2 * 0.2, 1.37, 0), V(s2 * 0.22, 1.13, 0.1), 0.058, 0.05, W, 9); upClap.add(new THREE.SphereGeometry(0.062, 8, 6), W, [s2 * 0.2, 1.37, 0]);
    foreClap.tube(V(s2 * 0.22, 1.13, 0.1), V(s2 * 0.04, 1.28, 0.3), 0.042, 0.034, W, 8); foreClap.add(new THREE.SphereGeometry(0.045, 8, 6), W, [s2 * 0.03, 1.3, 0.32], [0, 0, 0], [0.7, 1.1, 1]);
    upPhone.tube(V(s2 * 0.2, 1.37, 0), V(s2 * 0.2, 1.2, 0.18), 0.058, 0.05, W, 9); upPhone.add(new THREE.SphereGeometry(0.062, 8, 6), W, [s2 * 0.2, 1.37, 0]);
    forePhone.tube(V(s2 * 0.2, 1.2, 0.18), V(s2 * 0.06, 1.5, 0.36), 0.042, 0.034, W, 8); forePhone.add(new THREE.SphereGeometry(0.045, 8, 6), W, [s2 * 0.05, 1.52, 0.37], [0, 0, 0], [0.8, 1.1, 1]);
    upHips.tube(V(s2 * 0.2, 1.37, 0), V(s2 * 0.34, 1.15, -0.02), 0.058, 0.05, W, 9); upHips.add(new THREE.SphereGeometry(0.062, 8, 6), W, [s2 * 0.2, 1.37, 0]);
    foreHips.tube(V(s2 * 0.34, 1.15, -0.02), V(s2 * 0.17, 0.98, 0.02), 0.042, 0.034, W, 8); foreHips.add(new THREE.SphereGeometry(0.045, 8, 6), W, [s2 * 0.16, 0.97, 0.03], [0, 0, 0], [0.8, 1.1, 1]);
  }
  forePhone.add(new THREE.BoxGeometry(0.08, 0.15, 0.012), M2, [0, 1.6, 0.38], [-0.3, 0, 0]); // スマホ
  const out = {};
  for (const [k, b] of Object.entries({ thighs, shins, shoes, skirt, torso, head, face, hairShort, hairLong, cap, sunhat, glasses, backpack, upDown, foreDown, upUp, foreUp, tstripe, ttank, tprint, tjacket, beard, bun, curly, upClap, foreClap, upPhone, forePhone, upHips, foreHips })) {
    const g = b.build();
    // 黒い所を 2 色目 (aMask = 1) にして、色は白に戻す
    const c = g.attributes.color, mask = new Float32Array(c.count);
    for (let i = 0; i < c.count; i++) { if (c.getX(i) < 0.5) { mask[i] = 1; c.setXYZ(i, 1, 1, 1); } }
    g.setAttribute('aMask', new THREE.BufferAttribute(mask, 1));
    out[k] = g;
  }
  return out;
}

// 旗 (国旗・山岳賞の水玉)
const FLAGS = {
  fr: (u) => (u < 1 / 3 ? '#0055a4' : u < 2 / 3 ? '#ffffff' : '#ef4135'),
  be: (u) => (u < 1 / 3 ? '#111111' : u < 2 / 3 ? '#fdda24' : '#ef3340'),
  it: (u) => (u < 1 / 3 ? '#009246' : u < 2 / 3 ? '#ffffff' : '#ce2b37'),
  nl: (u, v) => (v > 2 / 3 ? '#ae1c28' : v > 1 / 3 ? '#ffffff' : '#21468b'),
  de: (u, v) => (v > 2 / 3 ? '#111111' : v > 1 / 3 ? '#dd0000' : '#ffce00'),
  es: (u, v) => (v > 0.75 || v < 0.25 ? '#c60b1e' : '#ffc400'),
  cat: (u, v) => (Math.floor(v * 9) % 2 ? '#da121a' : '#fcdd09'),
  dk: (u, v) => (Math.abs(u - 0.38) < 0.07 || Math.abs(v - 0.5) < 0.09 ? '#ffffff' : '#c8102e'),
  no: (u, v) => (Math.abs(u - 0.36) < 0.04 || Math.abs(v - 0.5) < 0.05 ? '#00205b' : Math.abs(u - 0.36) < 0.09 || Math.abs(v - 0.5) < 0.12 ? '#ffffff' : '#ba0c2f'),
  co: (u, v) => (v > 0.5 ? '#fcd116' : v > 0.25 ? '#003893' : '#ce1126'),
  si: (u, v) => (v > 2 / 3 ? '#ffffff' : v > 1 / 3 ? '#0000ff' : '#ff0000'),
  polka: (u, v) => { const x = u * 6, y = v * 4; const dx = x - Math.round(x), dy = y - Math.round(y); return dx * dx + dy * dy < 0.08 ? '#d6001c' : '#ffffff'; },
  bzh: (u, v) => (u < 0.4 && v > 0.5 ? '#ffffff' : Math.floor(v * 9) % 2 ? '#111111' : '#ffffff'),
  nor: (u, v) => { const lx = (u * 3) % 1, ly = (v * 2) % 1; return u > 0.15 && u < 0.85 && Math.abs(ly - 0.5) < 0.2 && Math.abs(lx - 0.5) < 0.35 && (v > 0.15 && v < 0.85) ? '#f6c600' : '#d0102c'; },
  and: (u) => (u < 1 / 3 ? '#10069f' : u < 2 / 3 ? '#fedd00' : '#d50032'),
  occ: (u, v) => (Math.abs(u - 0.5) < 0.18 && Math.abs(v - 0.5) < 0.36 && (Math.abs(u - 0.5) < 0.06 || Math.abs(v - 0.5) < 0.09) ? '#f6c600' : '#c8102e'),
  als: (u, v) => (v > 0.5 ? '#d0102c' : '#ffffff'),
  gb: (u, v) => { const d1 = Math.abs((u - 0.5) * 0.66 - (v - 0.5)), d2 = Math.abs((u - 0.5) * 0.66 + (v - 0.5)); if (Math.abs(u - 0.5) < 0.05 || Math.abs(v - 0.5) < 0.08) return '#c8102e'; if (Math.abs(u - 0.5) < 0.09 || Math.abs(v - 0.5) < 0.14 || d1 < 0.06 || d2 < 0.06) return '#ffffff'; return '#012169'; },
};
export const FLAG_TYPES = Object.keys(FLAGS);
function flagGeo(type) {
  const W = 0.9, H = 0.6, nx = 12, ny = 8;
  const pos = [], col = [], nor = [];
  const f = FLAGS[type];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny;
    _c.set(f((u0 + u1) / 2, (v0 + v1) / 2));
    const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];
    for (const [u, v] of q) { pos.push(0, v * H, u * W); col.push(_c.r, _c.g, _c.b); nor.push(1, 0, 0); }
  }
  // 竿
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const poleGeo = (() => { const g = new THREE.CylinderGeometry(0.012, 0.012, 1.3, 5); g.translate(0, 0.65, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3)); return g; })();
// キャンピングカー
function camperGeo() {
  const b = new PB();
  b.add(new THREE.BoxGeometry(2.2, 2.4, 6.2), '#f2f2ee', [0, 1.55, 0]);
  b.add(new THREE.BoxGeometry(2.2, 0.6, 1.6), '#f2f2ee', [0, 2.6, 2.4]);
  b.add(new THREE.BoxGeometry(2.22, 0.35, 6.22), '#8a6f4e', [0, 1.1, 0]);
  b.add(new THREE.BoxGeometry(2.24, 0.6, 1.3), '#2a3440', [0, 2.0, 2.9]);
  b.add(new THREE.BoxGeometry(2.24, 0.5, 2.2), '#2a3440', [0, 2.2, -0.8]);
  for (const [x, z] of [[-1, -2], [1, -2], [-1, 2.2], [1, 2.2]]) b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 12), '#151515', [x * 1.02, 0.36, z], [0, 0, Math.PI / 2]);
  b.add(new THREE.BoxGeometry(0.05, 1.4, 3), '#d0d0d0', [1.12, 1.5, -0.6]); // サイドオーニング
  return b.build();
}

export class Crowd {
  constructor(root, max) {
    const G = personGeos();
    this.G = G;
    const mk = (geo, n, mat = MAT) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); return m; };
    // 頂点色は白なので、インスタンスの色がそのまま出る
    this.parts = {};
    for (const k of ['thighs', 'shins', 'shoes', 'torso', 'head', 'face', 'upDown', 'foreDown', 'upUp', 'foreUp']) this.parts[k] = mk(G[k], max);
    for (const k of ['skirt', 'hairShort', 'hairLong', 'cap', 'sunhat', 'glasses', 'backpack', 'beard', 'bun', 'curly']) this.parts[k] = mk(G[k], Math.ceil(max * 0.6));
    // 2 色の服とポーズ (2 色目は iCol2)
    for (const k of ['tstripe', 'ttank', 'tprint', 'tjacket', 'upClap', 'foreClap', 'upPhone', 'forePhone', 'upHips', 'foreHips']) {
      const n = Math.ceil(max * 0.35);
      G[k].setAttribute('iCol2', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3));
      this.parts[k] = mk(G[k], n, MAT2);
    }
    // 1 色の服にも iCol2 (使わない) を
    for (const k of ['torso', 'foreDown', 'foreUp', 'upDown', 'upUp']) G[k].setAttribute('iCol2', new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3));
    this.flags = {}; for (const t of FLAG_TYPES) this.flags[t] = mk(flagGeo(t), Math.floor(max / 6), MAT_DS);
    this.poles = mk(poleGeo, Math.floor(max / 3));
    this.campers = mk(camperGeo(), 120);
    this.list = [];
  }
  reset() {
    for (const m of [...Object.values(this.parts), this.poles, this.campers]) m.count = 0;
    for (const t in this.flags) this.flags[t].count = 0;
    this.list = [];
  }
  // 1 人追加。o: { x,y,z, ry, s, shirt, pants, skin, hair, hairLong, cap, sunhat, glasses, shorts, skirt, backpack, armsUp, flag }
  add(o) {
    const P = this.parts;
    if (P.torso.count >= P.torso.instanceMatrix.count) return;
    const p = { ...o, idx: {} };
    const col = (k, c) => { const m = P[k]; if (m.count >= m.instanceMatrix.count) return; const i = m.count++; m.setColorAt(i, _c.set(c)); p.idx[k] = i; };
    if (!o.skirt) col('thighs', o.pants); else col('skirt', o.pants);
    col('shins', o.shorts || o.skirt ? o.skin : o.pants);
    col('shoes', o.shoes || '#2a2a2a');
    const col2 = (k, c2) => { const i = p.idx[k]; if (i === undefined) return; const a = P[k].geometry.attributes.iCol2; _c.set(c2); a.setXYZ(i, _c.r, _c.g, _c.b); a.needsUpdate = true; };
    // 服のデザイン
    const tk = { stripe: 'tstripe', tank: 'ttank', print: 'tprint', jacket: 'tjacket' }[o.design] || 'torso';
    col(tk, o.shirt); col2(tk, o.design === 'tank' ? o.skin : o.shirt2 || '#ffffff');
    if (P[tk].count === 0 || p.idx[tk] === undefined) col('torso', o.shirt);
    col('head', o.skin); col('face', '#2a1d16');
    if (o.beard) col('beard', o.hair || '#3a2a1e');
    const hk = o.hairStyle || (o.hairLong ? 'hairLong' : 'hairShort');
    if (o.cap) col('cap', o.cap); else if (o.sunhat) { col('sunhat', o.sunhat); col(hk === 'bun' || hk === 'curly' ? 'hairShort' : hk, o.hair); } else if (o.hair) col(hk, o.hair);
    if (o.glasses) col('glasses', '#141414');
    if (o.backpack) col('backpack', o.backpack);
    const sleeve = o.design === 'tank' ? o.skin : o.shirt;
    const pose = o.armsUp ? 'up' : o.pose || 'down';
    const A = { up: ['upUp', 'foreUp'], down: ['upDown', 'foreDown'], clap: ['upClap', 'foreClap'], phone: ['upPhone', 'forePhone'], hips: ['upHips', 'foreHips'] }[pose];
    col(A[0], sleeve); col(A[1], o.skin); col2(A[1], '#151515'); col2(A[0], sleeve);
    p.pose = pose;
    if (o.flag && this.flags[o.flag].count < this.flags[o.flag].instanceMatrix.count && this.poles.count < this.poles.instanceMatrix.count) {
      p.idx.flag = this.flags[o.flag].count++; p.idx.pole = this.poles.count++; this.poles.setColorAt(p.idx.pole, _c.set('#8a7a60'));
    }
    this.list.push(p);
    this.pose(p, 0, true);
  }
  addCamper(x, y, z, ry, color) {
    if (this.campers.count >= this.campers.instanceMatrix.count) return;
    _q.setFromAxisAngle(UP, ry); _m.compose(V(x, y, z), _q, V(1, 1, 1));
    const i = this.campers.count++;
    this.campers.setMatrixAt(i, _m); this.campers.setColorAt(i, _c.set(color));
  }
  pose(p, time, still) {
    const s = p.s, jump = still ? 0 : Math.max(0, Math.sin(time * p.sp + p.ph)) * 0.14 * p.ex;
    const sway = still ? 0 : Math.sin(time * 1.3 + p.ph) * 0.06;
    const y = p.y + jump;
    _q.setFromEuler(new THREE.Euler(0, p.ry + sway, 0, 'YXZ')); _m.compose(_v.set(p.x, y, p.z), _q, _s.set(s, s, s));
    const P = this.parts;
    for (const k of ['thighs', 'skirt', 'shins', 'shoes', 'torso', 'tstripe', 'ttank', 'tprint', 'tjacket', 'head', 'face', 'beard', 'bun', 'curly', 'hairShort', 'hairLong', 'cap', 'sunhat', 'glasses', 'backpack', 'upDown', 'foreDown', 'upPhone', 'forePhone', 'upHips', 'foreHips']) if (p.idx[k] !== undefined) P[k].setMatrixAt(p.idx[k], _m);
    if (p.idx.upClap !== undefined) {
      // 拍手: 前腕を少し開いたり閉じたり
      const cl = still ? 0 : Math.sin(time * 14 + p.ph) * 0.06;
      P.upClap.setMatrixAt(p.idx.upClap, _m);
      const m3 = _m.clone().multiply(new THREE.Matrix4().makeScale(1 + cl, 1, 1));
      P.foreClap.setMatrixAt(p.idx.foreClap, m3);
    }
    if (p.idx.upUp !== undefined) {
      // 肩の高さで回して手を振る
      const wave = still ? 0 : Math.sin(time * p.sp * 0.8 + p.ph) * 0.3;
      const m2 = new THREE.Matrix4().compose(_v.set(p.x, y + 1.37 * s, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.ry + sway, wave, 'YXZ')), _s.set(s, s, s));
      P.upUp.setMatrixAt(p.idx.upUp, m2); P.foreUp.setMatrixAt(p.idx.foreUp, m2);
    }
    if (p.idx.flag !== undefined) {
      // 右手に持った旗竿 (腕を上げている人は高く)
      const cs = Math.cos(p.ry), sn = Math.sin(p.ry);
      const hx = p.x + cs * 0.33 * s, hz = p.z - sn * 0.33 * s;
      const top = p.armsUp ? 1.95 : 1.15;
      _q.setFromEuler(new THREE.Euler(0, p.ry, 0, 'YXZ')); _m.compose(_v.set(hx, y + (top - 0.7) * s, hz), _q, _s.set(s, s, s)); this.poles.setMatrixAt(p.idx.pole, _m);
      const flap = still ? 0 : Math.sin(time * 4 + p.ph) * 0.4;
      _q.setFromEuler(new THREE.Euler(0, p.ry + Math.PI / 2 + flap, 0, 'YXZ')); _m.compose(_v.set(hx, y + top * s, hz), _q, _s.set(s, s, s)); this.flags[p.flag].setMatrixAt(p.idx.flag, _m);
    }
  }
  update(time, nearFn) {
    let any = false;
    for (const p of this.list) if (nearFn(p)) { this.pose(p, time, false); any = true; }
    if (any) for (const m of this.all()) m.instanceMatrix.needsUpdate = true;
  }
  all() { return [...Object.values(this.parts), this.poles, ...Object.values(this.flags)]; }
  commit() { for (const m of [...this.all(), this.campers]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.geometry.attributes.iCol2) m.geometry.attributes.iCol2.needsUpdate = true; } }
}

export { SHADOW_MAT };

// 1 人だけの人 (道にはみ出す観客・補給所のスタッフなど)。色を焼き込んだメッシュ
let PG = null;
function recolor(geo, color) {
  const g = geo.clone();
  const c = new THREE.Color(color), a = g.attributes.color;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
  return g;
}
export function personMesh(o) {
  if (!PG) PG = personGeos();
  const grp = new THREE.Group();
  const skin = o.skin || SKINS[1];
  const add = (geo, col) => { const m = new THREE.Mesh(recolor(geo, col), MAT); m.castShadow = true; grp.add(m); return m; };
  if (o.skirt) add(PG.skirt, o.pants); else add(PG.thighs, o.pants || '#2c3e66');
  add(PG.shins, o.shorts || o.skirt ? skin : o.pants || '#2c3e66'); add(PG.shoes, '#2a2a2a');
  add(PG.torso, o.shirt); add(PG.head, skin); add(PG.face, '#2a1d16');
  if (o.cap) add(PG.cap, o.cap); else add(o.hairLong ? PG.hairLong : PG.hairShort, o.hair || '#3a2a1e');
  if (o.glasses) add(PG.glasses, '#141414');
  if (o.armsUp) { const a = new THREE.Group(); a.position.y = 1.37; a.add(new THREE.Mesh(recolor(PG.upUp, o.shirt), MAT), new THREE.Mesh(recolor(PG.foreUp, skin), MAT)); grp.add(a); grp.userData.arms = a; } else { add(PG.upDown, o.shirt); add(PG.foreDown, skin); }
  if (o.flag) {
    const pole = new THREE.Mesh(recolor(poleGeo, '#8a7a60'), MAT); pole.position.set(0.33, o.armsUp ? 1.25 : 0.45, 0); grp.add(pole);
    const fl = new THREE.Mesh(flagGeo(o.flag), MAT_DS); fl.position.set(0.33, o.armsUp ? 1.95 : 1.15, 0); fl.rotation.y = Math.PI / 2; grp.add(fl); grp.userData.flag = fl;
  }
  if (o.bag) { const b = new PB(); b.add(new THREE.BoxGeometry(0.3, 0.36, 0.06), '#f5f5f5', [0, 0, 0]); b.add(new THREE.BoxGeometry(0.03, 0.4, 0.02), '#f5f5f5', [0, 0.35, 0]); const m = new THREE.Mesh(b.build(), MAT); m.position.set(0.0, 1.05, 0.55); grp.add(m); }
  return grp;
}
