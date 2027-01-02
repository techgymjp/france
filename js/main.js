// フランス自転車大冒険: 画面・操作・セーブ・ゲームの流れ
import * as THREE from '../vendor/three.module.min.js';
import { STAGES, MAIN_STAGES } from './stages.js';
import { t, getLang, setLang, langDir, LANGS, LANG_NAMES, catName, kindName, regionName, fromName, toName, climbName, lmName, descText, rankStr, stageLabel } from './i18n.js';
import { Course, SCALE } from './course.js';
import { Race, V_CRUISE, FINISH_PTS } from './race.js';
import { World } from './world.js';
import { setFakeShadow } from './people.js';
import { Sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const store = {
  get(k, d) { try { const v = localStorage.getItem('pafr.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pafr.' + k, JSON.stringify(v)); } catch (e) { /* 保存できなくても遊べる */ } },
  del(k) { try { localStorage.removeItem('pafr.' + k); } catch (e) { /* なし */ } },
};
const kmh = (v) => v * 3.6;
const fmtTime = (t0) => { const t = Math.max(0, t0 || 0); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; const ss = `${s < 10 ? '0' : ''}${s.toFixed(1)}`; return h ? `${h}:${m < 10 ? '0' : ''}${m}:${ss}` : `${m}:${ss}`; };
const realKm = (d) => d / SCALE / 1000;

// ---------- 描画の準備 ----------
const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio, isTouch ? 1.25 : 1.5); // 高解像度の画面でも重くなりすぎないように
renderer.setPixelRatio(pixelRatio);
// 色の再現 (映画のようなトーンマッピング) と、パソコンでは太陽の影
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
if (!isTouch) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
renderer.setSize(innerWidth, innerHeight);
$('app').appendChild(renderer.domElement);
setFakeShadow(isTouch);
const world = new World(renderer, isTouch);
const camera = world.camera;
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
const sfx = new Sfx();
sfx.setMute(store.get('mute', false));
$('muteBtn').textContent = sfx.muted ? '🔇' : '🔊';

// ---------- ゲームの状態 ----------
const game = { state: 'title', stage: 0, course: null, race: null, countdown: 0, lastPassed: 0, saveT: 0, shake: 0, msgT: 0, placeShown: new Set() };
let UNLOCK = false;
// web-only:start
// 確認用 (Web 版だけ。アプリ用のビルドでは取り除く): ?debug で開発者ツールから触れる、?unlock で全ステージを選べる (記録は変えない)
if (location.search.includes('debug')) { window.game = game; window.world = world; window.renderer = renderer; window.THREE = THREE; }
UNLOCK = /[?&](unlock|debug)\b/.test(location.search);
// web-only:end
// 記録: 各ステージの星・順位・タイム・抜いた人数、累計の山岳・ポイント
const progress = store.get('progress', { cleared: 0, stages: {} });

function loadStage(i) {
  game.stage = i;
  const st = STAGES[i];
  game.course = new Course(st);
  game.race = new Race(game.course);
  world.build(game.course, game.race);
  game.lastPassed = 0;
  game.placeShown = new Set();
  game.lastClimb = null;
  game.flammeShown = false;
}

// ---------- 入力 ----------
const keys = new Set();
const touch = { left: false, right: false, brake: false, dash: false };
addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.code);
  sfx.resume();
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyM') toggleMute();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const steerInput = () => (keys.has('ArrowLeft') || keys.has('KeyA') || touch.left ? -1 : 0) + (keys.has('ArrowRight') || keys.has('KeyD') || touch.right ? 1 : 0);
const brakeInput = () => keys.has('ArrowDown') || keys.has('KeyS') || touch.brake;
const dashInput = () => keys.has('ArrowUp') || keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space') || touch.dash;
for (const [id, k] of [['tLeft', 'left'], ['tRight', 'right'], ['tBrake', 'brake'], ['tDash', 'dash']]) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); touch[k] = true; el.classList.add('on'); sfx.resume(); };
  const off = (e) => { e.preventDefault(); touch[k] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
}

// ---------- 画面の切り替え ----------
const PANELS = ['title', 'select', 'intro', 'howto', 'pause', 'result'];
function show(id) { for (const p of PANELS) $(p).classList.toggle('hidden', p !== id); $('hud').classList.toggle('hidden', !!id && id !== 'pause'); }
function hideAll() { for (const p of PANELS) $(p).classList.add('hidden'); $('hud').classList.remove('hidden'); }

function toTitle() {
  game.state = 'title';
  sfx.resumeAll();
  sfx.playBgm('campagne'); sfx.setBgmVolume(0.3);
  show('title');
  const sv = store.get('save', null);
  $('contBtn').classList.toggle('hidden', !sv);
  $('contInfo').textContent = sv ? t('contInfo', { stage: stageLabel(STAGES[sv.stage]), from: fromName(STAGES[sv.stage]), to: toName(STAGES[sv.stage]), km: realKm(sv.race.P.d).toFixed(1) }) : '';
  const n = Object.keys(progress.stages).filter((k) => k < MAIN_STAGES).length;
  let wins = 0, passes = 0; for (const k in progress.stages) { if (k >= MAIN_STAGES) continue; if (progress.stages[k].rank === 1) wins++; passes += progress.stages[k].passes; }
  $('tour').innerHTML = n ? t('tourSummary', { n, wins, passes }) : '';
  $('hud').classList.add('hidden');
}
function openSelect() {
  show('select');
  $('hud').classList.add('hidden');
  const g = $('stageGrid');
  g.innerHTML = '';
  STAGES.forEach((st, i) => {
    if (i === MAIN_STAGES) { const h = document.createElement('div'); h.className = 'spHead'; h.textContent = t('spHead'); g.appendChild(h); }
    const rec = progress.stages[i];
    const b = document.createElement('button');
    const open = UNLOCK ? 20 : progress.cleared;
    const locked = !st.special && i > open;
    b.className = 'stage' + (i === progress.cleared ? ' cur' : '') + (st.special ? ' sp' : '');
    b.disabled = locked;
    const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : locked ? '🔒' : '';
    b.innerHTML = `<b>${stageLabel(st)}</b> ${regionName(st)}<br><span class="ty ${st.kind}">${kindName(st)}</span><br>${fromName(st)} → ${toName(st)}<br>${st.km}km <span class="st">${stars}</span>${rec ? ` ${rankStr(rec.rank)}` : ''}`;
    b.onclick = () => openIntro(i);
    g.appendChild(b);
  });
}
function openIntro(i) {
  show('intro');
  $('hud').classList.add('hidden');
  const st = STAGES[i];
  const c = new Course(st);
  $('introHead').innerHTML = `<div class="no">${stageLabel(st)}　${regionName(st)}　${kindName(st)}</div><div class="route">${fromName(st)} → ${toName(st)}</div><div class="meta">${t('realDist', { km: st.km, g: (c.L / 1000).toFixed(2) })}</div>`;
  drawProfile($('introProfile'), c, null, true);
  $('introClimbs').innerHTML = c.climbs.map((k) => `<span>${t('climbInfo', { cat: catName(k.cat), name: climbName(k.name), at: realKm(k.top).toFixed(1), len: realKm(k.len).toFixed(1), avg: k.avg.toFixed(1) })}</span>`).join('') + (c.sprint ? `<span>${t('sprintAt', { at: realKm(c.sprint).toFixed(0) })}</span>` : '');
  $('introDesc').textContent = descText(st);
  $('goBtn').onclick = () => startStage(i, null);
}

function startStage(i, saveData) {
  sfx.resumeAll();
  $('loading').classList.remove('hidden');
  $('loadMsg').textContent = t('building', { stage: stageLabel(STAGES[i]) });
  setTimeout(() => {
    loadStage(i);
    if (saveData) game.race.load(saveData);
    else store.set('save', { stage: i, race: game.race.save() });
    hideAll();
    $('loading').classList.add('hidden');
    game.state = 'countdown';
    game.countdown = 3.2;
    // スタートのすぐ近くに名所があれば、カウントダウンの前に名所を映す (少し長めに)
    game.introLm = null;
    if (game.race.P.d < 60) {
      const lm = (world.landmarks || []).filter((l) => l.tour && l.d < 450).sort((a, b) => b.size - a.size)[0];
      if (lm) { game.introLm = lm; game.countdown = 6.2; game.introT = 0; }
    }
    const ty = STAGES[i].type;
    sfx.playBgm(ty === 'mountain' ? 'montagne' : ty === 'itt' || ty === 'ttt' ? 'chrono' : 'campagne'); sfx.setBgmVolume(0.3);
    game.lastPassed = game.race.passedCount();
    game.saveT = 0;
    game.redoUsed = 0; game.redoAt = 0; snaps.length = 0; game.snapT = 0;
    if (game.introLm) setTimeout(() => { if (game.state === 'countdown' && game.introLm) flash(lmName(game.introLm.kind) || '', 2.6, 'place'); }, 2700);
    flash(saveData ? t('resumeFlash', { stage: stageLabel(STAGES[i]) }) : t('startFlash', { stage: stageLabel(STAGES[i]), from: fromName(STAGES[i]), to: toName(STAGES[i]) }), 2.6, 'place');
    sfx.resume();
  }, 30);
}

function saveNow() {
  if (!game.race || game.race.P.finished) return;
  store.set('save', { stage: game.stage, race: game.race.save() });
}
function togglePause() {
  if (game.state === 'play' || game.state === 'countdown') {
    game.prevState = game.state;
    game.state = 'pause';
    saveNow();
    sfx.pauseAll(); // 音をすべて止める
    show('pause');
    $('hud').classList.remove('hidden');
  } else if (game.state === 'pause') {
    hideAll();
    sfx.resumeAll();
    game.state = 'countdown'; game.countdown = 1.6;
  }
}
function toggleMute() { sfx.setMute(!sfx.muted); store.set('mute', sfx.muted); $('muteBtn').textContent = sfx.muted ? '🔇' : '🔊'; }
// 裏に回ったら一時停止して音を止める (広告の表示中は広告側が音を止めている)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (game.state === 'play' || game.state === 'countdown') togglePause();
    else if (game.state === 'redo') closeRedo();
    window.AdsAudio.suspend();
  } else if (!Ads.showing && !sfx.paused) window.AdsAudio.resume();
});
addEventListener('pagehide', saveNow);

$('pauseBtn').onclick = (e) => { e.stopPropagation(); togglePause(); };
$('pauseBtn').addEventListener('pointerdown', (e) => e.stopPropagation());
$('muteBtn').onclick = () => toggleMute();
$('resumeBtn').onclick = () => { if (game.state === 'pause') togglePause(); };
$('restartBtn').onclick = () => { store.del('save'); startStage(game.stage, null); };
$('quitBtn').onclick = () => { saveNow(); toTitle(); };
$('contBtn').onclick = () => { const sv = store.get('save', null); if (sv) startStage(sv.stage, sv.race); };
$('newBtn').onclick = () => openSelect();
$('selBack').onclick = () => toTitle();
$('introBack').onclick = () => openSelect();
$('howtoBtn').onclick = () => show('howto');
$('howtoBack').onclick = () => { show('title'); $('hud').classList.add('hidden'); };
$('resetBtn').onclick = () => { if (confirm(t('confirmReset'))) { store.del('progress'); store.del('save'); progress.cleared = 0; progress.stages = {}; toTitle(); } };
$('nextBtn').onclick = () => withInterstitial(() => { const n = Math.min(20, game.stage + 1); openIntro(n); });
$('retryBtn').onclick = () => withInterstitial(() => startStage(game.stage, null));
// 結果のシェア: スマホは共有シート、パソコンはクリップボードへコピー。𝕏 ボタンは投稿画面を開く
// シェアする URL は Web 版 (GitHub Pages)。共有文の最後に、どの言語でも #techgym を付ける
const SHARE_URL = 'https://techgymjp.github.io/france/';
const SHARE_TAG = '#techgym';
function shareText() {
  const st = STAGES[game.stage], r = game.result || {};
  const rd = r.redo ? t('shareRedo', { n: r.redo }) : '';
  return t('shareText', { game: t('docTitle'), stage: stageLabel(st), route: `${fromName(st)} → ${toName(st)}`, rank: rankStr(r.rank || 0), passed: r.passes || 0, total: game.race ? game.race.total : 0, time: fmtTime(r.time), stars: '★'.repeat(r.stars || 0) + '☆'.repeat(3 - (r.stars || 0)) }) + (st.special === 'alpe' && r.time ? t('shareReal', { t: fmtTime(r.time * 10) }) : '') + rd + (game.stage === 20 ? t('shareFinal') : '') + '\n' + SHARE_TAG;
}
$('shareBtn').onclick = async () => {
  const text = shareText();
  try {
    const sh = plugin('Share');
    if (sh) { await sh.share({ title: t('docTitle'), text, url: SHARE_URL, dialogTitle: t('share') }); return; }
    if (navigator.share) { await navigator.share({ title: t('docTitle'), text, url: SHARE_URL }); return; }
  } catch (e) { if (e && (e.name === 'AbortError' || /cancel/i.test(e.message || ''))) return; }
  try { await navigator.clipboard.writeText(`${text}\n${SHARE_URL}`); $('shareMsg').textContent = t('copied'); }
  catch (e) { $('shareMsg').textContent = `${text} ${SHARE_URL}`; }
};
$('xBtn').onclick = () => { window.open(`https://x.com/intent/post?text=${encodeURIComponent(shareText())}&url=${encodeURIComponent(SHARE_URL)}`, '_blank', 'noopener'); };
$('resTitleBtn').onclick = () => withInterstitial(() => toTitle());
for (const b of document.querySelectorAll('.panel button')) b.addEventListener('click', () => sfx.resume());
// 最初に画面を触ったときに音を出せるようにする (ブラウザの決まり)
addEventListener('pointerdown', () => sfx.resume());

// ---------- アプリ (Android) ----------
// Capacitor で動いているか。Web 版では Capacitor がないので何もしない
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function plugin(name) { return NATIVE && window.Capacitor.Plugins ? window.Capacitor.Plugins[name] : null; }
const Ads = window.Ads || { available: false, canReward: false, showing: false, privacyOptionsRequired: false, initDone: Promise.resolve(), showInterstitial: async () => {}, showRewarded: async () => 'unavailable', setBanner() {}, showPrivacyOptions: async () => {} };
// 広告を出している間は音を止める (ポーズ中は止めたまま)
window.AdsAudio = { suspend() { try { if (sfx.ctx) sfx.ctx.suspend(); } catch (e) { /* なし */ } }, resume() { try { if (sfx.ctx && !sfx.paused) sfx.ctx.resume(); } catch (e) { /* なし */ } } };
// 全画面広告: ステージを走り終えた区切り (結果画面から「次へ」「もう一度」「タイトルへ」) にだけ出す。
// AdMob のポリシー (コンテンツより広告が多い・操作のたびに広告) に引っかからないよう、
// 起動直後と、前の全画面広告から INTER_GAP ミリ秒たっていないときは出さない
const INTER_GAP = 4 * 60 * 1000;
let adBusy = false;
let lastInter = Date.now();
async function withInterstitial(next) {
  if (adBusy) return;
  if (Ads.available && Date.now() - lastInter >= INTER_GAP) {
    adBusy = true; await Ads.showInterstitial(3000); adBusy = false;
    lastInter = Date.now();
  }
  next();
}
// Android の戻るボタン: プレイ中はポーズ (ポーズ中なら再開)、各画面では一つ前へ、タイトル・結果画面ではアプリを閉じる
if (plugin('App')) {
  plugin('App').addListener('backButton', () => {
    const open = (id) => !$(id).classList.contains('hidden');
    if (!$('loading').classList.contains('hidden') || adBusy) return;
    if (game.state === 'redo') closeRedo();
    else if (game.state === 'play' || game.state === 'countdown') togglePause();
    else if (game.state === 'pause') $('resumeBtn').onclick();
    else if (open('howto')) $('howtoBack').onclick();
    else if (open('intro')) openSelect();
    else if (open('select')) toTitle();
    else if (open('title') || open('result')) plugin('App').exitApp();
  });
}
// バナー: タイトル・結果画面だけ (中身の多い画面)。プレイ中・ポーズ・遊び方・ステージ選択などには出さない
// バナーを出す画面では、読み込み前から画面の下に場所を空けておき (最低 50)、実際の高さが分かったらそれに合わせる。
// パネル・文字・ボタンがバナーの下に隠れないようにするため (AdMob のポリシー)
let bannerOn = null;
let bannerH = 0;
function applyBannerSpace() {
  const h = bannerOn && Ads.available ? Math.max(50, bannerH) : 0;
  document.body.classList.toggle('banner', h > 0);
  document.documentElement.style.setProperty('--banner-h', h + 'px');
}
window.addEventListener('adbanner', (e) => { bannerH = (e.detail && e.detail.height) || 0; applyBannerSpace(); });
function updateBanner() {
  const want = ['title', 'result'].some((id) => !$(id).classList.contains('hidden')) && $('loading').classList.contains('hidden');
  if (want === bannerOn) return;
  bannerOn = want;
  applyBannerSpace();
  Ads.setBanner(want);
}
// タイトル画面の下: バージョン (アプリ版)・プライバシーポリシー・広告の設定 (EU など)
if (window.APP_VERSION && window.APP_VERSION !== 'dev') $('buildInfo').textContent = 'v' + window.APP_VERSION;
Ads.initDone.then(() => { if (Ads.privacyOptionsRequired) $('adPrivacy').hidden = false; });
$('adPrivacyLink').onclick = (e) => { e.preventDefault(); Ads.showPrivacyOptions(); };

// ---------- リワード広告のチート: 落車したら、広告を見て落車の少し前から走り直す (アプリのみ・1 ステージ 5 回まで) ----------
// 落車した様子を見届けられるよう少し待ってから案内を出す。案内の間はレースを止めておく
const REDO_DELAY = 1.0, REDO_WAIT = 6, REDO_MAX = 5;
const snaps = [];
const redo = { active: false, busy: false, t: 0 };
function offerRedo() {
  if (game.state !== 'play' || !Ads.canReward) return;
  game.state = 'redo';
  sfx.pauseAll();
  Object.assign(redo, { active: true, busy: false, t: REDO_WAIT });
  $('redoWatch').disabled = false;
  $('redoWatch').textContent = t('redoWatch');
  $('redoNote').textContent = t('redoNote', { n: REDO_MAX - (game.redoUsed || 0) });
  $('redoNext').textContent = t('redoNext', { s: REDO_WAIT });
  $('redo').classList.remove('hidden');
}
function closeRedo() {
  redo.active = false;
  $('redo').classList.add('hidden');
  if (game.state === 'redo') { game.state = 'play'; sfx.resumeAll(); }
}
function updateRedo(dt) {
  if (!redo.active || redo.busy) return;
  redo.t -= dt;
  $('redoNext').textContent = t('redoNext', { s: Math.max(0, Math.ceil(redo.t)) });
  if (redo.t <= 0) closeRedo();
}
$('redoNext').onclick = () => closeRedo();
$('redoWatch').onclick = async () => {
  if (!redo.active || redo.busy) return;
  redo.busy = true;
  $('redoWatch').disabled = true;
  $('redoWatch').textContent = t('redoLoading');
  const result = await Ads.showRewarded();
  if (result === 'unavailable') { $('redoNote').textContent = t('redoFail'); setTimeout(closeRedo, 1500); return; }
  if (result !== 'rewarded') { closeRedo(); return; }
  // 約 3 秒前の状態に戻す (タイム・順位も落車の前に戻る)
  const sn = snaps.length > 3 ? snaps[snaps.length - 3] : snaps[0];
  redo.active = false;
  $('redo').classList.add('hidden');
  if (sn) {
    game.race.load(sn);
    Object.assign(game.race.P, { crashT: 0, lat: 0, dashLock: false, v: Math.min(sn.P.v, V_CRUISE), ghostT: 3 });
    game.race.events.length = 0;
    game.lastPassed = game.race.passedCount();
  }
  snaps.length = 0;
  game.redoUsed = (game.redoUsed || 0) + 1;
  sfx.resumeAll();
  game.state = 'countdown'; game.countdown = 2.2;
};

// ---------- メッセージ ----------
let flashTimer = null;
function flash(html, sec = 1.4, cls = '') {
  const el = $('msg');
  el.innerHTML = html; el.className = 'show ' + cls;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { el.className = cls; }, sec * 1000);
}
function popup(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'pop ' + cls; el.textContent = text;
  $('pops').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
// 抜いたときの「+1」: 画面の上、「抜いた人」の数字のすぐ下に出す
function passPop(text) {
  const box = $('hPassed').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'passpop'; el.textContent = text;
  el.style.left = `${box.left + box.width / 2}px`; el.style.top = `${box.bottom + 6}px`;
  $('hud').appendChild(el);
  setTimeout(() => el.remove(), 900);
}
function fx(cls) { const el = $('flashFx'); el.className = 'on ' + cls; requestAnimationFrame(() => requestAnimationFrame(() => { el.className = cls; })); }

function handleEvents() {
  const race = game.race;
  for (const e of race.events) {
    if (e.type === 'noStamina') { flash(t('noStamina'), 1.2, 'warn'); sfx.empty(); }
    else if (e.type === 'feed') { flash(t('feed'), 2); sfx.feed(); }
    else if (e.type === 'graze') { popup(t('graze'), 'bad'); sfx.graze(); game.shake = 0.25; vibrate(30); }
    else if (e.type === 'crash') {
      flash(t('crash', { by: t('by_' + e.data) }), 2.2, 'warn'); sfx.crash(); game.shake = 0.8; fx('red'); vibrate([80, 40, 120]);
      if (Ads.canReward && (game.redoUsed || 0) < REDO_MAX) game.redoAt = REDO_DELAY;
    } else if (e.type === 'respawn') { popup(t('respawn')); }
    else if (e.type === 'kom') { const d = e.data; flash(t('komFlash', { cat: catName(d.cat), name: climbName(d.name), rank: rankStr(d.rank), pts: d.pts ? t('ptsPlus', { pts: d.pts }) : '' }), 2.8, 'kom'); sfx.bell(); }
    else if (e.type === 'sprint') { flash(t('sprintFlash', { rank: rankStr(e.data.rank), pts: e.data.pts ? t('sprintPts', { pts: e.data.pts }) : t('noPts') }), 2.2, 'place'); sfx.bell(); }
    else if (e.type === 'finish') { finishStage(); }
  }
  race.events.length = 0;
}
function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* 振動できない端末 */ } }

function finishStage() {
  const race = game.race, st = STAGES[game.stage];
  game.state = 'finish';
  game.finishWait = 3.5;
  store.del('save');
  const rank = race.finishRank, time = race.finishT;
  const passes = race.total - (rank - 1);
  const stars = rank === 1 ? 3 : rank <= 10 ? 2 : 1;
  const fpts = (FINISH_PTS[st.type] || [])[rank - 1] || 0;
  race.pts += fpts;
  const prev = progress.stages[game.stage];
  const rec = { rank, time, passes, stars, kom: race.kom, pts: race.pts };
  const better = st.special === 'alpe' ? !prev || time < prev.time : !prev || rank < prev.rank || (rank === prev.rank && time < prev.time);
  if (better) progress.stages[game.stage] = rec;
  else progress.stages[game.stage] = { ...prev, stars: Math.max(prev.stars, stars), kom: Math.max(prev.kom || 0, race.kom), pts: Math.max(prev.pts || 0, race.pts) };
  if (!st.special) progress.cleared = Math.max(progress.cleared, Math.min(20, game.stage + 1));
  if (game.stage === 20) progress.allDone = true;
  store.set('progress', progress);
  game.result = { rank, time, passes, stars, fpts, redo: game.redoUsed || 0 };
  flash(rank === 1 ? t('stageWin') : t('finishRank', { rank: rankStr(rank) }), 3, 'place');
  sfx.fanfare(); fx('');
}
function showResult() {
  $('shareMsg').textContent = '';
  const race = game.race, st = STAGES[game.stage], r = game.result;
  show('result');
  $('resHead').textContent = `${stageLabel(st)}　${fromName(st)} → ${toName(st)}`;
  $('resStars').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
  $('resRank').innerHTML = r.rank === 1 ? t('resWin') : t('resRank', { rank: rankStr(r.rank) });
  const total = race.total;
  $('resStats').innerHTML = [
    t('resTime', { t: fmtTime(r.time) }) + (st.special === 'alpe' ? `<br>${t('realTime', { t: fmtTime(r.time * 10) })}` : ''),
    t('resPassed', { p: r.passes, total }),
    t('resCrashes', { n: race.crashes || 0 }) + (r.redo ? `　${t('resRedo', { n: r.redo })}` : ''),
    race.komLog.length ? t('resKom', { list: race.komLog.map((k) => t('komItem', { name: climbName(k.name), rank: rankStr(k.rank), pts: k.pts ? ` +${k.pts}` : '' })).join(t('sep')) }) : '',
    t('resPts', { pts: race.pts, s: race.sprintRank ? t('sprintRank', { rank: rankStr(race.sprintRank) }) : t('none'), f: r.fpts }),
  ].filter(Boolean).join('<br>');
  // 累計
  let kom = 0, pts = 0, wins = 0, time = 0, n = 0, passes = 0;
  for (const k in progress.stages) { if (k >= MAIN_STAGES) continue; const s = progress.stages[k]; kom += s.kom || 0; pts += s.pts || 0; time += s.time; n++; passes += s.passes; if (s.rank === 1) wins++; }
  const j = [];
  if (wins > 0) j.push(`<span class="jersey y">${t('jWins', { n: wins })}</span>`);
  if (pts > 0) j.push(`<span class="jersey g">${t('jPts', { n: pts })}</span>`);
  if (kom > 0) j.push(`<span class="jersey p">${t('jKom', { n: kom })}</span>`);
  j.push(`<span class="jersey w">${t('jPassed', { n: passes })}</span>`);
  $('resTotal').innerHTML = `${t('totalLine', { n, t: fmtTime(time) })}<br>${j.join(' ')}` +
    (game.stage === 20 ? `<br><b style="color:#ffd400;font-size:18px">${t('paris')}</b>` : '');
  $('nextBtn').classList.toggle('hidden', game.stage >= 20);
  if (st.special) {
    const best = progress.stages[game.stage];
    $('resTotal').innerHTML = (best ? t('spBest', { t: fmtTime(best.time) }) + (st.special === 'alpe' ? ` (${fmtTime(best.time * 10)})` : '') + '<br>' : '') + `<small>${t('spNote')}</small>`;
  }
}

// ---------- 高低図 ----------
function drawProfile(cv, c, race, big = false) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i <= c.L; i += 10) { mn = Math.min(mn, c.y[i]); mx = Math.max(mx, c.y[i]); }
  const pad = big ? 26 : 12, top = big ? 34 : 18;
  const rng = Math.max(25, mx - mn);
  const X = (d) => pad + (d / c.L) * (W - pad * 2), Y = (e) => H - pad - ((e - mn) / rng) * (H - pad - top);
  const grd = g.createLinearGradient(0, top, 0, H);
  grd.addColorStop(0, '#ffcf4d'); grd.addColorStop(1, '#c46a1c');
  g.beginPath(); g.moveTo(X(0), H - pad);
  for (let i = 0; i <= c.L; i += Math.max(5, Math.floor(c.L / 400))) g.lineTo(X(i), Y(c.y[i]));
  g.lineTo(X(c.L), Y(c.y[c.L])); g.lineTo(X(c.L), H - pad); g.closePath();
  g.fillStyle = grd; g.fill();
  g.fillStyle = '#fff'; g.font = `bold ${big ? 22 : 18}px sans-serif`; g.textAlign = 'center';
  for (const k of c.climbs) {
    g.fillStyle = k.cat === 'HC' ? '#ff4f5e' : '#fff';
    g.fillText(k.cat === 'HC' ? 'HC' : k.cat, X(k.top), Y(c.y[Math.round(k.top)]) - 6);
  }
  if (big) {
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '18px sans-serif';
    g.textAlign = 'left'; g.fillText(`${Math.round(c.y[0] / SCALE)}m`, 4, Y(c.y[0]) - 6);
    g.textAlign = 'right'; g.fillText(`${Math.round(mx / SCALE)}m`, W - 4, top - 10);
  }
  if (c.sprint) { g.fillStyle = '#1aa04a'; g.fillRect(X(c.sprint) - 2, H - pad - 14, 4, 14); }
  if (race) {
    // 前の選手 (点)、プレイヤー (黄色)
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (const r of race.riders) if (r.d > race.P.d && r.d < c.L) g.fillRect(X(r.d) - 1, Y(c.elev(r.d)) - 9, 2, 5);
    const x = X(Math.min(c.L, race.P.d)), y = Y(c.elev(race.P.d));
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x, y - 4, big ? 9 : 7, 0, 7); g.fill();
    g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
  }
}

// ---------- 画面 (HUD) ----------
function updateHud() {
  const race = game.race, c = game.course, P = race.P;
  $('hTime').textContent = fmtTime(race.P.finished ? race.finishT : race.t);
  const dk = Math.min(realKm(P.d), STAGES[game.stage].km);
  $('hDist').textContent = `${dk.toFixed(1)} / ${STAGES[game.stage].km.toFixed(1)} km`;
  $('hBar').style.width = `${Math.min(100, (P.d / c.L) * 100)}%`;
  // 次の目標
  const toFin = t('toFinish', { km: realKm(Math.max(0, c.L - P.d)).toFixed(1) });
  let next = toFin;
  const cl = c.climbs.find((k) => k.top > P.d);
  if (cl && cl.top - P.d < c.L) next = t('toClimb', { name: climbName(cl.name), cat: catName(cl.cat), km: realKm(cl.top - P.d).toFixed(1) });
  if (c.sprint && c.sprint > P.d && (!cl || c.sprint < cl.top)) next = t('toSprint', { km: realKm(c.sprint - P.d).toFixed(1) });
  if (!cl || c.L - P.d < 1000 * SCALE * 3) next = toFin;
  $('hNext').textContent = next;
  const passed = race.passedCount();
  $('hPassed').textContent = `${passed}`;
  $('hRank').innerHTML = `${rankStr(race.total - passed + 1)}<small>/${race.total}</small>`;
  const g = c.grade(P.d) * 100;
  const ge = $('hGrade');
  ge.textContent = t(g >= 0 ? 'gradeUp' : 'gradeDown', { g: Math.abs(g).toFixed(1) });
  ge.className = g > 6 ? 'steep' : g > 1.5 ? 'up' : g < -1.5 ? 'down' : '';
  $('hDraft').classList.toggle('hidden', !(P.draft > 0.3));
  const gr = race.groupsAhead(1)[0];
  const kind = gr ? (gr.n > 2 || gr.kind === 'ttt' ? (gr.kind === 'tt' ? 'pack' : gr.kind) : 'solo') : '';
  $('hAhead').textContent = gr ? t('ahead', { kind: t('k_' + kind), n: gr.n, m: Math.max(0, gr.tail - P.d).toFixed(0) }) : t('nobody');
  $('hPts').textContent = race.kom || race.pts ? t('ptsLine', { k: race.kom, p: race.pts }) : '';
  $('hSpeed').textContent = Math.round(kmh(P.v));
  const sEl = $('hStamina');
  sEl.style.width = `${P.stamina}%`;
  sEl.className = P.dashLock || P.stamina < 20 ? 'low' : P.dashing ? 'dash' : '';
  drawProfile($('profile'), c, race);
}

const SHOW_FOV = 78; // 案内中は少し広角に
// 名所の案内カメラ: いちばん近い名所と、そのかかり具合 (0〜1)
function showcase(P, c) {
  // 名所が前方にあるうち (選手の進む向きから 65° 以内) に案内する。真横を過ぎたら元のカメラへ
  let best = null, bw = 0;
  const pl = c.world(P.d, P.u, {});
  for (const lm of world.landmarks || []) {
    if (!lm.tour) continue;
    const dd = lm.d - P.d;
    const far = lm.big ? 700 : Math.min(300, 140 + lm.size * 0.6); // 小さな名所は近づいてから
    if (dd < -20 || dd > far) continue;
    const tx = lm.focus.x - pl.x, tz = lm.focus.z - pl.z, L = Math.hypot(tx, tz) || 1;
    const ang = Math.acos(Math.max(-1, Math.min(1, (tx * pl.fx + tz * pl.fz) / L))) * 180 / Math.PI;
    let w = Math.min(1, (far - dd) / 70, (65 - ang) / 15);
    if (w > bw) { bw = w; best = lm; }
  }
  return { lm: best, w: Math.max(0, bw) };
}

// ---------- 1コマ ----------
let last = performance.now(), hudT = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camInit = false;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // ゲームの時計: ポーズ中は進めない (観客・旗・木・ペダルが止まる)
  const paused = game.state === 'pause' || game.state === 'redo';
  updateRedo(dt);
  updateBanner();
  if (!paused) game.clock = (game.clock || 0) + dt;
  const time = game.clock || 0;
  if (!game.race) { renderer.render(world.scene, camera); return; }
  const race = game.race;
  if (game.state === 'countdown') {
    const before = Math.ceil(game.countdown);
    game.countdown -= dt;
    const after = Math.ceil(game.countdown);
    if (after !== before && after >= 0 && after <= 3) { sfx.count(after === 0); $('count').textContent = after > 0 ? after : 'GO!'; $('count').classList.add('show'); }
    if (game.countdown <= 0) { game.introLm = null; game.state = 'play'; setTimeout(() => $('count').classList.remove('show'), 600); }
  }
  if (game.state === 'play' || game.state === 'finish') {
    const input = game.state === 'play' ? { steer: steerInput(), dash: dashInput(), brake: brakeInput() } : { steer: 0, dash: false, brake: false };
    let n = Math.ceil(dt / (1 / 60));
    for (let k = 0; k < n; k++) race.step(dt / n, input);
    handleEvents();
    // 抜いた数
    const passed = race.passedCount();
    if (passed > game.lastPassed && !race.P.finished) { passPop(`+${passed - game.lastPassed}`); sfx.coin(); }
    game.lastPassed = passed;
    // 名所・峠・残り1km
    const c = game.course, P = race.P;
    for (const m of c.stage.marks || []) {
      const d = m[0] * 1000 * SCALE;
      const key = m[0] + m[1];
      if (!game.placeShown.has(key) && P.d > d - 80 && P.d < d + 30 && lmName(m[1])) { game.placeShown.add(key); flash(lmName(m[1]), 3.5, 'place'); }
    }
    // オランダ人コーナー (教会の名前の代わりに出す)
    const dz = world.dutchZone();
    if (dz) {
      for (const m of c.stage.marks || []) if (m[1] === 'church' && Math.abs(m[0] * 1000 * SCALE - dz[1]) < 80) game.placeShown.add(m[0] + m[1]);
      if (!game.placeShown.has('dutch') && P.d > dz[0] - 60 && P.d < dz[2]) { game.placeShown.add('dutch'); flash(t('dutchFlash'), 3.5, 'place'); }
    }
    const cl = c.climbAt(P.d);
    if (cl && cl !== game.lastClimb && P.d - cl.start < 40) { game.lastClimb = cl; flash(t('climbFlash', { cat: catName(cl.cat), name: climbName(cl.name), len: realKm(cl.len).toFixed(1), avg: cl.avg.toFixed(1) }), 3, 'kom'); }
    if (!game.flammeShown && c.L - P.d < 1000 * SCALE && c.L > 300) { game.flammeShown = true; flash(t('lastKm'), 1.8, 'warn'); }
    if (P.cobble) { game.cobT = (game.cobT || 0) - dt; if (game.cobT <= 0) { game.cobT = Math.max(0.07, 0.6 / (P.v + 1)); game.shake = Math.max(game.shake, 0.07); sfx.cobble(); } }
    // やり直し用に 1 秒ごとの状態を覚えておく (アプリでリワード広告が使えるときだけ)
    if (Ads.canReward && game.state === 'play' && P.crashT <= 0) { game.snapT -= dt; if (game.snapT <= 0) { game.snapT = 1; snaps.push(structuredClone(race.save())); if (snaps.length > 6) snaps.shift(); } }
    if (game.redoAt > 0 && game.state === 'play') { game.redoAt -= dt; if (game.redoAt <= 0) offerRedo(); }
    // 自動セーブ
    game.saveT -= dt;
    if (game.saveT <= 0 && game.state === 'play') { game.saveT = 3; saveNow(); }
    if (game.state === 'finish') { game.finishWait -= dt; if (game.finishWait <= 0) { game.state = 'result'; showResult(); } }
  }
  // 描画
  world.update(paused ? 0 : dt, time, camera);
  const P = race.P, c = game.course;
  // スマホは選手を大きく見せる: カメラを近づけ、視線を少し上げて選手を画面の下寄りに
  const tall = innerHeight > innerWidth; // 縦画面は画面が細長いので、少し引いて全身を見せる
  const CAM_BACK = !isTouch ? 5.2 : tall ? 3.9 : 3.0, CAM_UP = isTouch ? 1.75 : 2.0, LOOK_UP = !isTouch ? 0.9 : tall ? 1.5 : 2.0;
  const back = c.world(P.d - CAM_BACK, P.u * 0.8, {});
  const ahead = c.world(P.d + 12, P.u * 0.85, {});
  const sp = Math.min(1, P.v / 20);
  const tp = new THREE.Vector3(back.x, back.y + CAM_UP - sp * 0.3, back.z);
  const tl = new THREE.Vector3(ahead.x, ahead.y + LOOK_UP, ahead.z);
  if (Math.abs(P.d - (game.camD ?? P.d)) > 40) camInit = false; // 再開やリスタートで遠くへ移ったら、カメラもすぐに移す
  game.camD = P.d;
  if (!camInit || game.state === 'countdown' && game.countdown > 3 && !game.introLm) { camPos.copy(tp); camLook.copy(tl); camInit = true; }
  // 名所の案内: 名所の近くでは、カメラを斜め上に引いて名所の方へ向ける
  const sc = showcase(P, c);
  game.showW = (game.showW || 0) + ((game.state === 'play' || game.state === 'finish' ? sc.w : 0) - (game.showW || 0)) * Math.min(1, dt * 1.8);
  if (sc.lm && game.showW > 0.01) {
    const lm = sc.lm, w = game.showW;
    const pl = c.world(P.d, P.u, {});
    const fx = pl.fx, fz = pl.fz, rx = -fz, rz = fx;           // 前と右
    // 名所と反対側の斜め後ろにカメラを置き、選手越しに名所を見る (皇居一周と同じ見せ方)
    const plV = new THREE.Vector3(pl.x, pl.y + 1.2, pl.z);
    const toL = lm.focus.clone().sub(plV); toL.y = 0;
    const latD = toL.length(); toL.normalize();
    const fwd = new THREE.Vector3(fx, 0, fz);
    // 案内のカメラ: ふだんの追いかけカメラを少し高く・広角にして、名所の方へ最大 24° 向ける
    // (選手と道はいつも画面に入る。名所は画面のはしの方に見える)
    const city = c.inCity(P.d);
    const up = world.pr.houses === 'paris' ? 17 : city ? 7 : 4.5; // パリは並木の上から
    const showPos = plV.clone().addScaledVector(fwd, world.pr.houses === 'paris' ? -12 : -8.5).add(new THREE.Vector3(0, up, 0));
    const tg = world.terrain(showPos.x, showPos.z, {});
    showPos.y = Math.max(showPos.y, tg.h + 3.5);
    const anchor = plV.clone().addScaledVector(fwd, 9);
    // 上を向きすぎると選手が画面の下から出るので、見上げる角度はおさえる
    const fpt = lm.focus.clone(), hd2 = Math.hypot(fpt.x - showPos.x, fpt.z - showPos.z);
    fpt.y = Math.min(fpt.y, showPos.y + hd2 * Math.tan(THREE.MathUtils.degToRad(6)));
    const dA = anchor.clone().sub(showPos).normalize(), dL = fpt.sub(showPos).normalize();
    const ang = dA.angleTo(dL), lim = THREE.MathUtils.degToRad(24);
    const tt = ang > lim ? lim / ang : 1;
    const showLook = showPos.clone().addScaledVector(dA.clone().lerp(dL, tt).normalize(), 40);
    void toL; void latD; void rx; void rz;
    tp.lerp(showPos, w); tl.lerp(showLook, w);
  }
  // カウントダウン中: スタート近くの名所をゆっくり回りながら映し、残り 1.5 秒で選手のうしろへ戻る
  let introSnap = false;
  if (game.state === 'countdown' && game.introLm) {
    const lm = game.introLm;
    game.introT = (game.introT || 0) + dt;
    const wI = Math.min(1, Math.max(0, (game.countdown - 0.3) / 1.5));
    const road0 = c.world(Math.min(lm.d, 80), 0, {});
    const R = Math.max(45, Math.min(260, lm.size * 0.9));
    const base = Math.atan2(road0.x - lm.focus.x, road0.z - lm.focus.z);
    const a = base + 0.5 - game.introT * 0.06;                     // ゆっくり回る
    const ip = new THREE.Vector3(lm.focus.x + Math.sin(a) * R, 0, lm.focus.z + Math.cos(a) * R);
    ip.y = Math.max(lm.focus.y + R * 0.22, world.terrain(ip.x, ip.z, {}).h + 6);
    // 位置と向きを別々になめらかに切り替える (向きは方向ベクトルで混ぜるので、途中で地面を向かない)
    const d0 = tl.clone().sub(tp).normalize();
    tp.lerp(ip, wI);
    const d1 = lm.focus.clone().sub(tp).normalize();
    const dmix = d0.lerp(d1, Math.pow(wI, 0.6)).normalize();
    tl.copy(tp).addScaledVector(dmix, 40);
    introSnap = wI >= 1;
  }
  if (introSnap) { camPos.copy(tp); camLook.copy(tl); }
  camPos.lerp(tp, Math.min(1, dt * 8));
  camLook.lerp(tl, Math.min(1, dt * 8));
  camera.position.copy(camPos);
  if (game.shake > 0) { game.shake = Math.max(0, game.shake - dt); camera.position.x += (Math.random() - 0.5) * game.shake * 0.6; camera.position.y += (Math.random() - 0.5) * game.shake * 0.6; }
  // web-only:start
  if (window.dbgCam) { // 確認用: 横や前から見る
    const o = window.dbgCam, q = c.world(P.d + o[0], P.u + o[1], {});
    camera.position.set(q.x, q.y + o[2], q.z); camLook.set(...(() => { const w = c.world(P.d + (o[3] || 0), P.u, {}); return [w.x, w.y + 0.9, w.z]; })());
  }
  // web-only:end
  camera.lookAt(camLook);
  camera.fov = (66 + sp * 8) * (1 - (game.showW || 0)) + SHOW_FOV * (game.showW || 0); camera.updateProjectionMatrix();
  // 音
  let crowd = 0;
  for (const p of world.crowd.list) if (Math.abs(p.d - P.d) < 30) crowd++;
  sfx.update(P.v, Math.min(1, crowd / 60), game.state === 'play', game.state === 'play' ? Math.abs(P.lat) : 0);
  hudT -= dt;
  if (hudT <= 0 && game.state !== 'title') { hudT = 0.1; updateHud(); }
  renderer.render(world.scene, camera);
}

// ---------- 言語 ----------
function applyStatic() {
  document.documentElement.lang = getLang();
  document.documentElement.dir = langDir();
  document.title = t('docTitle');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  $('langSel').value = getLang();
}
for (const code of LANGS) {
  const o = document.createElement('option');
  o.value = code; o.textContent = LANG_NAMES[code];
  $('langSel').appendChild(o);
}
$('langSel').onchange = () => {
  const v = $('langSel').value;
  if (v === getLang()) return;
  setLang(v);
  applyStatic();
  // 3D の看板の文字も作り直す
  loadStage(game.stage);
  toTitle();
};
applyStatic();

// ---------- はじめ ----------
// BGM などの音のデータを、ゲームを始める前に全部読み込んでからタイトルへ
(async () => {
  $('loadMsg').textContent = `${t('loading')} ♪ 0%`;
  await sfx.loadBgm((n, all) => { $('loadMsg').textContent = `${t('loading')} ♪ ${Math.round((n / all) * 100)}%`; });
  // タイトルの後ろに次のステージの景色を見せる
  loadStage(Math.min(20, progress.cleared));
  $('loading').classList.add('hidden');
  toTitle();
  requestAnimationFrame(loop);
})();
void V_CRUISE;
