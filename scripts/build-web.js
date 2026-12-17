// Web 版とアプリ（Android）に使うファイルを www/ にまとめる。アプリ用は --app を付ける
// (GitHub Pages はリポジトリをそのまま公開しているので、Web 版には www/ を使わない)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of ['index.html', 'css', 'js', 'lang', 'vendor', 'audio', 'ads-config.js', 'build-info.js']) {
  const src = path.join(root, item);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(out, item), { recursive: true });
}
// Google Play 用のビルドでは本番の広告を使う
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
fs.writeFileSync(path.join(out, 'ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
// タイトル画面に出すバージョン（CI では VERSION_NAME / VERSION_CODE を使う）
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = process.env.VERSION_CODE ? `v${process.env.VERSION_NAME || pkg.version} (build ${process.env.VERSION_CODE})` : 'dev';
fs.writeFileSync(path.join(out, 'build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);
// アプリ用のビルド: Web 版だけの部分（確認用の ?debug ?unlock、カメラの確認用など）をファイルから取り除く。
// 非表示にするだけだと「審査で見えない機能」が入ったままになるため。
//   HTML: <!-- web-only --> … <!-- /web-only -->
//   JS:   // web-only:start … // web-only:end (行ごと)
const app = process.argv.includes('--app');
if (app) {
  const files = [];
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) { if (f !== 'vendor' && f !== 'audio') walk(q); } else if (/\.(html|js|css)$/.test(f)) files.push(q); } };
  walk(out);
  let n = 0;
  for (const f of files) {
    let s = fs.readFileSync(f, 'utf8');
    const before = s;
    s = s.replace(/[ \t]*<!-- web-only -->[\s\S]*?<!-- \/web-only -->[ \t]*\n?/g, '');
    s = s.replace(/^[ \t]*\/\/ web-only:start[\s\S]*?^[ \t]*\/\/ web-only:end[ \t]*\n/gm, '');
    if (s !== before) { fs.writeFileSync(f, s); n++; }
  }
  if (!n) { console.error('web-only の目印が見つかりません'); process.exit(1); }
  // 取り残しがあればビルドを止める
  const bad = [/web-only/, /location\.search/, /window\.dbgCam/];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const re of bad) if (re.test(s)) { console.error(`アプリ用のビルドに Web 版だけの部分が残っています: ${path.relative(root, f)} (${re})`); process.exit(1); }
  }
}
console.log(`built web assets into www/ (${app ? 'app' : 'web'}, ads: ${mode}, version: ${version})`);
