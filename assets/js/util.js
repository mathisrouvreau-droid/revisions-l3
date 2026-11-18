// Petites fonctions utilitaires partagées

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Hash court et stable (FNV-1a 32 bits) pour identifier une carte / une question
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

// ---------- dates ----------
export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function today() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
export function daysUntil(iso) {
  return Math.round((parseDate(iso) - today()) / 86400000);
}
const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const fmtMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const fmtWeekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
export const formatDateLong = (iso) => fmtLong.format(parseDate(iso));
export const formatDateShort = (iso) => fmtShort.format(parseDate(iso));
export const formatMonth = (iso) => fmtMonth.format(parseDate(iso));
export const formatWeekday = (iso) => fmtWeekday.format(parseDate(iso));

export function relDays(n) {
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n < 0) return `il y a ${-n} jours`;
  return `dans ${n} jours`;
}

export function plural(n, sing, plur) {
  return `${n} ${n > 1 ? (plur || sing + 's') : sing}`;
}

// ---------- chargement paresseux de scripts / styles ----------
const loaded = new Map();
export function loadScript(src) {
  if (!loaded.has(src)) {
    loaded.set(src, new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => { loaded.delete(src); reject(new Error('Impossible de charger ' + src)); };
      document.head.appendChild(s);
    }));
  }
  return loaded.get(src);
}
export function loadCss(href) {
  if (!loaded.has(href)) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
    loaded.set(href, Promise.resolve());
  }
  return loaded.get(href);
}

// Attendre qu'une variable globale (script "defer") soit disponible
export function waitFor(test, timeout = 8000) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    (function poll() {
      const v = test();
      if (v || Date.now() - t0 > timeout) return resolve(v);
      setTimeout(poll, 30);
    })();
  });
}

let toastTimer;
export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

export function isDark() {
  const t = document.documentElement.dataset.theme;
  if (t) return t === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function normalize(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
