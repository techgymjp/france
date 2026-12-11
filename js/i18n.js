// 日本語 / English / Français
export const LANGS = ['ja', 'en', 'fr'];
let lang = (() => {
  try { const v = JSON.parse(localStorage.getItem('pafr.lang')); if (LANGS.includes(v)) return v; } catch (e) { /* なし */ }
  const n = (navigator.language || 'en').toLowerCase();
  return n.startsWith('ja') ? 'ja' : n.startsWith('fr') ? 'fr' : 'en';
})();
export const getLang = () => lang;
export function setLang(l) { if (!LANGS.includes(l)) return; lang = l; try { localStorage.setItem('pafr.lang', JSON.stringify(l)); } catch (e) { /* なし */ } }

const D = {
  ja: {
    docTitle: 'フランス自転車大冒険',
    loading: '読み込んでいます…',
    titleH1: 'フランス自転車大冒険<br><span>全21ステージ</span>',
    sub: 'パリ郊外からノルマンディー、ピレネー、アルプスを回ってパリへ。フランスをぐるりと一周する全21ステージを<b>1/10の距離</b>で走破しよう。<br>前を走る大集団を、何人抜けるか！',
    cont: 'つづきから', choose: 'ステージを選ぶ', howto: '遊び方', reset: '記録を消す', lang: '言語 / Language',
    credit: 'コースは実在の地名・峠・名所をもとにしたオリジナルのルートです（実在の大会のルートではありません）。チーム・選手は架空です。<br>本ゲームはオリジナル作品で、実在の自転車レース大会やその主催者とは関係ありません。',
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
    <li>ふだんは自動で<b>時速40km</b>までこぎます。40kmまでの加速は体力を使いません。<b>ダッシュで40kmを超えるときだけ体力</b>を使い、ゼロになると40kmより上へはダッシュできません（使っていないと回復）。ダッシュの最高は<b>時速80km</b></li>
    <li>前の選手のすぐ後ろ（スリップストリーム）に入ると、体力を使わずに時速44kmまで出せて、体力の回復も速くなります</li>
    <li>坂は実際の勾配どおり。上りは遅く、下りは時速80km！</li>
    <li>前には大勢の選手（逃げ集団・メイン集団・グルペット…）が走っています。<b>何人抜いたか</b>がスコアです。全員抜けばステージ優勝！</li>
    <li>前の選手に勢いよく突っ込んだり、中央分離帯・バイク・道にはみ出した観客にぶつかると<b>落車</b>。ゲームオーバーにはならず、<b>その地点から再スタート</b>できます（タイムは進みます）</li>
    <li>補給所では、道の右端に寄ってスタッフからサコッシュを受け取ると体力が満タンに</li>
    <li>峠の頂上を上位で通過すると山岳ポイント、中間スプリントやゴールの順位でポイントがもらえます</li>
    <li>ゴールすると<b>クリア</b>、次のステージに進めます。走っている途中は<b>自動でセーブ</b>。ポーズしてタイトルに戻っても「つづきから」で同じ地点から再開できます</li>
  </ul>`,
    pause: 'ポーズ', pauseNote: 'いまの地点まで自動でセーブしました', resume: 'つづける', restart: 'ステージを最初から',
    getPlay: 'Google Play でダウンロード', privacy: 'プライバシーポリシー', privacyUrl: 'https://techgym.jp/privacy-policy/', adSettings: '広告の設定',
    redoWatch: '▶ 広告を見て、落車の前から走り直す', redoNote: '落車をなかったことにして、少し前から走り直せます（このステージであと {n} 回）', redoNext: 'このまま再スタート（{s}）', redoLoading: '広告を読み込んでいます…', redoFail: '広告を読み込めませんでした', resRedo: 'やり直し {n} 回', shareRedo: '（やり直し {n} 回）',
    next: '次のステージへ', retry: 'もう一度', share: 'シェアする', copied: '結果をコピーしました',
    shareText: '{game} {stage} {route}\n{rank} ({passed}/{total}人抜き) タイム {time} {stars}',
    shareFinal: '\n🏆 全21ステージ完走！',
    lblPassed: '抜いた人', lblRank: '順位', lblStamina: '体力', brake: 'ブレーキ', dash: 'ダッシュ', draft: 'スリップストリーム',
    spStage: 'スペシャルステージ', spHead: 'スペシャルステージ（最初から挑戦できます）', spBest: '自己ベスト {t}', realTime: '実際の距離に換算したタイム <b>{t}</b>', shareReal: '\n実距離換算タイム {t}', spNote: 'スペシャルステージの成績は、本編の累計には入りません',
    stageN: '第{no}ステージ', rankN: '{n}位',
    contInfo: '{stage} {from} → {to}　{km}km 地点から',
    tourSummary: '完走 {n} / 21 ステージ　ステージ優勝 {wins}　抜いた人 合計 {passes} 人',
    realDist: '実際の距離 {km} km → ゲームでは {g} km（1/10）',
    climbInfo: '{cat} {name}（{at}km地点・{len}km・{avg}%）', sprintAt: '中間スプリント {at}km地点',
    building: '{stage}のコースを作っています…', resumeFlash: '{stage}　つづきから',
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
    climbFlash: '{cat}山岳 {name}<small>{len}km・平均 {avg}%</small>', lastKm: '残り 1 km！', startFlash: '{stage}<small>{from} → {to}</small>',
    signStart: 'DÉPART  スタート', signFinish: 'ARRIVÉE  ゴール', signKmLeft: '残り {k} km', signKom: '山岳賞 {cat}', signSummit: '頂上まで {k} km\n{g}%',
    signSprint: 'SPRINT  中間スプリント', signFeed: '補給所\nRAVITAILLEMENT', flamme: '残り 1 km', dutchSign: 'オランダ人コーナー', dutchFlash: 'オランダ人コーナー！<small>7番ヘアピン</small>', painted: ['がんばれ！', '頂上まであと少し'],
    km: '{n}km',
  },
  en: {
    docTitle: 'Pedal Across France',
    loading: 'Loading…',
    titleH1: 'Pedal Across France<br><span>All 21 Stages</span>',
    sub: 'From the outskirts of Paris through Normandy, the Pyrenees and the Alps and back to Paris: ride 21 stages all the way around France at <b>1/10 of the distance</b>.<br>How many riders in the bunch ahead can you pass?',
    cont: 'Continue', choose: 'Choose a stage', howto: 'How to play', reset: 'Erase records', lang: 'Language',
    credit: 'The route is original, built from real places, climbs and landmarks (it is not the route of any real race). Teams and riders are fictional.<br>This is an original game, not affiliated with any real cycling race or its organisers.',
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
    <li>You pedal automatically up to <b>40 km/h</b>, which never uses stamina. <b>Dash uses stamina only above 40 km/h</b>; at zero you can't dash above 40 km/h (it recovers when you're not using it). Top dash speed is <b>80 km/h</b></li>
    <li>Tuck in right behind a rider (slipstream) to reach 44 km/h without stamina and recover faster</li>
    <li>Gradients are the real ones: slow on climbs, 80 km/h on descents!</li>
    <li>Lots of riders are ahead of you (breakaway, peloton, gruppetto…). <b>How many you pass</b> is your score. Pass them all to win the stage!</li>
    <li>Slamming into a rider, or hitting a traffic island, a TV motorbike or a fan on the road, is a <b>crash</b>. It's not game over: you <b>restart from that spot</b> (the clock keeps running)</li>
    <li>At the feed zone, keep to the right edge and grab a musette from the staff to refill your stamina</li>
    <li>Cross summits near the front for KOM points; intermediate sprints and finishes give points too</li>
    <li>Reach the finish to <b>clear</b> the stage and unlock the next. Your ride is <b>saved automatically</b>; pause and go back to the title any time, then pick "Continue" to resume from the same spot</li>
  </ul>`,
    pause: 'Paused', pauseNote: 'Your progress has been saved', resume: 'Resume', restart: 'Restart stage',
    getPlay: 'Get it on Google Play', privacy: 'Privacy policy', privacyUrl: 'https://techgym.jp/privacy-policy-en/', adSettings: 'Ad settings',
    redoWatch: '▶ Watch an ad to undo the crash', redoNote: 'Ride again from just before the crash ({n} left on this stage)', redoNext: 'Restart from here ({s})', redoLoading: 'Loading ad…', redoFail: 'The ad could not be loaded', resRedo: 'Retries {n}', shareRedo: ' (retries: {n})',
    next: 'Next stage', retry: 'Retry', share: 'Share', copied: 'Result copied to clipboard',
    shareText: '{game} {stage} {route}\nFinished {rank} (passed {passed}/{total}) · Time {time} {stars}',
    shareFinal: '\n🏆 All 21 stages completed!',
    lblPassed: 'PASSED', lblRank: 'POS', lblStamina: 'Stamina', brake: 'Brake', dash: 'Dash', draft: 'Slipstream',
    spStage: 'Special stage', spHead: 'Special stages (open from the start)', spBest: 'Personal best {t}', realTime: 'Time over the real distance <b>{t}</b>', shareReal: '\nReal-distance time {t}', spNote: 'Special stage results do not count toward the tour totals',
    stageN: 'Stage {no}', rankN: '#{n}',
    contInfo: '{stage} {from} → {to} — from km {km}',
    tourSummary: 'Finished {n} / 21 stages · Stage wins {wins} · Riders passed {passes}',
    realDist: 'Real distance {km} km → {g} km in the game (1/10)',
    climbInfo: '{cat} {name} (km {at} · {len} km · {avg}%)', sprintAt: 'Intermediate sprint at km {at}',
    building: 'Building the course: {stage}…', resumeFlash: '{stage} — continue',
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
    climbFlash: '{cat} {name}<small>{len} km · avg {avg}%</small>', lastKm: 'Last kilometre!', startFlash: '{stage}<small>{from} → {to}</small>',
    signStart: 'DÉPART  START', signFinish: 'ARRIVÉE  FINISH', signKmLeft: '{k} km to go', signKom: 'KOM {cat}', signSummit: 'Summit {k} km\n{g}%',
    signSprint: 'SPRINT', signFeed: 'FEED ZONE\nRAVITAILLEMENT', flamme: '1 km to go', dutchSign: 'DUTCH CORNER', dutchFlash: 'Dutch Corner!<small>Bend 7</small>', painted: ['GO GO GO!', 'ALMOST THERE'],
    km: '{n} km',
  },
  fr: {
    docTitle: 'À Vélo à Travers la France',
    loading: 'Chargement…',
    titleH1: 'À Vélo à Travers la France<br><span>Les 21 étapes</span>',
    sub: 'De la banlieue parisienne à Paris en passant par la Normandie, les Pyrénées et les Alpes : faites le tour de l’Hexagone en 21 étapes <b>au 1/10e de la distance</b>.<br>Combien de coureurs du peloton allez-vous dépasser ?',
    cont: 'Continuer', choose: 'Choisir une étape', howto: 'Comment jouer', reset: 'Effacer les records', lang: 'Langue',
    credit: 'Parcours original, construit à partir de lieux, de cols et de monuments réels (ce n’est le parcours d’aucune course réelle). Équipes et coureurs fictifs.<br>Jeu original, sans lien avec une course cycliste réelle ni ses organisateurs.',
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
    <li>Vous pédalez automatiquement jusqu’à <b>40 km/h</b>, sans dépenser d’énergie. <b>Le sprint ne consomme de l’énergie qu’au-dessus de 40 km/h</b> ; à zéro, impossible de sprinter au-delà de 40 km/h (elle remonte quand vous ne l’utilisez pas). Vitesse maximale en sprint : <b>80 km/h</b></li>
    <li>Calez-vous dans la roue d’un coureur (aspiration) : jusqu’à 44 km/h sans énergie, et vous récupérez plus vite</li>
    <li>Les pentes sont les vraies : lent dans les cols, 80 km/h en descente !</li>
    <li>Devant vous roulent de nombreux coureurs (échappée, peloton, gruppetto…). Votre score, c’est <b>le nombre de coureurs dépassés</b>. Dépassez-les tous pour gagner l’étape !</li>
    <li>Percuter un coureur, un îlot, une moto TV ou un spectateur sur la route, c’est la <b>chute</b>. Pas de game over : vous <b>repartez du même endroit</b> (le chrono continue)</li>
    <li>Au ravitaillement, serrez à droite et attrapez une musette tendue par le staff pour refaire le plein d’énergie</li>
    <li>Passez les sommets aux avant-postes pour marquer des points de la montagne ; sprints intermédiaires et arrivées rapportent des points</li>
    <li>Franchissez la ligne pour <b>valider</b> l’étape et débloquer la suivante. La course est <b>sauvegardée automatiquement</b> : mettez en pause, revenez à l’accueil, puis « Continuer » pour repartir du même endroit</li>
  </ul>`,
    pause: 'Pause', pauseNote: 'Progression sauvegardée', resume: 'Reprendre', restart: 'Recommencer l’étape',
    getPlay: 'Disponible sur Google Play', privacy: 'Politique de confidentialité', privacyUrl: 'https://techgym.jp/privacy-policy-en/', adSettings: 'Paramètres des annonces',
    redoWatch: '▶ Regarder une pub pour annuler la chute', redoNote: 'Repartez juste avant la chute (encore {n} sur cette étape)', redoNext: 'Repartir d’ici ({s})', redoLoading: 'Chargement de la pub…', redoFail: 'Impossible de charger la pub', resRedo: 'Reprises {n}', shareRedo: ' (reprises : {n})',
    next: 'Étape suivante', retry: 'Rejouer', share: 'Partager', copied: 'Résultat copié',
    shareText: '{game} {stage} {route}\nArrivée {rank} ({passed}/{total} dépassés) · Temps {time} {stars}',
    shareFinal: '\n🏆 Les 21 étapes terminées !',
    lblPassed: 'DÉPASSÉS', lblRank: 'PLACE', lblStamina: 'Énergie', brake: 'Frein', dash: 'Sprint', draft: 'Aspiration',
    spStage: 'Étape spéciale', spHead: 'Étapes spéciales (ouvertes dès le début)', spBest: 'Record personnel {t}', realTime: 'Temps sur la distance réelle <b>{t}</b>', shareReal: '\nTemps sur la distance réelle {t}', spNote: 'Les étapes spéciales ne comptent pas dans le classement général',
    stageN: 'Étape {no}', rankN: '{n}e',
    contInfo: '{stage} {from} → {to} — au km {km}',
    tourSummary: 'Étapes terminées {n} / 21 · Victoires {wins} · Coureurs dépassés {passes}',
    realDist: 'Distance réelle {km} km → {g} km dans le jeu (1/10e)',
    climbInfo: '{cat} {name} (km {at} · {len} km · {avg} %)', sprintAt: 'Sprint intermédiaire au km {at}',
    building: 'Construction du parcours : {stage}…', resumeFlash: '{stage} — reprise',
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
    climbFlash: '{cat} {name}<small>{len} km · moyenne {avg} %</small>', lastKm: 'Flamme rouge !', startFlash: '{stage}<small>{from} → {to}</small>',
    signStart: 'DÉPART', signFinish: 'ARRIVÉE', signKmLeft: '{k} km', signKom: 'GPM {cat}', signSummit: 'Sommet {k} km\n{g} %',
    signSprint: 'SPRINT', signFeed: 'RAVITAILLEMENT', flamme: 'Dernier km', dutchSign: 'VIRAGE DES HOLLANDAIS', dutchFlash: 'Virage des Hollandais !<small>Virage 7</small>', painted: ['ALLEZ LES GARS !', 'COURAGE !'],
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
export const catName = (c) => CAT[lang][c] || c;

// ステージの特徴 (表示用)
const TYPE = {
  ja: { flat: '平坦', hilly: '丘陵', mountain: '山岳', flatSprint: '平坦・スプリント', rolling: '起伏', extreme: '超山岳', finalSprint: '最終スプリント', climbTT: 'ヒルクライムTT', criterium: 'クリテリウム' },
  en: { flat: 'Flat', hilly: 'Hilly', mountain: 'Mountain', flatSprint: 'Flat · Sprint', rolling: 'Rolling', extreme: 'High mountain', finalSprint: 'Final sprint', climbTT: 'Hill-climb TT', criterium: 'Criterium' },
  fr: { flat: 'Plaine', hilly: 'Vallonnée', mountain: 'Montagne', flatSprint: 'Plaine · Sprint', rolling: 'Accidentée', extreme: 'Haute montagne', finalSprint: 'Sprint final', climbTT: 'Chrono en côte', criterium: 'Critérium' },
};
export const typeName = (ty) => TYPE[lang][ty] || ty;
export const kindName = (st) => TYPE[lang][st.kind || st.type] || st.type;

// ---- 地名 (ステージ): [英語・フランス語の出発地, 到着地, 地方 (英), 地方 (仏)] ----
const PLACES = {
  1: ['Versailles', 'Saint-Germain-en-Laye', 'Paris region', 'Île-de-France'],
  2: ['Rouen', 'Caen', 'Normandy', 'Normandie'],
  3: ['Orléans', 'Tours', 'Loire Valley', 'Val de Loire'],
  4: ['Saint-Malo', 'Mûr-de-Bretagne', 'Brittany', 'Bretagne'],
  5: ['La Rochelle', 'Bordeaux', 'Bordeaux', 'Bordelais'],
  6: ['Agen', 'Toulouse', 'Toulouse', 'Toulouse'],
  7: ['Pau', 'Luz Ardiden', 'Pyrenees', 'Pyrénées'],
  8: ['Saint-Girons', 'Ordino-Arcalís', 'Andorra', 'Andorre'],
  9: ['Perpignan', 'Montpellier', 'Mediterranean coast', 'Côte méditerranéenne'],
  10: ['Nîmes', 'Avignon', 'Provence', 'Provence'],
  11: ['Carpentras', 'Mont Ventoux', 'Mont Ventoux', 'Mont Ventoux'],
  12: ['Valence', 'Lyon', 'Lyon', 'Lyon'],
  13: ['Grenoble', "Alpe d'Huez", 'Alps', 'Alpes'],
  14: ['Megève', 'Chamonix', 'Chamonix', 'Chamonix'],
  15: ['Chamonix', 'Semnoz (Annecy)', 'Annecy', 'Annecy'],
  16: ['Mâcon', 'Dijon', 'Burgundy', 'Bourgogne'],
  17: ['Troyes', 'Reims', 'Champagne', 'Champagne'],
  18: ['Strasbourg', 'Grand Ballon', 'Alsace', 'Alsace'],
  19: ['Nancy', 'Metz', 'Lorraine', 'Lorraine'],
  20: ['Soissons', 'Chantilly', 'Chantilly', 'Chantilly'],
  21: ['Chantilly', 'Paris', 'Paris', 'Paris'],
  22: ['Le Bourg-d’Oisans', 'Alpe d’Huez', 'Alps', 'Alpes'],
  23: ['Saitama-Shintoshin', 'Saitama Super Arena', 'Saitama', 'Saitama'],
};
export function fromName(st) { return lang === 'ja' ? st.from : PLACES[st.no][0]; }
export function toName(st) { return lang === 'ja' ? st.to : PLACES[st.no][1]; }
export function stageLabel(st) { return st.special ? t('spStage') : t('stageN', { no: st.no }); }
export function regionName(st) { return lang === 'ja' ? st.region : PLACES[st.no][lang === 'fr' ? 3 : 2]; }

// ---- 峠の名前 (英語・フランス語は現地のつづり) ----
const CLIMBS = {
  'コート・ド・カントルー': 'Côte de Canteleu', 'コート・デトルタ': "Côte d'Étretat", 'モン・パンソン': 'Mont Pinçon',
  'モン・ベレール': 'Mont Bel-Air', 'ミュール＝ド＝ブルターニュ': 'Mûr-de-Bretagne',
  'コート・ド・レクトゥール': 'Côte de Lectoure', 'コート・ド・ジモン': 'Côte de Gimont', 'コート・ド・ピブラック': 'Côte de Pibrac',
  'オービスク峠': "Col d'Aubisque", 'スロール峠': 'Col du Soulor', 'リュズ・アルディダン': 'Luz Ardiden',
  'コル・ド・ポール': 'Col de Port', 'ポール・ダンヴァリラ': "Port d'Envalira", 'オルディノ＝アルカリス': 'Ordino-Arcalís',
  'モン・サン＝クレール': 'Mont Saint-Clair', 'レ・ボー＝ド＝プロヴァンス': 'Les Baux-de-Provence', 'モンタニェット': 'La Montagnette',
  'コル・ド・ミュール': 'Col de Murs', 'モン・ヴァントゥー（ソー側）': 'Mont Ventoux (from Sault)', 'モン・ヴァントゥー': 'Mont Ventoux',
  'ラフレーの坂': 'Côte de Laffrey', 'コル・ド・ラ・モルト': 'Col de la Morte', 'ラルプ・デュエズ': "Alpe d'Huez",
  'アラヴィス峠': 'Col des Aravis', 'コロンビエール峠': 'Col de la Colombière', 'コル・ド・ロム': 'Col de Romme', 'プラトー・ダシー': "Plateau d'Assy",
  'クロワ・フリ峠': 'Col de la Croix Fry', 'フォルクラ・ド・モンマン峠': 'Col de la Forclaz de Montmin', 'スムノー': 'Semnoz',
  'コート・ド・ミュティニー': 'Côte de Mutigny', 'コート・ド・オーヴィレール': "Côte d'Hautvillers", 'モンターニュ・ド・ランス': 'Montagne de Reims',
  'シャン・デュ・フー': 'Champ du Feu', 'シュルクト峠': 'Col de la Schlucht', 'グラン・バロン': 'Grand Ballon',
};
export const climbName = (n) => {
  if (lang === 'ja') return n;
  const s = CLIMBS[n] || n;
  return lang === 'fr' ? s.replace('(from Sault)', '(par Sault)') : s;
};

// ---- 名所 ----
const LM = {
  ja: {
    stgermain: 'サン＝ジェルマン＝アン＝レー城', caen: 'カーンの男子修道院 (サン・テティエンヌ教会)', orleans: 'オルレアンのサント・クロワ大聖堂', blois: 'ブロワ城', amboise: 'アンボワーズ城', tours: 'トゥールのサン・ガシアン大聖堂', cognac: 'コニャック城', winechateau: 'ワインのシャトー', castillet: 'ペルピニャンのカスティエ', narbonne: 'ナルボンヌのサン・ジュスト大聖堂', lyon: 'リヨンのサン・ジャン大聖堂', annecy: 'アヌシーのパレ・ド・リル', closvougeot: 'クロ・ヴージョ城', dijon: 'ディジョンのブルゴーニュ公宮殿', reims: 'ランス大聖堂', metz: 'メス大聖堂', soissons: 'ソワソン大聖堂', compiegne: 'コンピエーニュ城',
    versailles: 'ヴェルサイユ宮殿', rouen: 'ルーアン大聖堂', etretat: 'エトルタの断崖', pontnormandie: 'ノルマンディー橋', chambord: 'シャンボール城', chenonceau: 'シュノンソー城',
    ramparts: 'サン＝マロの城壁', lighthouse: '灯台', menhir: 'メンヒル（巨石）', larochelle: 'ラ・ロシェルの旧港の塔', sernin: 'サン・セルナン大聖堂', capitole: 'キャピトル（トゥールーズ市庁舎）',
    bikes: 'オービスク峠の巨大な自転車', romanesque: 'ロマネスク様式の教会', flamingos: 'フラミンゴの群れ', pontdugard: 'ポン・デュ・ガール', lesbaux: 'レ・ボーの城塞跡', papes: '教皇庁宮殿', pontavignon: 'アヴィニョンの橋',
    ventoux: 'ヴァントゥー山頂の観測所', fourviere: 'フルヴィエール大聖堂', bastille: 'バスティーユ要塞のロープウェイ', aiguillemidi: 'エギーユ・デュ・ミディ', glacier: 'ボソン氷河', hospices: 'オスピス・ド・ボーヌ',
    champagnehouse: 'シャンパーニュ大通りのメゾン', windmill: 'ヴェルズネーの風車', strasbourg: 'ストラスブール大聖堂', koenigsbourg: 'オー・クニグスブール城', stanislas: 'スタニスラス広場', chantilly: 'シャンティイ城',
    notredame: 'ノートルダム大聖堂', chateau: '城', castle: '古城', cathedral: '大聖堂', church: '村の教会', arena: 'ニームの円形闘技場', bourse: 'ブルス広場', miroir: '水鏡', pontdepierre: 'ピエール橋',
    skistation: 'スキーリゾート', radar: 'グラン・バロンのレーダー', alsace: 'アルザスの木組みの家', montblanc: 'モンブラン', chateaupau: 'ポー城', opera: 'コメディ広場のオペラ座', palace: 'ブルゴーニュ公宮殿',
    superarena: 'さいたまスーパーアリーナ', arenathru: 'さいたまスーパーアリーナを通り抜け！', devil: '悪魔の仮装の応援者！', shintoshin: 'さいたま新都心のビル群', keyaki: 'けやきひろば', torii: '氷川神社の大鳥居', eiffel: 'エッフェル塔', arc: '凱旋門', sacrecoeur: 'サクレ・クール寺院', louvre: 'ルーヴル美術館', cows: 'ノルマンディーの牛',
  },
  en: {
    stgermain: 'Château de Saint-Germain-en-Laye', caen: "Abbaye aux Hommes, Caen", orleans: 'Orléans Cathedral', blois: 'Château de Blois', amboise: "Château d'Amboise", tours: 'Tours Cathedral', cognac: 'Château de Cognac', winechateau: 'Wine château', castillet: 'Le Castillet, Perpignan', narbonne: 'Narbonne Cathedral', lyon: 'Lyon Cathedral', annecy: "Palais de l'Isle, Annecy", closvougeot: 'Château du Clos de Vougeot', dijon: 'Palace of the Dukes of Burgundy', reims: 'Reims Cathedral', metz: 'Metz Cathedral', soissons: 'Soissons Cathedral', compiegne: 'Château de Compiègne',
    versailles: 'Palace of Versailles', rouen: 'Rouen Cathedral', etretat: 'Cliffs of Étretat', pontnormandie: 'Pont de Normandie', chambord: 'Château de Chambord', chenonceau: 'Château de Chenonceau',
    ramparts: 'Ramparts of Saint-Malo', lighthouse: 'Lighthouse', menhir: 'Standing stone', larochelle: 'Towers of La Rochelle', sernin: 'Basilica of Saint-Sernin', capitole: 'Capitole de Toulouse',
    bikes: 'Giant bikes of the Aubisque', romanesque: 'Romanesque church', flamingos: 'Flamingos', pontdugard: 'Pont du Gard', lesbaux: 'Castle ruins of Les Baux', papes: "Palais des Papes", pontavignon: "Pont d'Avignon",
    ventoux: 'Ventoux summit station', fourviere: 'Basilica of Fourvière', bastille: 'Grenoble Bastille cable car', aiguillemidi: 'Aiguille du Midi', glacier: 'Bossons Glacier', hospices: 'Hospices de Beaune',
    champagnehouse: 'Champagne houses', windmill: 'Verzenay windmill', strasbourg: 'Strasbourg Cathedral', koenigsbourg: 'Haut-Kœnigsbourg Castle', stanislas: 'Place Stanislas', chantilly: 'Château de Chantilly',
    notredame: 'Notre-Dame de Paris', chateau: 'Château', castle: 'Old castle', cathedral: 'Cathedral', church: 'Village church', arena: 'Arena of Nîmes', bourse: 'Place de la Bourse', miroir: "Miroir d'eau", pontdepierre: 'Pont de Pierre',
    skistation: 'Ski resort', radar: 'Grand Ballon radar', alsace: 'Alsatian half-timbered houses', montblanc: 'Mont Blanc', chateaupau: 'Château de Pau', opera: 'Opéra Comédie', palace: 'Palace of the Dukes of Burgundy',
    superarena: 'Saitama Super Arena', arenathru: 'Straight through the Saitama Super Arena!', devil: 'The devil fan!', shintoshin: 'Saitama-Shintoshin towers', keyaki: 'Keyaki Hiroba', torii: 'Great torii of Hikawa Shrine', eiffel: 'Eiffel Tower', arc: 'Arc de Triomphe', sacrecoeur: 'Sacré-Cœur Basilica', louvre: 'The Louvre', cows: 'Normandy cows',
  },
  fr: {
    stgermain: 'Château de Saint-Germain-en-Laye', caen: 'Abbaye aux Hommes', orleans: 'Cathédrale d’Orléans', blois: 'Château de Blois', amboise: 'Château d’Amboise', tours: 'Cathédrale de Tours', cognac: 'Château de Cognac', winechateau: 'Château viticole', castillet: 'Le Castillet', narbonne: 'Cathédrale de Narbonne', lyon: 'Cathédrale Saint-Jean de Lyon', annecy: 'Palais de l’Isle', closvougeot: 'Château du Clos de Vougeot', dijon: 'Palais des ducs de Bourgogne', reims: 'Cathédrale de Reims', metz: 'Cathédrale de Metz', soissons: 'Cathédrale de Soissons', compiegne: 'Château de Compiègne',
    versailles: 'Château de Versailles', rouen: 'Cathédrale de Rouen', etretat: 'Falaises d’Étretat', pontnormandie: 'Pont de Normandie', chambord: 'Château de Chambord', chenonceau: 'Château de Chenonceau',
    ramparts: 'Remparts de Saint-Malo', lighthouse: 'Phare', menhir: 'Menhir', larochelle: 'Tours de La Rochelle', sernin: 'Basilique Saint-Sernin', capitole: 'Capitole de Toulouse',
    bikes: 'Vélos géants de l’Aubisque', romanesque: 'Église romane', flamingos: 'Flamants roses', pontdugard: 'Pont du Gard', lesbaux: 'Château des Baux', papes: 'Palais des Papes', pontavignon: 'Pont d’Avignon',
    ventoux: 'Sommet du Ventoux', fourviere: 'Basilique de Fourvière', bastille: 'Téléphérique de la Bastille', aiguillemidi: 'Aiguille du Midi', glacier: 'Glacier des Bossons', hospices: 'Hospices de Beaune',
    champagnehouse: 'Maisons de Champagne', windmill: 'Moulin de Verzenay', strasbourg: 'Cathédrale de Strasbourg', koenigsbourg: 'Château du Haut-Kœnigsbourg', stanislas: 'Place Stanislas', chantilly: 'Château de Chantilly',
    notredame: 'Notre-Dame de Paris', chateau: 'Château', castle: 'Château fort', cathedral: 'Cathédrale', church: 'Église du village', arena: 'Arènes de Nîmes', bourse: 'Place de la Bourse', miroir: 'Miroir d’eau', pontdepierre: 'Pont de pierre',
    skistation: 'Station de ski', radar: 'Radar du Grand Ballon', alsace: 'Maisons à colombages', montblanc: 'Mont Blanc', chateaupau: 'Château de Pau', opera: 'Opéra Comédie', palace: 'Palais des ducs de Bourgogne',
    superarena: 'Saitama Super Arena', arenathru: 'À travers la Saitama Super Arena !', devil: 'Le supporter diable !', shintoshin: 'Tours de Saitama-Shintoshin', keyaki: 'Place Keyaki', torii: 'Torii du sanctuaire Hikawa', eiffel: 'Tour Eiffel', arc: 'Arc de Triomphe', sacrecoeur: 'Basilique du Sacré-Cœur', louvre: 'Musée du Louvre', cows: 'Vaches normandes',
  },
};
export const lmName = (k) => LM[lang][k];

// ---- ステージの説明 ----
const DESC = {
  en: [
    'Start in front of the golden gates of the Palace of Versailles, follow the loops of the Seine, and finish with a bunch sprint!',
    'From the cathedral city of Rouen to Étretat, famous for its white cliffs and sea arches. Past the Pont de Normandie and over the hills to Caen.',
    'The Loire Valley, "the Garden of France": Chambord, Blois and Chenonceau spanning the river. A flat day among the châteaux.',
    'From the walled port of Saint-Malo along the Emerald Coast into the granite villages and standing stones of inland Brittany, finishing on the steep "Mûr".',
    'From La Rochelle and its two harbour towers, through Cognac to the vineyards and châteaux of Bordeaux. Sprint on the banks of the Garonne.',
    'Over the sunflower-covered hills of Gascony to Toulouse, the "Pink City" of glowing brick, with the Basilica of Saint-Sernin and the Capitole.',
    "Into the Pyrenees: over the Col d'Aubisque (16.6 km, 7.1%) with its giant bikes, then up the hairpins to the summit finish at Luz Ardiden.",
    "Over the highest paved pass in the Pyrenees, the Port d'Envalira at 2,408 m, into the mountain principality of Andorra, then the HC climb to Ordino-Arcalís.",
    'A coastal stage between the blue Mediterranean and lagoons full of flamingos. The steep Mont Saint-Clair in Sète is the one hurdle.',
    'From the Roman arena of Nîmes to the Pont du Gard aqueduct, through lavender, olive groves and the rocky village of Les Baux, to the papal city of Avignon.',
    'Mont Ventoux, the "Giant of Provence", twice! Up from lavender-scented Sault, then the hardest side from Bédoin (21.4 km, 7.5%) to a lunar summit of white stone.',
    'North along the Rhône through the Côtes du Rhône vineyards to Lyon, capital of gastronomy, with the Basilica of Fourvière watching the sprint.',
    'From Grenoble, gateway to the Alps, to the legendary 21 hairpins of Alpe d’Huez (13.8 km, 8.1%), each bend marked with its number. Bend 7 is the all-orange Dutch Corner.',
    'Four passes in one high-mountain day, finishing at Chamonix below Mont Blanc (4,809 m), its glaciers and the Aiguille du Midi.',
    'To Lake Annecy, said to be the clearest lake in Europe. Over the Col de la Forclaz above the water, then straight up from the lakeshore to the Semnoz.',
    'North through the world-famous vineyards of Burgundy, past the colourful tiled roofs of the Hospices de Beaune, to a sprint in Dijon.',
    'The home of champagne. Steep vineyard climbs, the champagne houses of Épernay, and a finish at Reims Cathedral, where the kings of France were crowned.',
    'From Strasbourg and its red sandstone cathedral, through colourful half-timbered villages into the Vosges, finishing on the highest summit, the Grand Ballon.',
    'From the golden gates of Place Stanislas in Nancy along the Moselle to Metz, city of stained glass.',
    'Through the forest of Compiègne to Chantilly, famous for its château and racecourse. Sprint in front of the château on its lake.',
    'The final day. Under the Arc de Triomphe, past the Louvre, the Seine and Notre-Dame, for one last sprint below the Eiffel Tower!',
    'A hill-climb time trial on the legendary climb alone. From Le Bourg-d’Oisans up the 21 numbered hairpins to the summit finish at Alpe d’Huez (13.8 km, avg 8.1%). Bend 7 is the famous Dutch Corner, painted orange right down to the road. Chase a record with your time converted to the real distance!',
    'A criterium through the streets of Saitama-Shintoshin in Japan. Wide roads between the towers, riding straight through the Saitama Super Arena, and a bunch sprint in front of the arena!',
  ],
  fr: [
    'Départ devant les grilles dorées du château de Versailles, puis les méandres de la Seine et une arrivée au sprint massif !',
    'De Rouen, ville de la cathédrale, à Étretat et ses falaises blanches. Vue sur le pont de Normandie, puis les collines jusqu’à Caen.',
    'Le Val de Loire, « jardin de la France » : Chambord, Blois et Chenonceau enjambant la rivière. Une étape de plaine au fil des châteaux.',
    'De la cité corsaire de Saint-Malo par la Côte d’Émeraude, vers les villages de granit et les menhirs de l’intérieur, avant le terrible « Mûr ».',
    'De La Rochelle et ses deux tours, par Cognac, jusqu’aux vignobles et châteaux du Bordelais. Sprint au bord de la Garonne.',
    'Les collines de Gascogne couvertes de tournesols, puis Toulouse, la « Ville rose » de brique, avec la basilique Saint-Sernin et le Capitole.',
    'Entrée dans les Pyrénées : le col d’Aubisque (16,6 km à 7,1 %) et ses vélos géants, puis les lacets jusqu’à l’arrivée au sommet de Luz Ardiden.',
    'Par le plus haut col routier des Pyrénées, le Port d’Envalira (2 408 m), jusqu’en Andorre, puis la montée hors catégorie d’Ordino-Arcalís.',
    'Une étape côtière entre la Méditerranée et des étangs peuplés de flamants roses. Le mont Saint-Clair de Sète est la seule difficulté.',
    'Des arènes de Nîmes au Pont du Gard, parmi la lavande, les oliviers et le village perché des Baux, jusqu’à la cité des papes, Avignon.',
    'Le Mont Ventoux, « Géant de Provence », deux fois ! Par Sault et sa lavande, puis par Bédoin, le versant le plus dur (21,4 km à 7,5 %), vers un sommet lunaire de pierre blanche.',
    'Le long du Rhône et des vignobles des Côtes du Rhône jusqu’à Lyon, capitale de la gastronomie, sous le regard de Fourvière.',
    'De Grenoble, porte des Alpes, aux 21 virages mythiques de l’Alpe d’Huez (13,8 km à 8,1 %), chacun avec son numéro. Le virage 7, c’est le virage des Hollandais, tout en orange.',
    'Quatre cols en une journée de haute montagne, arrivée à Chamonix au pied du Mont Blanc (4 809 m), de ses glaciers et de l’Aiguille du Midi.',
    'Vers le lac d’Annecy, réputé le plus pur d’Europe. Le col de la Forclaz au-dessus du lac, puis la montée directe du Semnoz.',
    'Plein nord à travers les vignobles de Bourgogne, devant les toits colorés des Hospices de Beaune, jusqu’au sprint à Dijon.',
    'Le pays du champagne. Des côtes raides dans les vignes, les maisons de champagne d’Épernay, et l’arrivée à la cathédrale de Reims, où étaient sacrés les rois de France.',
    'De Strasbourg et sa cathédrale de grès rose, par les villages à colombages jusqu’aux Vosges, avec l’arrivée au sommet du Grand Ballon.',
    'Des grilles dorées de la place Stanislas à Nancy, le long de la Moselle, jusqu’à Metz et ses vitraux.',
    'À travers la forêt de Compiègne jusqu’à Chantilly, célèbre pour son château et son hippodrome. Sprint devant le château sur l’eau.',
    'Le dernier jour. Sous l’Arc de Triomphe, devant le Louvre, la Seine et Notre-Dame, pour un ultime sprint au pied de la tour Eiffel !',
    'Un chrono en côte sur la seule montée mythique. Du Bourg-d’Oisans, par les 21 virages numérotés, jusqu’au sommet de l’Alpe d’Huez (13,8 km à 8,1 %). Le virage 7, c’est le célèbre virage des Hollandais, orange jusqu’au bitume. Visez un record avec le temps ramené à la distance réelle !',
    'Un critérium dans les rues de Saitama-Shintoshin, au Japon. De larges avenues entre les tours, une traversée de la Saitama Super Arena et un sprint massif devant l’arène !',
  ],
};
export const descText = (st) => (lang === 'ja' ? st.desc : DESC[lang][st.no - 1]);
