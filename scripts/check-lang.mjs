// 言語ファイルの点検: node scripts/check-lang.mjs [言語コード...]
// en.js とキーがそろっているか、{変数}・HTML タグ・改行の数が同じか、配列の長さが同じかを調べる
import en from '../lang/en.js';
const codes = process.argv.slice(2).length ? process.argv.slice(2) : ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
let bad = 0;
const err = (c, m) => { bad++; console.log(`[${c}] ${m}`); };
const vars = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(',');
const tags = (s) => (String(s).match(/<\/?[a-z0-9]+/gi) || []).map((x) => x.toLowerCase()).sort().join(',');
const nl = (s) => (String(s).match(/\n/g) || []).length;
for (const c of codes) {
  let L;
  try { L = (await import(`../lang/${c}.js`)).default; } catch (e) { err(c, 'cannot load: ' + e.message); continue; }
  if (L.code !== c) err(c, `code is ${L.code}`);
  if (!L.name) err(c, 'no name');
  if (!['ltr', 'rtl'].includes(L.dir)) err(c, 'dir must be ltr or rtl');
  if (typeof L.rank !== 'function' || typeof L.rank(3) !== 'string') err(c, 'rank must be a function returning a string');
  if (c !== 'ja' && c !== 'en' && c !== 'fr' && !L.appName) err(c, 'no appName');
  for (const part of ['ui', 'cat', 'type', 'places', 'climbs', 'lm']) {
    const E = en[part], X = L[part] || {};
    for (const k of Object.keys(E)) {
      if (!(k in X)) { err(c, `${part}.${k} missing`); continue; }
      const a = E[k], b = X[k];
      if (Array.isArray(a)) { if (!Array.isArray(b) || b.length !== a.length) err(c, `${part}.${k} must be an array of ${a.length}`); else b.forEach((s, i) => { if (!String(s).trim()) err(c, `${part}.${k}[${i}] empty`); }); continue; }
      if (typeof b !== 'string' || !b.trim()) { err(c, `${part}.${k} empty`); continue; }
      if (vars(a) !== vars(b)) err(c, `${part}.${k} placeholders ${vars(a)} vs ${vars(b)}`);
      if (part === 'ui' && tags(a) !== tags(b)) err(c, `${part}.${k} html tags differ`);
      if (part === 'ui' && nl(a) !== nl(b) && !String(a).startsWith('<')) console.log(`[${c}] (note) ${part}.${k} line breaks ${nl(a)} vs ${nl(b)}`);
    }
    for (const k of Object.keys(X)) if (!(k in E)) err(c, `${part}.${k} is extra`);
  }
  if (!Array.isArray(L.desc) || L.desc.length !== en.desc.length) err(c, `desc must have ${en.desc.length} items`);
  else L.desc.forEach((s, i) => { if (!String(s).trim()) err(c, `desc[${i}] empty`); });
}
console.log(bad ? `${bad} problem(s)` : 'OK');
process.exit(bad ? 1 : 0);
