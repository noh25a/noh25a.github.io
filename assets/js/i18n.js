// Language state and helpers for bilingual data ({en, fr}) and placeholders ({todo: {en, fr}}).
const LANGS = ['en', 'fr'];
let lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
let ui = {};
const listeners = new Set();

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function setUI(strings) { ui = strings; }
export function getLang() { return lang; }

export function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  document.documentElement.lang = lang;
  try { localStorage.setItem('lang', lang); } catch (e) { /* private mode */ }
  listeners.forEach((fn) => fn(lang));
}
export function onLangChange(fn) { listeners.add(fn); }

/** Placeholders (⟦TO PROVIDE⟧) are shown only when previewing locally; the published site hides them. */
export const DEV = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);

const isTodo = (v) => v && typeof v === 'object' && 'todo' in v;

/** Plain text of a bilingual value (strings pass through). */
export function t(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (isTodo(v)) return todoText(t(v.todo));
  return v[lang] ?? v.en ?? '';
}

/** Placeholder marker text, e.g. "⟦TO PROVIDE: date⟧" / "⟦À FOURNIR : date⟧". */
export function todoText(what) {
  return `⟦${t(ui.todo) || 'TODO'}${lang === 'fr' ? ' :' : ':'} ${what}⟧`;
}

/** Escaped HTML of a bilingual value; placeholders get a visible marker. */
export function h(v) {
  if (isTodo(v)) return DEV ? `<span class="todo">${esc(t(v))}</span>` : '';
  return esc(t(v));
}

/** Interface string by key (data/ui.json). */
export function u(key) { return t(ui[key]) || key; }
