// lang/<code>.js の appName と docTitle から、Android のアプリ名
// (res/values-<qualifier>/strings.xml) を作る。ja は values/ (既定) なので作らない。
// 使い方: node scripts/gen-android-strings.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// 言語コード → Android のリソース修飾子（インドネシア語は Android では "in"）
const MAP = { en: ['en'], es: ['es'], pt: ['pt'], de: ['de'], fr: ['fr'], it: ['it'], ko: ['ko'],
  'zh-TW': ['zh-rTW', 'zh-rHK', 'b+zh+Hant'], id: ['in'], ru: ['ru'], vi: ['vi'], tr: ['tr'], th: ['th'], ar: ['ar'] };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'").replace(/"/g, '\\"');

for (const [code, quals] of Object.entries(MAP)) {
  const p = (await import(pathToFileURL(join(root, 'lang', code + '.js')))).default;
  const xml = `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <!-- scripts/gen-android-strings.mjs が lang/${code}.js から作るファイル。直接書き換えない -->
    <string name="app_name">${esc(p.appName)}</string>
    <string name="title_activity_main">${esc(p.ui.docTitle)}</string>
</resources>
`;
  for (const q of quals) {
    const f = join(root, 'android/app/src/main/res', 'values-' + q, 'strings.xml');
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, xml);
  }
}
console.log('done');
