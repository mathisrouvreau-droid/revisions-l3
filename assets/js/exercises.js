// Liste d'exercices : énoncé + correction dépliable, ou exercice SQL exécutable
import { md, enhance } from './markdown.js';
import { icon } from './icons.js';
import { esc } from './util.js';
import * as store from './store.js';
import { mountSqlExercise } from './sqlplay.js';

const LEVELS = { 1: 'Facile', 2: 'Moyen', 3: 'Examen' };

export function levelDots(n) {
  n = +n || 1;
  return `<span class="level" title="Niveau ${LEVELS[n] || n}">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
}

export function mountExercises(el, exercises, opts = {}) {
  if (!exercises.length) {
    el.innerHTML = `<div class="card empty"><h3>Pas encore d'exercices ici</h3><p>Ils arrivent bientôt.</p></div>`;
    return;
  }
  const sorted = exercises.slice().sort((a, b) => (a.niveau || 1) - (b.niveau || 1));
  el.innerHTML = `<div class="exo-list">${sorted.map((x, i) => {
    const st = store.exoState(x.id);
    return `
    <article class="card exo" data-i="${i}">
      <div class="exo-head">
        <h3>${esc(x.titre)}</h3>
        <div class="pills">
          ${x.src ? `<span class="pill">${esc(x.src)}</span>` : ''}
          ${x.type === 'sql' ? `<span class="pill pill-c">${icon('database')} SQL exécutable</span>` : ''}
          <span class="pill">${levelDots(x.niveau)} ${LEVELS[x.niveau] || 'Facile'}</span>
          <button class="pill ${st?.ok ? 'pill-ok' : ''}" type="button" data-done style="border:0;cursor:pointer" aria-pressed="${st?.ok ? 'true' : 'false'}">${icon('check')} ${st?.ok ? 'Fait' : 'Marquer fait'}</button>
        </div>
      </div>
      <div class="prose">${md(x.enonce)}</div>
      ${x.type === 'sql'
        ? '<div class="sql-slot"></div>'
        : `<details><summary>${icon('chevronRight')} Voir la correction</summary><div class="prose">${md(x.correction)}</div></details>`}
    </article>`;
  }).join('')}</div>`;

  el.querySelectorAll('.exo').forEach((art) => {
    const x = sorted[+art.dataset.i];
    const btn = art.querySelector('[data-done]');
    const setDone = (ok) => {
      store.markExo(x.id, ok);
      btn.classList.toggle('pill-ok', ok);
      btn.setAttribute('aria-pressed', ok ? 'true' : 'false');
      btn.innerHTML = `${icon('check')} ${ok ? 'Fait' : 'Marquer fait'}`;
    };
    btn.addEventListener('click', () => setDone(!store.exoState(x.id)?.ok));
    if (x.type === 'sql') {
      mountSqlExercise(art.querySelector('.sql-slot'), x, { onSolved: () => setDone(true) });
    } else {
      const det = art.querySelector('details');
      let enhanced = false;
      det.addEventListener('toggle', () => {
        if (det.open && !enhanced) { enhanced = true; enhance(det); }
      });
    }
    enhance(art.querySelector(':scope > .prose'));
  });
}
