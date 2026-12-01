// 3D の世界: 空・遠くの山・地形・道路・観客・木・建物・横断幕・選手
import * as THREE from '../vendor/three.module.min.js';
import { hash, noise2, SCALE } from './course.js';
import { Builder, VMAT, makeRider, setRiderColors, pedal, makeArch, makeFlammeRouge, makeSign, makeLandmark, canvasTex } from './models.js';
import { TEAMS, PLAYER_TEAM } from './race.js';
import { t, catName, climbName } from './i18n.js';

// ---------- 景色のプリセット ----------
// amp: 道のまわりの起伏 (m)、lift: 道から離れるほど上がる割合、peaks: 遠くの山 [高さの最小, 最大, 雪, 色, 数の多さ]
// fields: 畑・草地の色、trees: 木の種類と多さ、houses: 町の建物、snow: 雪の高さ (ゲーム内の標高)
const P = {
  barcelona: { sky: ['#3d8fe0', '#cfe6fb'], fog: '#d4e6f2', fogFar: 5200, amp: 6, lift: 0.02, peaks: [250, 520, false, '#8b9670', 0.6], fields: ['#a9b26d', '#c2b07c', '#93a35e'], trees: [['palm', 0.55], ['broad', 0.2]], houses: 'med', water: { kind: 'sea', side: 1, level: 0 } },
  catalonia: { sky: ['#3d8fe0', '#d3e8fa'], fog: '#d7e6ef', fogFar: 6500, amp: 14, lift: 0.05, peaks: [350, 900, false, '#7d8a63', 1], fields: ['#a8a86a', '#c4b27f', '#8f9c5c', '#b7a46e'], trees: [['olive', 0.35], ['pine', 0.25], ['palm', 0.08]], houses: 'med' },
  pyrenees: { sky: ['#2f7fd6', '#cfe4f7'], fog: '#cfdfee', fogFar: 9000, amp: 38, lift: 0.22, peaks: [1100, 2400, true, '#6f7a6a', 1.3], fields: ['#6f9a4a', '#7fa856', '#5f8a43'], trees: [['fir', 0.4], ['broad', 0.15]], houses: 'stone', snow: 250, rock: '#8a8577' },
  languedoc: { sky: ['#3b8de0', '#d6e8f7'], fog: '#dbe6ee', fogFar: 7500, amp: 16, lift: 0.07, peaks: [500, 1500, false, '#7a8264', 1], fields: ['#a3a068', '#8d9a5a', '#b9a774', '#7c934f'], trees: [['vine', 0.5], ['olive', 0.2], ['cypress', 0.12]], houses: 'stone', rock: '#a59e8a' },
  bearn: { sky: ['#3b8de0', '#d6e8f7'], fog: '#d8e4ee', fogFar: 9000, amp: 6, lift: 0.02, peaks: [1300, 2600, true, '#7d8693', 1.2], peakSide: -1, fields: ['#7fa64e', '#a9b35c', '#d6c35c', '#6f9a45'], trees: [['broad', 0.3], ['poplar', 0.12]], houses: 'stone', snow: 220 },
  landes: { sky: ['#4a96e3', '#d8eaf8'], fog: '#dbe8f0', fogFar: 6000, amp: 2, lift: 0, peaks: null, fields: ['#7a9a4c', '#9aaa5a', '#c9b26a'], trees: [['pine', 1.1]], houses: 'fr' },
  perigord: { sky: ['#4a96e3', '#d8eaf8'], fog: '#dbe8f0', fogFar: 6000, amp: 9, lift: 0.03, peaks: [150, 320, false, '#6f8a4a', 0.8], fields: ['#8aa652', '#c9b465', '#7a9a48', '#a3ae5c'], trees: [['broad', 0.4], ['vine', 0.25], ['walnut', 0.2]], houses: 'stone' },
  correze: { sky: ['#4a92de', '#d6e7f6'], fog: '#d4e3ec', fogFar: 6500, amp: 18, lift: 0.06, peaks: [250, 500, false, '#4f7a3c', 1], fields: ['#5f8f3e', '#6f9c48', '#83a656'], trees: [['broad', 0.6], ['fir', 0.35]], houses: 'stone' },
  cantal: { sky: ['#3f8ddc', '#d4e7f7'], fog: '#d2e2ec', fogFar: 9000, amp: 32, lift: 0.16, peaks: [500, 1100, false, '#5f7d3c', 1.2], fields: ['#7aa04a', '#8cab52', '#6d9440'], trees: [['broad', 0.12], ['fir', 0.12]], houses: 'stone', rock: '#6e6a5e' },
  bourbonnais: { sky: ['#4a96e3', '#d8eaf8'], fog: '#dbe8f0', fogFar: 6000, amp: 5, lift: 0.01, peaks: null, fields: ['#86a84f', '#c9b866', '#9fb35a', '#d8c86a', '#76994a'], trees: [['broad', 0.3], ['poplar', 0.25]], houses: 'fr' },
  burgundy: { sky: ['#4a96e3', '#d8eaf8'], fog: '#dbe8f0', fogFar: 6500, amp: 9, lift: 0.03, peaks: [150, 300, false, '#6f8a4a', 0.6], fields: ['#7e9d4a', '#a7ad5e', '#c4b464'], trees: [['vine', 0.6], ['broad', 0.2]], houses: 'fr' },
  jura: { sky: ['#4791de', '#d6e8f7'], fog: '#d5e4ee', fogFar: 7000, amp: 20, lift: 0.08, peaks: [400, 800, false, '#4f733a', 1], fields: ['#6f9c45', '#84ab52', '#5f8c3c'], trees: [['fir', 0.55], ['broad', 0.25]], houses: 'fr' },
  vosges: { sky: ['#4791de', '#d6e8f7'], fog: '#d0e0ea', fogFar: 7500, amp: 30, lift: 0.14, peaks: [450, 900, false, '#456b36', 1.1], fields: ['#6a9a44', '#7da84f', '#5a8a3a'], trees: [['fir', 0.85], ['broad', 0.2]], houses: 'alsace' },
  savoie: { sky: ['#2f80d8', '#d0e5f7'], fog: '#d0e0ee', fogFar: 11000, amp: 42, lift: 0.2, peaks: [1000, 2400, true, '#707a72', 1.3], fields: ['#6d9a46', '#7ea653', '#5f8c40'], trees: [['fir', 0.55], ['broad', 0.15]], houses: 'chalet', snow: 230, rock: '#8d8a80' },
  leman: { sky: ['#3d8ddf', '#d4e8f8'], fog: '#d6e5ef', fogFar: 9000, amp: 14, lift: 0.05, peaks: [700, 1500, true, '#6f7d78', 0.6], peakSide: -1, fields: ['#79a24c', '#8eae58', '#a8b35e'], trees: [['broad', 0.35], ['vine', 0.15], ['poplar', 0.1]], houses: 'fr', water: { kind: 'lake', side: 1, level: 37.2 } },
  chartreuse: { sky: ['#3289da', '#d0e5f7'], fog: '#d1e1ed', fogFar: 9000, amp: 48, lift: 0.22, peaks: [700, 1500, false, '#9a978a', 1.2], fields: ['#64924a', '#78a554', '#5a8743'], trees: [['fir', 0.7], ['broad', 0.3]], houses: 'chalet', rock: '#c9c3b2' },
  ecrins: { sky: ['#2b7ad6', '#cfe3f6'], fog: '#cfdfec', fogFar: 12000, amp: 45, lift: 0.22, peaks: [1300, 2800, true, '#717680', 1.3], fields: ['#7b9a4d', '#8aa45a', '#a3a565'], trees: [['fir', 0.4], ['larch', 0.25]], houses: 'chalet', snow: 260, rock: '#8b8a84' },
  oisans: { sky: ['#2b7ad6', '#cfe3f6'], fog: '#cfdfec', fogFar: 12000, amp: 50, lift: 0.25, peaks: [1400, 3000, true, '#6c717b', 1.4], fields: ['#6f964a', '#80a356', '#93a85f'], trees: [['fir', 0.45], ['larch', 0.25]], houses: 'chalet', snow: 250, rock: '#85827a' },
  galibier: { sky: ['#2470d2', '#cbe1f6'], fog: '#cddeec', fogFar: 13000, amp: 55, lift: 0.28, peaks: [1500, 3100, true, '#6a6e76', 1.5], fields: ['#7c9450', '#8f9c5c', '#9c9a74'], trees: [['larch', 0.25], ['fir', 0.15]], houses: 'chalet', snow: 225, rock: '#7f7b72' },
  paris: { sky: ['#4a92de', '#dde9f4'], fog: '#dbe3ea', fogFar: 5500, amp: 5, lift: 0.01, peaks: null, fields: ['#7fa24c', '#b9b062', '#90ab55'], trees: [['broad', 0.3], ['plane', 0]], houses: 'paris' },
};

const _w = {}, _w2 = {};
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class World {
  constructor(renderer, isTouch) {
    this.renderer = renderer;
    this.isTouch = isTouch;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.2, 30000);
    this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x5a6a3a, 1.15);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff3dd, 1.6);
    this.sun.position.set(0.4, 1, 0.3);
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
  }

  // ステージを作る (前のステージのものは捨てる)
  build(course, race) {
    const scene = this.scene;
    if (this.root) { scene.remove(this.root); disposeTree(this.root); }
    this.root = new THREE.Group();
    scene.add(this.root);
    this.c = course; this.race = race;
    const st = course.stage;
    const pr = this.pr = { ...P[st.scene] };
    this.half = course.roadHalf;
    scene.fog = new THREE.Fog(pr.fog, 150, pr.fogFar * (this.isTouch ? 0.7 : 1));
    this.renderer.setClearColor(pr.fog);
    // 水 (海・湖・川) のある所
    this.water = [];
    if (pr.water) this.water.push({ a: -500, b: course.N, side: pr.water.side, level: pr.water.level, kind: pr.water.kind });
    for (const m of st.marks || []) {
      const d = m[0] * 1000 * SCALE;
      if (m[1] === 'sea') this.water.push({ a: 0, b: Math.min(course.L, 100 * 1000 * SCALE), side: m[2], level: 0, kind: 'sea' });
      if (m[1] === 'leman' && st.scene !== 'leman') this.water.push({ a: d - 500, b: d + 500, side: m[2], level: 37.2, kind: 'lake' });
      if (m[1] === 'lake') this.water.push({ a: d - 500, b: d + 500, side: m[2], level: course.elev(d) - 2, kind: 'lake' });
      if (m[1] === 'river') this.water.push({ a: d - 400, b: d + 400, side: m[2], level: course.elev(d) - 2.5, kind: 'river' });
    }
    this.makeSky();
    this.makeRoad();
    this.makeShoulders();
    this.makeTerrain();
    this.makeWaterPlane();
    this.makePeaks();
    this.makeLandmarks();
    this.makeBanners();
    this.makeDecor();
    this.makeRiders();
    this.makeObstacles();
    this.decorAt = -1e9;
  }

  // ---------- 地形の高さ ----------
  // 道からの距離に合わせて、道の高さ → まわりの起伏へなめらかにつなぐ
  terrain(x, z, out = _w2) {
    const c = this.c, pr = this.pr;
    let n = c.nearest(x, z, 3);
    if (!n || n.dist > 140) { const n2 = c.nearestCoarse(x, z); if (n2 && (!n || n2.dist < n.dist)) n = n2; }
    const e = n ? n.y : this.centerE || 0, r = n ? n.dist : 3000, i = n ? n.i : 0, side = n ? n.side : 1;
    const rel = c.relief[Math.min(c.N - 1, i)] || 0.3;
    const amp = pr.amp * (0.35 + rel);
    const m = 0.6 * noise2(x / 300, z / 300, 3) + 0.3 * noise2(x / 110, z / 110, 4) + 0.12 * noise2(x / 37, z / 37, 5);
    const s = smooth(this.half + 4, this.half + 80, r);
    let h = e - 0.25 + s * (amp * (m + 0.45) + pr.lift * Math.min(r, 900) * (0.5 + rel));
    let wet = false, lvl = 0;
    for (const w of this.water) {
      if (i < w.a || i > w.b || side !== w.side) continue;
      const fade = smooth(w.a, w.a + 150, i) * (1 - smooth(w.b - 150, w.b, i));
      if (fade <= 0) continue;
      const r0 = this.half + (w.kind === 'river' ? 18 : 12);
      if (r > r0) {
        let target = w.level - Math.min(6, (r - r0) * 0.12);
        if (w.kind === 'river' && r > r0 + 70) target = h; // 川の向こう岸
        const k = Math.min(1, (r - r0) / 10) * fade;
        h = h * (1 - k) + Math.min(h, target) * k;
        if (h < w.level) { wet = true; lvl = w.level; }
      }
    }
    out.h = h; out.e = e; out.r = r; out.i = i; out.wet = wet; out.rel = rel; out.m = m;
    return out;
  }
  groundColor(x, z, t, outCol) {
    const pr = this.pr;
    const k = Math.floor((noise2(x / 140, z / 140, 9) * 0.5 + 0.5) * pr.fields.length * 0.999 + hash(Math.floor(x / 90) * 31 + Math.floor(z / 90), 2) * 0.6) % pr.fields.length;
    outCol.set(pr.fields[k]);
    const above = t.h - t.e;
    if (pr.rock && above > pr.amp * 0.55) outCol.lerp(new THREE.Color(pr.rock), Math.min(1, (above - pr.amp * 0.55) / (pr.amp * 0.5)));
    if (pr.snow && t.h > pr.snow) outCol.lerp(new THREE.Color('#f4f7fa'), Math.min(1, (t.h - pr.snow) / 15));
    if (t.wet) outCol.set('#c9b98f'); // 水の底 (砂)
    const v = 0.92 + 0.1 * noise2(x / 13, z / 13, 11);
    outCol.multiplyScalar(v);
    return outCol;
  }

  makeSky() {
    const pr = this.pr;
    const g = new THREE.SphereGeometry(20000, 24, 12);
    const cols = [], top = new THREE.Color(pr.sky[0]), bot = new THREE.Color(pr.sky[1]), cc = new THREE.Color();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20000; cc.copy(bot).lerp(top, Math.max(0, Math.min(1, y * 2.2))); cols.push(cc.r, cc.g, cc.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.sky.renderOrder = -10;
    this.root.add(this.sky);
    // 雲
    const cb = new Builder();
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + hash(k, 5), R = 9000 + hash(k, 6) * 5000, y = 1600 + hash(k, 7) * 1800;
      for (let j = 0; j < 4; j++) cb.sphere(500 + hash(k * 4 + j, 8) * 400, '#ffffff', Math.cos(a) * R + j * 500, y + hash(j, k) * 150, Math.sin(a) * R, 1.6, 0.45, 1);
    }
    this.clouds = new THREE.Mesh(cb.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.9, depthWrite: false }));
    this.clouds.renderOrder = -9;
    this.root.add(this.clouds);
  }

  // ---------- 道路 ----------
  makeRoad() {
    const c = this.c, half = this.half, L = c.L;
    const asphalt = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#4a4c4f'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 2600; k++) { const v = 60 + Math.random() * 40; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#f2f2f2'; g.fillRect(6, 0, 7, h); g.fillRect(w - 13, 0, 7, h);
      if (half >= 3.5) { g.fillRect(w / 2 - 3, 0, 6, h * 0.45); }
    }, true);
    const cobble = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#6b6458'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 10; x < w; x += 20) { const v = 120 + Math.random() * 50; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + 1, y + 1, 18, 14); }
    }, true);
    const mk = (a, b, tex, lift, rep) => {
      const pos = [], uv = [], idx = [];
      let n = 0;
      for (let d = a; d <= b; d += 2) {
        const p0 = c.world(d, -half, _w), x0 = p0.x, z0 = p0.z, y = p0.y + lift;
        const p1 = c.world(d, half, _w2);
        pos.push(x0, y, z0, p1.x, y, p1.z);
        uv.push(0, d / rep, 1, d / rep);
        if (n > 0) { const q = n * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); }
        n++;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      this.root.add(m);
      return m;
    };
    mk(-120, L + 380, asphalt, 0, 12);
    for (const [a, b] of c.cobbles) mk(a, b, cobble, 0.015, 3);
    // ゴールライン
    const fl = canvasTex(256, 32, (g, w, h) => { const s = 16; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#111' : '#fff'; g.fillRect(x, y, s, s); } });
    for (const [d, tex] of [[L, fl]]) {
      const p = c.world(d, 0, {});
      const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, 1.2), new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -4 }));
      m.rotation.set(-Math.PI / 2, 0, -p.hd + Math.PI, 'YXZ');
      m.rotation.order = 'YXZ'; m.rotation.y = p.hd; m.rotation.x = -Math.PI / 2; m.rotation.z = 0;
      m.position.set(p.x, p.y + 0.03, p.z);
      this.root.add(m);
    }
    // 坂の路面のペイント (応援の文字)
    const words = ['ALLEZ !', 'VAS-Y !', 'GO GO !', 'BRAVO', 'ALLEZ ALLEZ', 'FORZA !', 'VAMOS !', ...t('painted')];
    const texs = words.map((w) => canvasTex(512, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 84px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, W / 2, H / 2); }));
    const mats = texs.map((t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
    for (const cl of c.climbs) {
      for (let d = cl.start + 30; d < cl.top - 5; d += 18) {
        if (hash(Math.floor(d), 77) > 0.35 || c.grade(d) < 0.035) continue;
        const u = (hash(Math.floor(d), 78) - 0.5) * (half * 1.2);
        const p = c.world(d, u, {});
        const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), mats[Math.floor(hash(Math.floor(d), 79) * mats.length)]);
        m.rotation.order = 'YXZ'; m.rotation.y = p.hd + Math.PI; m.rotation.x = -Math.PI / 2 + Math.atan(c.grade(d));
        m.position.set(p.x, p.y + 0.04, p.z);
        this.root.add(m);
      }
    }
  }

  // 路肩 (道のすぐ横の地面。道とぴったりつなぐ)
  makeShoulders() {
    const c = this.c, half = this.half, L = c.L;
    const pos = [], col = [], idx = [];
    const cc = new THREE.Color(), t = {};
    let n = 0;
    const offs = [0, 1.2, 6, 1];
    for (let d = -120; d <= L + 380; d += 3) {
      const i = Math.max(0, Math.min(c.N - 1, Math.round(d)));
      const W = c.shW[i];
      for (const side of [-1, 1]) {
        const us = [half - 0.02, half + 1.2, half + Math.min(6, W * 0.5), half + W];
        for (let k = 0; k < 4; k++) {
          const u = side * us[k];
          const p = c.world(d, u, _w);
          let y = p.y - (k === 0 ? 0.01 : k === 1 ? 0.06 : 0);
          if (k >= 2) { this.terrain(p.x, p.z, t); const f = k === 2 ? 0.35 : 1; y = p.y - 0.15 + (t.h - p.y + 0.15) * f; this.groundColor(p.x, p.z, t, cc); } else cc.set(k === 0 ? '#8f8a7c' : '#7d8a55');
          if (k === 1) this.groundColor(p.x, p.z, { h: p.y, e: p.y, wet: false }, cc);
          pos.push(p.x, y, p.z); col.push(cc.r, cc.g, cc.b);
        }
      }
      if (n > 0) {
        const q = n * 8, pq = (n - 1) * 8;
        for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) {
          const a = pq + s * 4 + k, b = q + s * 4 + k;
          if (s === 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      n++;
    }
    void offs;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // ---------- 地形 (プレイヤーのまわり 1.6km 四方。動いたら作り直す) ----------
  makeTerrain() {
    const S = 1800, N = this.isTouch ? 60 : 84;
    this.tSize = S; this.tN = N;
    this.tMeshes = [];
    for (let k = 0; k < 2; k++) {
      const g = new THREE.PlaneGeometry(S, S, N, N);
      g.rotateX(-Math.PI / 2);
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.visible = false;
      this.root.add(m);
      this.tMeshes.push(m);
    }
    this.tCur = -1; this.tJob = null;
  }
  // 地形を少しずつ計算する (1 コマで全部やると止まるので)
  terrainJob(cx, cz, budget) {
    const c = this.c;
    if (!this.tJob) {
      const k = this.tCur === 0 ? 1 : 0;
      const m = this.tMeshes[k];
      this.tJob = { k, m, cx, cz, i: 0 };
      const n = c.nearestCoarse(cx, cz);
      this.centerE = n ? n.y : 0;
    }
    const j = this.tJob, g = j.m.geometry, pos = g.attributes.position, colA = g.attributes.color;
    const N1 = this.tN + 1, S = this.tSize;
    const t = {}, cc = new THREE.Color();
    const end = Math.min(pos.count, j.i + budget);
    for (let i = j.i; i < end; i++) {
      const ix = i % N1, iz = Math.floor(i / N1);
      const x = j.cx - S / 2 + (ix / this.tN) * S, z = j.cz - S / 2 + (iz / this.tN) * S;
      this.terrain(x, z, t);
      let h = t.h;
      // 道と路肩の下にもぐらせる (路肩のメッシュで見えるように)
      const W = c.shW[Math.min(c.N - 1, t.i)] || 20;
      if (t.r < this.half + W + 4) h = Math.min(h, t.e - 3);
      pos.setXYZ(i, x, h, z);
      this.groundColor(x, z, t, cc);
      colA.setXYZ(i, cc.r, cc.g, cc.b);
    }
    j.i = end;
    if (j.i >= pos.count) {
      pos.needsUpdate = true; colA.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingSphere();
      j.m.visible = true;
      if (this.tCur >= 0) this.tMeshes[this.tCur].visible = false;
      this.tCur = j.k; this.tCenter = [j.cx, j.cz];
      this.tJob = null;
      return true;
    }
    return false;
  }

  makeWaterPlane() {
    this.waterMesh = null;
    if (!this.water.length) return;
    const tex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b7fb5'; g.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 10, 1.5); } }, true);
    tex.repeat.set(40, 40);
    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshLambertMaterial({ map: tex, color: 0xbfe0f5 }));
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.visible = false;
    this.root.add(this.waterMesh);
  }

  // ---------- 遠くの山 ----------
  makePeaks() {
    const c = this.c, pr = this.pr;
    if (!pr.peaks) return;
    const [hMin, hMax, snow, color, dens] = pr.peaks;
    const step = 420 / dens;
    const items = [];
    for (let d = -800; d < c.L + 1500; d += step) {
      for (const side of [-1, 1]) {
        if (pr.peakSide && side !== pr.peakSide && hash(Math.floor(d), side + 40) < 0.8) continue;
        const k = Math.floor(d) * 2 + (side > 0 ? 1 : 0);
        const dist = 1800 + hash(k, 21) * 4200;
        const p = c.world(Math.max(0, Math.min(c.L, d)), side * dist, {});
        const n = c.nearestCoarse(p.x, p.z);
        if (n && n.dist < 1300) continue; // 道の上に山を置かない (曲がりくねった所)
        const rel = c.relief[Math.max(0, Math.min(c.N - 1, Math.floor(d)))];
        const h = (hMin + (hMax - hMin) * hash(k, 22)) * (0.55 + rel * 0.6);
        items.push([p.x, p.y, p.z, h, 0.9 + hash(k, 23) * 0.9]);
      }
    }
    const geo = new THREE.ConeGeometry(1, 1, 7, 1);
    geo.translate(0, 0.5, 0);
    const rock = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), items.length);
    const snowM = snow ? new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#f5f8fb', flatShading: true }), items.length) : null;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    items.forEach(([x, y, z, h, w], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i, 30) * 6);
      s.set(h * w, h, h * w * (0.8 + hash(i, 31) * 0.5)); v.set(x, y - h * 0.08, z);
      m.compose(v, q, s); rock.setMatrixAt(i, m);
      if (snowM) {
        const f = 0.36 + hash(i, 32) * 0.12;
        s.set(h * w * f, h * f, h * w * (0.8 + hash(i, 31) * 0.5) * f); v.set(x, y - h * 0.08 + h * (1 - f), z);
        m.compose(v, q, s); snowM.setMatrixAt(i, m);
      }
    });
    rock.frustumCulled = false;
    this.root.add(rock);
    if (snowM) { snowM.frustumCulled = false; this.root.add(snowM); }
  }

  // ---------- 名所 ----------
  makeLandmarks() {
    const c = this.c;
    this.landmarks = [];
    for (const [km, kind, side, dist] of this.c.stage.marks || []) {
      const mesh = makeLandmark(kind);
      if (!mesh) continue;
      const d = Math.min(c.L + 300, km * 1000 * SCALE);
      const big = dist > 600;
      const u = kind === 'arc' ? 0 : side * (this.half + dist);
      const p = c.world(d, u, {});
      let y = p.y;
      if (!big) { const t = this.terrain(p.x, p.z, {}); y = Math.max(t.h, p.y - 1) - 0.2; }
      if (kind === 'miroir') y = p.y + 0.02;
      mesh.position.set(p.x, big ? y - 40 : y, p.z);
      // 道の方を向く
      mesh.rotation.y = p.hd + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (kind === 'arc') mesh.rotation.y = p.hd;
      this.root.add(mesh);
      this.landmarks.push(mesh);
    }
  }

  // ---------- 横断幕・看板 ----------
  makeBanners() {
    const c = this.c, half = this.half, L = c.L, st = c.stage;
    const place = (obj, d, u = 0, face = 0) => { const p = c.world(d, u, {}); obj.position.set(p.x, p.y, p.z); obj.rotation.y = p.hd + face; this.root.add(obj); return obj; };
    const realLeft = (d) => (L - d) / 1000 / SCALE;
    place(makeArch(half * 2, t('signStart'), '#1d4fa3', '#fff', ''), 0);
    place(makeArch(half * 2, t('signFinish'), '#fff', '#111', 'checker', 5.6), L);
    if (L > 300) place(makeFlammeRouge(half * 2, t('flamme')), L - 1000 * SCALE);
    for (const k of [25, 10, 5, 3, 2]) { const d = L - k * 1000 * SCALE; if (d > 50) place(makeSign(t('signKmLeft', { k }), '#fff', '#1d4fa3', 2.6, 1.0, 2.2), d, half + 1.6, Math.PI); }
    for (const cl of c.climbs) {
      const isKomFinish = cl.top >= L - 1;
      if (!isKomFinish) place(makeArch(half * 2, t('signKom', { cat: catName(cl.cat) }), '#fff', '#c00018', 'polka', 5.0), cl.top);
      place(makeSign(`${climbName(cl.name)}\n${(cl.len / 1000 / SCALE).toFixed(1)}km  ${cl.avg.toFixed(1)}%`, '#6b3f22', '#fff', 3.4, 1.4, 1.6), cl.start + 6, -(half + 1.6), Math.PI);
      // フランスの峠の名物: 1km ごとの「頂上まで」看板
      for (let k = Math.floor(cl.len / (1000 * SCALE)); k >= 1; k--) {
        const d = cl.top - k * 1000 * SCALE;
        if (d < cl.start + 20) continue;
        const g = Math.max(0, (c.elev(d + 1000 * SCALE) - c.elev(d)) / (1000 * SCALE) * 100);
        place(makeSign(t('signSummit', { k, g: g.toFixed(0) }), '#ffffff', '#c22', 1.3, 0.9, 0.9), d, half + 0.9, Math.PI);
      }
    }
    if (c.sprint) place(makeArch(half * 2, t('signSprint'), '#11934a', '#fff', ''), c.sprint);
    if (c.feed) place(makeSign(t('signFeed'), '#fff6cc', '#333', 3.4, 1.4, 1.6), c.feed - 40, half + 1.8, Math.PI);
    // ラルプ・デュエズのヘアピン番号
    for (const h of c.hairpins) place(makeSign(`${h.no}\nVIRAGE`, '#ffffff', '#1d4fa3', 1.2, 1.2, 1.4), h.d, h.sign * -(half + 1.5), Math.PI);
    void realLeft; void st;
  }

  // ---------- 木・建物・観客 (プレイヤーのまわりだけ) ----------
  makeDecor() {
    const pr = this.pr;
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(m); return m; };
    const lam = (opts = {}) => new THREE.MeshLambertMaterial(opts);
    const cone = new THREE.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0);
    const sph = new THREE.SphereGeometry(1, 7, 5);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 6); cyl.translate(0, 0.5, 0);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const palmLeaf = new THREE.ConeGeometry(1, 1, 6, 1, true); palmLeaf.translate(0, -0.5, 0);
    this.inst = {
      trunk: mk(cyl, lam({ color: '#6b4b32' }), 1400),
      crown: mk(sph, lam({ color: '#ffffff' }), 900),
      conif: mk(cone, lam({ color: '#ffffff' }), 1100),
      palm: mk(palmLeaf, lam({ color: '#5f8f3a', side: THREE.DoubleSide }), 200),
      vine: mk(box, lam({ color: '#4f7f2f' }), 700),
      house: mk(box, lam({ color: '#ffffff' }), 500),
      roof: mk(cone, lam({ color: '#ffffff', flatShading: true }), 500),
      body: mk(box, lam({ color: '#ffffff' }), 2400),
      head: mk(sph, lam({ color: '#e9b48a' }), 2400),
      flag: mk(box, lam({ color: '#ffffff' }), 400),
      barrier: mk(box, lam({ color: '#ffffff' }), 500),
    };
    this.crowd = [];
    void pr;
  }

  // プレイヤーの位置 d のまわりに木・建物・観客を並べ直す
  updateDecor(D) {
    const c = this.c, pr = this.pr, half = this.half, I = this.inst, L = c.L;
    for (const k in I) I[k].count = 0;
    this.crowd = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), cc = new THREE.Color();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const put = (im, x, y, z, sx, sy, sz, ry, color) => {
      if (im.count >= im.instanceMatrix.count) return -1;
      q.setFromAxisAngle(yAxis, ry); s.set(sx, sy, sz); v.set(x, y, z); m.compose(v, q, s);
      const i = im.count++;
      im.setMatrixAt(i, m);
      if (color) { cc.set(color); im.setColorAt(i, cc); }
      return i;
    };
    const t = {};
    // その場所が、ほかの道 (ヘアピンの別の段など) にかぶっていないか
    const okSpot = (x, z, minR, u) => { const n = c.nearest(x, z, 2); return !n || (n.dist > minR && (u === undefined || n.dist > Math.abs(u) - 0.4)); };
    const a = Math.max(-100, D - 160), b = Math.min(L + 350, D + 1100);
    // ---- 木 ----
    const treeTypes = pr.trees || [];
    const city = (d) => c.inCity(d);
    for (let d = Math.floor(a / 7) * 7; d < b; d += 7) {
      for (const side of [-1, 1]) {
        for (let lay = 0; lay < 3; lay++) {
          const key = Math.floor(d) * 6 + (side > 0 ? 3 : 0) + lay;
          const far = lay === 0 ? 4 + hash(key, 1) * 14 : lay === 1 ? 18 + hash(key, 1) * 60 : 80 + hash(key, 1) * 300;
          if (lay === 2 && d % 21) continue;
          let tt = null, r = hash(key, 2), acc = 0;
          for (const [type, dens] of treeTypes) { acc += dens * (lay === 0 ? 0.6 : 1) * 0.5; if (r < acc) { tt = type; break; } }
          if (!tt) continue;
          if (city(d) && lay < 2 && pr.houses !== 'paris') continue;
          const u = side * (half + far);
          const p = c.world(d, u, _w);
          if (!okSpot(p.x, p.z, half + 3, u)) continue;
          this.terrain(p.x, p.z, t);
          if (t.wet) continue;
          const y = (far < 22 ? Math.max(t.h, p.y - 0.3) : t.h);
          const sc = 0.7 + hash(key, 3) * 0.7, ry = hash(key, 4) * 6;
          this.tree(tt, p.x, y, p.z, sc, ry, key, put);
        }
      }
    }
    // パリのプラタナス並木
    if (pr.houses === 'paris') for (let d = Math.floor(a / 9) * 9; d < b; d += 9) { if (!city(d)) continue; for (const side of [-1, 1]) { const p = c.world(d, side * (half + 3.5), _w); this.tree('plane', p.x, p.y, p.z, 1.1, 0, d, put); } }
    // ---- 建物 ----
    for (let d = Math.floor(a / 13) * 13; d < b; d += 13) {
      const inC = city(d), village = !inC && hash(Math.floor(d / 400), 70) < 0.12 && d > 50;
      if (!inC && !village) continue;
      for (const side of [-1, 1]) {
        for (let row = 0; row < (inC ? 3 : 1); row++) {
          const key = Math.floor(d) * 8 + (side > 0 ? 4 : 0) + row;
          if (hash(key, 60) < (inC ? 0.08 : 0.45)) continue;
          const setback = (pr.houses === 'paris' ? 4 : 3) + 8 + row * 18 + hash(key, 61) * 3;
          const p = c.world(d, side * (half + setback), _w);
          if (!okSpot(p.x, p.z, half + 4, half + setback)) continue;
          this.terrain(p.x, p.z, t);
          if (t.wet) continue;
          this.house(p.x, Math.max(t.h, p.y - 1), p.z, p.hd, key, put, inC);
        }
      }
    }
    // ---- 柵 (ゴール前 400m と スタート) ----
    const barrierRanges = [[L - 400, L + 60], [-60, 60]];
    for (const [ba, bb] of barrierRanges) {
      for (let d = Math.max(a, ba); d < Math.min(b, bb); d += 2.5) {
        for (const side of [-1, 1]) {
          const p = c.world(d, side * (half + 0.45), _w);
          put(I.barrier, p.x, p.y, p.z, 0.08, 1.1, 2.4, p.hd, Math.floor(d / 2.5) % 2 ? '#1d4fa3' : '#f4f4f4');
        }
      }
    }
    // ---- 観客 ----
    const shirt = ['#d62828', '#f7c600', '#1d4fa3', '#ffffff', '#2a9d3c', '#f28c28', '#111111', '#e85dbb', '#7cc6f2'];
    for (let d = Math.floor(a); d < Math.min(b, D + 700); d += 1.1) {
      const di = Math.floor(d * 10);
      const g = c.grade(d);
      const cl = c.climbAt(d);
      let dens = 0.025;
      if (c.inCity(d)) dens = 0.2;
      if (cl) dens = Math.max(dens, (cl.cat === 'HC' ? 0.55 : cl.cat === '1' ? 0.42 : 0.25) * Math.min(1, Math.max(0.2, g * 12)) * smooth(cl.start, cl.start + cl.len * 0.4, d));
      if (L - d < 450 && L - d > -40) dens = 0.95;
      if (cl && Math.abs(cl.top - d) < 40) dens = 0.85;
      if (c.sprint && Math.abs(c.sprint - d) < 40) dens = 0.7;
      if (d < 40 && d > -50) dens = 0.8;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          const key = di * 6 + (side > 0 ? 3 : 0) + row;
          if (hash(key, 40) > dens * (1 - row * 0.3)) continue;
          const barrier = L - d < 450 && L - d > -60;
          const u = side * (half + (barrier ? 1.1 : 0.7) + row * 0.75 + hash(key, 41) * 0.3);
          const p = c.world(d, u, _w);
          if (!okSpot(p.x, p.z, half + 0.5, u)) continue;
          const y = p.y + (row > 0 ? Math.max(0, (this.terrain(p.x, p.z, t).h - p.y) * 0.3) : 0);
          const hgt = 0.85 + hash(key, 42) * 0.3;
          const bi = put(I.body, p.x, y, p.z, 0.46, hgt, 0.3, p.hd + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (hash(key, 46) - 0.5), shirt[Math.floor(hash(key, 43) * shirt.length)]);
          const hi = put(I.head, p.x, y + hgt + 0.16, p.z, 0.15, 0.17, 0.15, 0, null);
          if (bi < 0 || hi < 0) continue;
          let fi = -1;
          if (hash(key, 44) < 0.12) fi = put(I.flag, p.x, y + hgt + 0.5, p.z, 0.04, 0.5, 0.75, p.hd, ['#0055a4', '#ef4135', '#ffffff', '#ffd400', '#d6001c', '#0b8a3e'][Math.floor(hash(key, 45) * 6)]);
          this.crowd.push({ bi, hi, fi, x: p.x, y, z: p.z, h: hgt, ry: p.hd + (side > 0 ? -Math.PI / 2 : Math.PI / 2), ph: hash(key, 47) * 6.28, sp: 6 + hash(key, 48) * 6, d });
        }
      }
    }
    for (const k in I) { I[k].instanceMatrix.needsUpdate = true; if (I[k].instanceColor) I[k].instanceColor.needsUpdate = true; }
  }
  tree(type, x, y, z, sc, ry, key, put) {
    const I = this.inst;
    const green = ['#3f6f2a', '#4b7d31', '#355f24', '#5a8a38'][Math.floor(hash(key, 9) * 4)];
    if (type === 'fir' || type === 'pine' || type === 'larch' || type === 'cypress') {
      const h = (type === 'pine' ? 11 : type === 'cypress' ? 9 : 13) * sc;
      put(I.trunk, x, y, z, 0.22 * sc, h * 0.35, 0.22 * sc, ry);
      if (type === 'pine') put(I.crown, x, y + h * 0.8, z, 2.6 * sc, 1.4 * sc, 2.6 * sc, ry, '#3f6b30');
      else put(I.conif, x, y + h * 0.15, z, (type === 'cypress' ? 0.9 : 2.4) * sc, h, (type === 'cypress' ? 0.9 : 2.4) * sc, ry, type === 'larch' ? '#6e8f3a' : type === 'cypress' ? '#2f5a2a' : '#2f5a2c');
    } else if (type === 'palm') {
      const h = 8 * sc;
      put(I.trunk, x, y, z, 0.18, h, 0.18, ry);
      put(I.palm, x, y + h + 0.6, z, 2.6, 1.4, 2.6, ry);
    } else if (type === 'vine') {
      put(I.vine, x, y, z, 0.5, 1.1, 5, ry);
    } else if (type === 'poplar') {
      const h = 14 * sc;
      put(I.trunk, x, y, z, 0.2, h * 0.3, 0.2, ry);
      put(I.crown, x, y + h * 0.6, z, 1.4 * sc, h * 0.45, 1.4 * sc, ry, '#4f7d33');
    } else if (type === 'olive') {
      put(I.trunk, x, y, z, 0.2, 1.4, 0.2, ry);
      put(I.crown, x, y + 2.2, z, 2.0 * sc, 1.3 * sc, 2.0 * sc, ry, '#7f9364');
    } else { // broad, walnut, plane
      const h = (type === 'plane' ? 9 : 7) * sc;
      put(I.trunk, x, y, z, 0.3 * sc, h * 0.45, 0.3 * sc, ry);
      put(I.crown, x, y + h * 0.7, z, 3.2 * sc, 2.6 * sc, 3.2 * sc, ry, type === 'plane' ? '#5c8c3a' : green);
    }
  }
  house(x, y, z, hd, key, put, inCity) {
    const I = this.inst, st = this.pr.houses;
    let wall, roof, w = 8 + hash(key, 62) * 6, dpt = 9 + hash(key, 63) * 5, h = 6 + hash(key, 64) * 4;
    if (st === 'paris') { wall = ['#efe6d0', '#e8dcc0', '#f3ecda'][Math.floor(hash(key, 65) * 3)]; roof = '#5d6670'; h = 18 + hash(key, 64) * 4; w = 12; dpt = 14; }
    else if (st === 'med') { wall = ['#f2e8d5', '#e9d3b0', '#f5f0e6', '#e6c8a0'][Math.floor(hash(key, 65) * 4)]; roof = '#b5562f'; if (inCity) h = 12 + hash(key, 64) * 14; }
    else if (st === 'alsace') { wall = ['#f3d9a4', '#e9b8a8', '#cfe3c4', '#f6e7b8', '#d9c4e6'][Math.floor(hash(key, 65) * 5)]; roof = '#8f3b24'; }
    else if (st === 'chalet') { wall = ['#8d6e53', '#a07c5c', '#f0e8da'][Math.floor(hash(key, 65) * 3)]; roof = '#4e4e4e'; }
    else if (st === 'stone') { wall = ['#cbbd9e', '#b9a98a', '#d6c9ab'][Math.floor(hash(key, 65) * 3)]; roof = hash(key, 66) < 0.5 ? '#9a4a30' : '#4f565c'; }
    else { wall = ['#efe7d6', '#e6dcc6', '#f4efe3', '#ddd2bd'][Math.floor(hash(key, 65) * 4)]; roof = hash(key, 66) < 0.6 ? '#8f4a32' : '#55606a'; }
    if (inCity && st !== 'paris' && st !== 'med') h += hash(key, 67) * 6;
    put(I.house, x, y - 0.5, z, dpt, h + 0.5, w, hd, wall);
    put(I.roof, x, y + h, z, Math.max(w, dpt) * 0.74, st === 'paris' ? 3 : 3.5, Math.max(w, dpt) * 0.74, hd + Math.PI / 4, roof);
  }

  // ---------- 選手 ----------
  makeRiders() {
    this.pool = [];
    const n = this.isTouch ? 46 : 70;
    for (let k = 0; k < n; k++) { const g = makeRider('#888', '#fff'); g.visible = false; this.root.add(g); this.pool.push(g); }
    const pc = this.c.stage.no === 1 || true ? PLAYER_TEAM : PLAYER_TEAM;
    this.player = makeRider(pc[0], pc[1], '#ffb300');
    this.root.add(this.player);
    // プレイヤーの目印 (頭の上の三角)
    const mk = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 3), new THREE.MeshBasicMaterial({ color: '#ffd400' }));
    mk.rotation.x = Math.PI; mk.position.y = 2.05;
    this.player.add(mk);
    this.marker = mk;
  }

  makeObstacles() {
    const c = this.c, race = this.race;
    this.obMeshes = [];
    for (const o of race.obst) {
      let mesh;
      if (o.kind === 'island') {
        const b = new Builder();
        b.box(o.w * 2, 0.18, o.len, '#d8d8d8', 0, 0.09, o.len / 2);
        for (let k = 0; k < Math.floor(o.len / 1); k++) b.box(o.w * 2 + 0.02, 0.19, 0.5, k % 2 ? '#f4d03f' : '#ffffff', 0, 0.095, 0.25 + k);
        b.cyl(0.05, 0.05, 1.2, '#999', 0, 0.6, 0.3, 6); b.cyl(0.32, 0.32, 0.04, '#1d4fa3', 0, 1.25, 0.3, 14, Math.PI / 2, 0, 0);
        b.box(0.45, 1.6, 0.3, '#ffd400', 0.3, 0.8, 1.2); b.sphere(0.13, '#e9b48a', 0.3, 1.75, 1.2); b.box(0.04, 0.5, 0.35, '#ffd400', 0.62, 1.9, 1.2); // 旗を振る係の人
        mesh = b.mesh();
        const p = c.world(o.d, o.u, {});
        mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = p.hd;
        this.root.add(mesh);
      } else if (o.kind === 'moto') {
        const b = new Builder();
        b.add(new THREE.TorusGeometry(0.3, 0.09, 5, 14), '#111', 0, 0.32, 0.75, 0, Math.PI / 2, 0); b.add(new THREE.TorusGeometry(0.3, 0.09, 5, 14), '#111', 0, 0.32, -0.75, 0, Math.PI / 2, 0);
        b.box(0.5, 0.5, 1.5, '#1d4fa3', 0, 0.65, 0); b.box(0.5, 0.25, 0.6, '#222', 0, 0.95, -0.2);
        b.box(0.45, 0.6, 0.35, '#ffd400', 0, 1.35, 0.1); b.sphere(0.17, '#ffffff', 0, 1.82, 0.15);       // 運転手
        b.box(0.45, 0.6, 0.35, '#e0e0e0', 0, 1.45, -0.5); b.sphere(0.17, '#333', 0, 1.9, -0.5);           // カメラマン
        b.box(0.3, 0.3, 0.5, '#222', 0.2, 1.85, -0.2); b.box(0.32, 0.4, 0.3, '#ffffff', 0, 1.0, -0.85);
        mesh = b.mesh();
        this.root.add(mesh);
      } else if (o.kind === 'fan') {
        const b = new Builder();
        const cols = ['#d62828', '#1d4fa3', '#f7c600', '#2a9d3c', '#ffffff', '#f28c28', '#111111', '#e85dbb'];
        b.box(0.22, 0.85, 0.22, '#2c3e66', 0, 0.42, 0); b.box(0.46, 0.65, 0.3, cols[o.col], 0, 1.15, 0); b.sphere(0.15, '#e9b48a', 0, 1.62, 0);
        b.box(0.1, 0.6, 0.1, cols[o.col], 0.28, 1.6, 0, 0, 0, -0.4);
        if (o.col % 3 === 0) b.box(0.04, 0.5, 0.8, o.col % 2 ? '#0055a4' : '#ef4135', 0.42, 2.05, 0.3);
        mesh = b.mesh();
        this.root.add(mesh);
      }
      if (mesh) this.obMeshes.push([o, mesh]);
    }
    // 補給所のスタッフ (サコッシュを差し出す)
    for (const s of race.feedStaff) {
      const b = new Builder();
      b.box(0.24, 0.85, 0.22, '#222', 0, 0.42, 0); b.box(0.46, 0.65, 0.3, '#ff7a00', 0, 1.15, 0); b.sphere(0.15, '#e9b48a', 0, 1.62, 0);
      b.box(0.6, 0.1, 0.1, '#ff7a00', -0.3, 1.3, 0); b.box(0.3, 0.35, 0.08, '#f5f5f5', -0.6, 1.1, 0);
      const m = b.mesh();
      const p = c.world(s.d, s.u + 0.4, {});
      m.position.set(p.x, p.y, p.z); m.rotation.y = p.hd + Math.PI / 2;
      this.root.add(m);
      s.mesh = m;
    }
  }

  // ---------- 毎コマ ----------
  update(dt, time, cam) {
    const c = this.c, race = this.race, Pl = race.P;
    // 地形
    const pp = c.world(Pl.d, 0, {});
    if (!this.tCenter && !this.tJob) { while (!this.terrainJob(pp.x, pp.z, 1e9)); }
    else if (this.tJob) this.terrainJob(0, 0, this.isTouch ? 700 : 1400);
    else {
      const ahead = c.world(Pl.d + 300, 0, {});
      const dx = ahead.x - this.tCenter[0], dz = ahead.z - this.tCenter[1];
      if (dx * dx + dz * dz > 260 * 260) this.terrainJob(ahead.x, ahead.z, 1000);
    }
    // 水
    if (this.waterMesh) {
      let lv = null;
      for (const w of this.water) if (Pl.d > w.a - 1500 && Pl.d < w.b + 1500) lv = w.level;
      this.waterMesh.visible = lv !== null;
      if (lv !== null) this.waterMesh.position.set(pp.x, lv - 0.05, pp.z);
    }
    // 木・建物・観客
    if (Math.abs(Pl.d - this.decorAt) > 90) { this.decorAt = Pl.d; this.updateDecor(Pl.d); }
    // 観客のジャンプ・応援
    const I = this.inst, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), yA = new THREE.Vector3(0, 1, 0);
    let touched = false;
    for (const p of this.crowd) {
      const dd = p.d - Pl.d;
      if (dd < -15 || dd > 70) continue;
      const near = dd < 25 ? 1 : 0.3;
      const jump = Math.max(0, Math.sin(time * p.sp + p.ph)) * 0.22 * near;
      q.setFromAxisAngle(yA, p.ry);
      s.set(0.46, p.h, 0.3); v.set(p.x, p.y + jump, p.z); m.compose(v, q, s); I.body.setMatrixAt(p.bi, m);
      s.set(0.15, 0.17, 0.15); v.set(p.x, p.y + p.h + 0.16 + jump, p.z); m.compose(v, q, s); I.head.setMatrixAt(p.hi, m);
      if (p.fi >= 0) { q.setFromAxisAngle(yA, p.ry + Math.PI / 2 + Math.sin(time * 5 + p.ph) * 0.5); s.set(0.04, 0.5, 0.75); v.set(p.x, p.y + p.h + 0.5 + jump, p.z); m.compose(v, q, s); I.flag.setMatrixAt(p.fi, m); }
      touched = true;
    }
    if (touched) { I.body.instanceMatrix.needsUpdate = true; I.head.instanceMatrix.needsUpdate = true; I.flag.instanceMatrix.needsUpdate = true; }
    // 選手
    let k = 0;
    const riders = race.near(Pl.d, 45, this.isTouch ? 170 : 260);
    for (const r of riders) {
      if (k >= this.pool.length) break;
      const g = this.pool[k++];
      g.visible = true;
      const col = TEAMS[r.team % TEAMS.length];
      setRiderColors(g, col[0], col[1]);
      this.placeRider(g, r.d, r.u, r.v, time + r.ph);
      // ゴーストのような透明表示はしない (TT でもふつうに見せる)
    }
    for (; k < this.pool.length; k++) this.pool[k].visible = false;
    // 障害物
    for (const [o, mesh] of this.obMeshes) {
      if (o.kind === 'island') continue;
      const dd = o.d - Pl.d;
      mesh.visible = dd > -40 && dd < 300;
      if (!mesh.visible) continue;
      const p = c.world(o.d, o.u, _w);
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.y = p.hd + (o.kind === 'fan' ? (o.side > 0 ? -Math.PI / 2 : Math.PI / 2) : 0);
    }
    for (const s2 of race.feedStaff) if (s2.mesh) s2.mesh.visible = !s2.got || Pl.d - s2.d > 3;
    // プレイヤー
    this.placeRider(this.player, Pl.d, Pl.u, Pl.v, null, Pl);
    this.player.visible = !(Pl.ghostT > 0 && Math.floor(time * 10) % 2 === 0);
    this.marker.rotation.y = time * 3;
    // 空と雲はカメラについてくる
    this.sky.position.copy(cam.position);
    this.clouds.position.set(cam.position.x, 0, cam.position.z);
    this.sun.position.set(pp.x + 400, pp.y + 900, pp.z + 300);
    this.sun.target.position.set(pp.x, pp.y, pp.z);
  }
  placeRider(g, d, u, v, ph, Pl) {
    const c = this.c;
    const p = c.world(d, u, _w);
    g.position.set(p.x, p.y, p.z);
    const pitch = -Math.atan(c.grade(d));
    let lean = 0;
    if (Pl) {
      lean = -Pl.lat * 0.06;
      if (Pl.crashT > 0) { lean = (1.8 - Pl.crashT) * 0.9; }
      Pl.phase = (Pl.phase || 0) + v * 0.016 * 0.9;
      ph = Pl.phase;
    } else ph = ph * 1 + d * 0.9 * 0.55;
    g.rotation.set(pitch, p.hd, Math.min(1.3, lean), 'YXZ');
    pedal(g, Pl ? Pl.phase : (d * 0.5 + ph));
  }
}

function disposeTree(o) {
  o.traverse((x) => {
    if (x.geometry && !x.geometry.userData.shared) x.geometry.dispose();
    if (x.material) for (const m of [].concat(x.material)) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}
