// Quiz QCM avec correction immédiate et explications
import { md, enhance } from './markdown.js';
import { icon } from './icons.js';
import { esc, shuffle, plural } from './util.js';
import * as store from './store.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * @param {HTMLElement} el
 * @param {Array} questions [{id, q, choix, bonne, explication, src?}]
 * @param {Object} opts { key, title, backHref, backLabel }
 */
export function mountQuiz(el, questions, opts = {}) {
  let list = [];
  let idx = 0;
  let answered = false;
  let score = 0;
  let wrong = [];
  let order = []; // ordre mélangé des choix pour la question courante
  let onKey = null;

  function setup() {
    detachKeys();
    if (!questions.length) {
      el.innerHTML = `<div class="card empty"><h3>Pas encore de quiz ici</h3><p>Il arrive bientôt.</p></div>`;
      return;
    }
    const best = opts.key ? store.quizBest(opts.key) : null;
    const sizes = [10, 20].filter((n) => n < questions.length);
    let size = questions.length > 20 ? 20 : questions.length;
    el.innerHTML = `
      <div class="card setup fade-in">
        <h2>${icon('quiz')} ${esc(opts.title || 'Quiz')}</h2>
        <p>${plural(questions.length, 'question')} disponibles${best ? ` · meilleur score : <b>${best.best}%</b> (${plural(best.tries, 'essai')})` : ''}</p>
        ${sizes.length ? `
        <div class="setup-row">
          <label>Nombre de questions</label>
          <div class="seg" data-k="size">
            ${sizes.map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}
            <button type="button" data-v="${questions.length}">Toutes (${questions.length})</button>
          </div>
        </div>` : ''}
        <div class="btn-row" style="margin-top:22px">
          <button class="btn btn-primary btn-lg" type="button" data-start>${icon('play')} Lancer le quiz</button>
        </div>
        <p class="muted" style="margin:16px 0 0;font-size:13.5px">Réponds avec la souris ou les touches <kbd>1</kbd>–<kbd>4</kbd>, puis <kbd>Entrée</kbd> pour passer à la suite. Chaque réponse est expliquée.</p>
      </div>`;
    const sync = () => el.querySelectorAll('[data-k="size"] button').forEach((b) => b.classList.toggle('active', +b.dataset.v === size));
    el.querySelectorAll('[data-k="size"] button').forEach((b) => b.addEventListener('click', () => { size = +b.dataset.v; sync(); }));
    sync();
    el.querySelector('[data-start]').addEventListener('click', () => start(shuffle(questions).slice(0, size)));
  }

  function start(qs) {
    list = qs;
    idx = 0;
    score = 0;
    wrong = [];
    attachKeys();
    show();
  }

  function show() {
    answered = false;
    if (idx >= list.length) return finish();
    const q = list[idx];
    order = shuffle(q.choix.map((_, i) => i));
    el.innerHTML = `
      <div class="study fade-in">
        <div class="study-top">
          <span class="study-count">${idx + 1} / ${list.length}</span>
          <div class="progress"><span style="width:${(idx / list.length) * 100}%"></span></div>
          <span class="pill pill-ok">${icon('check')} ${score}</span>
        </div>
        <div class="card quiz-q">
          <div class="q-text"><div class="prose">${md(q.q)}</div></div>
          <div class="choices">
            ${order.map((ci, k) => `
              <button class="choice" type="button" data-ci="${ci}">
                <span class="letter">${LETTERS[k]}</span>
                <span class="prose">${md(q.choix[ci])}</span>
              </button>`).join('')}
          </div>
          <div class="feedback-slot"></div>
          <div class="quiz-foot">
            <span class="quiz-src">${q.src ? esc(q.src) : ''}</span>
            <button class="btn btn-primary" type="button" data-next hidden>${idx + 1 < list.length ? 'Question suivante' : 'Voir mon score'} ${icon('arrowRight')}</button>
          </div>
        </div>
      </div>`;
    enhance(el.querySelector('.quiz-q'));
    el.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', (e) => {
      if (e.target.closest('.copy-btn')) return;
      answer(+b.dataset.ci);
    }));
    el.querySelector('[data-next]').addEventListener('click', next);
  }

  function answer(ci) {
    if (answered) return;
    answered = true;
    const q = list[idx];
    const ok = ci === q.bonne;
    if (ok) score++;
    else wrong.push({ q, chosen: ci });
    el.querySelectorAll('.choice').forEach((b) => {
      const i = +b.dataset.ci;
      b.disabled = true;
      if (i === q.bonne) b.classList.add('correct');
      else if (i === ci) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    const slot = el.querySelector('.feedback-slot');
    slot.innerHTML = `
      <div class="feedback ${ok ? 'ok' : 'ko'} fade-in">
        <div class="feedback-title">${icon(ok ? 'check' : 'x')} ${ok ? 'Bonne réponse' : 'Raté'}</div>
        ${q.explication ? `<div class="prose">${md(q.explication)}</div>` : ''}
      </div>`;
    enhance(slot);
    const nb = el.querySelector('[data-next]');
    nb.hidden = false;
    nb.focus({ preventScroll: true });
    el.querySelector('.study-top .pill').innerHTML = `${icon('check')} ${score}`;
  }

  function next() {
    if (!answered) return;
    idx++;
    show();
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function finish() {
    detachKeys();
    const total = list.length;
    const pct = total ? Math.round((score / total) * 100) : 0;
    const rec = opts.key ? store.recordQuiz(opts.key, score, total) : null;
    const msg = pct >= 90 ? 'Excellent, tu maîtrises !' : pct >= 70 ? 'Bien joué, encore un petit effort.' : pct >= 50 ? 'Pas mal, relis la fiche sur les points ratés.' : 'Relis la fiche puis retente le quiz.';
    el.innerHTML = `
      <div class="card study-done fade-in study">
        <div class="eyebrow">Résultat</div>
        <div class="big">${score} / ${total}</div>
        <p><b>${pct}%</b> · ${msg}${rec && rec.tries > 1 ? ` Meilleur score : ${rec.best}%.` : ''}</p>
        <div class="btn-row">
          ${wrong.length ? `<button class="btn btn-primary" type="button" data-retry-wrong>${icon('rotate')} Refaire les ${wrong.length} ratées</button>` : ''}
          <button class="btn" type="button" data-again>${icon('shuffle')} Nouveau quiz</button>
          ${opts.backHref ? `<a class="btn btn-ghost" href="${opts.backHref}">${icon('arrowLeft')} ${esc(opts.backLabel || 'Retour')}</a>` : ''}
        </div>
        ${wrong.length ? `
          <div class="review-list">
            <h3 style="margin-top:10px">Tes erreurs, corrigées</h3>
            ${wrong.map(({ q, chosen }) => `
              <div class="card review-item">
                <div class="q prose">${md(q.q)}</div>
                <div class="ans yours">Ta réponse : <b>${md(q.choix[chosen]).replace(/^<p>|<\/p>\s*$/g, '')}</b></div>
                <div class="ans">Bonne réponse : <b>${md(q.choix[q.bonne]).replace(/^<p>|<\/p>\s*$/g, '')}</b></div>
                ${q.explication ? `<div class="prose muted" style="margin-top:6px">${md(q.explication)}</div>` : ''}
              </div>`).join('')}
          </div>` : ''}
      </div>`;
    enhance(el);
    const wrongQs = wrong.map((w) => w.q);
    el.querySelector('[data-retry-wrong]')?.addEventListener('click', () => start(shuffle(wrongQs)));
    el.querySelector('[data-again]').addEventListener('click', setup);
    opts.onFinish?.();
  }

  function attachKeys() {
    detachKeys();
    onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (/^[1-6]$/.test(e.key) && !answered) {
        const b = el.querySelectorAll('.choice')[+e.key - 1];
        if (b) answer(+b.dataset.ci);
      } else if (/^[a-fA-F]$/.test(e.key) && !answered) {
        const b = el.querySelectorAll('.choice')[LETTERS.indexOf(e.key.toUpperCase())];
        if (b) answer(+b.dataset.ci);
      } else if (e.key === 'Enter' && answered) {
        e.preventDefault();
        next();
      }
    };
    document.addEventListener('keydown', onKey);
  }
  function detachKeys() {
    if (onKey) document.removeEventListener('keydown', onKey);
    onKey = null;
  }

  setup();
  return detachKeys;
}
