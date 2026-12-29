# フランス自転車大冒険（Pedal Across France / À Vélo à Travers la France）

パリ郊外からノルマンディー、ピレネー、アルプスを回ってパリへ。フランスを一周するオリジナルの全21ステージを、**距離1/10**で走るブラウザ3Dゲームです（three.js）。
前を走る大集団（逃げ・追走・メイン集団・グルペット…）を **何人抜けるか** がスコア。

15言語に対応: 日本語 / English / Español / Português (BR) / Deutsch / Français / Italiano / 한국어 / 繁體中文 / Bahasa Indonesia / Русский / Tiếng Việt / Türkçe / ไทย / العربية。端末（ブラウザ）の言語で自動選択し、タイトル画面で切り替え。URL の `?lang=de` などでも指定できる。アラビア語は右から左の表示（走行画面と操作ボタンの並びはそのまま）。

### 文言の追加・修正
- 画面の文言はすべて `lang/<言語コード>.js` にある（コードの中には書かない）。基準は `lang/en.js`。
- 文言を直したら `node scripts/check-lang.mjs` で、キーの抜け・`{置き換え}`・HTML タグ・ステージ説明の数をチェックする。
- Android のアプリ名（ホーム画面）は各言語ファイルの `appName`。変えたら `node scripts/gen-android-strings.mjs` で `android/app/src/main/res/values-*/strings.xml` を作り直す（日本語は `values/`）。

## 遊ぶ

- Web 版: https://techgymjp.github.io/france/
- 手元で動かす: このフォルダで `python3 -m http.server 8000` → http://localhost:8000/ （ES Modules を使うので `file://` では動きません）

## Android アプリ

Capacitor で Web 版のファイルをアプリに同梱しています（オフラインで遊べます）。パッケージ名は `jp.techgym.france`、横画面固定。

- 動作確認用 APK（テスト広告）: https://github.com/techgymjp/france/releases/tag/android-latest
- APK を直接: https://github.com/techgymjp/france/releases/latest/download/france-ride.apk

<img src="docs/apk-qr.png" width="200" alt="Android 版のリリース画面の QR コード">

- ビルドは GitHub Actions（`.github/workflows/android.yml`）。`main` に push すると、上のリリース画面の APK が差し替わります
- GitHub Secrets（`ANDROID_KEYSTORE_BASE64`・`ANDROID_KEYSTORE_PASSWORD`・`ANDROID_KEY_ALIAS`・`ANDROID_KEY_PASSWORD`）を登録すると、Google Play 用の署名付き AAB（本番広告）も Artifacts に出ます
- 広告（`js/ads.js`）
  - バナー: タイトル画面と結果画面だけ（プレイ中・ポーズ・遊び方・ステージ選択には出さない）
  - 全画面広告: ステージを走り終えたあと、結果画面から「次へ」「もう一度」「タイトルへ」に進むときだけ。起動直後と、前の全画面広告から4分たっていないときは出さない（AdMob の「コンテンツより広告が多い」警告への対応）
  - リワード広告: 落車したときに見ると、落車の約3秒前から走り直せる（1 ステージ 5 回まで。結果とシェア文に「やり直し」の回数）
- 本番の広告ユニット ID は `js/ads.js` の `production`、AdMob のアプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id`（今はどちらも Google のテスト用）
- Android の戻るボタン: プレイ中はポーズ（ポーズ中なら再開）、各画面では一つ前へ、タイトル・結果画面ではアプリを閉じる
- アプリは `npm run build:app` で作ります。Web 版だけの部分（`?debug`・`?unlock` などの確認用のパラメータ）は `// web-only:start` 〜 `// web-only:end` の目印で囲み、アプリ用のビルドでは取り除きます
- アイコンの元絵は `assets/icon.svg`

手元でビルドするとき（Android Studio が必要）:

```sh
npm ci
npm run android:sync
npm run android:open
```

## 操作（皇居一周と同じ）

| | パソコン | スマホ |
|---|---|---|
| 右・左 | ← → ／ A D | ◀ ▶ |
| ブレーキ | ↓ ／ S | ブレーキ |
| ダッシュ | ↑ ／ W ／ Space | ダッシュ |
| ポーズ | P ／ Esc | ❚❚ |

- 40km/h までは自動でこぎ、体力を使いません。ダッシュで 40km/h を超えるときだけ体力を使います（ゼロになると離すまで 40km/h 超えのダッシュ不可）。ダッシュの最高は 80km/h
- 前の選手の真後ろ（スリップストリーム）では体力を使わず 44km/h まで、体力の回復も速い
- 前の選手に勢いよく追突、中央分離帯・中継バイク・はみ出した観客に当たると落車。ゲームオーバーにはならず、その地点から再スタート
- 補給所で右端のスタッフからサコッシュを受け取ると体力満タン
- ゴールでクリア → 次のステージが開く。走行中は自動セーブ（3秒ごと・ポーズ時・タブを離れたとき）。タイトルの「つづきから」で同じ地点から再開

## コースの作り方

- 全21ステージはオリジナルのルートです（実在の大会のルートではありません）。地方の順番: パリ郊外 → ノルマンディー → ロワール → ブルターニュ → ボルドー → トゥールーズ → ピレネー → アンドラ周辺 → 地中海沿岸 → プロヴァンス → モン・ヴァントゥー → リヨン → アルプス → シャモニー → アヌシー → ブルゴーニュ → シャンパーニュ → アルザス → ロレーヌ → シャンティイ → パリ
- スペシャルステージ（最初から選べる・本編の累計には入らない）
  - ラルプ・デュエズ: ル・ブール＝ドアザンから21のヘアピンを上るヒルクライム個人TT（13.8km・8.1%）。結果には「実際の距離に換算したタイム」（ゲームのタイム×10）も表示
  - さいたまコース: さいたま新都心の街を走るクリテリウム（さいたまスーパーアリーナの中を通り抜け、けやきひろば・氷川神社の大鳥居など）
  - ラルプ・デュエズ（スペシャル・第13ステージ）の7番ヘアピンはオレンジ一色の「オランダ人コーナー」。さいたま・ラルプ・デュエズには悪魔の仮装をした応援者も登場
- `js/stages.js` に各ステージの「km 地点と標高」（峠のふもと・頂上・町）を書き、距離と標高差をどちらも 1/10 にしています（峠の勾配は実在の峠とほぼ同じ）
- 道の曲がりはステージごとの「くねり度」から生成し、ラルプ・デュエズの21のヘアピンなどは回数と区間を合わせています
- 景色は地域ごとのプリセット（畑・ブドウ畑・ラベンダー・ひまわり・森・雪山・海・湖・川）と、名所の3Dモデル（ヴェルサイユ宮殿、エトルタの断崖、シャンボール城、ポン・デュ・ガール、教皇庁宮殿、ヴァントゥー山頂、エギーユ・デュ・ミディ、ストラスブール大聖堂、エッフェル塔など）
- 町並みは地方ごとの家（パリのオスマン様式、ノルマンディー・アルザスの木組み、ブルターニュの花崗岩、トゥールーズのレンガ、プロヴァンスの黄土色の壁、山のシャレー…）を `js/buildings.js` で作っています

## ファイル

- `js/stages.js` 21ステージのデータ ／ `js/course.js` 高低図と道の形 ／ `js/race.js` 選手・当たり判定・セーブ（描画なし、node でも動く）
- `js/world.js` 3D の景色 ／ `js/models.js` 選手・名所のモデル ／ `js/main.js` 画面・操作・セーブ ／ `js/audio.js` 効果音・BGM ／ `js/people.js` 選手と観客のモデル ／ `js/buildings.js` 町並み ／ `js/trees.js` 木 ／ `js/i18n.js` 言語の選択と文言の取り出し ／ `lang/*.js` 15言語の文言

チーム・選手は架空です。本作はオリジナル作品で、実在の自転車レース大会やその主催者とは関係ありません。大会名・ロゴなどの商標は使っていません。three.js は MIT ライセンス（`vendor/three.LICENSE`）。

## BGM

`audio/` の3曲はこのリポジトリのオリジナル曲で、`tools/make_bgm.py`（numpy + ffmpeg）で合成しています。ゲーム開始前（タイトル画面の前）に全部読み込みます。

- campagne: 田園・平坦ステージ（ミュゼット風のワルツ、アコーディオン）
- montagne: 山岳ステージ（ホルンと弦楽器）
- chrono: タイムトライアル

## 確認用のパラメータ

- `?unlock` … 記録を変えずに、全21ステージを選べるようにする（例: https://techgymjp.github.io/france/?unlock ）
- `?debug` … `?unlock` と同じく全ステージを選べるうえ、開発者ツールから `game` / `world` を触れる
- 名所の一覧（確認用）: https://techgymjp.github.io/france/tools/landmarks.html （全名所の3Dモデルを斜め前・斜め後ろから描いて並べる）
