// 町並み: 地方ごとの家 (窓・よろい戸・ドア・お店・バルコニー・木組み・石やレンガの壁、屋根瓦・スレート・マンサード屋根、煙突)
// 壁の模様は「1 スパン (幅 BAY m) × 1 階 (高さ FLR m)」のタイルを、シェーダーで建物の大きさに合わせてくり返す
import * as THREE from '../vendor/three.module.min.js';

const BAY = 3.2, FLR = 3.1;
const T = 192; // タイル 1 枚の画素
const BASE = 0.9; // 壁は地面より少し下から立てる (坂でも浮かないように)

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
  jp: { wall: ['#eeeeea', '#d9d6cf', '#c9c3b8', '#e6e1d6', '#b9bcc0'], shutters: ['#8a9098'], roof: ['#7c8086', '#6c7076'], roofType: 'tile', floors: [3, 8], pitch: 0.03, chimney: '#9aa0a6', modern: true },
  fr: { wall: ['#efe7d6', '#e6dcc6', '#f4efe3'], shutters: ['#9aa6ad', '#e8e4dc'], roof: ['#8f4a32', '#55606a'], roofType: 'tile', floors: [2, 3], pitch: 0.45, chimney: '#c9b89a' },
};

// ---------- 壁のタイル ----------
// 5 枚: 0 地上階の窓 / 1 ドアかお店 / 2 上の階 (よろい戸を開けた窓) / 3 上の階 (よろい戸を閉めた窓) / 4 上の階 (窓を開けて花・カーテン)
// 上の階はシェーダーで窓ごとにランダムに選ぶので、同じ窓がずらっと並ばない
// 色は不透明なキャンバスに、壁の部分 (家ごとに色を変える所) は別のマスクに描いて、1 枚のテクスチャにまとめる
const NT = 5;
function facadeTexture(st, variant) {
  const W = T, H = T * NT;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H;
  const g = cv.getContext('2d'), m = mk.getContext('2d');
  m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  const shut = st.shutters[variant % st.shutters.length];
  const rnd = (() => { let a = 12345 + variant * 777; return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  const S = T / 128; // 座標は 128 画素のタイルで書き、拡大する
  g.save(); m.save();
  const tileY = (k) => H - (k + 1) * T; // タイル k を描く位置 (あとで上下を反転する)
  // 壁の地 (白に近い色で描き、あとで家ごとの色をかける)
  const wallBase = (y0) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, y0, W, T);
    m.fillStyle = '#fff'; m.fillRect(0, y0, W, T);
    if (st.stone || st.brick) {
      const bh = (st.brick ? 5 : 14) * S, bw = (st.brick ? 16 : 30) * S;
      for (let y = y0; y < y0 + T; y += bh) {
        const off = Math.round((y - y0) / bh) % 2 ? bw / 2 : 0;
        for (let x = -bw; x < W; x += bw) { const v = 226 + Math.floor(rnd() * 29); g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(x + off + 1, y + 1, bw - 1.5 * S, bh - 1.5 * S); }
        g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, y, W, S);
      }
    } else if (st.wood) {
      for (let x = 0; x < W; x += 8 * S) { const v = 210 + Math.floor(rnd() * 45); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y0, 7 * S, T); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 7 * S, y0, S, T); }
    } else {
      // しっくい: むらとひび
      for (let k = 0; k < 420; k++) { const v = 222 + Math.floor(rnd() * 33); g.fillStyle = `rgba(${v},${v},${v - 3},0.55)`; g.fillRect(rnd() * W, y0 + rnd() * T, (3 + rnd() * 10) * S, (2 + rnd() * 7) * S); }
      g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = S * 0.8;
      for (let k = 0; k < 3; k++) { g.beginPath(); let x = rnd() * W, y = y0 + rnd() * T; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 12 * S; y += rnd() * 8 * S; g.lineTo(x, y); } g.stroke(); }
    }
    // 雨だれ・汚れ (上から下へうすく)
    for (let k = 0; k < 6; k++) { const x = rnd() * W, w = (4 + rnd() * 14) * S; const gr = g.createLinearGradient(0, y0, 0, y0 + T); gr.addColorStop(0, 'rgba(60,55,45,0.0)'); gr.addColorStop(1, `rgba(60,55,45,${0.04 + rnd() * 0.07})`); g.fillStyle = gr; g.fillRect(x, y0, w, T); }
  };
  // 木組み (ノルマンディー・アルザス)
  const timber = (y0) => {
    if (!st.timber) return;
    g.fillStyle = st.timber; m.fillStyle = '#000';
    const bar = (x, y, w, h) => { g.fillRect(x, y0 + y, w, h); m.fillRect(x, y0 + y, w, h); };
    bar(0, 0, W, 7 * S); bar(0, T - 8 * S, W, 8 * S); bar(0, 0, 7 * S, T); bar(W - 7 * S, 0, 7 * S, T);
    for (const c of [g, m]) { c.save(); c.beginPath(); c.rect(0, y0, W, T); c.clip(); c.lineWidth = 6 * S; c.strokeStyle = c === g ? st.timber : '#000'; c.beginPath(); c.moveTo(6 * S, y0 + T - 8 * S); c.lineTo(28 * S, y0 + 8 * S); c.moveTo(W - 6 * S, y0 + T - 8 * S); c.lineTo(W - 28 * S, y0 + 8 * S); c.stroke(); c.restore(); }
    // 木目
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 2; y < 7; y += 2) g.fillRect(0, y0 + y * S, W, 0.6 * S);
  };
  // 窓。kind: 'open' よろい戸を開けた / 'closed' 閉めた / 'airy' 窓を開けて花 / 'shop'
  const windowAt = (y0, wy, ww, wh, kind, opts = {}) => {
    wy *= S; ww *= S; wh *= S;
    const x0 = (W - ww) / 2;
    const stoneFrame = st.timber ? '#efe9dc' : '#ece8de';
    // 石の窓枠とまぐさ (窓の上の石)・窓台
    g.fillStyle = stoneFrame; g.fillRect(x0 - 5 * S, y0 + wy - 6 * S, ww + 10 * S, wh + 10 * S);
    m.fillStyle = '#000'; m.fillRect(x0 - 5 * S, y0 + wy - 6 * S, ww + 10 * S, wh + 10 * S);
    if (!st.timber && !st.wood) { g.fillStyle = '#e2ddd0'; g.fillRect(x0 - 8 * S, y0 + wy - 10 * S, ww + 16 * S, 5 * S); if (st.stone) { g.fillStyle = '#d8d2c2'; g.fillRect(W / 2 - 4 * S, y0 + wy - 11 * S, 8 * S, 7 * S); } }
    g.fillStyle = '#dcd6c8'; g.fillRect(x0 - 7 * S, y0 + wy + wh + 2 * S, ww + 14 * S, 4 * S);           // 窓台
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0 - 7 * S, y0 + wy + wh + 6 * S, ww + 14 * S, 2 * S);   // 窓台の影
    m.fillStyle = '#000'; m.fillRect(x0 - 8 * S, y0 + wy - 11 * S, ww + 16 * S, wh + 19 * S);
    if (kind === 'closed' && st.shutters && !st.haussmann && !st.modern) {
      // 閉めたよろい戸 (2 枚)
      for (const sx of [x0, x0 + ww / 2]) { g.fillStyle = shut; g.fillRect(sx + S, y0 + wy, ww / 2 - 2 * S, wh); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = y0 + wy + 3 * S; y < y0 + wy + wh; y += 5 * S) g.fillRect(sx + 3 * S, y, ww / 2 - 6 * S, 1.6 * S); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(sx + S, y0 + wy, 2 * S, wh); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, y0 + wy, ww, 3 * S);
    } else {
      // 窓の奥 (くぼみの影)
      g.fillStyle = '#2d3640'; g.fillRect(x0, y0 + wy, ww, wh);
      if (kind === 'airy') {
        // 開いた窓: 暗い部屋と、ひらいたガラス戸・カーテン
        const gr = g.createLinearGradient(0, y0 + wy, 0, y0 + wy + wh); gr.addColorStop(0, '#1c1f24'); gr.addColorStop(1, '#3a3530'); g.fillStyle = gr; g.fillRect(x0 + 3 * S, y0 + wy + 3 * S, ww - 6 * S, wh - 3 * S);
        g.fillStyle = 'rgba(245,240,228,0.85)'; g.fillRect(x0 + 3 * S, y0 + wy + 3 * S, ww * 0.22, wh - 6 * S); g.fillRect(x0 + ww * 0.78 - 3 * S, y0 + wy + 3 * S, ww * 0.22, wh - 6 * S);
      } else {
        const gl = g.createLinearGradient(0, y0 + wy, W * 0.6, y0 + wy + wh);
        gl.addColorStop(0, '#6f8aa2'); gl.addColorStop(0.45, '#9fb6c8'); gl.addColorStop(0.5, '#56708a'); gl.addColorStop(1, '#2e3c4a');
        g.fillStyle = gl; g.fillRect(x0 + 3 * S, y0 + wy + 4 * S, ww - 6 * S, wh - 5 * S); // ガラス (空がうつる)
        if (rnd() < 0.6) { g.fillStyle = 'rgba(245,240,228,0.6)'; g.fillRect(x0 + 4 * S, y0 + wy + 5 * S, ww - 8 * S, wh * 0.25); } // カーテン
      }
      // くぼみの影 (上と左)
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x0, y0 + wy, ww, 4 * S); g.fillRect(x0, y0 + wy, 3 * S, wh);
      // 窓の桟
      g.fillStyle = '#f4f2ec'; g.fillRect(x0 + ww / 2 - 1.5 * S, y0 + wy + 3 * S, 3 * S, wh - 3 * S);
      if (kind !== 'airy') for (let k = 1; k < 3; k++) g.fillRect(x0 + 3 * S, y0 + wy + (wh * k) / 3 - S, ww - 6 * S, 2 * S);
      g.fillRect(x0, y0 + wy + 2 * S, ww, 2 * S); g.fillRect(x0, y0 + wy + wh - 2 * S, ww, 2 * S); g.fillRect(x0 + S, y0 + wy, 2 * S, wh); g.fillRect(x0 + ww - 3 * S, y0 + wy, 2 * S, wh);
      if (st.shutters && !st.haussmann && !st.modern && !opts.noShutters) {
        // 開いたよろい戸 (壁にそって左右に)
        for (const sx of [x0 - ww / 2 - 6 * S, x0 + ww + 6 * S]) {
          g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(sx + 2 * S, y0 + wy, ww / 2, wh + 4 * S); // 影
          g.fillStyle = shut; g.fillRect(sx, y0 + wy - 2 * S, ww / 2, wh + 4 * S);
          g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = y0 + wy; y < y0 + wy + wh; y += 6 * S) g.fillRect(sx + 2 * S, y, ww / 2 - 4 * S, 2 * S);
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(sx + (sx < x0 ? ww / 2 - 3 * S : 2 * S), y0 + wy + wh * 0.5, S * 1.5, S * 3); // 留め金
        }
      }
    }
    const flowers = st.flowers || (kind === 'airy' && !st.haussmann && !st.modern);
    if (flowers) {
      g.fillStyle = '#7a4a2a'; g.fillRect(x0 - 2 * S, y0 + wy + wh - 2 * S, ww + 4 * S, 7 * S);
      g.fillStyle = '#3f7a2a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(x0 + rnd() * ww, y0 + wy + wh - 2 * S, 3 * S, 0, 7); g.fill(); }
      for (let k = 0; k < 12; k++) { g.fillStyle = ['#e0283c', '#ff6a7a', '#f0f0f0', '#e85dbb'][k % 4]; g.beginPath(); g.arc(x0 + 2 * S + rnd() * (ww - 4 * S), y0 + wy + wh - 4 * S - rnd() * 4 * S, 2.6 * S, 0, 7); g.fill(); }
    }
    if (opts.rail) { g.fillStyle = '#1d1d1d'; g.fillRect(x0 - 6 * S, y0 + wy + wh * 0.62, ww + 12 * S, 2 * S); for (let x = x0 - 6 * S; x < x0 + ww + 6 * S; x += 4 * S) g.fillRect(x, y0 + wy + wh * 0.62, 1.4 * S, wh * 0.38); for (let x = x0; x < x0 + ww; x += 8 * S) { g.beginPath(); g.arc(x + 4 * S, y0 + wy + wh * 0.8, 3 * S, 0, 7); g.strokeStyle = '#1d1d1d'; g.lineWidth = S; g.stroke(); } }
  };
  if (st.modern) modernFacade(g, m, W, S, tileY, rnd, variant);
  else {
  // ---- 上の階 (3 種類) ----
  ['open', 'closed', 'airy'].forEach((kind, k) => {
    const y0 = tileY(2 + k);
    wallBase(y0); timber(y0);
    if (st.haussmann) {
      windowAt(y0, 24, 42, 80, kind === 'closed' ? 'open' : kind, { rail: true });
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y0 + T - 6 * S, W, 3 * S);
      // 窓の上の飾り (ペディメント)
      g.fillStyle = '#e4dccb'; g.fillRect(W / 2 - 26 * S, y0 + 12 * S, 52 * S, 5 * S); m.fillStyle = '#000'; m.fillRect(W / 2 - 26 * S, y0 + 12 * S, 52 * S, 5 * S);
    } else if (st.balcony === 'wood') {
      windowAt(y0, 20, 42, 60, kind);
      g.fillStyle = '#6b4a2e'; g.fillRect(0, y0 + T - 34 * S, W, 6 * S); for (let x = 4 * S; x < W; x += 10 * S) g.fillRect(x, y0 + T - 34 * S, 5 * S, 30 * S);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y0 + T - 28 * S, W, 2 * S);
      m.fillStyle = '#000'; m.fillRect(0, y0 + T - 34 * S, W, 34 * S);
    } else {
      windowAt(y0, 24, st.timber ? 36 : 40, st.timber ? 54 : 66, kind);
    }
  });
  // ---- 地上階: 窓 ----
  {
    const y0 = tileY(0);
    wallBase(y0); timber(y0);
    if (st.haussmann) shop(g, m, y0, ['#8a1c24', '#1f4f3a', '#1d2f5a', '#5a3a24'][variant % 4], variant, S);
    else {
      g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(0, y0 + T - 18 * S, W, 18 * S); // 腰壁
      windowAt(y0, 30, 40, 58, rnd() < 0.5 ? 'open' : 'closed');
    }
  }
  // ---- 地上階: ドア / お店 ----
  {
    const y0 = tileY(1);
    wallBase(y0); timber(y0);
    if (st.haussmann || variant % 2 === 1 || variant === 2) shop(g, m, y0, ['#1f4f3a', '#8a1c24', '#2f2f2f', '#1d2f5a'][(variant + 1) % 4], variant + 3, S);
    else {
      const dw = 42 * S, dh = 88 * S, x0 = (W - dw) / 2, dy = y0 + T - dh;
      g.fillStyle = '#e4dfd2'; g.fillRect(x0 - 6 * S, dy - 8 * S, dw + 12 * S, dh + 8 * S); m.fillStyle = '#000'; m.fillRect(x0 - 6 * S, dy - 8 * S, dw + 12 * S, dh + 8 * S);
      const dc = ['#5a3a24', '#2f4f6a', '#3f5f3a', '#7a2a20', '#2b2b2b'][variant % 5];
      g.fillStyle = dc; g.fillRect(x0, dy, dw, dh);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 5 * S, dy + 8 * S, dw / 2 - 8 * S, dh * 0.4); g.fillRect(x0 + dw / 2 + 3 * S, dy + 8 * S, dw / 2 - 8 * S, dh * 0.4);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0 + 5 * S, dy + dh * 0.55, dw / 2 - 8 * S, dh * 0.35); g.fillRect(x0 + dw / 2 + 3 * S, dy + dh * 0.55, dw / 2 - 8 * S, dh * 0.35);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x0, dy, 3 * S, dh); g.fillRect(x0, dy, dw, 3 * S); // くぼみの影
      g.fillStyle = '#d4af37'; g.fillRect(x0 + dw - 9 * S, dy + dh / 2, 4 * S, 4 * S);
      g.fillStyle = '#3b4b5c'; g.fillRect(x0 + 4 * S, dy - 6 * S, dw - 8 * S, 6 * S); // 欄間
      g.fillStyle = '#cfc9bb'; g.fillRect(x0 - 8 * S, y0 + T - 4 * S, dw + 16 * S, 4 * S); // 段
      // 番地の札
      g.fillStyle = '#1d4fa3'; g.fillRect(x0 + dw + 9 * S, dy + 10 * S, 10 * S, 7 * S); g.fillStyle = '#fff'; g.fillRect(x0 + dw + 12 * S, dy + 12 * S, 4 * S, 3 * S);
    }
  }
  }
  g.restore(); m.restore();
  // まとめる (色は RGB、マスクは A)。上下を反転して、v=0 が地面になるように
  const c = g.getImageData(0, 0, W, H).data, a = m.getImageData(0, 0, W, H).data;
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const sy = H - 1 - y;
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = (sy * W + x) * 4; data[i] = c[j]; data[i + 1] = c[j + 1]; data[i + 2] = c[j + 2]; data[i + 3] = a[j]; }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
// 日本の街の建物 (タイル張りの壁・アルミサッシの窓・マンションのベランダ・オフィスの横長の窓・日本語の看板)
// variant 0: マンション / 1: オフィスビル / 2: 小さな雑居ビル
const JP_SHOPS = [['コンビニ', '#1f8a4c'], ['カフェ', '#6b4a2e'], ['ドラッグストア', '#1d5fb4'], ['ラーメン', '#c8202a'], ['不動産', '#2a6f9a'], ['銀行', '#1a3f7a'], ['書店', '#3c6e3c'], ['寿司', '#222222'], ['歯科', '#2b8fb8'], ['美容室', '#b0447a'], ['居酒屋', '#8a1c1c'], ['パン', '#c9822a']];
function modernFacade(g, m, W, S, tileY, rnd, variant) {
  const wall = (y0) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, y0, W, T); m.fillStyle = '#fff'; m.fillRect(0, y0, W, T);
    // タイルの目地
    g.fillStyle = 'rgba(0,0,0,0.07)';
    for (let y = y0; y < y0 + T; y += 6 * S) g.fillRect(0, y, W, 0.8 * S);
    for (let y = y0, r = 0; y < y0 + T; y += 6 * S, r++) for (let x = (r % 2) * 9 * S; x < W; x += 18 * S) g.fillRect(x, y, 0.8 * S, 6 * S);
    for (let k = 0; k < 60; k++) { const v = 235 + Math.floor(rnd() * 20); g.fillStyle = `rgba(${v},${v},${v},0.4)`; g.fillRect(rnd() * W, y0 + rnd() * T, 8 * S, 5 * S); }
  };
  const fixed = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); m.fillStyle = '#000'; m.fillRect(x, y, w, h); };
  const glass = (x, y, w, h, dark) => {
    const gl = g.createLinearGradient(x, y, x + w * 0.7, y + h);
    gl.addColorStop(0, dark ? '#3e5266' : '#8fa9bf'); gl.addColorStop(0.45, dark ? '#5d7890' : '#b9cddc'); gl.addColorStop(0.5, dark ? '#2c3a48' : '#62809a'); gl.addColorStop(1, dark ? '#1f2a35' : '#3a4d5e');
    g.fillStyle = gl; g.fillRect(x, y, w, h); m.fillStyle = '#000'; m.fillRect(x, y, w, h);
  };
  const sash = (x, y, w, h, n) => { g.fillStyle = '#b9bec4'; g.fillRect(x, y, w, 2 * S); g.fillRect(x, y + h - 2 * S, w, 2 * S); for (let k = 0; k <= n; k++) g.fillRect(x + (w - 2 * S) * k / n, y, 2 * S, h); };
  for (let k = 0; k < 3; k++) {
    const y0 = tileY(2 + k);
    wall(y0);
    if (variant === 0) {
      // マンション: 掃き出し窓 + ベランダの手すり壁 (洗濯物・エアコンの室外機・植木)
      glass(18 * S, y0 + 18 * S, W - 36 * S, 92 * S, false);
      if (k !== 1) { fixed(20 * S, y0 + 20 * S, (W - 40 * S) * (0.3 + rnd() * 0.3), 50 * S, ['#efe8d8', '#dfe8ef', '#f2e4e4'][k % 3]); } // カーテン
      sash(18 * S, y0 + 18 * S, W - 36 * S, 92 * S, 2);
      fixed(0, y0 + 96 * S, W, 4 * S, '#9aa0a6');                   // ベランダの床
      fixed(0, y0 + 100 * S, W, T - 100 * S, '#e9ebed');             // 手すり壁
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y0 + 100 * S, W, 3 * S);
      for (let x = 0; x < W; x += 32 * S) g.fillRect(x, y0 + 100 * S, 1 * S, T - 100 * S);
      if (k === 0) { for (let j = 0; j < 4; j++) fixed(30 * S + j * 18 * S, y0 + 74 * S, 12 * S, 22 * S, ['#ffffff', '#7fb2e0', '#f2c14e', '#e88a9a'][j]); fixed(26 * S, y0 + 72 * S, 80 * S, 2 * S, '#666'); } // 洗濯物
      if (k === 2) { fixed(W - 46 * S, y0 + 78 * S, 30 * S, 20 * S, '#dcdcd6'); g.fillStyle = '#777'; g.beginPath(); g.arc(W - 31 * S, y0 + 88 * S, 7 * S, 0, 7); g.fill(); } // 室外機
    } else if (variant === 1) {
      // オフィスビル: 横長の窓 (帯のように連なる)
      fixed(0, y0, W, 26 * S, '#d6d9dc');
      glass(0, y0 + 26 * S, W, 128 * S, true);
      g.fillStyle = '#9ea4aa'; for (let x = 0; x < W; x += W / 2) g.fillRect(x, y0 + 26 * S, 3 * S, 128 * S);
      if (rnd() < 0.7) { g.fillStyle = 'rgba(255,250,230,0.18)'; g.fillRect(4 * S, y0 + 30 * S, W - 8 * S, 12 * S); } // 天井の明かり
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(10 * S, y0 + 30 * S, 20 * S, 120 * S);
    } else {
      // 雑居ビル: 小さな窓が 2 つ + 縦の袖看板
      for (const x of [16 * S, W / 2 + 6 * S]) { glass(x, y0 + 40 * S, W / 2 - 22 * S, 80 * S, k === 1); sash(x, y0 + 40 * S, W / 2 - 22 * S, 80 * S, 2); }
      if (k === 0) { const [txt, col] = JP_SHOPS[(variant * 5 + 3) % JP_SHOPS.length]; fixed(W - 22 * S, y0 + 10 * S, 18 * S, T - 20 * S, col); g.fillStyle = '#fff'; g.font = `bold ${13 * S}px "Noto Sans JP","Hiragino Kaku Gothic ProN",sans-serif`; g.textAlign = 'center'; [...txt].slice(0, 5).forEach((ch, i) => g.fillText(ch, W - 13 * S, y0 + (32 + i * 30) * S)); }
    }
  }
  // 1 階: 0 = ガラスの入口・ショーウインドー / 1 = お店 (看板つき)
  for (let k = 0; k < 2; k++) {
    const y0 = tileY(k);
    wall(y0);
    const [txt, col] = JP_SHOPS[(variant * 4 + k * 7 + Math.floor(rnd() * 3)) % JP_SHOPS.length];
    fixed(0, y0, W, 34 * S, col);                                       // 看板の帯
    g.fillStyle = '#ffffff'; g.font = `bold ${20 * S}px "Noto Sans JP","Hiragino Kaku Gothic ProN",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, W / 2, y0 + 18 * S, W - 12 * S);
    g.textBaseline = 'alphabetic';
    glass(8 * S, y0 + 42 * S, W - 16 * S, T - 46 * S, false);
    g.fillStyle = 'rgba(255,240,200,0.35)'; g.fillRect(8 * S, y0 + 42 * S, W - 16 * S, 18 * S); // 店の中の明かり
    if (k === 1) for (let r = 0; r < 2; r++) for (let j = 0; j < 8; j++) { g.fillStyle = ['#e8c070', '#d9534f', '#f0e0b0', '#7ab07a', '#4a7ac8', '#f4f4f4'][(j + r) % 6]; g.fillRect((14 + j * 20) * S, y0 + (96 + r * 34) * S, 14 * S, 20 * S); }
    sash(8 * S, y0 + 42 * S, W - 16 * S, T - 46 * S, k === 0 ? 2 : 3);
    fixed(0, y0 + T - 4 * S, W, 4 * S, '#8f949a');
  }
}

// お店の正面 (ショーウインドー・看板)。日よけは 3D で別に置く
function shop(g, m, y0, sign, v, S) {
  const W = T;
  g.fillStyle = '#2a2a2a'; g.fillRect(6 * S, y0 + 22 * S, W - 12 * S, T - 22 * S); m.fillStyle = '#000'; m.fillRect(6 * S, y0 + 14 * S, W - 12 * S, T - 14 * S);
  const gl = g.createLinearGradient(0, y0 + 38 * S, W * 0.5, y0 + T);
  gl.addColorStop(0, '#7f96aa'); gl.addColorStop(0.5, '#4b5f72'); gl.addColorStop(1, '#2d3a46');
  g.fillStyle = gl; g.fillRect(12 * S, y0 + 38 * S, W - 24 * S, T - 42 * S);
  // 店の中の明かりと商品・棚
  g.fillStyle = 'rgba(255,230,170,0.35)'; g.fillRect(12 * S, y0 + 38 * S, W - 24 * S, 14 * S);
  for (let r = 0; r < 2; r++) { g.fillStyle = '#5a4a3a'; g.fillRect(14 * S, y0 + (78 + r * 24) * S, W - 28 * S, 2 * S); for (let k = 0; k < 8; k++) { g.fillStyle = ['#e8c070', '#d9534f', '#f0e0b0', '#7ab07a', '#c8a2d8', '#f4f4f4', '#b0702a', '#3a6aa0'][(k + v + r * 3) % 8]; g.fillRect((16 + k * 12) * S, y0 + (66 + r * 24) * S, 8 * S, 12 * S); } }
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(14 * S, y0 + 40 * S); g.lineTo(44 * S, y0 + 40 * S); g.lineTo(24 * S, y0 + T - 6 * S); g.lineTo(14 * S, y0 + T - 6 * S); g.fill();
  g.fillStyle = '#1b1b1b'; g.fillRect(W / 2 - 2 * S, y0 + 38 * S, 4 * S, T - 42 * S);
  // 看板 (金文字)
  g.fillStyle = sign; g.fillRect(6 * S, y0 + 14 * S, W - 12 * S, 16 * S);
  g.fillStyle = '#e8d08a'; g.font = `bold ${10 * S}px serif`; g.textAlign = 'center';
  g.fillText(['BOULANGERIE', 'CAFÉ', 'PHARMACIE', 'TABAC', 'FLEURS', 'BRASSERIE', 'FROMAGERIE', 'LIBRAIRIE', 'PÂTISSERIE', 'BOUCHERIE'][v % 10], W / 2, y0 + 26 * S);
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

// 壁: インスタンスの大きさ (m) に合わせて、タイルをくり返す。上の階は窓ごとに 3 種類から選ぶ
function facadeMaterial(tex, doorEvery, groundShop) {
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFac;\nvarying float vTopN;\nvarying float vSeed;\nvarying float vHgt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 fsc = vec3(1.0);
        vSeed = 0.0;
        #ifdef USE_INSTANCING
          fsc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vSeed = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.713);
        #endif
        vec3 flp = position * fsc;
        vHgt = flp.y - ${BASE.toFixed(2)};
        vFac = vec2(((abs(normal.x) > 0.5 ? flp.z : flp.x) + 100.0) / ${BAY.toFixed(2)}, vHgt / ${FLR.toFixed(2)});
        vTopN = abs(normal.y);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFac;\nvarying float vTopN;\nvarying float vSeed;\nvarying float vHgt;')
      .replace('#include <map_fragment>', `
        vec2 ff = fract(vFac);
        float fl = floor(vFac.y), bi = floor(vFac.x);
        float rnd = fract(sin(dot(vec3(bi, fl, vSeed * 91.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float tile = fl < 0.5 ? (mod(bi, ${doorEvery.toFixed(1)}) < 0.5 || ${groundShop ? 'true' : 'false'} ? 1.0 : 0.0) : (rnd < 0.55 ? 2.0 : rnd < 0.8 ? 3.0 : 4.0);
        // くり返しの境目でも正しい細かさの絵を使う (継ぎ目のちらつき防止)
        vec2 gx = dFdx(vec2(vFac.x, vFac.y / ${NT.toFixed(1)})), gy = dFdy(vec2(vFac.x, vFac.y / ${NT.toFixed(1)}));
        vec4 tx = textureGrad(map, vec2(clamp(ff.x, 0.004, 0.996), (clamp(ff.y, 0.004, 0.996) + tile) / ${NT.toFixed(1)}), gx, gy);
        if (vHgt < 0.0) tx = vec4(0.62, 0.6, 0.56, 1.0);                       // 土台の石
        if (vTopN > 0.5) tx = vec4(0.35, 0.35, 0.35, 1.0);                     // 屋上 (屋根の下)
        tx.rgb *= mix(0.72, 1.0, smoothstep(0.0, 1.4, vHgt + 0.3));            // 足もとは少し暗く (土ぼこり・影)
        diffuseColor.rgb *= tx.rgb;
        float wallMask = tx.a;`)
      .replace('#include <color_fragment>', `
        #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
          diffuseColor.rgb *= mix(vec3(1.0), vColor, wallMask);
        #endif`);
  };
  mat.customProgramCacheKey = () => 'facade2' + doorEvery + groundShop;
  return mat;
}
// 大きさに合わせてテクスチャをくり返す汎用の素材 (手すりなど)
function scaledMaterial(tex, su, sv, opts = {}) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, ...opts });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSu;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ssc = vec3(1.0);
        #ifdef USE_INSTANCING
          ssc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 slp = position * ssc;
        vSu = vec2(slp.z / ${su.toFixed(3)}, slp.y / ${sv.toFixed(3)});`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSu;')
      .replace('#include <map_fragment>', 'vec4 stx = texture2D(map, vSu); diffuseColor *= stx;');
  };
  mat.customProgramCacheKey = () => 'scaled' + su + sv;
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

// 鉄の手すり (パリのバルコニー)
function railTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = '#1c1c1c'; g.fillStyle = '#1c1c1c'; g.lineWidth = 3;
  g.fillRect(0, 2, 64, 5); g.fillRect(0, 58, 64, 4);
  for (let x = 4; x < 64; x += 10) g.fillRect(x, 6, 2, 54);
  g.lineWidth = 2;
  for (let x = 0; x < 64; x += 20) { g.beginPath(); g.arc(x + 10, 24, 7, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(x + 10, 44, 6, Math.PI, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// 屋根窓 (前が +x)。白い壁・暗い窓・スレートの小さな屋根
function dormerGeo() {
  const parts = [];
  const add = (geo, color, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = geo.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); parts.push([g, color]); };
  add(new THREE.BoxGeometry(1.2, 1.5, 1.3), '#ece4d2', 0, 0.75, 0);
  add(new THREE.BoxGeometry(0.06, 1.0, 0.7), '#2f3b47', 0.62, 0.75, 0);
  add(new THREE.BoxGeometry(0.07, 1.0, 0.06), '#f4f2ec', 0.64, 0.75, 0);
  add(new THREE.BoxGeometry(0.07, 0.08, 0.86), '#e2dccd', 0.64, 1.3, 0);
  add(new THREE.BoxGeometry(1.4, 0.08, 1.0), '#58626c', 0, 1.75, 0.38, 0.75, 0, 0);
  add(new THREE.BoxGeometry(1.4, 0.08, 1.0), '#58626c', 0, 1.75, -0.38, -0.75, 0, 0);
  let n = 0; for (const [g] of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); _c.set(c); for (let i = 0; i < g.attributes.position.count; i++) col.set([_c.r, _c.g, _c.b], (o + i) * 3); o += g.attributes.position.count; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
// お店の日よけ (前が +x): しま模様、壁から斜めに下がる
function awningGeo() {
  const parts = [];
  const N = 8;
  for (let k = 0; k < N; k++) {
    const g = new THREE.BoxGeometry(1.0, 0.04, 1 / N).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0.5, -0.22, -0.5 + (k + 0.5) / N), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.42)), new THREE.Vector3(1, 1, 1)));
    parts.push([g, k % 2 ? '#ffffff' : '#c8c8c8']);
    const v = new THREE.BoxGeometry(0.03, 0.25, 1 / N).toNonIndexed();
    v.translate(0.92, -0.55, -0.5 + (k + 0.5) / N);
    parts.push([v, k % 2 ? '#ffffff' : '#c8c8c8']);
  }
  let n = 0; for (const [g] of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); _c.set(c); for (let i = 0; i < g.attributes.position.count; i++) col.set([_c.r, _c.g, _c.b], (o + i) * 3); o += g.attributes.position.count; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const railGeo = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateY(Math.PI / 2); g.translate(0, 0.5, 0); return g; })();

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
    this.trims = mk(boxGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), max * 4);        // 軒の飾り・各階の帯・土台
    this.slabs = mk(boxGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), st.haussmann ? max * 2 : 4); // バルコニーの床
    this.rails = mk(railGeo, scaledMaterial(railTexture(), 0.55, 1.0, { transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }), st.haussmann ? max * 2 : 4);
    this.dormers = mk(dormerGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), st.roofType === 'slate' || st.roofType === 'mansard' ? max * 5 : 4);
    this.awnings = mk(awningGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), max * 3);
    this.lamps = mk(boxGeo, new THREE.MeshLambertMaterial({ color: '#2a2e33' }), 300);
    this.lampHeads = mk(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff4d6' }), 300);
    this.all = [...this.walls, this.roofs, this.gables, this.chimneys, this.trims, this.slabs, this.rails, this.dormers, this.awnings, this.lamps, this.lampHeads];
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
  // 家の正面の幅 (並べる前に知るため)
  width(h, city) { const st = this.st; const bays = st.haussmann ? 4 + Math.floor(h(1) * 3) : 2 + Math.floor(h(1) * (city ? 3 : 2)); return bays * BAY; }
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
    const wall = pick(st.wall, 5);
    const wallDark = _c.set(wall).multiplyScalar(0.88).getHexString();
    this.put(this.walls[wi], cx, y - BASE, cz, D, H + BASE, W, hd, wall);
    const fx = Math.sin(hd), fz = Math.cos(hd);
    // 道路側の壁の位置 (少し外へ出すと飾りになる)
    const at = (out, along) => [x - ax * out + fx * along, z - az * out + fz * along];
    // 土台の石の帯と、軒の下の飾り (コーニス)
    { const [px, pz] = at(0.0, 0); this.put(this.trims, cx, y - BASE, cz, D + 0.14, BASE + 0.45, W + 0.06, hd, '#bdb6a6'); void px; void pz; }
    if (!st.wood) this.put(this.trims, cx, y + H - 0.32, cz, D + 0.5, 0.36, W + 0.12, hd, '#' + wallDark);
    if (st.haussmann) {
      // オスマン様式: 各階の石の帯、2 階と 5 階の通しのバルコニー
      for (let f = 1; f < floors; f++) this.put(this.trims, cx, y + f * FLR - 0.12, cz, D + 0.18, 0.16, W + 0.04, hd, '#' + wallDark);
      for (const f of [2, 5]) {
        const [bx, bz] = at(0.35, 0);
        this.put(this.slabs, bx + ax * D / 2, y + f * FLR - 0.15, bz + az * D / 2, D + 0.8, 0.16, W, hd, '#d8cfbb');
        const [rx, rz] = at(0.72, 0);
        this.put(this.rails, rx, y + f * FLR, rz, 1, 1.0, W, hd, '#ffffff');
      }
    }
    const roofH = D * st.pitch;
    const roof = pick(st.roof, 6);
    this.put(this.roofs, cx, y + H - 0.05, cz, D, roofH, W, hd, roof);
    if (st.roofType !== 'mansard') this.put(this.gables, cx, y + H - 0.05, cz, D, roofH, W, hd, wall);
    // 屋根窓 (スレート・マンサードの屋根の、道に面した側)
    if ((st.roofType === 'mansard' || st.roofType === 'slate') && (st.haussmann || h(11) < 0.55)) {
      const n = st.haussmann ? bays : Math.max(1, bays - 1);
      const mans = st.roofType === 'mansard';
      const inset = mans ? D * 0.06 : (D / 2) * 0.3, hy = mans ? roofH * 0.22 : roofH * 0.3;
      for (let k = 0; k < n; k++) {
        const along = -W / 2 + (W / n) * (k + 0.5);
        const [dx, dz] = at(-inset + 0.35, along);
        this.put(this.dormers, dx, y + H + hy - 0.55, dz, 1, 1, 1, hd + (side > 0 ? 0 : Math.PI), null);
      }
    }
    // お店の日よけ (町の 1 階のお店の上)
    if (city && !st.modern) {
      const shopAll = !!st.haussmann || wi === 2, shopDoor = wi === 1;
      if (shopAll || shopDoor) {
        const doorEvery = wi === 2 ? 2 : 3;
        for (let k = 0; k < bays; k++) {
          const zc = -W / 2 + BAY * (k + 0.5);
          const bi = Math.floor((zc + 100) / BAY);
          if (!shopAll && bi % doorEvery !== 0) continue;
          if (h(30 + k) < 0.25) continue;
          const [ox, oz] = at(0.02, zc);
          this.put(this.awnings, ox, y + 3.05, oz, 1.3, 1, BAY * 0.86, hd + (side > 0 ? 0 : Math.PI), ['#8a1c24', '#1f4f3a', '#1d2f5a', '#c8a020', '#5a3a24', '#b8562a'][Math.floor(h(40 + k) * 6)]);
        }
      }
    }
    // 煙突 (上に素焼きの煙突ポット)
    const nch = st.modern ? 0 : 1 + (h(7) < 0.5 ? 1 : 0) + (st.haussmann ? 2 : 0);
    for (let k = 0; k < nch; k++) {
      const along = ((k / Math.max(1, nch - 1)) - 0.5) * W * 0.7, off = (h(8 + k) - 0.5) * D * 0.3;
      const chx = cx + fx * along + ax * off, chz = cz + fz * along + az * off;
      this.put(this.chimneys, chx, y + H + roofH * 0.5, chz, st.haussmann ? 2.2 : 0.7, roofH * 0.6 + 1.2, 1.1, hd, st.chimney);
      if (st.haussmann || h(12 + k) < 0.5) this.put(this.trims, chx, y + H + roofH * 1.1 + 1.2, chz, 0.25, 0.45, 0.25, hd, '#b8653a');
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
