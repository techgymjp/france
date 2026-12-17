// 3D の世界: 空・遠くの山・地形・道路・観客・木・建物・横断幕・選手
import * as THREE from '../vendor/three.module.min.js';
import { hash, noise2, SCALE } from './course.js';
import { Builder, makeArch, makeFlammeRouge, makeSign, makeLandmark, canvasTex } from './models.js';
import { RiderModel, makeKit, SKINS, Crowd, personMesh } from './people.js';
import { Town } from './buildings.js';
import { Trees } from './trees.js';
import { TEAMS, PLAYER_TEAM } from './race.js';
import { t, catName, climbName, signFont, langDir } from './i18n.js';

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
  vosges: { sky: ['#4791de', '#d6e8f7'], fog: '#d0e0ea', fogFar: 7500, amp: 30, lift: 0.14, peaks: [450, 900, false, '#456b36', 1.1], fields: ['#6a9a44', '#7da84f', '#5a8a3a'], trees: [['fir', 0.85], ['broad', 0.2]], houses: 'alsace', treeLine: 125 },
  savoie: { sky: ['#2f80d8', '#d0e5f7'], fog: '#d0e0ee', fogFar: 11000, amp: 42, lift: 0.2, peaks: [1000, 2400, true, '#707a72', 1.3], fields: ['#6d9a46', '#7ea653', '#5f8c40'], trees: [['fir', 0.55], ['broad', 0.15]], houses: 'chalet', snow: 230, rock: '#8d8a80' },
  leman: { sky: ['#3d8ddf', '#d4e8f8'], fog: '#d6e5ef', fogFar: 9000, amp: 14, lift: 0.05, peaks: [700, 1500, true, '#6f7d78', 0.6], peakSide: -1, fields: ['#79a24c', '#8eae58', '#a8b35e'], trees: [['broad', 0.35], ['vine', 0.15], ['poplar', 0.1]], houses: 'fr', water: { kind: 'lake', side: 1, level: 37.2 } },
  chartreuse: { sky: ['#3289da', '#d0e5f7'], fog: '#d1e1ed', fogFar: 9000, amp: 48, lift: 0.22, peaks: [700, 1500, false, '#9a978a', 1.2], fields: ['#64924a', '#78a554', '#5a8743'], trees: [['fir', 0.7], ['broad', 0.3]], houses: 'chalet', rock: '#c9c3b2' },
  ecrins: { sky: ['#2b7ad6', '#cfe3f6'], fog: '#cfdfec', fogFar: 12000, amp: 45, lift: 0.22, peaks: [1300, 2800, true, '#717680', 1.3], fields: ['#7b9a4d', '#8aa45a', '#a3a565'], trees: [['fir', 0.4], ['larch', 0.25]], houses: 'chalet', snow: 260, rock: '#8b8a84' },
  oisans: { sky: ['#2b7ad6', '#cfe3f6'], fog: '#cfdfec', fogFar: 12000, amp: 50, lift: 0.25, peaks: [1400, 3000, true, '#6c717b', 1.4], fields: ['#6f964a', '#80a356', '#93a85f'], trees: [['fir', 0.45], ['larch', 0.25]], houses: 'chalet', snow: 250, rock: '#85827a' },
  galibier: { sky: ['#2470d2', '#cbe1f6'], fog: '#cddeec', fogFar: 13000, amp: 55, lift: 0.28, peaks: [1500, 3100, true, '#6a6e76', 1.5], fields: ['#7c9450', '#8f9c5c', '#9c9a74'], trees: [['larch', 0.25], ['fir', 0.15]], houses: 'chalet', snow: 225, rock: '#7f7b72' },
  iledefrance: { sky: ['#4a92de', '#d9e9f6'], fog: '#dbe6ee', fogFar: 6000, amp: 7, lift: 0.02, peaks: null, fields: ['#8aa84f', '#c9b866', '#9fb35a', '#d8c86a', '#6f9442'], trees: [['broad', 0.45], ['poplar', 0.12]], houses: 'idf' },
  normandy: { sky: ['#5a96d8', '#dce8f2'], fog: '#d9e3ea', fogFar: 6000, amp: 12, lift: 0.03, peaks: null, fields: ['#6f9e44', '#7fae4e', '#5f9040', '#8fb85a'], trees: [['broad', 0.5], ['apple', 0.3]], houses: 'colombage' },
  loire: { sky: ['#4a96e3', '#dbeaf7'], fog: '#dde8ef', fogFar: 6500, amp: 6, lift: 0.01, peaks: null, fields: ['#8bab52', '#c8b865', '#a3b35c', '#7c9e4a'], trees: [['broad', 0.35], ['poplar', 0.25], ['vine', 0.15]], houses: 'tuffeau' },
  bretagne: { sky: ['#4f8fd6', '#d8e6f2'], fog: '#d6e1ea', fogFar: 6000, amp: 14, lift: 0.04, peaks: null, fields: ['#6a9a46', '#7aa851', '#c9b23c', '#5e8c3f'], trees: [['broad', 0.35], ['pine', 0.2]], houses: 'granite' },
  gironde: { sky: ['#4a96e3', '#d8eaf8'], fog: '#dbe8f0', fogFar: 6500, amp: 6, lift: 0.02, peaks: null, fields: ['#7e9d4a', '#a7ad5e', '#8fa654'], trees: [['vine', 0.75], ['broad', 0.15], ['poplar', 0.08]], houses: 'gironde' },
  gascogne: { sky: ['#4791e0', '#dceaf6'], fog: '#dfe8ee', fogFar: 6500, amp: 11, lift: 0.03, peaks: [900, 2200, true, '#808a96', 0.5], peakSide: 1, fields: ['#e3be25', '#d8c060', '#8aa54e', '#e8c832', '#b8a35a'], trees: [['broad', 0.25], ['cypress', 0.06]], houses: 'brick' },
  andorra: { sky: ['#2c7ad6', '#cfe4f7'], fog: '#cfdfee', fogFar: 10000, amp: 48, lift: 0.26, peaks: [1500, 2800, true, '#6f7a6a', 1.4], fields: ['#7c9a4e', '#8aa55a', '#6d8c44'], trees: [['fir', 0.45], ['broad', 0.1]], houses: 'andorra', snow: 245, rock: '#8a8577', treeLine: 215 },
  mediterranee: { sky: ['#3d8fe0', '#d3e8fa'], fog: '#d9e8f0', fogFar: 6500, amp: 6, lift: 0.02, peaks: [400, 900, false, '#7d8a63', 0.5], peakSide: -1, fields: ['#a8a86a', '#c4b27f', '#8f9c5c', '#b7a46e'], trees: [['umbrella', 0.3], ['vine', 0.3], ['olive', 0.15]], houses: 'med' },
  provence: { sky: ['#3a8ce0', '#d6e9f8'], fog: '#dce8f0', fogFar: 7000, amp: 14, lift: 0.04, peaks: [500, 1100, false, '#8a8a70', 0.8], fields: ['#b8a878', '#a3a368', '#c9b26a', '#9aa060', '#b0a070'], trees: [['lavender', 0.6], ['olive', 0.3], ['cypress', 0.15], ['vine', 0.1]], houses: 'provence', rock: '#cfc8b4' },
  ventoux: { sky: ['#2f86e0', '#d3e8fa'], fog: '#d9e6f0', fogFar: 9000, amp: 40, lift: 0.18, peaks: [500, 1200, false, '#8f8c78', 0.9], fields: ['#b8a878', '#a3a368', '#8a9a5a', '#c9b26a'], trees: [['lavender', 0.4], ['pine', 0.35], ['cedar', 0.2], ['olive', 0.1]], houses: 'provence', rock: '#ebe7dd', bare: 150, treeLine: 160 },
  rhone: { sky: ['#4791e0', '#d8e9f6'], fog: '#dbe6ee', fogFar: 7000, amp: 14, lift: 0.05, peaks: [400, 900, false, '#6f8456', 0.8], fields: ['#7e9d4a', '#a7ad5e', '#c4b464', '#8fa654'], trees: [['vine', 0.45], ['broad', 0.25], ['poplar', 0.1]], houses: 'gironde' },
  chamonix: { sky: ['#2672d6', '#cde3f7'], fog: '#cfdfec', fogFar: 14000, amp: 55, lift: 0.3, peaks: [1800, 3600, true, '#6c717b', 1.6], fields: ['#6f964a', '#80a356', '#93a85f'], trees: [['fir', 0.6], ['larch', 0.25]], houses: 'chalet', snow: 220, rock: '#85827a', treeLine: 200 },
  champagne: { sky: ['#4f96e0', '#dce9f4'], fog: '#dfe6ec', fogFar: 6000, amp: 10, lift: 0.03, peaks: null, fields: ['#7e9d4a', '#d9cfae', '#a7ad5e', '#c8bf8e'], trees: [['vine', 0.7], ['broad', 0.2]], houses: 'champagne' },
  lorraine: { sky: ['#5292d8', '#dbe7f2'], fog: '#dbe4ec', fogFar: 6000, amp: 9, lift: 0.02, peaks: null, fields: ['#86a84f', '#c9b866', '#9fb35a', '#6f9442'], trees: [['broad', 0.45], ['fir', 0.15]], houses: 'lorraine' },
  saitama: { sky: ['#4f98e2', '#dbe9f5'], fog: '#dde6ee', fogFar: 5500, amp: 3, lift: 0.01, peaks: null, fields: ['#7f9a5a', '#90a46a', '#9fa58c'], trees: [['broad', 0.25]], houses: 'jp' },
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
    this.sun = new THREE.DirectionalLight(0xfff3dd, 1.9);
    this.sun.position.set(0.4, 1, 0.3);
    if (!isTouch) {
      // プレイヤーのまわり 90m 四方に影を落とす
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      const sc = this.sun.shadow.camera;
      sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 10; sc.far = 900;
      this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.12;
    }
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
    this.forests = [];
    if (pr.water) this.water.push({ a: -500, b: course.N, side: pr.water.side, level: pr.water.level, kind: pr.water.kind });
    for (const m of st.marks || []) {
      const d = m[0] * 1000 * SCALE;
      const half = (m[3] || 5) * 1000 * SCALE; // 海・湖・川の範囲 (前後)
      if (m[1] === 'sea') this.water.push({ a: d - half, b: d + half, side: m[2], level: 0, kind: 'sea' });
      if (m[1] === 'lake') this.water.push({ a: d - half, b: d + half, side: m[2], level: course.elev(d) - 2, kind: 'lake' });
      if (m[1] === 'river') this.water.push({ a: d - (m[3] || 4) * 100, b: d + (m[3] || 4) * 100, side: m[2], level: course.elev(d) - 2.5, kind: 'river' });
      if (m[1] === 'forest') this.forests.push([d - 300, d + 300]);
    }
    this.makeSky();
    this.flats = [];
    this.makeLandmarks(); // 先に名所を置いて、まわりの地面を平らにする
    this.makeRoad();
    this.makeShoulders();
    this.makeTerrain();
    this.makeWaterPlane();
    this.makePeaks();
    this.makeBanners();
    this.makeDecor();
    this.makeRiders();
    this.makeObstacles();
    this.decorAt = -1e9;
    this.houses = null;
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
    // 名所の敷地: 名所の高さに平らにならす (端はなめらかに)
    out.flat = false;
    for (const f of this.flats || []) {
      // 道 (a) から名所 (b) までの帯と、名所の敷地
      const abx = f.x - f.ax, abz = f.z - f.az, L2 = abx * abx + abz * abz || 1;
      const s2 = Math.max(0, Math.min(1, ((x - f.ax) * abx + (z - f.az) * abz) / L2));
      const px = f.ax + abx * s2, pz = f.az + abz * s2;
      const q = Math.hypot(x - px, z - pz);
      const rr = f.rc + (f.r - f.rc) * s2;          // 道の近くは細く、名所の所は敷地の広さ
      if (q > rr + f.fall) continue;
      const k = q < rr ? 1 : 1 - smooth(rr, rr + f.fall, q);
      const fy = f.ay + (f.y - f.ay) * Math.min(1, s2 * 1.6);
      const target = s2 > 0.98 || q < f.r * 0.6 && s2 > 0.7 ? fy : Math.min(h, fy); // 敷地は名所の高さぴったり、帯は下げるだけ
      h = h * (1 - k) + target * k;
      if (k > 0.5) { wet = false; out.flat = true; }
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
    if (pr.bare && t.h > pr.bare) outCol.lerp(new THREE.Color(pr.rock), Math.min(1, (t.h - pr.bare) / 12)); // ヴァントゥーの白い石の山頂
    if (pr.snow && t.h > pr.snow && above > 25) outCol.lerp(new THREE.Color('#f4f7fa'), Math.min(1, (t.h - pr.snow) / 15, (above - 25) / 20)); // 7月なので雪は高い所だけ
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
      m.receiveShadow = true;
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
    const texs = words.map((w) => canvasTex(512, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 84px ' + signFont(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, W / 2, H / 2); }));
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
    // オランダ人コーナー: 路面をオレンジにぬって、応援の文字を書く
    const dz = this.dutchZone();
    if (dz) {
      const orange = new THREE.MeshBasicMaterial({ color: '#f07a16', polygonOffset: true, polygonOffsetFactor: -5 });
      const strip = new THREE.PlaneGeometry(half * 2 + 0.3, 1.9);
      for (let d = dz[0]; d < dz[2]; d += 1.5) {
        const p = c.world(d, 0, {});
        const m = new THREE.Mesh(strip, orange);
        m.rotation.order = 'YXZ'; m.rotation.y = p.hd + Math.PI; m.rotation.x = -Math.PI / 2 + Math.atan(c.grade(d));
        m.position.set(p.x, p.y + 0.035, p.z);
        this.root.add(m);
      }
      const dw = ['HUP HOLLAND', 'ORANJE !', 'HOP HOP HOP', 'NL ♥ ALPE', 'HUP HOLLAND HUP'];
      const dt = dw.map((w) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = 'bold 80px ' + signFont(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, W / 2, H / 2, W - 16); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7 }));
      let k = 0;
      for (let d = dz[0] + 4; d < dz[2] - 2; d += 7) {
        const u = (k % 2 ? 1 : -1) * half * 0.35;
        const p = c.world(d, u, {});
        const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), dt[k++ % dt.length]);
        m.rotation.order = 'YXZ'; m.rotation.y = p.hd + Math.PI; m.rotation.x = -Math.PI / 2 + Math.atan(c.grade(d));
        m.position.set(p.x, p.y + 0.045, p.z);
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
    const sh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    sh.receiveShadow = true;
    this.root.add(sh);
  }

  // ---------- 地形 (プレイヤーのまわり 1.6km 四方。動いたら作り直す) ----------
  makeTerrain() {
    // 同心円の格子: 近くは細かく、遠く (6km 先) は粗く。地平線まで地面が続く
    const NR = this.isTouch ? 40 : 52, NS = this.isTouch ? 48 : 72, R0 = 5, R1 = 6500;
    const k = Math.pow(R1 / R0, 1 / (NR - 1));
    const ox = [0], oz = [0];
    for (let i = 0; i < NR; i++) { const r = R0 * Math.pow(k, i); for (let j = 0; j < NS; j++) { const a = (j / NS) * Math.PI * 2 + (i % 2) * (Math.PI / NS); ox.push(Math.cos(a) * r); oz.push(Math.sin(a) * r); } }
    const idx = [];
    for (let j = 0; j < NS; j++) idx.push(0, 1 + ((j + 1) % NS), 1 + j);
    for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NS; j++) {
      const a = 1 + i * NS + j, b2 = 1 + i * NS + ((j + 1) % NS), c2 = 1 + (i + 1) * NS + j, d2 = 1 + (i + 1) * NS + ((j + 1) % NS);
      if (i % 2) idx.push(a, b2, d2, a, d2, c2); else idx.push(a, b2, c2, b2, d2, c2);
    }
    this.tOx = ox; this.tOz = oz;
    this.tMeshes = [];
    for (let m = 0; m < 2; m++) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(ox.length * 3), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(ox.length * 3), 3));
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true;
      this.root.add(mesh);
      this.tMeshes.push(mesh);
    }
    this.tCur = -1; this.tJob = null; this.tCenter = null; // 新しいステージでは、最初の 1 コマで地形を作る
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
    const t = {}, cc = new THREE.Color();
    const end = Math.min(pos.count, j.i + budget);
    for (let i = j.i; i < end; i++) {
      const x = j.cx + this.tOx[i], z = j.cz + this.tOz[i];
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
        items.push([p.x, p.y, p.z, h, 1.1 + hash(k, 23) * 0.9, k]);
      }
    }
    // 山の形: 尾根と谷のある山 (高さで色を変える: 森・草地・岩・雪)。雪も同じ面に塗るので、ちらつかない
    const NV = 5;
    const rock = new THREE.Color(color), forest = new THREE.Color('#3c5a32'), meadow = new THREE.Color(pr.fields ? pr.fields[0] : '#6f9a4a').lerp(new THREE.Color('#6a7a50'), 0.4);
    const snowC = new THREE.Color('#f3f6fa'), scree = rock.clone().lerp(new THREE.Color('#b9b2a2'), 0.35);
    const geos = [];
    for (let v = 0; v < NV; v++) {
      const g = new THREE.CylinderGeometry(0.0, 1, 1, 48, 18, true);
      g.translate(0, 0.5, 0);
      const P = g.attributes.position, cols = new Float32Array(P.count * 3);
      const ridges = 3 + v;                                   // 尾根の数
      const peakX = (hash(v, 50) - 0.5) * 0.35, peakZ = (hash(v, 51) - 0.5) * 0.35;
      const snowLine = snow ? 0.55 + hash(v, 52) * 0.12 : 2;
      for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        const r = Math.hypot(x, z), a = Math.atan2(z, x);
        // 尾根と谷: 角度方向のでこぼこ + 細かいゆらぎ
        const ridge = 0.72 + 0.28 * Math.abs(Math.sin(a * ridges * 0.5 + v)) + 0.12 * noise2(Math.cos(a) * 3 + v * 7, y * 4, 60 + v);
        const rough = 1 + 0.18 * noise2(Math.cos(a) * 6 + v, y * 8, 70 + v) + 0.08 * noise2(Math.sin(a) * 14, y * 16, 80 + v);
        const k = r > 1e-4 ? ridge * rough : 1;
        x *= k; z *= k;
        // 頂上を少しずらし、高さもでこぼこに
        const top = 1 - y;
        x += peakX * top * 0.0 + peakX * (1 - top) * 0.6; z += peakZ * (1 - top) * 0.6;
        y = y * (1 + 0.06 * noise2(Math.cos(a) * 5, Math.sin(a) * 5, 90 + v));
        P.setXYZ(i, x, y, z);
        // 色: 下は森、草地、岩、上は雪 (雪の線はぎざぎざ。尾根は雪が少なく、谷に残る)
        const n1 = noise2(Math.cos(a) * 8 + v, y * 10, 100 + v) * 0.08;
        const sl = snowLine + n1 - (ridge - 0.86) * 0.25;
        let cc;
        if (y > sl) cc = snowC;
        else if (y > sl - 0.06) cc = scree;
        else if (y > 0.35 + n1) cc = rock;
        else if (y > 0.18 + n1) cc = meadow.clone().lerp(rock, (y - 0.18) / 0.17);
        else cc = forest.clone().lerp(meadow, y / 0.18);
        const shade = 0.9 + 0.2 * noise2(Math.cos(a) * 20, y * 20, 110 + v);
        cols[i * 3] = cc.r * shade; cols[i * 3 + 1] = cc.g * shade; cols[i * 3 + 2] = cc.b * shade;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.computeVertexNormals();
      geos.push(g);
    }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const meshes = geos.map((g) => { const m = new THREE.InstancedMesh(g, mat, items.length); m.count = 0; m.frustumCulled = false; this.root.add(m); return m; });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v3 = new THREE.Vector3();
    for (const [x, y, z, h, w, k] of items) {
      const mm = meshes[((k % NV) + NV) % NV];
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(k, 30) * 6.28);
      s.set(h * w, h, h * w * (0.8 + hash(k, 31) * 0.5)); v3.set(x, y - h * 0.08, z);
      m.compose(v3, q, s); mm.setMatrixAt(mm.count++, m);
    }
    for (const mm of meshes) mm.instanceMatrix.needsUpdate = true;
  }

  // ---------- 名所 ----------
  makeLandmarks() {
    const c = this.c;
    this.landmarks = [];
    for (const [km, kind, side, dist] of this.c.stage.marks || []) {
      if (kind === 'devil') continue;
      const mesh = makeLandmark(kind);
      if (!mesh) continue;
      const d = Math.min(c.L + 300, km * 1000 * SCALE);
      const big = dist > 600;
      const thru = kind === 'arc' || kind === 'arenathru';
      const u = thru ? 0 : side * (this.half + dist);
      const p = c.world(d, u, {});
      let y = p.y;
      if (!big) { const t = this.terrain(p.x, p.z, {}); y = (t.wet ? Math.max(t.h, p.y - 1) : p.y) - 0.2; } // 道と同じ高さに (まわりの地面をならす)
      if (kind === 'miroir') y = p.y + 0.02;
      if (big) { const t = this.terrain(p.x, p.z, {}); y = Math.max(p.y, t.h) - 30; } // 遠くの山は、その場所の地面から立てる
      mesh.position.set(p.x, y, p.z);
      // 道の方を向く
      mesh.rotation.y = p.hd + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      if (thru) mesh.rotation.y = p.hd;
      if (kind === 'versailles') mesh.rotation.y += side * 0.55; // 走ってくる選手の方へ少し向ける
      this.root.add(mesh);
      // 案内カメラで見る所 (名所のまんなか) と大きさ
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      const focus = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      if (big) focus.y = Math.max(focus.y, p.y + Math.min(size.y * 0.5, 600));
      else focus.y = Math.min(focus.y, box.min.y + Math.min(size.y * 0.35, 45)); // 高い塔は下のほうを見る (選手も画面に入るように)
      if (!big && !['miroir', 'cows', 'flamingos', 'menhir', 'arc', 'arenathru'].includes(kind)) {
        // 敷地の半径 (横の大きさ)。道にはかからないように
        const r = Math.min(Math.max(size.x, size.z) / 2, Math.max(8, dist - 4), 300);
        const rp = c.world(Math.max(0, d - 55), side * (this.half + 6), {}); // 手前から見る線にそってならす
        this.flats.push({ x: focus.x, z: focus.z, r, fall: Math.min(110, r * 0.6 + 30), y: mesh.position.y, ax: rp.x, az: rp.z, ay: rp.y - 0.5, rc: Math.max(30, Math.min(r, 90)) });
      }
      this.landmarks.push({ mesh, d, side, dist, kind, focus, size: Math.max(size.x, size.y, size.z), big, tour: !['miroir', 'cows', 'flamingos', 'menhir', 'glacier', 'aiguillemidi'].includes(kind) });
    }
  }

  // オランダ人コーナー (ラルプ・デュエズの7番ヘアピン): [始まり, 中心, 終わり] (ゲーム内の m)
  dutchZone() {
    const c = this.c, no = c.stage.dutchCorner;
    if (!no) return null;
    const hp = c.hairpins.find((h) => h.no === no);
    return hp ? [hp.d - 40, hp.d, hp.d + 42] : null;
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
    { const dz = this.dutchZone(); if (dz) { place(makeArch(half * 2, t('dutchSign'), '#ff7a00', '#fff', '', 5.0), dz[0] - 3); place(makeSign('NL', '#ff7a00', '#fff', 1.6, 1.0, 1.8), dz[0] + 10, half + 1.2, Math.PI); } }
    for (const cl of c.climbs) {
      const isKomFinish = cl.top >= L - 1;
      if (!isKomFinish) place(makeArch(half * 2, t('signKom', { cat: langDir() === 'rtl' ? String(cl.cat) : catName(cl.cat) }), '#fff', '#c00018', 'polka', 5.0), cl.top);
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
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(m); return m; };
    const lam = (opts = {}) => new THREE.MeshLambertMaterial(opts);
    const cone = new THREE.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0);
    const sph = new THREE.SphereGeometry(1, 7, 5);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 6); cyl.translate(0, 0.5, 0);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const palmLeaf = new THREE.ConeGeometry(1, 1, 6, 1, true); palmLeaf.translate(0, -0.5, 0);
    this.inst = {
      barrier: mk(box, lam({ color: '#ffffff' }), 500),
    };
    this.crowd = new Crowd(this.root, this.isTouch ? 1500 : 2600);
    this.town = new Town(this.root, pr.houses || 'fr', this.isTouch ? 240 : 420);
    this.trees = new Trees(this.root, this.isTouch, !this.isTouch);
    void cone; void sph; void cyl; void palmLeaf;
  }

  // プレイヤーの位置 d のまわりに木・建物・観客を並べ直す
  updateDecor(D) {
    const c = this.c, pr = this.pr, half = this.half, I = this.inst, L = c.L;
    for (const k in I) I[k].count = 0;
    this.trees.reset();
    this.crowd.reset();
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
          const forest = this.forests.some(([fa, fb]) => d > fa && d < fb);
          for (const [type, dens] of treeTypes) { acc += dens * (lay === 0 ? 0.6 : 1) * 0.5; if (r < acc) { tt = type; break; } }
          if (forest && lay < 2 && r < 0.95) tt = hash(key, 5) < 0.8 ? 'broad' : 'fir';
          if (!tt) continue;
          if (city(d) && lay < 2 && pr.houses !== 'paris') continue;
          const u = side * (half + far);
          const p = c.world(d, u, _w);
          if (!okSpot(p.x, p.z, half + 3, u)) continue;
          this.terrain(p.x, p.z, t);
          if (t.wet || t.flat) continue; // 水の上と名所の敷地には木を生やさない
          const row = tt === 'vine' || tt === 'lavender';
          if (!row && pr.treeLine && t.h > pr.treeLine + hash(key, 6) * 15) continue; // 森林限界より上には木がない
          if (row && ((pr.bare && t.h > pr.bare - 30) || Math.abs(t.h - p.y) > 12)) continue; // 畑は山頂や急斜面にはない
          const y = (far < 22 ? Math.max(t.h, p.y - 0.3) : t.h);
          const sc = 0.7 + hash(key, 3) * 0.7, ry = hash(key, 4) * 6;
          if (row) {
            // ブドウ畑・ラベンダー畑: 道と平行な畝を何本も
            for (let k = 0; k < 4; k++) {
              const q = c.world(d, u + side * k * 2.2, _w2);
              this.tree(tt, q.x, this.terrain(q.x, q.z, t).h, q.z, 1, p.hd, key, put);
            }
            continue;
          }
          this.tree(tt, p.x, y, p.z, sc, ry, key, put);
        }
      }
    }
    // パリのプラタナス並木
    if (pr.houses === 'paris') for (let d = Math.floor(a / 9) * 9; d < b; d += 9) { if (!city(d)) continue; for (const side of [-1, 1]) { const p = c.world(d, side * (half + 3.5), _w); this.tree('plane', p.x, p.y, p.z, 1.1, 0, d, put); } }
    // ---- 建物 (町は道に面して家がすき間なく並ぶ。村はまばら) ----
    // 並びはステージ全体で一度だけ決めておく (並べ直しても同じ所に同じ家が建つ)
    if (!this.houses) this.houses = this.planHouses(okSpot, t);
    this.town.reset();
    for (const hs of this.houses) if (hs.d >= a - 30 && hs.d < b) this.town.house(hs.x, hs.y, hs.z, hs.hd, hs.side, hs.key, (k) => hash(hs.key, 60 + k), hs.inC);
    for (const side of [-1, 1]) {
      // 街灯
      for (let d = Math.floor(a / 24) * 24; d < b; d += 24) {
        if (!city(d)) continue;
        const p = c.world(d + (side > 0 ? 12 : 0), side * (half + 1.4), _w);
        this.town.lamp(p.x, p.y, p.z);
      }
    }
    this.town.commit();
    // ---- 柵 (ゴール前 400m と スタート) ----
    const barrierRanges = [[L - 400, L + 60], [-60, 60]];
    for (const [ba, bb] of barrierRanges) {
      for (let d = Math.ceil(Math.max(a, ba) / 2.5) * 2.5; d < Math.min(b, bb); d += 2.5) {
        for (const side of [-1, 1]) {
          const p = c.world(d, side * (half + 0.45), _w);
          put(I.barrier, p.x, p.y, p.z, 0.08, 1.1, 2.4, p.hd, Math.floor(d / 2.5) % 2 ? '#1d4fa3' : '#f4f4f4');
        }
      }
    }
    // ---- 観客 ----
    const st = c.stage;
    const shirts = ['#d62828', '#f7c600', '#1d4fa3', '#ffffff', '#2a9d3c', '#f28c28', '#1a1a1a', '#e85dbb', '#7cc6f2', '#ffd400', '#ffffff', '#9c27b0', '#6d4c41', '#ff5252', '#00897b', '#c0ca33', '#f4ecd8', '#3b5998', '#8fbcd4', '#e6a0b4', '#556b2f', '#b0b0b0'];
    const pants = ['#2c3e66', '#3b5175', '#1f1f1f', '#6b5b45', '#d8cfb8', '#4a4a4a', '#22314f', '#f0f0f0', '#5a7896', '#8a6a4a', '#2f4a2f'];
    const hairs = ['#2a1d14', '#3a2a1e', '#6b4a2b', '#b08850', '#d9c08a', '#111111', '#8a8a8a', '#a0522d'];
    const caps = ['#ffd400', '#ffffff', '#d6001c', '#11934a', '#1d4fa3', '#111111'];
    const local = { bretagne: ['bzh', 'bzh', 'bzh'], normandy: ['nor', 'nor'], andorra: ['and', 'cat', 'cat', 'es'], mediterranee: ['cat', 'occ'], gascogne: ['occ', 'occ'], vosges: ['als'], provence: ['occ'] }[st.scene] || [];
    const flagPool = ['fr', 'fr', 'fr', 'fr', 'be', 'nl', 'dk', 'it', 'de', 'no', 'co', 'si', 'es', 'gb', ...local, ...local];
    const dzc = this.dutchZone();
    const devilAt = (c.stage.marks || []).filter((m) => m[1] === 'devil').map((m) => [m[0] * 1000 * SCALE, m[2]]);
    for (let n = Math.ceil(a / 1.1); n * 1.1 < Math.min(b, D + (this.isTouch ? 380 : 520)); n++) { // 1.1m ごとの決まった位置
      const d = n * 1.1, di = n * 11;
      const g = c.grade(d);
      const cl = c.climbAt(d);
      let dens = 0.025;
      if (c.inCity(d)) dens = 0.2;
      if (cl) dens = Math.max(dens, (cl.cat === 'HC' ? 0.55 : cl.cat === '1' ? 0.42 : 0.25) * Math.min(1, Math.max(0.2, g * 12)) * smooth(cl.start, cl.start + cl.len * 0.4, d));
      if (L - d < 450 && L - d > -40) dens = 0.95;
      if (cl && Math.abs(cl.top - d) < 40) dens = 0.85;
      if (c.sprint && Math.abs(c.sprint - d) < 40) dens = 0.7;
      if (d < 40 && d > -50) dens = 0.8;
      const dutch = dzc && d > dzc[0] - 10 && d < dzc[2] + 10;
      if (dutch) dens = 1;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          const key = di * 6 + (side > 0 ? 3 : 0) + row;
          if (hash(key, 40) > dens * (1 - row * 0.3)) continue;
          if (devilAt.some(([dd, ds]) => ds === side && Math.abs(d - dd) < 5)) continue;
          const barrier = L - d < 450 && L - d > -60;
          const u = side * (half + (barrier ? 1.1 : 0.75) + row * 0.8 + hash(key, 41) * 0.3);
          const p = c.world(d, u, _w);
          if (!okSpot(p.x, p.z, half + 0.5, u)) continue;
          const y = p.y + (row > 0 ? Math.max(0, (this.terrain(p.x, p.z, t).h - p.y) * 0.3) : 0);
          const h = (k) => hash(key, k);
          const kid = h(50) < 0.1;
          const polkaFan = cl && h(51) < 0.12;
          const female = h(58) < 0.45;
          const hairC = hairs[Math.floor(h(54) * hairs.length)];
          this.crowd.add({
            x: p.x, y, z: p.z, d, ry: p.hd + (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (h(46) - 0.5) * 0.8,
            s: kid ? 0.66 : (female ? 0.92 : 0.97) + h(42) * 0.1,
            shirt: dutch && h(80) < 0.8 ? '#ff7a00' : polkaFan ? '#ffffff' : shirts[Math.floor(h(43) * shirts.length)], pants: dutch && h(83) < 0.4 ? '#ff7a00' : pants[Math.floor(h(52) * pants.length)],
            skin: SKINS[Math.floor(h(53) * SKINS.length)], hair: h(59) < 0.06 && !female ? null : hairC, hairLong: female && h(60) < 0.75,
            cap: dutch && h(81) < 0.5 ? '#ff7a00' : h(55) < 0.3 ? (polkaFan ? '#d6001c' : caps[Math.floor(h(56) * caps.length)]) : null, sunhat: h(55) > 0.9 ? ['#efe2c0', '#ffffff', '#d8c49a'][Math.floor(h(61) * 3)] : null,
            design: dutch ? 'plain' : polkaFan ? 'print' : ['plain', 'plain', 'stripe', 'tank', 'print', 'jacket', 'plain'][Math.floor(h(70) * 7)],
            shirt2: polkaFan ? '#d6001c' : ['#ffffff', '#1d3a6b', '#111111', '#d62828', '#f4ecd8', '#ffd400'][Math.floor(h(71) * 6)],
            beard: !female && !kid && h(72) < 0.25, hairStyle: female ? (h(60) < 0.45 ? 'hairLong' : h(60) < 0.7 ? 'bun' : h(60) < 0.85 ? 'curly' : 'hairShort') : (h(73) < 0.15 ? 'curly' : 'hairShort'),
            pose: ['down', 'clap', 'clap', 'phone', 'hips', 'down'][Math.floor(h(74) * 6)],
            glasses: h(62) < 0.35, shorts: h(63) < 0.5, skirt: female && h(64) < 0.3, backpack: h(65) < 0.1 ? ['#1d4fa3', '#222', '#c62828', '#2a9d3c'][Math.floor(h(66) * 4)] : null,
            shoes: ['#f2f2f2', '#2a2a2a', '#6b4a32', '#1d4fa3'][Math.floor(h(67) * 4)],
            armsUp: h(57) < (dutch ? 0.8 : 0.45), flag: dutch && h(82) < 0.3 ? 'nl' : h(44) < 0.14 ? (polkaFan || (cl && h(45) < 0.3) ? 'polka' : flagPool[Math.floor(h(45) * flagPool.length)]) : null,
            ph: h(47) * 6.28, sp: 6 + h(48) * 6, ex: kid ? 1.4 : 0.6 + h(49) * 0.8,
          });
        }
      }
      // 峠の道ばたのキャンピングカー
      if (cl && (cl.cat === 'HC' || cl.cat === '1' || cl.cat === '2') && n % 14 === 0) {
        for (const side of [-1, 1]) {
          const key = Math.floor(d) * 2 + (side > 0 ? 1 : 0);
          if (hash(key, 90) > 0.4) continue;
          const u = side * (half + 5.5 + hash(key, 91) * 5);
          const p = c.world(d, u, _w);
          if (!okSpot(p.x, p.z, half + 4, u)) continue;
          const hh = this.terrain(p.x, p.z, t).h;
          this.crowd.addCamper(p.x, Math.max(hh, p.y - 0.5), p.z, p.hd + (hash(key, 92) < 0.5 ? 0 : Math.PI), ['#f2f2ee', '#ece4d0', '#e6eef2', '#f6f1e6'][Math.floor(hash(key, 93) * 4)]);
        }
      }
    }
    this.crowd.commit();
    for (const k in I) { I[k].instanceMatrix.needsUpdate = true; if (I[k].instanceColor) I[k].instanceColor.needsUpdate = true; }
    this.trees.commit();
  }
  // ステージ全体の家の並び
  planHouses(okSpot, t) {
    const c = this.c, pr = this.pr, half = this.half, out = [];
    const city = (d) => c.inCity(d);
    const noHouse = (c.stage.marks || []).filter((m) => !['sea', 'lake', 'river', 'forest', 'cows', 'flamingos', 'devil'].includes(m[1]) && m[3] < 1200).map((m) => [m[0] * 1000 * SCALE, m[2]]);
    const paris = pr.houses === 'paris';
    for (const side of [-1, 1]) {
      for (let row = 0; row < (paris ? 5 : 2); row++) {
        let d = -100 + (side > 0 ? 7 : 0) + row * 5;
        while (d < c.L + 350) {
          const inC = city(d), vk = Math.floor(d / 400);
          const village = !inC && hash(vk, 70) < 0.14 && d > 50 && Math.abs(d - c.L) > 60;
          if (!inC && !village) { d += 25; continue; }
          if (row >= 1 && !inC) { d += 25; continue; }
          const key = Math.floor(d * 3) * 4 + (side > 0 ? 2 : 0) + row;
          const h = (k) => hash(key, 60 + k);
          if (noHouse.some(([md, ms]) => (ms === side || ms === 0) && d > md - 230 && d < md + 130)) { d += 10; continue; } // 名所の手前と前は奥の列まで空ける (近づくときに見えるように)
          if (!inC && h(20) < 0.45) { d += 8 + h(21) * 14; continue; } // 村の家の間の庭
          const setback = (paris ? 6.5 : inC ? 2.6 : 4 + h(22) * 4) + row * (paris ? 21 : 22);
          const u = side * (half + setback);
          const p = c.world(d, u, {});
          if (!okSpot(p.x, p.z, half + 2.5, half + setback)) { d += 6; continue; }
          this.terrain(p.x, p.z, t);
          if (t.wet || t.flat) { d += 6; continue; }
          out.push({ d, x: p.x, y: Math.max(t.h, p.y - 0.3), z: p.z, hd: p.hd, side, key, inC });
          d += this.town.width(h, inC) + (paris ? 0 : inC ? (h(23) < 0.8 ? 0 : 3) : 6 + h(24) * 18);
        }
      }
    }
    return out;
  }
  tree(type, x, y, z, sc, ry, key) {
    // 樹種の名前をそろえる
    const kind = { vine: 'vineRow', lavender: 'lavenderRow', walnut: 'broad' }[type] || type;
    const tint = 0.86 + hash(key, 8) * 0.26, hue = hash(key, 9) - 0.5;
    const s2 = kind === 'vineRow' || kind === 'lavenderRow' ? 1 : sc;
    this.trees.put(kind, x, y, z, s2, ry, tint, hue);
  }

  // ---------- 選手 ----------
  makeRiders() {
    this.pool = [];
    const n = this.isTouch ? 34 : 56;
    this.kits = TEAMS.map((t2, i) => makeKit(t2[0], t2[1], i));
    for (let k = 0; k < n; k++) { const m = new RiderModel(); m.g.visible = false; this.root.add(m.g); this.pool.push(m); }
    this.tt = this.c.stage.type === 'itt' || this.c.stage.type === 'ttt';
    this.player = new RiderModel();
    this.player.setLook(makeKit(PLAYER_TEAM[0], PLAYER_TEAM[1], 99, true), SKINS[1], this.tt, '#ff8a00', this.tt);
    this.root.add(this.player.g);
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
        const cols = ['#d62828', '#1d4fa3', '#f7c600', '#2a9d3c', '#ffffff', '#f28c28', '#111111', '#e85dbb'];
        mesh = personMesh({ shirt: cols[o.col], pants: ['#2c3e66', '#1f1f1f', '#6b5b45'][o.col % 3], skin: SKINS[o.col % SKINS.length], hair: '#3a2a1e', cap: o.col % 2 ? '#ffd400' : null, armsUp: true, flag: o.col % 3 === 0 ? (o.col % 2 ? 'polka' : 'fr') : null });
        this.root.add(mesh);
      }
      if (mesh) this.obMeshes.push([o, mesh]);
    }
    // 補給所のスタッフ (サコッシュを差し出す)
    for (const s of race.feedStaff) {
      const m = personMesh({ shirt: '#ff7a00', pants: '#1f1f1f', skin: SKINS[Math.floor(s.d) % SKINS.length], cap: '#1a237e', bag: true });
      const p = c.world(s.d, s.u + 0.4, {});
      m.position.set(p.x, p.y, p.z); m.rotation.y = p.hd + Math.PI / 2;
      this.root.add(m);
      s.mesh = m;
    }
    // 悪魔の仮装をした応援者 (三つ又のほこを振って跳びはねる。手前の路面に三つ又の絵)
    this.devils = [];
    for (const [km, kind, side] of c.stage.marks || []) {
      if (kind !== 'devil') continue;
      const d = km * 1000 * SCALE;
      const m = makeDevil();
      const p = c.world(d, side * (this.half + 0.7), {});
      m.scale.setScalar(1.12);
      m.position.set(p.x, p.y, p.z); m.rotation.y = p.hd + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      this.root.add(m);
      this.devils.push({ m, y: p.y, ph: d });
      for (let k = 1; k <= 4; k++) {
        const dd = d - k * 9, pp = c.world(dd, (k % 2 ? -1 : 1) * this.half * 0.3, {});
        const t = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), TRIDENT_MAT());
        t.rotation.order = 'YXZ'; t.rotation.y = pp.hd + Math.PI; t.rotation.x = -Math.PI / 2 + Math.atan(c.grade(dd));
        t.position.set(pp.x, pp.y + 0.045, pp.z);
        this.root.add(t);
      }
    }
  }

  // ---------- 毎コマ ----------
  update(dt, time, cam) {
    this.dt = dt;
    const c = this.c, race = this.race, Pl = race.P;
    // 地形
    const pp = c.world(Pl.d, 0, {});
    if (!this.tCenter && !this.tJob) { while (!this.terrainJob(pp.x, pp.z, 1e9)); }
    else if (this.tJob) this.terrainJob(0, 0, this.isTouch ? 700 : 1400);
    else {
      const ahead = c.world(Pl.d + 120, 0, {});
      const dx = ahead.x - this.tCenter[0], dz = ahead.z - this.tCenter[1];
      if (dx * dx + dz * dz > 150 * 150) this.terrainJob(ahead.x, ahead.z, 600);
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
    this.trees.update(time);
    // 名所は近くのものだけ描く (遠くの山は別)
    for (const dv of this.devils || []) {
      const j = Math.abs(Math.sin(time * 5 + dv.ph));
      dv.m.position.y = dv.y + j * 0.45;
      if (dv.m.userData.arms) dv.m.userData.arms.rotation.z = Math.sin(time * 5 + dv.ph) * 0.4;
    }
    for (const lm of this.landmarks) { const dd = lm.d - Pl.d; lm.mesh.visible = lm.big || (dd > -400 && dd < (lm.size > 200 ? 4000 : 2500)); }
    // 観客のジャンプ・応援 (近くの人だけ)
    this.crowd.update(time, (p) => p.d - Pl.d > -15 && p.d - Pl.d < 70);
    // 選手
    let k = 0;
    const riders = race.near(Pl.d, 45, this.isTouch ? 170 : 260);
    for (const r of riders) {
      if (k >= this.pool.length) break;
      const m = this.pool[k++];
      m.g.visible = true;
      const glasses = ['#151515', '#1d4fa3', '#c62828', '#e0e0e0', '#ff8a00', '#0a7a5a'][r.id % 6];
      m.setLook(this.kits[r.team % this.kits.length], SKINS[(r.id * 7) % SKINS.length], this.tt, glasses, this.tt);
      this.placeRider(m, r.d, r.u, r.v, r.ph);
    }
    for (; k < this.pool.length; k++) this.pool[k].g.visible = false;
    // 障害物
    for (const [o, mesh] of this.obMeshes) {
      // カメラのすぐ前をふさがないように、カメラが分離帯の係の人・標識の所にいる間は分離帯を隠す
      if (o.kind === 'island') { const cd = Pl.d - 5; mesh.visible = !(cd > o.d - 2.5 && cd < o.d + 3); continue; }
      const dd = o.d - Pl.d;
      mesh.visible = dd > -40 && dd < 300;
      if (!mesh.visible) continue;
      const p = c.world(o.d, o.u, _w);
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.y = p.hd + (o.kind === 'fan' ? (o.side > 0 ? Math.PI / 2 : -Math.PI / 2) : 0);
      if (mesh.position.distanceToSquared(cam.position) < 2.2 * 2.2) { mesh.visible = false; continue; } // カメラに近すぎる物は出さない
      if (o.kind === 'fan' && mesh.userData.arms) mesh.userData.arms.rotation.z = Math.sin(time * 7 + o.d) * 0.35;
    }
    for (const s2 of race.feedStaff) if (s2.mesh) s2.mesh.visible = !s2.got || Pl.d - s2.d > 3;
    // プレイヤー
    this.placeRider(this.player, Pl.d, Pl.u, Pl.v, null, Pl);
    this.player.g.visible = !(Pl.ghostT > 0 && Math.floor(time * 10) % 2 === 0);
    // 空と雲はカメラについてくる
    this.sky.position.copy(cam.position);
    this.clouds.position.set(cam.position.x, 0, cam.position.z);
    this.sun.position.set(pp.x + 160, pp.y + 380, pp.z + 120);
    this.sun.target.position.set(pp.x, pp.y, pp.z);
  }
  placeRider(m, d, u, v, ph, Pl) {
    const c = this.c, g = m.g;
    const p = c.world(d, u, _w);
    g.position.set(p.x, p.y, p.z);
    const pitch = -Math.atan(c.grade(d));
    // カーブでは内側へ傾く (+z 回転で右へ倒れる。左カーブは curv > 0)
    const turn = Math.max(-0.4, Math.min(0.4, -(v * v * c.curv(d)) / 9.8 * 0.7));
    let lean = turn, phase, spin;
    if (Pl) {
      lean = turn + Pl.lat * 0.06;
      if (Pl.crashT > 0) { lean = (1.8 - Pl.crashT) * 0.9; }
      Pl.phase = (Pl.phase || 0) + v * (this.dt || 0) * 0.55;
      phase = Pl.phase; spin = Pl.d / 0.335;
    } else {
      // 速さに合ったケイデンス (ギア比で 1 回転 ≒ 6m)
      phase = (d / 6) * Math.PI * 2 + ph; spin = d / 0.335;
      lean = turn + Math.sin(d * 0.3 + ph) * 0.03;
    }
    g.rotation.set(pitch, p.hd, Math.max(-1.3, Math.min(1.3, lean)), 'YXZ');
    m.update(phase, -spin);
  }
}

function disposeTree(o) {
  o.traverse((x) => {
    if (x.geometry && !x.geometry.userData.shared) x.geometry.dispose();
    if (x.material) for (const m of [].concat(x.material)) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

// 悪魔の仮装 (赤い全身タイツ・つの・黒いマント・ひげ・三つ又のほこ)
let _tridentMat = null;
function TRIDENT_MAT() {
  if (!_tridentMat) {
    _tridentMat = new THREE.MeshBasicMaterial({ map: canvasTex(128, 160, (g, W, H) => {
      g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(220,20,30,0.92)';
      g.fillRect(W / 2 - 6, 50, 12, 106);
      for (const x of [22, W / 2 - 6, W - 34]) g.fillRect(x, 14, 12, 50);
      g.fillRect(22, 56, W - 44, 12);
      g.beginPath(); for (const x of [28, W / 2, W - 28]) { g.moveTo(x - 12, 18); g.lineTo(x, 0); g.lineTo(x + 12, 18); } g.fill();
    }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7 });
  }
  return _tridentMat;
}
function makeDevil() {
  const RED = '#c8101c';
  const g = personMesh({ shirt: RED, pants: RED, skin: SKINS[1], hair: '#e8e4dc', armsUp: true });
  const b = new Builder();
  b.cone(0.05, 0.2, '#111', -0.09, 1.86, 0.02, 6); b.cone(0.05, 0.2, '#111', 0.09, 1.86, 0.02, 6); // つの
  b.box(0.2, 0.16, 0.08, '#e8e4dc', 0, 1.5, 0.1);  // 白いひげ
  b.box(0.6, 1.1, 0.04, '#111', 0, 1.0, -0.2, 0.12, 0, 0); // マント
  g.add(b.mesh());
  const tb = new Builder();
  tb.cyl(0.025, 0.025, 2.0, '#d8b000', 0.33, 0.6, 0, 6);
  tb.box(0.36, 0.04, 0.04, '#d8b000', 0.33, 1.6, 0);
  for (const x of [-0.16, 0, 0.16]) tb.cone(0.04, 0.28, '#d8b000', 0.33 + x, 1.76, 0, 6);
  const tr = tb.mesh();
  (g.userData.arms || g).add(tr);
  return g;
}
