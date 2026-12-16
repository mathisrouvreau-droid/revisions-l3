// Point d'entrée : routeur et mise en page
import { $, esc, waitFor, isDark } from './util.js';
import { icon } from './icons.js';
import { rerenderDiagrams } from './markdown.js';
import { homeView, revisionView, examsView, fichesView, searchView } from './views.js';
import { subjectView, subjectStudyView, chapterView } from './subject-views.js';
import { sqlView } from './sql-view.js';
import { catalog } from './data.js';

const main = $('#main');
const SITE = 'Révisions L3 Info';

const routes = [
  [/^\/?$/, homeView, 'home'],
  [/^\/m\/([\w-]+)\/c\/([\w-]+)(?:\/(fiche|flashcards|quiz|exercices))?\/?$/, chapterView, 'home'],
  [/^\/m\/([\w-]+)\/reviser\/(flashcards|quiz)\/?$/, subjectStudyView, 'home'],
  [/^\/m\/([\w-]+)(?:\/(chapitres|exercices|ressources|examen))?\/?$/, subjectView, 'home'],
  [/^\/revision\/?$/, revisionView, 'revision'],
  [/^\/fiches\/?$/, fichesView, 'fiches'],
  [/^\/examens\/?$/, examsView, 'examens'],
  [/^\/sql\/?$/, sqlView, 'sql'],
  [/^\/recherche(?:\/(.*))?$/, searchView, null],
];

let navId = 0;
let leaveFns = [];

function makeCtx(id) {
  return {
    main,
    alive: () => id === navId,
    render(html) { if (id === navId) main.innerHTML = html; },
    title(t) { document.title = t ? `${t} · ${SITE}` : SITE; },
    setSubject(s) {
      if (s?.couleur) {
        main.classList.add('subj');
        main.style.setProperty('--c-base', s.couleur);
      } else {
        main.classList.remove('subj');
        main.style.removeProperty('--c-base');
      }
    },
    onLeave(fn) { if (typeof fn === 'function') leaveFns.push(fn); },
  };
}

async function router() {
  const id = ++navId;
  leaveFns.forEach((f) => { try { f(); } catch (e) { /* ignoré */ } });
  leaveFns = [];
  const raw = location.hash.replace(/^#/, '') || '/';
  let path;
  try { path = decodeURIComponent(raw); } catch (e) { path = raw; }
  const ctx = makeCtx(id);

  closeMenu();
  let matched = false;
  for (const [re, view, nav] of routes) {
    const m = path.match(re);
    if (!m) continue;
    matched = true;
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
    window.scrollTo(0, 0);
    try {
      await view(ctx, ...m.slice(1).map((x) => (x === undefined ? undefined : x)));
    } catch (e) {
      console.error(e);
      ctx.setSubject(null);
      ctx.render(`<div class="card empty"><h3>Oups, cette page n'a pas pu s'afficher</h3><p>${esc(e.message)}</p><p><a href="#/">Retour à l'accueil</a></p></div>`);
    }
    break;
  }
  if (!matched) {
    ctx.setSubject(null);
    ctx.title('Page introuvable');
    ctx.render('<div class="card empty"><h3>Page introuvable</h3><p><a href="#/">Retour à l\'accueil</a></p></div>');
  }
  if (id === navId) main.focus({ preventScroll: true });
}

// ---------- thème ----------
const themeBtn = $('#theme-toggle');
function paintThemeBtn() {
  themeBtn.innerHTML = icon(isDark() ? 'sun' : 'moon');
  themeBtn.setAttribute('aria-label', isDark() ? 'Passer en thème clair' : 'Passer en thème sombre');
  themeBtn.title = themeBtn.getAttribute('aria-label');
}
themeBtn.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('rl3-theme', next); } catch (e) { /* ignoré */ }
  paintThemeBtn();
  rerenderDiagrams();
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (!document.documentElement.dataset.theme) { paintThemeBtn(); rerenderDiagrams(); }
});
paintThemeBtn();

// ---------- menu mobile ----------
const menuBtn = $('#menu-toggle');
const nav = $('.mainnav');
menuBtn.innerHTML = icon('menu');
function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
});

// ---------- recherche ----------
const searchForm = $('#search-form');
const searchInput = $('#search-input');
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  location.hash = `#/recherche/${encodeURIComponent(q)}`;
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]')) {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

// ---------- lien « Contribuer » du pied de page ----------
catalog().then((c) => {
  const a = document.getElementById('repo-link');
  if (!a) return;
  a.href = c.depot ? `${c.depot.replace(/\/$/, '')}/blob/main/CONTRIBUER.md` : 'CONTRIBUER.md';
  a.target = '_blank';
  a.rel = 'noopener';
}).catch(() => {});

// ---------- démarrage ----------
(async () => {
  await waitFor(() => window.marked && window.hljs, 6000);
  window.addEventListener('hashchange', router);
  router();
})();
