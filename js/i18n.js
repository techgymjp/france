// 言語の切り替え。文言はすべて lang/<言語>.js にある (この中には書かない)
import ja from '../lang/ja.js';
import en from '../lang/en.js';
import es from '../lang/es.js';
import pt from '../lang/pt.js';
import de from '../lang/de.js';
import fr from '../lang/fr.js';
import it from '../lang/it.js';
import ko from '../lang/ko.js';
import zhTW from '../lang/zh-TW.js';
import id from '../lang/id.js';
import ru from '../lang/ru.js';
import vi from '../lang/vi.js';
import tr from '../lang/tr.js';
import th from '../lang/th.js';
import ar from '../lang/ar.js';

const PACKS = [ja, en, es, pt, de, fr, it, ko, zhTW, id, ru, vi, tr, th, ar];
const BY = Object.fromEntries(PACKS.map((p) => [p.code, p]));
export const LANGS = PACKS.map((p) => p.code);
export const LANG_NAMES = Object.fromEntries(PACKS.map((p) => [p.code, p.name]));

// 端末・ブラウザの言語 (ja-JP, pt-BR, zh-Hant-TW など) → このゲームの言語
export function matchLang(s) {
  if (!s) return null;
  const v = String(s).toLowerCase().replace('_', '-');
  if (BY[v]) return v;
  if (v.startsWith('zh')) return 'zh-TW';
  if (v === 'in' || v.startsWith('in-')) return 'id'; // 古い Android のインドネシア語
  const base = v.split('-')[0];
  return BY[base] ? base : null;
}
let lang = (() => {
  // web-only:start  URL の ?lang=xx で言語を指定 (Web 版だけ)
  try { const q = new URLSearchParams(location.search).get('lang'); const m = matchLang(q); if (m) return m; } catch (e) { /* なし */ }
  // web-only:end
  try { const v = JSON.parse(localStorage.getItem('pafr.lang')); if (BY[v]) return v; } catch (e) { /* なし */ }
  try { for (const n of navigator.languages || [navigator.language]) { const m = matchLang(n); if (m) return m; } } catch (e) { /* なし */ }
  return 'en';
})();
let P = BY[lang];
export const getLang = () => lang;
export const langDir = () => P.dir || 'ltr';
export function setLang(l) {
  const m = matchLang(l);
  if (!m) return;
  lang = m; P = BY[m];
  try { localStorage.setItem('pafr.lang', JSON.stringify(m)); } catch (e) { /* なし */ }
}

// その言語になければ英語、それもなければ日本語
const pick = (part, key) => P[part]?.[key] ?? en[part]?.[key] ?? ja[part]?.[key];

export function t(key, vars) {
  let s = pick('ui', key) ?? key;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}
export const rankStr = (n) => (P.rank || en.rank)(n);
export const catName = (c) => pick('cat', c) || c;
export const typeName = (ty) => pick('type', ty) || ty;
export const kindName = (st) => pick('type', st.kind || st.type) || st.type;
const place = (st, i) => (P.places?.[st.no] || en.places[st.no] || [])[i] ?? '';
export const fromName = (st) => place(st, 0);
export const toName = (st) => place(st, 1);
export const regionName = (st) => place(st, 2);
export function stageLabel(st) { return st.special ? t('spStage') : t('stageN', { no: st.no }); }
export const climbName = (n) => pick('climbs', n) || n;
export const lmName = (k) => pick('lm', k);
export const descText = (st) => P.desc?.[st.no - 1] ?? en.desc[st.no - 1];

// 3D の看板 (canvas) に字を書くときのフォント。言語ごとに字の形が正しいフォントを先にする
const FONTS = {
  ko: '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif',
  'zh-TW': '"PingFang TC","Noto Sans TC","Noto Sans CJK TC",sans-serif',
  th: '"Noto Sans Thai","Thonburi",sans-serif',
  ar: '"Noto Sans Arabic","Geeza Pro",sans-serif',
};
export const signFont = () => FONTS[getLang()] || '"Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif';
