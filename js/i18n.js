// 日本語 / English / Français
export const LANGS = ['ja', 'en', 'fr'];
let lang = (() => {
  try { const v = JSON.parse(localStorage.getItem('tdf26.lang')); if (LANGS.includes(v)) return v; } catch (e) { /* なし */ }
  const n = (navigator.language || 'en').toLowerCase();
  return n.startsWith('ja') ? 'ja' : n.startsWith('fr') ? 'fr' : 'en';
})();
export const getLang = () => lang;
export function setLang(l) { if (!LANGS.includes(l)) return; lang = l; try { localStorage.setItem('tdf26.lang', JSON.stringify(l)); } catch (e) { /* なし */ } }

const D = {
  ja: {
    docTitle: 'フランス自転車大冒険',
    loading: '読み込んでいます…',
    titleH1: 'フランス自転車大冒険<br><span>全21ステージ</span>',
    sub: 'バルセロナからパリまで、2026年の全21ステージを<b>1/10の距離</b>で走破しよう。<br>前を走る大集団を、何人抜けるか！',
    cont: 'つづきから', choose: 'ステージを選ぶ', howto: '遊び方', reset: '記録を消す', lang: '言語 / Language',
    credit: 'コースは2026年に行われたフランス一周の自転車レースの公開ルート (スタート・ゴール・距離・主な峠) をもとに再構成したものです。チーム・選手は架空です。<br>本ゲームは非公式のファンメイド作品で、実在の大会やその主催者とは関係ありません。',
    selTitle: 'ステージを選ぶ', toTitle: 'タイトルへ', back: 'もどる', start: 'スタート',
    howtoBody: `<h2>遊び方</h2>
  <table class="keys">
    <tr><th></th><th>パソコン</th><th>スマホ</th></tr>
    <tr><td>右・左</td><td>← → ／ A D</td><td>◀ ▶</td></tr>
    <tr><td>ブレーキ</td><td>↓ ／ S</td><td>ブレーキ</td></tr>
    <tr><td>ダッシュ</td><td>↑ ／ W ／ Space</td><td>ダッシュ</td></tr>
    <tr><td>ポーズ</td><td>P ／ Esc</td><td>❚❚</td></tr>
  </table>
  <ul class="rules">
    <li>ふだんは自動で<b>時速40km</b>までこぎます。40kmまでの加速は体力を使いません。<b>ダッシュで40kmを超えるときだけ体力</b>を使い、ゼロになると40kmより上へはダッシュできません（使っていないと回復）</li>
    <li>前の選手のすぐ後ろ（スリップストリーム）に入ると、体力を使わずに時速44kmまで出せて、体力の回復も速くなります</li>
    <li>坂は実際の勾配どおり。上りは遅く、下りは時速80km！</li>
    <li>前には大勢の選手（逃げ集団・メイン集団・グルペット…）が走っています。<b>何人抜いたか</b>がスコアです。全員抜けばステージ優勝！</li>
    <li>前の選手に勢いよく突っ込んだり、中央分離帯・バイク・道にはみ出した観客にぶつかると<b>落車</b>。ゲームオーバーにはならず、<b>その地点から再スタート</b>できます（タイムは進みます）</li>
    <li>補給所では、道の右端に寄ってスタッフからサコッシュを受け取ると体力が満タンに</li>
    <li>峠の頂上を上位で通過すると山岳ポイント、中間スプリントやゴールの順位でポイントがもらえます</li>
    <li>ゴールすると<b>クリア</b>、次のステージに進めます。走っている途中は<b>自動でセーブ</b>。ポーズしてタイトルに戻っても「つづきから」で同じ地点から再開できます</li>
  </ul>`,
    pause: 'ポーズ', pauseNote: 'いまの地点まで自動でセーブしました', resume: 'つづける', restart: 'ステージを最初から',
    next: '次のステージへ', retry: 'もう一度',
    lblPassed: '抜いた人', lblRank: '順位', lblStamina: '体力', brake: 'ブレーキ', dash: 'ダッシュ', draft: 'スリップストリーム',
    stageN: '第{no}ステージ', rankN: '{n}位',
    contInfo: '第{no}ステージ {from} → {to}　{km}km 地点から',
    tourSummary: '完走 {n} / 21 ステージ　ステージ優勝 {wins}　抜いた人 合計 {passes} 人',
    realDist: '実際の距離 {km} km → ゲームでは {g} km（1/10）',
    climbInfo: '{cat} {name}（{at}km地点・{len}km・{avg}%）', sprintAt: '中間スプリント {at}km地点',
    building: '第{no}ステージのコースを作っています…', resumeFlash: '第{no}ステージ　つづきから',
    confirmReset: 'クリアの記録とセーブを消しますか？',
    noStamina: '体力切れ！', feed: '補給成功！<small>サコッシュを受け取って体力満タン</small>', graze: '接触！', respawn: '再スタート！',
    crash: '落車！<small>{by}…その地点から再スタート</small>',
    by_rider: '前の選手に追突', by_island: '中央分離帯に激突', by_moto: 'バイクに接触', by_fan: '観客と接触',
    komFlash: '<b>山岳賞 {cat}</b> {name}<small>{rank}位で通過{pts}</small>', ptsPlus: '　+{pts} pt',
    sprintFlash: '中間スプリント {rank}位<small>{pts}</small>', sprintPts: 'ポイント +{pts}', noPts: 'ポイントなし',
    stageWin: 'ステージ優勝！！', finishRank: 'ゴール！ {rank}位', resWin: 'ステージ優勝！', resRank: '{rank}位でゴール',
    resTime: 'タイム {t}', resPassed: '抜いた人 <b>{p} / {total}</b> 人', resCrashes: '落車 {n} 回', resKom: '山岳賞 {list}', komItem: '{name} {rank}位{pts}', sep: '、',
    resPts: 'ポイント +{pts}（中間{s}・ゴール +{f}）', none: 'なし', sprintRank: ' {rank}位',
    jWins: 'ステージ優勝 {n}', jPts: 'ポイント {n}', jKom: '山岳 {n}', jPassed: '抜いた人 {n}',
    totalLine: 'ここまでの成績（{n}/21 ステージ）　合計タイム {t}', paris: '🏆 パリ・シャンゼリゼに到着！ フランス一周を完走、おめでとう！',
    toFinish: 'ゴールまで {km}km', toClimb: '{name}（{cat}）まで {km}km', toSprint: '中間スプリントまで {km}km',
    gradeUp: '上り {g}%', gradeDown: '下り {g}%',
    ahead: '前の{kind}（{n}人）まで {m}m', nobody: '前には誰もいない！',
    k_break: '逃げ集団', k_chase: '追走集団', k_peloton: 'メイン集団', k_grupetto: 'グルペット', k_solo: '選手', k_ttt: 'チーム', k_pack: '集団',
    ptsLine: '山岳 {k}pt ／ ポイント {p}pt',
    climbFlash: '{cat}山岳 {name}<small>{len}km・平均 {avg}%</small>', lastKm: '残り 1 km！', startFlash: '第{no}ステージ<small>{from} → {to}</small>',
    signStart: 'DÉPART  スタート', signFinish: 'ARRIVÉE  ゴール', signKmLeft: '残り {k} km', signKom: '山岳賞 {cat}', signSummit: '頂上まで {k} km\n{g}%',
    signSprint: 'SPRINT  中間スプリント', signFeed: '補給所\nRAVITAILLEMENT', flamme: '残り 1 km', painted: ['がんばれ！', '頂上まであと少し'],
    km: '{n}km',
  },
  en: {
    docTitle: 'Pedal Across France',
    loading: 'Loading…',
    titleH1: 'Pedal Across France<br><span>All 21 Stages</span>',
    sub: 'Ride all 21 stages of the 2026 race around France, from Barcelona to Paris, at <b>1/10 of the distance</b>.<br>How many riders in the bunch ahead can you pass?',
    cont: 'Continue', choose: 'Choose a stage', howto: 'How to play', reset: 'Erase records', lang: 'Language',
    credit: 'Courses are rebuilt from the published route of the 2026 cycling race around France (start, finish, distance and main climbs). Teams and riders are fictional.<br>This is an unofficial fan-made game, not affiliated with any real race or its organisers.',
    selTitle: 'Choose a stage', toTitle: 'Title', back: 'Back', start: 'Start',
    howtoBody: `<h2>How to play</h2>
  <table class="keys">
    <tr><th></th><th>PC</th><th>Phone</th></tr>
    <tr><td>Left / Right</td><td>← → / A D</td><td>◀ ▶</td></tr>
    <tr><td>Brake</td><td>↓ / S</td><td>Brake</td></tr>
    <tr><td>Dash</td><td>↑ / W / Space</td><td>Dash</td></tr>
    <tr><td>Pause</td><td>P / Esc</td><td>❚❚</td></tr>
  </table>
  <ul class="rules">
    <li>You pedal automatically up to <b>40 km/h</b>, which never uses stamina. <b>Dash uses stamina only above 40 km/h</b>; at zero you can't dash above 40 km/h (it recovers when you're not using it)</li>
    <li>Tuck in right behind a rider (slipstream) to reach 44 km/h without stamina and recover faster</li>
    <li>Gradients are the real ones: slow on climbs, 80 km/h on descents!</li>
    <li>Lots of riders are ahead of you (breakaway, peloton, gruppetto…). <b>How many you pass</b> is your score. Pass them all to win the stage!</li>
    <li>Slamming into a rider, or hitting a traffic island, a TV motorbike or a fan on the road, is a <b>crash</b>. It's not game over: you <b>restart from that spot</b> (the clock keeps running)</li>
    <li>At the feed zone, keep to the right edge and grab a musette from the staff to refill your stamina</li>
    <li>Cross summits near the front for KOM points; intermediate sprints and finishes give points too</li>
    <li>Reach the finish to <b>clear</b> the stage and unlock the next. Your ride is <b>saved automatically</b>; pause and go back to the title any time, then pick "Continue" to resume from the same spot</li>
  </ul>`,
    pause: 'Paused', pauseNote: 'Your progress has been saved', resume: 'Resume', restart: 'Restart stage',
    next: 'Next stage', retry: 'Retry',
    lblPassed: 'PASSED', lblRank: 'POS', lblStamina: 'Stamina', brake: 'Brake', dash: 'Dash', draft: 'Slipstream',
    stageN: 'Stage {no}', rankN: '#{n}',
    contInfo: 'Stage {no} {from} → {to} — from km {km}',
    tourSummary: 'Finished {n} / 21 stages · Stage wins {wins} · Riders passed {passes}',
    realDist: 'Real distance {km} km → {g} km in the game (1/10)',
    climbInfo: '{cat} {name} (km {at} · {len} km · {avg}%)', sprintAt: 'Intermediate sprint at km {at}',
    building: 'Building the course for stage {no}…', resumeFlash: 'Stage {no} — continue',
    confirmReset: 'Erase your cleared stages and save data?',
    noStamina: 'Out of stamina!', feed: 'Feed!<small>Musette grabbed, stamina full</small>', graze: 'Contact!', respawn: 'Restart!',
    crash: 'Crash!<small>{by}… restarting from here</small>',
    by_rider: 'Ran into a rider', by_island: 'Hit a traffic island', by_moto: 'Hit a motorbike', by_fan: 'Hit a fan',
    komFlash: '<b>KOM {cat}</b> {name}<small>Crossed in {rank}{pts}</small>', ptsPlus: ' · +{pts} pts',
    sprintFlash: 'Intermediate sprint: {rank}<small>{pts}</small>', sprintPts: '+{pts} pts', noPts: 'No points',
    stageWin: 'STAGE WIN!!', finishRank: 'Finish! {rank}', resWin: 'Stage win!', resRank: 'Finished {rank}',
    resTime: 'Time {t}', resPassed: 'Riders passed <b>{p} / {total}</b>', resCrashes: 'Crashes {n}', resKom: 'KOM {list}', komItem: '{name} {rank}{pts}', sep: ', ',
    resPts: 'Points +{pts} (sprint{s} · finish +{f})', none: ' none', sprintRank: ' {rank}',
    jWins: 'Stage wins {n}', jPts: 'Points {n}', jKom: 'KOM {n}', jPassed: 'Passed {n}',
    totalLine: 'So far ({n}/21 stages) · Total time {t}', paris: '🏆 You made it to the Champs-Élysées! Congratulations on riding all the way around France!',
    toFinish: '{km} km to the finish', toClimb: '{km} km to {name} ({cat})', toSprint: '{km} km to the sprint',
    gradeUp: 'Up {g}%', gradeDown: 'Down {g}%',
    ahead: '{kind} ahead ({n}): {m} m', nobody: 'Nobody ahead!',
    k_break: 'Breakaway', k_chase: 'Chase group', k_peloton: 'Peloton', k_grupetto: 'Gruppetto', k_solo: 'Rider', k_ttt: 'Team', k_pack: 'Group',
    ptsLine: 'KOM {k} pts / Points {p} pts',
    climbFlash: '{cat} {name}<small>{len} km · avg {avg}%</small>', lastKm: 'Last kilometre!', startFlash: 'Stage {no}<small>{from} → {to}</small>',
    signStart: 'DÉPART  START', signFinish: 'ARRIVÉE  FINISH', signKmLeft: '{k} km to go', signKom: 'KOM {cat}', signSummit: 'Summit {k} km\n{g}%',
    signSprint: 'SPRINT', signFeed: 'FEED ZONE\nRAVITAILLEMENT', flamme: '1 km to go', painted: ['GO GO GO!', 'ALMOST THERE'],
    km: '{n} km',
  },
  fr: {
    docTitle: 'À Vélo à Travers la France',
    loading: 'Chargement…',
    titleH1: 'À Vélo à Travers la France<br><span>Les 21 étapes</span>',
    sub: 'De Barcelone à Paris, roulez les 21 étapes de la course autour de la France 2026 <b>au 1/10e de la distance</b>.<br>Combien de coureurs du peloton allez-vous dépasser ?',
    cont: 'Continuer', choose: 'Choisir une étape', howto: 'Comment jouer', reset: 'Effacer les records', lang: 'Langue',
    credit: 'Parcours reconstitués d’après le tracé publié de la course cycliste autour de la France 2026 (départ, arrivée, distance et principales ascensions). Équipes et coureurs fictifs.<br>Jeu non officiel réalisé par des fans, sans lien avec une course réelle ni ses organisateurs.',
    selTitle: 'Choisir une étape', toTitle: 'Accueil', back: 'Retour', start: 'Départ',
    howtoBody: `<h2>Comment jouer</h2>
  <table class="keys">
    <tr><th></th><th>Ordinateur</th><th>Mobile</th></tr>
    <tr><td>Gauche / Droite</td><td>← → / A D (Q D)</td><td>◀ ▶</td></tr>
    <tr><td>Freiner</td><td>↓ / S</td><td>Frein</td></tr>
    <tr><td>Sprinter</td><td>↑ / W (Z) / Espace</td><td>Sprint</td></tr>
    <tr><td>Pause</td><td>P / Échap</td><td>❚❚</td></tr>
  </table>
  <ul class="rules">
    <li>Vous pédalez automatiquement jusqu’à <b>40 km/h</b>, sans dépenser d’énergie. <b>Le sprint ne consomme de l’énergie qu’au-dessus de 40 km/h</b> ; à zéro, impossible de sprinter au-delà de 40 km/h (elle remonte quand vous ne l’utilisez pas)</li>
    <li>Calez-vous dans la roue d’un coureur (aspiration) : jusqu’à 44 km/h sans énergie, et vous récupérez plus vite</li>
    <li>Les pentes sont les vraies : lent dans les cols, 80 km/h en descente !</li>
    <li>Devant vous roulent de nombreux coureurs (échappée, peloton, gruppetto…). Votre score, c’est <b>le nombre de coureurs dépassés</b>. Dépassez-les tous pour gagner l’étape !</li>
    <li>Percuter un coureur, un îlot, une moto TV ou un spectateur sur la route, c’est la <b>chute</b>. Pas de game over : vous <b>repartez du même endroit</b> (le chrono continue)</li>
    <li>Au ravitaillement, serrez à droite et attrapez une musette tendue par le staff pour refaire le plein d’énergie</li>
    <li>Passez les sommets aux avant-postes pour marquer des points de la montagne ; sprints intermédiaires et arrivées rapportent des points</li>
    <li>Franchissez la ligne pour <b>valider</b> l’étape et débloquer la suivante. La course est <b>sauvegardée automatiquement</b> : mettez en pause, revenez à l’accueil, puis « Continuer » pour repartir du même endroit</li>
  </ul>`,
    pause: 'Pause', pauseNote: 'Progression sauvegardée', resume: 'Reprendre', restart: 'Recommencer l’étape',
    next: 'Étape suivante', retry: 'Rejouer',
    lblPassed: 'DÉPASSÉS', lblRank: 'PLACE', lblStamina: 'Énergie', brake: 'Frein', dash: 'Sprint', draft: 'Aspiration',
    stageN: 'Étape {no}', rankN: '{n}e',
    contInfo: 'Étape {no} {from} → {to} — au km {km}',
    tourSummary: 'Étapes terminées {n} / 21 · Victoires {wins} · Coureurs dépassés {passes}',
    realDist: 'Distance réelle {km} km → {g} km dans le jeu (1/10e)',
    climbInfo: '{cat} {name} (km {at} · {len} km · {avg} %)', sprintAt: 'Sprint intermédiaire au km {at}',
    building: 'Construction du parcours de l’étape {no}…', resumeFlash: 'Étape {no} — reprise',
    confirmReset: 'Effacer les étapes validées et la sauvegarde ?',
    noStamina: 'Plus d’énergie !', feed: 'Ravito !<small>Musette attrapée, énergie au maximum</small>', graze: 'Contact !', respawn: 'C’est reparti !',
    crash: 'Chute !<small>{by}… on repart d’ici</small>',
    by_rider: 'Collision avec un coureur', by_island: 'Choc contre un îlot', by_moto: 'Contact avec une moto', by_fan: 'Contact avec un spectateur',
    komFlash: '<b>Grand Prix de la Montagne {cat}</b> {name}<small>Passage en {rank} position{pts}</small>', ptsPlus: ' · +{pts} pts',
    sprintFlash: 'Sprint intermédiaire : {rank}<small>{pts}</small>', sprintPts: '+{pts} pts', noPts: 'Pas de points',
    stageWin: 'VICTOIRE D’ÉTAPE !!', finishRank: 'Arrivée ! {rank}', resWin: 'Victoire d’étape !', resRank: 'Arrivée en {rank} position',
    resTime: 'Temps {t}', resPassed: 'Coureurs dépassés <b>{p} / {total}</b>', resCrashes: 'Chutes {n}', resKom: 'Montagne {list}', komItem: '{name} {rank}{pts}', sep: ', ',
    resPts: 'Points +{pts} (sprint{s} · arrivée +{f})', none: ' aucun', sprintRank: ' {rank}',
    jWins: 'Victoires {n}', jPts: 'Points {n}', jKom: 'Montagne {n}', jPassed: 'Dépassés {n}',
    totalLine: 'Bilan ({n}/21 étapes) · Temps total {t}', paris: '🏆 Arrivée sur les Champs-Élysées ! Bravo, vous avez fait le tour de la France à vélo !',
    toFinish: 'Arrivée dans {km} km', toClimb: '{name} ({cat}) dans {km} km', toSprint: 'Sprint dans {km} km',
    gradeUp: 'Montée {g} %', gradeDown: 'Descente {g} %',
    ahead: '{kind} devant ({n}) : {m} m', nobody: 'Personne devant !',
    k_break: 'Échappée', k_chase: 'Groupe de contre', k_peloton: 'Peloton', k_grupetto: 'Gruppetto', k_solo: 'Coureur', k_ttt: 'Équipe', k_pack: 'Groupe',
    ptsLine: 'Montagne {k} pts / Points {p} pts',
    climbFlash: '{cat} {name}<small>{len} km · moyenne {avg} %</small>', lastKm: 'Flamme rouge !', startFlash: 'Étape {no}<small>{from} → {to}</small>',
    signStart: 'DÉPART', signFinish: 'ARRIVÉE', signKmLeft: '{k} km', signKom: 'GPM {cat}', signSummit: 'Sommet {k} km\n{g} %',
    signSprint: 'SPRINT', signFeed: 'RAVITAILLEMENT', flamme: 'Dernier km', painted: ['ALLEZ LES GARS !', 'COURAGE !'],
    km: '{n} km',
  },
};

export function t(key, vars) {
  let s = (D[lang] && D[lang][key]) ?? D.ja[key] ?? key;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}
export const rankStr = (n) => {
  if (lang === 'ja') return `${n}位`;
  if (lang === 'fr') return n === 1 ? '1re' : `${n}e`;
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${s}`;
};

// ---- カテゴリ・ステージの種類 ----
const CAT = {
  ja: { HC: '超級', 1: '1級', 2: '2級', 3: '3級', 4: '4級' },
  en: { HC: 'HC', 1: 'Cat. 1', 2: 'Cat. 2', 3: 'Cat. 3', 4: 'Cat. 4' },
  fr: { HC: 'HC', 1: '1re cat.', 2: '2e cat.', 3: '3e cat.', 4: '4e cat.' },
};
const TYPE = {
  ja: { flat: '平坦', hilly: '丘陵', mountain: '山岳', itt: '個人TT', ttt: 'チームTT' },
  en: { flat: 'Flat', hilly: 'Hilly', mountain: 'Mountain', itt: 'Individual TT', ttt: 'Team TT' },
  fr: { flat: 'Plaine', hilly: 'Accidentée', mountain: 'Montagne', itt: 'CLM individuel', ttt: 'CLM par équipes' },
};
export const catName = (c) => CAT[lang][c] || c;
export const typeName = (ty) => TYPE[lang][ty] || ty;
const MONTH = { en: 'Jul', fr: 'juil.' };
export function dateStr(d) { if (lang === 'ja') return d; const [m, day] = d.split('/'); void m; return lang === 'en' ? `${MONTH.en} ${day}` : `${day} ${MONTH.fr}`; }

// ---- 地名 (ステージ) ----
const PLACES = {
  1: ['Barcelona', 'Barcelona', 'Barcelone', 'Barcelone'],
  2: ['Tarragona', 'Barcelona', 'Tarragone', 'Barcelone'],
  3: ['Granollers', 'Les Angles'], 4: ['Carcassonne', 'Foix'], 5: ['Lannemezan', 'Pau'], 6: ['Pau', 'Gavarnie-Gèdre'],
  7: ['Hagetmau', 'Bordeaux'], 8: ['Périgueux', 'Bergerac'], 9: ['Malemort', 'Ussel'], 10: ['Aurillac', 'Le Lioran'],
  11: ['Vichy', 'Nevers'], 12: ['Nevers Magny-Cours Circuit', 'Chalon-sur-Saône', 'Circuit de Nevers Magny-Cours', 'Chalon-sur-Saône'], 13: ['Dole', 'Belfort'],
  14: ['Mulhouse', 'Le Markstein Fellering'], 15: ['Champagnole', 'Plateau de Solaison'], 16: ['Évian-les-Bains', 'Thonon-les-Bains'],
  17: ['Chambéry', 'Voiron'], 18: ['Voiron', 'Orcières-Merlette'], 19: ['Gap', "Alpe d'Huez", 'Gap', "L'Alpe d'Huez"],
  20: ["Le Bourg-d'Oisans", "Alpe d'Huez", "Le Bourg-d'Oisans", "L'Alpe d'Huez"], 21: ['Thoiry', 'Paris Champs-Élysées'],
};
export function fromName(st) { if (lang === 'ja') return st.from; const p = PLACES[st.no]; return lang === 'fr' && p[2] ? p[2] : p[0]; }
export function toName(st) { if (lang === 'ja') return st.to; const p = PLACES[st.no]; return lang === 'fr' && p[3] ? p[3] : p[1]; }

// ---- 峠の名前 (英語・フランス語は現地のつづり) ----
const CLIMBS = {
  'モンジュイック': 'Montjuïc', 'コル・ダ・リラ': 'Coll de Lilla', 'コル・ダ・ラ・クレウ・ドルダル': "Coll de la Creu d'Ordal", 'コル・ダ・トセス': 'Coll de Toses',
  'コル・ド・ラ・ペルシュ': 'Col de la Perche', 'レザングル': 'Les Angles', 'コート・ド・モンターニュ': 'Côte de Montagne', 'コル・ド・ポール': 'Col de Port',
  'ミュール・ド・ペゲール': 'Mur de Péguère', 'コート・ド・ジェ': 'Côte de Gé', 'コート・ド・ルクルップ': 'Côte de Loucrup', 'コート・ド・モーヴザン': 'Côte de Mauvezin',
  'アスパン峠': "Col d'Aspin", 'トゥールマレー峠': 'Col du Tourmalet', 'ガヴァルニー＝ジェードル': 'Gavarnie-Gèdre', 'コート・ド・ブラントーム': 'Côte de Brantôme',
  'コート・ド・コレーズ': 'Côte de Corrèze', 'シュイ・デ・ボール': 'Côte de Bort', 'モン・ベスー': 'Mont Bessou', 'コル・ド・ネロンヌ': 'Col de Néronne',
  'パ・ド・ペイロル（ピュイ・マリー）': 'Pas de Peyrol (Puy Mary)', 'コル・ド・ペルテュス': 'Col de Pertus', 'ル・リオラン': 'Le Lioran', 'コート・ド・ブーヴレ': 'Côte de Bouvray',
  'コート・ド・ラ・ヴィエイユ・ルート': 'Côte de la Vieille Route', 'コル・デ・シャン': 'Col des Champs', 'ラ・ミシェル': 'La Michelle', 'プティ・バロン': 'Petit Ballon',
  'グラン・バロン': 'Grand Ballon', 'コル・デュ・ウーシュ': "Col de l'Ouche", 'ル・マルクシュタイン': 'Le Markstein', 'コル・ド・ラ・ファシーユ': 'Col de la Faucille',
  'コル・ド・ラ・クロワ・フリ': 'Col de la Croix Fry', 'プラトー・ド・ソレゾン': 'Plateau de Solaison', 'コート・ド・トロン': 'Côte de Thollon', 'コル・デュ・グラニエ': 'Col du Granier',
  'コル・ド・ポルト': 'Col de Porte', 'コル・ド・ラ・クロワ・ペルラン': 'Col de la Croix Perrin', 'コル・デュ・ノワイエ': 'Col du Noyer', 'オルシエール＝メルレット': 'Orcières-Merlette',
  'コル・バイヤール': 'Col Bayard', 'コル・ドルノン': "Col d'Ornon", 'ラルプ・デュエズ': "Alpe d'Huez", 'クロワ・ド・フェール峠': 'Col de la Croix de Fer',
  'テレグラフ峠': 'Col du Télégraphe', 'ガリビエ峠': 'Col du Galibier', 'サレンヌ峠': 'Col de Sarenne', 'コート・ド・ラ・ビュット・モンマルトル': 'Côte de la Butte Montmartre',
};
export const climbName = (n) => (lang === 'ja' ? n : CLIMBS[n] || n);

// ---- 名所 ----
const LM = {
  ja: {
    sagrada: 'サグラダ・ファミリア', harbor: 'バルセロナ港', palau: 'カタルーニャ美術館', tower: 'モンジュイックの塔', arena: 'アレナス・デ・バルセロナ', amphitheater: 'タラゴナの円形劇場',
    monastery: '修道院', fort: 'モン・ルイの城塞', skistation: 'スキーリゾート', cite: 'カルカソンヌのシテ', foix: 'フォワ城', castle: '古城', chateaupau: 'ポー城',
    picdumidi: 'ピック・デュ・ミディ', giant: 'トゥールマレーの巨人像', cirque: 'ガヴァルニー圏谷', bourse: 'ブルス広場', miroir: '水鏡', pontdepierre: 'ピエール橋', domes: 'サン・フロン大聖堂',
    church: '村の教会', cathedral: 'サン・シール大聖堂', opera: 'ヴィシーのオペラ座', viaduct: '高架橋', puymary: 'ピュイ・マリー', cows: 'サレール牛', circuit: 'マニクール・サーキット',
    lion: 'ベルフォールのライオン', citadel: 'ベルフォール城塞', alsace: 'アルザスの家並み', radar: 'グラン・バロンのレーダー', montblanc: 'モンブラン', meije: 'ラ・メイジュ', ecrinspeak: 'エクラン山塊',
    granier: 'グラニエ山', cross: 'クロワ・ド・フェール (鉄の十字架)', desgrange: 'アンリ・デグランジュ記念碑', leman: 'レマン湖', palace: 'エヴィアンの宮殿', chateau: 'トワリー城', eiffel: 'エッフェル塔',
    arc: '凱旋門', sacrecoeur: 'サクレ・クール寺院', louvre: 'ルーヴル美術館',
  },
  en: {
    sagrada: 'Sagrada Família', harbor: 'Port of Barcelona', palau: 'National Art Museum of Catalonia', tower: 'Montjuïc Tower', arena: 'Arenas de Barcelona', amphitheater: 'Tarragona Amphitheatre',
    monastery: 'Monastery', fort: 'Mont-Louis Citadel', skistation: 'Ski resort', cite: 'Cité de Carcassonne', foix: 'Château de Foix', castle: 'Old castle', chateaupau: 'Château de Pau',
    picdumidi: 'Pic du Midi', giant: 'The Giant of the Tourmalet', cirque: 'Cirque de Gavarnie', bourse: 'Place de la Bourse', miroir: "Miroir d'eau", pontdepierre: 'Pont de Pierre', domes: 'Saint-Front Cathedral',
    church: 'Village church', cathedral: 'Nevers Cathedral', opera: 'Vichy Opera House', viaduct: 'Viaduct', puymary: 'Puy Mary', cows: 'Salers cows', circuit: 'Magny-Cours Circuit',
    lion: 'Lion of Belfort', citadel: 'Belfort Citadel', alsace: 'Alsatian houses', radar: 'Grand Ballon radar', montblanc: 'Mont Blanc', meije: 'La Meije', ecrinspeak: 'Écrins massif',
    granier: 'Mont Granier', cross: 'The Iron Cross', desgrange: 'Henri Desgrange Memorial', leman: 'Lake Geneva', palace: 'Évian Palace', chateau: 'Château de Thoiry', eiffel: 'Eiffel Tower',
    arc: 'Arc de Triomphe', sacrecoeur: 'Sacré-Cœur Basilica', louvre: 'The Louvre',
  },
  fr: {
    sagrada: 'Sagrada Família', harbor: 'Port de Barcelone', palau: 'Musée national d’art de Catalogne', tower: 'Tour de Montjuïc', arena: 'Arenas de Barcelone', amphitheater: 'Amphithéâtre de Tarragone',
    monastery: 'Monastère', fort: 'Citadelle de Mont-Louis', skistation: 'Station de ski', cite: 'Cité de Carcassonne', foix: 'Château de Foix', castle: 'Château', chateaupau: 'Château de Pau',
    picdumidi: 'Pic du Midi', giant: 'Le Géant du Tourmalet', cirque: 'Cirque de Gavarnie', bourse: 'Place de la Bourse', miroir: 'Miroir d’eau', pontdepierre: 'Pont de pierre', domes: 'Cathédrale Saint-Front',
    church: 'Église du village', cathedral: 'Cathédrale de Nevers', opera: 'Opéra de Vichy', viaduct: 'Viaduc', puymary: 'Puy Mary', cows: 'Vaches de Salers', circuit: 'Circuit de Magny-Cours',
    lion: 'Lion de Belfort', citadel: 'Citadelle de Belfort', alsace: 'Maisons alsaciennes', radar: 'Radar du Grand Ballon', montblanc: 'Mont Blanc', meije: 'La Meije', ecrinspeak: 'Massif des Écrins',
    granier: 'Mont Granier', cross: 'La Croix de Fer', desgrange: 'Monument Henri Desgrange', leman: 'Lac Léman', palace: 'Palais d’Évian', chateau: 'Château de Thoiry', eiffel: 'Tour Eiffel',
    arc: 'Arc de Triomphe', sacrecoeur: 'Basilique du Sacré-Cœur', louvre: 'Musée du Louvre',
  },
};
export const lmName = (k) => LM[lang][k];

// ---- ステージの説明 ----
const DESC = {
  en: [
    'The Grand Départ is in Barcelona, Spain. A team time trial along the Mediterranean and up Montjuïc hill. Catch the teams that started ahead of you!',
    'From Tarragona and its Roman ruins up the Mediterranean coast. Two climbs of Montjuïc near the finish make it a day for punchers.',
    'Already the Pyrenees on day 3! Cross from Spain into France and finish at the Les Angles ski resort.',
    'Start beneath the walls of the Cité de Carcassonne. Late on, the steep Mur de Péguère (7.9%) leads to the three-towered Château de Foix.',
    'A flat stage with the Pyrenees on the southern horizon. The finish on the boulevards of Pau is one for the sprinters.',
    'The legendary Col du Tourmalet (17.1 km, 7.3%, 2,115 m), then a finish below the vast rock amphitheatre of the Cirque de Gavarnie.',
    'Dead straight through the pine forests of the Landes to the UNESCO port city of Bordeaux. Sprint showdown by the Place de la Bourse.',
    'From Périgueux and the Byzantine domes of Saint-Front Cathedral to Bergerac, the Dordogne river and its vineyards.',
    'Up and down through the deep green forests and hills of Corrèze. A day for the breakaway.',
    'Bastille Day takes the race to the volcanoes of Cantal, over the Pas de Peyrol on the flank of the pyramid-shaped Puy Mary.',
    'From the spa town of Vichy along the Allier and the Loire to Nevers. A certain bunch sprint.',
    'Start at the Magny-Cours circuit, once home to Formula 1, then through the vineyards of Burgundy to the Saône.',
    'The longest stage at 205.8 km. Rolling Jura foothills to a finish watched over by the giant carved Lion of Belfort.',
    'From Alsace into the Vosges. Two loops including the Grand Ballon, finishing at the Markstein ski area.',
    'Over the Jura into the Alps. The finale is 11.3 km at 9% to the Plateau de Solaison, with Mont Blanc in view at the top.',
    'An individual time trial on the shores of Lake Geneva, the Swiss mountains across the water. Pass as many earlier starters as you can!',
    'The towering limestone cliffs of the Chartreuse. Over the Granier and the Porte, then mostly downhill to Voiron.',
    'Along the south side of the Écrins. The finale climbs 7.1 km at 6.7% to the Orcières-Merlette ski resort.',
    'The legendary 21 hairpins of Alpe d’Huez (13.8 km, 8.1%). Each bend bears the names of past winners.',
    'The queen stage: Croix de Fer, Télégraphe, the Galibier at 2,642 m and the Col de Sarenne, then back up to Alpe d’Huez.',
    'The final day. Three climbs of the cobbled Butte Montmartre, then from the Arc de Triomphe to the finish on the Champs-Élysées!',
  ],
  fr: [
    'Grand Départ à Barcelone. Un contre-la-montre par équipes au bord de la Méditerranée, avec la montée de Montjuïc. Rattrapez les équipes parties devant vous !',
    'De Tarragone et ses vestiges romains, cap au nord le long de la Méditerranée. Deux ascensions de Montjuïc en fin d’étape : une journée pour puncheurs.',
    'Les Pyrénées dès le 3e jour ! On passe d’Espagne en France pour une arrivée en altitude à la station des Angles.',
    'Départ au pied de la Cité de Carcassonne. En fin d’étape, le terrible Mur de Péguère (7,9 %) avant le château aux trois tours de Foix.',
    'Une étape de plaine avec les Pyrénées à l’horizon. L’arrivée sur les boulevards de Pau promet un sprint massif.',
    'Le mythique Tourmalet (17,1 km à 7,3 %, 2 115 m), puis une arrivée au pied du grand amphithéâtre rocheux du Cirque de Gavarnie.',
    'Tout droit à travers la forêt des Landes jusqu’à Bordeaux, port inscrit à l’UNESCO. Sprint final près de la Place de la Bourse.',
    'De Périgueux et des coupoles byzantines de la cathédrale Saint-Front à Bergerac, entre Dordogne et vignobles.',
    'Montagnes russes dans les forêts et les collines de Corrèze. Une étape pour les baroudeurs.',
    'Pour le 14 Juillet, direction les volcans du Cantal et le Pas de Peyrol, sur l’épaule du Puy Mary.',
    'De Vichy, ville thermale, à Nevers le long de l’Allier et de la Loire. Sprint massif assuré.',
    'Départ du circuit de Magny-Cours, ancien hôte de la Formule 1, puis les vignobles de Bourgogne jusqu’à la Saône.',
    'La plus longue étape (205,8 km). Les contreforts du Jura jusqu’à l’arrivée sous le regard du célèbre Lion de Belfort.',
    'De l’Alsace aux Vosges. Deux boucles avec le Grand Ballon, arrivée à la station du Markstein.',
    'Du Jura aux Alpes. Final de 11,3 km à 9 % vers le Plateau de Solaison, avec vue sur le Mont Blanc au sommet.',
    'Contre-la-montre individuel au bord du lac Léman, face aux montagnes suisses. Dépassez un maximum de coureurs partis avant vous !',
    'Les grandes falaises calcaires de la Chartreuse. Le Granier et le col de Porte, puis une fin descendante vers Voiron.',
    'Le versant sud des Écrins. Final de 7,1 km à 6,7 % jusqu’à la station d’Orcières-Merlette.',
    'Les 21 virages mythiques de l’Alpe d’Huez (13,8 km à 8,1 %). Chaque virage porte le nom d’anciens vainqueurs.',
    'L’étape reine : Croix de Fer, Télégraphe, Galibier à 2 642 m et col de Sarenne, avant de remonter à l’Alpe d’Huez.',
    'Le dernier jour. Trois passages sur les pavés de la Butte Montmartre, puis de l’Arc de Triomphe à l’arrivée sur les Champs-Élysées !',
  ],
};
export const descText = (st) => (lang === 'ja' ? st.desc : DESC[lang][st.no - 1]);
