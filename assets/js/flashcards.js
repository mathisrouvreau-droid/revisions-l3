// Session de flashcards avec répétition espacée (Leitner)
import { md, enhance } from './markdown.js';
import { icon } from './icons.js';
import { esc, shuffle, plural } from './util.js';
import * as store from './store.js';

/**
 * @param {HTMLElement} el
 * @param {Array} cards  [{id, q, r, src?}]
 * @param {Object} opts  { title, autostart, limit }
 * @returns {Function} nettoyage
 */
export function mountFlashcards(el, cards, opts = {}) {
  let queue = [];
  let idx = 0;
  let flipped = false;
  let results = new Map(); // id -> dernier résultat (true/false)
  let requeued = new Set();
  let onKey = null;

  const counts = () => {
    const due = cards.filter((c) => store.isDue(c.id)).length;
    const mastered = cards.filter((c) => store.isMastered(c.id)).length;
    const fresh = cards.filter((c) => store.isNew(c.id)).length;
    return { due, mastered, fresh };
  };

  function setup() {
    detachKeys();
    if (!cards.length) {
      el.innerHTML = `<div class="card empty"><h3>Pas encore de flashcards ici</h3><p>Elles arrivent bientôt.</p></div>`;
      return;
    }
    const c = counts();
    let mode = c.due > 0 ? 'due' : 'all';
    let order = 'shuffle';
    el.innerHTML = `
      <div class="card setup fade-in">
        <h2>${icon('cards')} ${esc(opts.title || 'Flashcards')}</h2>
        <p>${plural(cards.length, 'carte')} · ${plural(c.mastered, 'maîtrisée')} · ${plural(c.due, 'à revoir')} aujourd'hui</p>
        <div class="progress" style="margin:6px 0 4px"><span style="width:${Math.round((c.mastered / cards.length) * 100)}%"></span></div>
        <div class="setup-row">
          <label>Quelles cartes ?</label>
          <div class="seg" data-k="mode">
            <button type="button" data-v="due">À revoir (${c.due})</button>
            <button type="button" data-v="all">Toutes (${cards.length})</button>
          </div>
        </div>
        <div class="setup-row">
          <label>Ordre</label>
          <div class="seg" data-k="order">
            <button type="button" data-v="shuffle">Mélangé</button>
            <button type="button" data-v="seq">Dans l'ordre du cours</button>
          </div>
        </div>
        <div class="btn-row" style="margin-top:22px">
          <button class="btn btn-primary btn-lg" type="button" data-start>${icon('play')} Commencer</button>
        </div>
        <p class="muted" style="margin:16px 0 0;font-size:13.5px">Retourne la carte (clic ou <kbd>Espace</kbd>), puis dis honnêtement si tu savais (<kbd>2</kbd>) ou non (<kbd>1</kbd>). Les cartes ratées reviennent plus souvent.</p>
      </div>`;
    const sync = () => {
      el.querySelectorAll('[data-k="mode"] button').forEach((b) => b.classList.toggle('active', b.dataset.v === mode));
      el.querySelectorAll('[data-k="order"] button').forEach((b) => b.classList.toggle('active', b.dataset.v === order));
      const n = mode === 'due' ? c.due : cards.length;
      el.querySelector('[data-start]').disabled = n === 0;
    };
    el.querySelectorAll('[data-k="mode"] button').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.v; sync(); }));
    el.querySelectorAll('[data-k="order"] button').forEach((b) => b.addEventListener('click', () => { order = b.dataset.v; sync(); }));
    el.querySelector('[data-start]').addEventListener('click', () => {
      let list = mode === 'due' ? cards.filter((x) => store.isDue(x.id)) : cards.slice();
      if (order === 'shuffle') list = shuffle(list);
      if (opts.limit) list = list.slice(0, opts.limit);
      start(list);
    });
    sync();
  }

  function start(list) {
    queue = list.slice();
    idx = 0;
    results = new Map();
    requeued = new Set();
    attachKeys();
    show();
  }

  function show() {
    flipped = false;
    if (idx >= queue.length) return finish();
    const card = queue[idx];
    const st = store.cardState(card.id);
    const box = st ? st.box : -1;
    const total = queue.length;
    el.innerHTML = `
      <div class="study fade-in">
        <div class="study-top">
          <span class="study-count">${idx + 1} / ${total}</span>
          <div class="progress"><span style="width:${(idx / total) * 100}%"></span></div>
          <button class="btn btn-sm btn-ghost" type="button" data-quit>${icon('x')} Arrêter</button>
        </div>
        <div class="flashcard" tabindex="0" role="button" aria-label="Retourner la carte">
          <div class="flashcard-inner">
            <div class="flashcard-face flashcard-front">
              <span class="face-label">Question</span>
              ${card.src ? `<span class="face-src">${esc(card.src)}</span>` : ''}
              <div class="prose">${md(card.q)}</div>
              <span class="face-hint">Clique ou appuie sur Espace pour voir la réponse</span>
            </div>
            <div class="flashcard-face flashcard-back">
              <span class="face-label">Réponse</span>
              <div class="prose">${md(card.r)}</div>
            </div>
          </div>
        </div>
        <div class="leitner" title="Niveau de maîtrise de cette carte">${[1, 2, 3, 4, 5].map((i) => `<span class="${box >= i ? 'on' : ''}"></span>`).join('')}</div>
        <div class="study-actions">
          <button class="btn btn-ko" type="button" data-grade="0" disabled>${icon('rotate')} À revoir <kbd>1</kbd></button>
          <button class="btn btn-ok" type="button" data-grade="1" disabled>${icon('check')} Je savais <kbd>2</kbd></button>
        </div>
      </div>`;
    const fc = el.querySelector('.flashcard');
    enhance(fc);
    fc.addEventListener('click', (e) => { if (!e.target.closest('a, .copy-btn')) flip(); });
    el.querySelectorAll('[data-grade]').forEach((b) => b.addEventListener('click', () => grade(b.dataset.grade === '1')));
    el.querySelector('[data-quit]').addEventListener('click', finish);
  }

  function flip() {
    flipped = !flipped;
    el.querySelector('.flashcard')?.classList.toggle('flipped', flipped);
    if (flipped) el.querySelectorAll('[data-grade]').forEach((b) => { b.disabled = false; });
  }

  function grade(knew) {
    if (!flipped) return;
    const card = queue[idx];
    store.gradeCard(card.id, knew);
    results.set(card.id, knew);
    // une carte ratée revient une fois en fin de session
    if (!knew && !requeued.has(card.id)) {
      requeued.add(card.id);
      queue.push(card);
    }
    idx++;
    show();
  }

  function finish() {
    detachKeys();
    const seen = results.size;
    const known = [...results.values()].filter(Boolean).length;
    const missed = queue.filter((c, i, a) => results.get(c.id) === false && a.indexOf(c) === i);
    const pct = seen ? Math.round((known / seen) * 100) : 0;
    el.innerHTML = `
      <div class="card study-done fade-in study">
        <div class="eyebrow">Session terminée</div>
        <div class="big">${pct}%</div>
        <p>${plural(seen, 'carte revue', 'cartes revues')} · ${plural(known, 'sue', 'sues')} du premier coup ou au rattrapage</p>
        <div class="btn-row">
          ${missed.length ? `<button class="btn btn-primary" type="button" data-again-missed>${icon('rotate')} Revoir les ${missed.length} ratées</button>` : ''}
          <button class="btn" type="button" data-again>${icon('cards')} Nouvelle session</button>
          ${opts.backHref ? `<a class="btn btn-ghost" href="${opts.backHref}">${icon('arrowLeft')} ${esc(opts.backLabel || 'Retour')}</a>` : ''}
        </div>
      </div>`;
    el.querySelector('[data-again-missed]')?.addEventListener('click', () => start(shuffle(missed)));
    el.querySelector('[data-again]').addEventListener('click', setup);
    opts.onFinish?.();
  }

  function attachKeys() {
    detachKeys();
    onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      else if (e.key === '1' || e.key === 'ArrowLeft') grade(false);
      else if (e.key === '2' || e.key === 'ArrowRight') grade(true);
    };
    document.addEventListener('keydown', onKey);
  }
  function detachKeys() {
    if (onKey) document.removeEventListener('keydown', onKey);
    onKey = null;
  }

  if (opts.autostart) start(opts.order === 'seq' ? cards.slice() : shuffle(cards).slice(0, opts.limit || cards.length));
  else setup();
  return detachKeys;
}
