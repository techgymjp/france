// 町並み: 地方ごとの家 (窓・よろい戸・ドア・お店・バルコニー・木組み・石やレンガの壁、屋根瓦・スレート・マンサード屋根、煙突)
// 壁の模様は「1 スパン (幅 BAY m) × 1 階 (高さ FLR m)」のタイルを、シェーダーで建物の大きさに合わせてくり返す
import * as THREE from '../vendor/three.module.min.js';

const BAY = 3.2, FLR = 3.1;
const T = 128; // タイル 1 枚の画素

// ---- 地方ごとの家の様式 ----
// wall: 壁の色 (くすみ・明るさのちがい)、shutters: よろい戸の色、roof: 屋根の色、roofType、floors: [村, 町]、pitch: 屋根の高さ / 奥行き
export const STYLES = {
  idf: { wall: ['#efe6d2', '#e8dcc2', '#f2ece0', '#ddd0b6'], shutters: ['#e8e8e4', '#9aa6ad', '#6f8f9a'], roof: ['#5a636c', '#9a4e34', '#555f68'], roofType: 'slate', floors: [2, 4], pitch: 0.55, chimney: '#b6a58a' },
  colombage: { wall: ['#efe4cc', '#f2ead8', '#e8d8b8', '#e9cfae'], timber: '#4a3220', shutters: ['#6f8a6a', '#a8b5b8', '#7a4a32'], roof: ['#5a636c', '#8f4a2e', '#6f6a5e'], roofType: 'slate', floors: [2, 3], pitch: 0.8, chimney: '#9a6a52' },
  tuffeau: { wall: ['#f3efe4', '#ece6d6', '#f6f2e8'], shutters: ['#f3efe4', '#c9cfcf'], roof: ['#4f5860', '#5a636c'], roofType: 'slate', floors: [2, 3], pitch: 0.85, chimney: '#e6dfcf', stone: true },
  granite: { wall: ['#b7b2a8', '#a9a397', '#c2bcb0', '#9e998f'], shutters: ['#2f5f9e', '#3c7a9e', '#e8e8e4', '#5a8a5a'], roof: ['#4a525a', '#565e66'], roofType: 'slate', floors: [2, 3], pitch: 0.75, chimney: '#a9a397', stone: true },
  gironde: { wall: ['#efe6cf', '#e6dac0', '#f2ead8'], shutters: ['#9aa9b0', '#c9cfcf', '#7f9a8a'], roof: ['#b4613a', '#a85a36'], roofType: 'tile', floors: [2, 3], pitch: 0.35, chimney: '#d8cbb0', stone: true },
  brick: { wall: ['#d98c6a', '#cf7f60', '#e09a78', '#c97456'], shutters: ['#3b6fa0', '#5a8a6a', '#2f5f8a', '#e8e4dc'], roof: ['#b4613a', '#a85a36'], roofType: 'tile', floors: [2, 4], pitch: 0.35, chimney: '#b4613a', brick: true },
  andorra: { wall: ['#9a8f7e', '#8d826f', '#a69b88'], shutters: ['#6b4a32', '#7a5a3c'], roof: ['#3f4448', '#4a5056'], roofType: 'slate', floors: [2, 3], pitch: 0.55, chimney: '#8d826f', stone: true, balcony: 'wood' },
  med: { wall: ['#efdcbc', '#f2e6d2', '#e8c9a2', '#f0d6c0', '#e6d2b0'], shutters: ['#3f8a7a', '#3c6fa0', '#8aa86a', '#e8e4dc'], roof: ['#c06a40', '#b8603a'], roofType: 'tile', floors: [2, 4], pitch: 0.3, chimney: '#e8d8bc' },
  provence: { wall: ['#e8c48e', '#efd6aa', '#e6b88a', '#f0dcbc', '#dcb48a'], shutters: ['#8fa8c8', '#7aa0a8', '#9ab07a', '#b8a0c8'], roof: ['#c47040', '#b8653a'], roofType: 'tile', floors: [2, 3], pitch: 0.3, chimney: '#e8c48e' },
  chalet: { wall: ['#8d6a4a', '#9a7656', '#7f5f42'], shutters: ['#c9a070', '#5a3a26'], roof: ['#3f3f3f', '#4a4038'], roofType: 'shingle', floors: [2, 3], pitch: 0.45, chimney: '#8a8070', wood: true, balcony: 'wood' },
  alsace: { wall: ['#f2d49a', '#e9b4a6', '#cfe2c2', '#f6e6b4', '#d8c2e4', '#a9cfe0', '#f0c8a0'], timber: '#5a3a24', shutters: ['#5a3a24', '#2f5f3a', '#8a2a20'], roof: ['#a24a30', '#8f3b24'], roofType: 'beaver', floors: [2, 3], pitch: 1.0, chimney: '#a24a30', flowers: true },
  champagne: { wall: ['#efe7d4', '#e4d6be', '#d9a88a'], shutters: ['#c9cfcf', '#9aa6ad', '#e8e4dc'], roof: ['#5a636c', '#9a4e34'], roofType: 'slate', floors: [2, 3], pitch: 0.6, chimney: '#c9876a' },
  lorraine: { wall: ['#e8dcc0', '#efe4cc', '#ddcfb0', '#e6d2b8'], shutters: ['#9aa6ad', '#7f9a8a', '#c9cfcf'], roof: ['#a85a36', '#9a4e34'], roofType: 'tile', floors: [2, 3], pitch: 0.4, chimney: '#c9b89a' },
  paris: { wall: ['#efe6d0', '#e9dec4', '#f2ead8', '#e6dac0'], shutters: ['#efe6d0'], roof: ['#6b7580', '#5f6973'], roofType: 'mansard', floors: [6, 6], pitch: 0.45, chimney: '#d8cbb0', stone: true, haussmann: true },
  stone: { wall: ['#cbbd9e', '#b9a98a', '#d6c9ab'], shutters: ['#6b4a32', '#7f9a8a'], roof: ['#9a4a30', '#4f565c'], roofType: 'tile', floors: [2, 3], pitch: 0.5, chimney: '#b9a98a', stone: true },
  fr: { wall: ['#efe7d6', '#e6dcc6', '#f4efe3'], shutters: ['#9aa6ad', '#e8e4dc'], roof: ['#8f4a32', '#55606a'], roofType: 'tile', floors: [2, 3], pitch: 0.45, chimney: '#c9b89a' },
};

// ---------- 壁のタイル (地上階の窓・ドア/お店・上の階) ----------
// 色は不透明なキャンバスに、壁の部分 (家ごとに色を変える所) は別のマスクに描いて、1 枚のテクスチャにまとめる
function facadeTexture(st, variant) {
  const W = T, H = T * 3;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H;
  const g = cv.getContext('2d'), m = mk.getContext('2d');
  m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  const shut = st.shutters[variant % st.shutters.length];
  const rnd = (() => { let a = 12345 + variant * 777; return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  // 壁の地 (白に近い色で描き、あとで家ごとの色をかける)
  const wallBase = (y0) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, y0, W, T);
    m.fillStyle = '#fff'; m.fillRect(0, y0, W, T);
    if (st.stone || st.brick) {
      // 石積み・レンガ
      const bh = st.brick ? 5 : 14, bw = st.brick ? 16 : 30;
      for (let y = y0; y < y0 + T; y += bh) {
        const off = ((y - y0) / bh) % 2 ? bw / 2 : 0;
        for (let x = -bw; x < W; x += bw) {
          const v = 230 + Math.floor(rnd() * 25);
          g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + off + 1, y + 1, bw - 1.5, bh - 1.5);
        }
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y, W, 1);
      }
    } else if (st.wood) {
      for (let x = 0; x < W; x += 8) { const v = 215 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y0, 7, T); }
    } else {
      // しっくい: 少しむらを
      for (let k = 0; k < 220; k++) { const v = 228 + Math.floor(rnd() * 27); g.fillStyle = `rgba(${v},${v},${v},0.6)`; g.fillRect(rnd() * W, y0 + rnd() * T, 3 + rnd() * 8, 2 + rnd() * 6); }
    }
  };
  // 木組み (ノルマンディー・アルザス)
  const timber = (y0) => {
    if (!st.timber) return;
    g.fillStyle = st.timber; m.fillStyle = '#000';
    const bar = (x, y, w, h) => { g.fillRect(x, y0 + y, w, h); m.fillRect(x, y0 + y, w, h); };
    bar(0, 0, W, 7); bar(0, T - 8, W, 8); bar(0, 0, 7, T); bar(W - 7, 0, 7, T);
    g.save(); m.save();
    for (const c of [g, m]) { c.beginPath(); c.rect(0, y0, W, T); c.clip(); c.lineWidth = 6; c.strokeStyle = c === g ? st.timber : '#000'; }
    for (const c of [g, m]) { c.beginPath(); c.moveTo(6, y0 + T - 8); c.lineTo(28, y0 + 8); c.moveTo(W - 6, y0 + T - 8); c.lineTo(W - 28, y0 + 8); c.stroke(); }
    g.restore(); m.restore();
  };
  // 窓 (よろい戸つき)
  const windowAt = (y0, wy, ww, wh, opts = {}) => {
    const x0 = (W - ww) / 2;
    g.fillStyle = '#e9e6de'; g.fillRect(x0 - 4, y0 + wy - 4, ww + 8, wh + 8);        // 窓枠 (石)
    m.fillStyle = '#000'; m.fillRect(x0 - 4, y0 + wy - 4, ww + 8, wh + 8);
    const gl = g.createLinearGradient(0, y0 + wy, 0, y0 + wy + wh);
    gl.addColorStop(0, '#3b4b5c'); gl.addColorStop(0.5, '#5d7286'); gl.addColorStop(1, '#2b3642');
    g.fillStyle = gl; g.fillRect(x0, y0 + wy, ww, wh);                                // ガラス
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0 + 2, y0 + wy + 2, ww * 0.35, wh * 0.5);
    g.fillStyle = '#f4f2ec'; g.fillRect(x0 + ww / 2 - 1.5, y0 + wy, 3, wh);              // 窓の桟
    for (let k = 1; k < 3; k++) g.fillRect(x0, y0 + wy + (wh * k) / 3 - 1, ww, 2);
    if (opts.curtain) { g.fillStyle = 'rgba(240,235,225,0.55)'; g.fillRect(x0 + 2, y0 + wy + 2, ww / 2 - 4, wh - 4); }
    if (st.shutters && !st.haussmann && !opts.noShutters) {
      // よろい戸 (横の羽根)
      for (const sx of [x0 - ww / 2 - 6, x0 + ww + 6]) {
        g.fillStyle = shut; g.fillRect(sx, y0 + wy - 2, ww / 2, wh + 4);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        for (let y = y0 + wy; y < y0 + wy + wh; y += 5) g.fillRect(sx + 2, y, ww / 2 - 4, 1.5);
      }
    }
    if (st.flowers) { g.fillStyle = '#7a4a2a'; g.fillRect(x0 - 2, y0 + wy + wh, ww + 4, 6); for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#e0283c' : '#ff6a7a'; g.beginPath(); g.arc(x0 + 2 + k * (ww / 8), y0 + wy + wh - 1, 3.5, 0, 7); g.fill(); } g.fillStyle = '#3f7a2a'; g.fillRect(x0, y0 + wy + wh + 1, ww, 2); }
    if (opts.rail) { g.fillStyle = '#1d1d1d'; g.fillRect(x0 - 6, y0 + wy + wh * 0.62, ww + 12, 2); for (let x = x0 - 6; x < x0 + ww + 6; x += 4) g.fillRect(x, y0 + wy + wh * 0.62, 1.4, wh * 0.38); m.fillStyle = '#000'; }
  };
  // ---- 上の階 (下から 3 番目のタイル: キャンバスの下) ----
  const yU = T * 2;
  wallBase(yU); timber(yU);
  if (st.haussmann) {
    windowAt(yU, 26, 40, 78, { rail: true, curtain: rnd() < 0.5 });
    // 石の帯 (各階の床の線) と鉄のバルコニー
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, yU + T - 6, W, 3);
    g.fillStyle = '#1b1b1b'; g.fillRect(0, yU + T - 26, W, 3); for (let x = 0; x < W; x += 5) g.fillRect(x, yU + T - 26, 1.5, 20);
    m.fillStyle = '#000'; m.fillRect(0, yU + T - 26, W, 3);
  } else if (st.balcony === 'wood') {
    windowAt(yU, 22, 42, 58, { curtain: true });
    g.fillStyle = '#6b4a2e'; g.fillRect(0, yU + T - 34, W, 6); for (let x = 4; x < W; x += 10) g.fillRect(x, yU + T - 34, 5, 30);
    m.fillStyle = '#000'; m.fillRect(0, yU + T - 34, W, 34);
  } else {
    windowAt(yU, 24, st.timber ? 36 : 40, st.timber ? 54 : 66, { curtain: rnd() < 0.5 });
  }
  // ---- 地上階: 窓 (いちばん上のタイル) ----
  wallBase(0); timber(0);
  if (st.haussmann) {
    // パリ: 1 階はお店 (ショーウインドーと日よけ)
    shop(g, m, 0, ['#8a1c24', '#1f4f3a', '#1d2f5a', '#5a3a24'][variant % 4], variant);
  } else {
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, T - 18, W, 18); // 腰壁
    windowAt(0, 30, 40, 58, { noShutters: false });
  }
  // ---- 地上階: ドア / お店 (まん中のタイル) ----
  const yD = T;
  wallBase(yD); timber(yD);
  if (st.haussmann || variant % 2 === 1) shop(g, m, yD, ['#1f4f3a', '#8a1c24', '#2f2f2f', '#1d2f5a'][(variant + 1) % 4], variant + 3);
  else {
    const dw = 40, dh = 86, x0 = (W - dw) / 2, y0 = yD + T - dh;
    g.fillStyle = '#e9e6de'; g.fillRect(x0 - 5, y0 - 5, dw + 10, dh + 5); m.fillStyle = '#000'; m.fillRect(x0 - 5, y0 - 5, dw + 10, dh + 5);
    g.fillStyle = ['#5a3a24', '#2f4f6a', '#3f5f3a', '#7a2a20'][variant % 4]; g.fillRect(x0, y0, dw, dh);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + 5, y0 + 8, dw / 2 - 8, dh - 20); g.fillRect(x0 + dw / 2 + 3, y0 + 8, dw / 2 - 8, dh - 20);
    g.fillStyle = '#d4af37'; g.fillRect(x0 + dw - 9, y0 + dh / 2, 4, 4);
    g.fillStyle = '#3b4b5c'; g.fillRect(x0 + 4, y0 - 2, dw - 8, 10); // 欄間
  }
  // まとめる (色は RGB、マスクは A)
  const c = g.getImageData(0, 0, W, H).data, a = m.getImageData(0, 0, W, H).data;
  const data = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { data[i * 4] = c[i * 4]; data[i * 4 + 1] = c[i * 4 + 1]; data[i * 4 + 2] = c[i * 4 + 2]; data[i * 4 + 3] = a[i * 4]; }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
// お店の正面 (ショーウインドー・看板・日よけ)
function shop(g, m, y0, awning, v) {
  const W = T;
  g.fillStyle = '#2a2a2a'; g.fillRect(6, y0 + 30, W - 12, T - 30); m.fillStyle = '#000'; m.fillRect(6, y0 + 22, W - 12, T - 22);
  const gl = g.createLinearGradient(0, y0 + 40, 0, y0 + T);
  gl.addColorStop(0, '#6a7f92'); gl.addColorStop(1, '#2d3a46');
  g.fillStyle = gl; g.fillRect(12, y0 + 42, W - 24, T - 46);
  // 店の中の明かりと商品
  for (let k = 0; k < 6; k++) { g.fillStyle = ['#e8c070', '#d9534f', '#f0e0b0', '#7ab07a', '#c8a2d8', '#f4f4f4'][(k + v) % 6]; g.fillRect(16 + k * 16, y0 + 100 - (k % 3) * 8, 10, 14 + (k % 3) * 8); }
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(14, y0 + 44, 30, 40);
  g.fillStyle = '#1b1b1b'; g.fillRect(W / 2 - 2, y0 + 42, 4, T - 46);
  // 看板
  g.fillStyle = awning; g.fillRect(6, y0 + 22, W - 12, 12);
  g.fillStyle = '#f2e6c8'; g.font = 'bold 9px serif'; g.textAlign = 'center';
  g.fillText(['BOULANGERIE', 'CAFÉ', 'PHARMACIE', 'TABAC', 'FLEURS', 'BRASSERIE', 'FROMAGERIE', 'LIBRAIRIE'][v % 8], W / 2, y0 + 31);
  // 日よけ (しま模様)
  for (let x = 6; x < W - 6; x += 12) { g.fillStyle = (x / 12) % 2 ? awning : '#f4efe4'; g.beginPath(); g.moveTo(x, y0 + 34); g.lineTo(x + 12, y0 + 34); g.lineTo(x + 14, y0 + 44); g.lineTo(x - 2, y0 + 44); g.fill(); }
}

// 屋根のテクスチャ (くり返し)
function roofTexture(type) {
  const W = 128, H = 128;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const rnd = (() => { let a = 999; return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  if (type === 'tile') { // 丸瓦 (南仏)
    for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 32) {
      const v = 205 + rnd() * 50; const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, `rgb(${v * 0.75},${v * 0.75},${v * 0.75})`); gr.addColorStop(0.5, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgb(${v * 0.7},${v * 0.7},${v * 0.7})`);
      g.fillStyle = gr; g.fillRect(x, y, 16, 32); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 30, 16, 2);
    }
  } else if (type === 'beaver') { // アルザスのビーバーテイル瓦
    for (let y = 0; y < H; y += 12) for (let x = ((y / 12) % 2) * 8; x < W + 16; x += 16) { const v = 200 + rnd() * 55; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.lineTo(x + 7, y + 8); g.arc(x, y + 8, 7, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 8, y, 1, 12); }
  } else if (type === 'shingle') { // 木の板ぶき
    for (let y = 0; y < H; y += 10) for (let x = ((y / 10) % 2) * 6; x < W; x += 12) { const v = 180 + rnd() * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 11, 9); }
  } else if (type === 'mansard') { // 亜鉛のマンサード屋根と屋根窓
    for (let x = 0; x < W; x += 8) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 1.5, H); }
    for (const x of [16, 80]) {
      g.fillStyle = '#e6dcc4'; g.fillRect(x, 30, 32, 60); g.fillStyle = '#e6dcc4'; g.beginPath(); g.moveTo(x - 2, 30); g.lineTo(x + 16, 14); g.lineTo(x + 34, 30); g.fill();
      g.fillStyle = '#3b4b5c'; g.fillRect(x + 6, 38, 20, 44); g.fillStyle = '#f4f2ec'; g.fillRect(x + 15, 38, 2, 44);
    }
  } else { // スレート (北・西・山)
    for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 6; x < W; x += 12) { const v = 190 + rnd() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 11, 7); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// 壁: インスタンスの大きさ (m) に合わせて、タイルをくり返す
function facadeMaterial(tex, doorEvery, groundShop) {
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFac;\nvarying float vTopN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 fsc = vec3(1.0);
        #ifdef USE_INSTANCING
          fsc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 flp = position * fsc;
        vFac = vec2(((abs(normal.x) > 0.5 ? flp.z : flp.x) + 100.0) / ${BAY.toFixed(2)}, flp.y / ${FLR.toFixed(2)});
        vTopN = abs(normal.y);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFac;\nvarying float vTopN;')
      .replace('#include <map_fragment>', `
        vec2 ff = fract(vFac);
        float fl = floor(vFac.y), bi = floor(vFac.x);
        float tile = fl < 0.5 ? (mod(bi, ${doorEvery.toFixed(1)}) < 0.5 || ${groundShop ? 'true' : 'false'} ? 1.0 : 0.0) : 2.0;
        vec4 tx = texture2D(map, vec2(clamp(ff.x, 0.004, 0.996), (clamp(ff.y, 0.004, 0.996) + tile) / 3.0));
        if (vTopN > 0.5) tx = vec4(0.4, 0.4, 0.4, 1.0);
        diffuseColor.rgb *= tx.rgb;
        float wallMask = tx.a;`)
      .replace('#include <color_fragment>', `
        #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
          diffuseColor.rgb *= mix(vec3(1.0), vColor, wallMask);
        #endif`);
  };
  mat.customProgramCacheKey = () => 'facade' + doorEvery + groundShop;
  return mat;
}
// 屋根: 大きさに合わせて瓦をくり返す
function roofMaterial(tex, rowH) {
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRf;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 rsc = vec3(1.0);
        #ifdef USE_INSTANCING
          rsc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 rlp = position * rsc;
        vRf = vec2(rlp.z / ${(rowH * 2).toFixed(3)}, (rlp.y + abs(rlp.x) * 0.3) / ${rowH.toFixed(3)});`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRf;')
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vRf);');
  };
  mat.customProgramCacheKey = () => 'roof' + rowH;
  return mat;
}

// ---- 形 ----
const boxGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
// 切妻屋根 (棟は z 方向)。幅 1・奥行き 1・高さ 1、少し軒が出る
function gableGeo(withEnds) {
  const p = [], add = (...v) => p.push(...v);
  const e = 0.06; // 軒の出
  if (!withEnds) {
    add(-0.5 - e, -e, -0.5 - e, 0, 1, -0.5 - e, 0, 1, 0.5 + e); add(-0.5 - e, -e, -0.5 - e, 0, 1, 0.5 + e, -0.5 - e, -e, 0.5 + e);
    add(0.5 + e, -e, 0.5 + e, 0, 1, 0.5 + e, 0, 1, -0.5 - e); add(0.5 + e, -e, 0.5 + e, 0, 1, -0.5 - e, 0.5 + e, -e, -0.5 - e);
  } else { // 妻壁 (三角)
    add(-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5);
    add(0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
// マンサード屋根 (パリ): 急な下の面 + ゆるい上の面
function mansardGeo() {
  const p = [], q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const L = -0.5, R = 0.5, i = 0.36, h = 0.75;
  for (const s of [-1, 1]) {
    q([s * R, 0, -0.5], [s * R, 0, 0.5], [s * i, h, 0.5], [s * i, h, -0.5].map((v) => v));
    q([s * i, h, -0.5], [s * i, h, 0.5], [0, 1, 0.5], [0, 1, -0.5]);
  }
  // 端
  for (const z of [-0.5, 0.5]) { p.push(L, 0, z, R, 0, z, i, h, z, L, 0, z, i, h, z, -i, h, z, -i, h, z, i, h, z, 0, 1, z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  // 向きをそろえる (面が外を向くように)
  const pos = g.attributes.position;
  for (let k = 0; k < pos.count; k += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, k), b = new THREE.Vector3().fromBufferAttribute(pos, k + 1), c = new THREE.Vector3().fromBufferAttribute(pos, k + 2);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const ctr = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3).sub(new THREE.Vector3(0, 0.3, 0));
    if (n.dot(ctr) < 0) { pos.setXYZ(k + 1, c.x, c.y, c.z); pos.setXYZ(k + 2, b.x, b.y, b.z); }
  }
  g.computeVertexNormals();
  return g;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color(), UPV = new THREE.Vector3(0, 1, 0);

export class Town {
  constructor(root, styleName, max) {
    const st = this.st = STYLES[styleName] || STYLES.fr;
    this.name = styleName;
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };
    // 2 種類のよろい戸・ドアの色
    this.walls = [0, 1, 2].map((v) => mk(boxGeo, facadeMaterial(facadeTexture(st, v), v === 2 ? 2 : 3, !!st.haussmann || v === 2), Math.ceil(max / 3)));
    const rt = roofTexture(st.roofType);
    this.roofs = mk(st.roofType === 'mansard' ? mansardGeo() : gableGeo(false), roofMaterial(rt, st.roofType === 'tile' ? 0.5 : 0.35), max);
    this.gables = mk(gableGeo(true), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), max);
    this.chimneys = mk(boxGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), max * 2);
    this.lamps = mk(boxGeo, new THREE.MeshLambertMaterial({ color: '#2a2e33' }), 300);
    this.lampHeads = mk(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff4d6' }), 300);
    this.all = [...this.walls, this.roofs, this.gables, this.chimneys, this.lamps, this.lampHeads];
  }
  reset() { for (const m of this.all) m.count = 0; }
  put(m, x, y, z, sx, sy, sz, ry, color) {
    if (m.count >= m.instanceMatrix.count) return -1;
    _q.setFromAxisAngle(UPV, ry); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
    const i = m.count++;
    m.setMatrixAt(i, _m);
    if (color) m.setColorAt(i, _c.set(color));
    return i;
  }
  // 1 軒。x, y, z は道路側の壁のまんなか、hd は道の向き、side は道のどちら側か。bays は正面の窓の数
  house(x, y, z, hd, side, key, h, city) {
    const st = this.st;
    const pick = (arr, k) => arr[Math.floor(h(k) * arr.length) % arr.length];
    const bays = st.haussmann ? 4 + Math.floor(h(1) * 3) : 2 + Math.floor(h(1) * (city ? 3 : 2));
    const W = bays * BAY;
    const floors = st.haussmann ? 6 : Math.max(1, st.floors[city ? 1 : 0] - (h(2) < 0.35 ? 1 : 0));
    const H = floors * FLR + (st.haussmann ? 0.6 : 0);
    const D = st.haussmann ? 14 : 8 + h(3) * 4;
    // 道から離れる向き
    const ax = -Math.cos(hd) * side, az = Math.sin(hd) * side;
    const cx = x + ax * D / 2, cz = z + az * D / 2;
    const wi = Math.floor(h(4) * 3);
    this.put(this.walls[wi], cx, y - 1.2, cz, D, H + 1.2, W, hd, pick(st.wall, 5));
    const roofH = D * st.pitch;
    const roof = pick(st.roof, 6);
    this.put(this.roofs, cx, y + H - 0.05, cz, D, roofH, W, hd, roof);
    if (st.roofType !== 'mansard') this.put(this.gables, cx, y + H - 0.05, cz, D, roofH, W, hd, pick(st.wall, 5));
    // 煙突
    const nch = 1 + (h(7) < 0.5 ? 1 : 0);
    for (let k = 0; k < nch; k++) {
      const along = (k ? -0.3 : 0.3) * W, off = (h(8 + k) - 0.5) * D * 0.3;
      const fx = Math.sin(hd), fz = Math.cos(hd);
      this.put(this.chimneys, cx + fx * along + ax * off, y + H + roofH * 0.5, cz + fz * along + az * off, 0.7, roofH * 0.6 + 1.2, 1.1, hd, st.chimney);
    }
    return W;
  }
  lamp(x, y, z) {
    this.put(this.lamps, x, y, z, 0.12, 4.2, 0.12, 0);
    this.put(this.lampHeads, x, y + 4.3, z, 1, 1.2, 1, 0);
  }
  commit() { for (const m of this.all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  dispose() { for (const m of this.all) { m.geometry !== boxGeo && m.geometry.dispose(); const mats = [].concat(m.material); for (const mt of mats) { if (mt.map) mt.map.dispose(); mt.dispose(); } } }
}
export { BAY };
