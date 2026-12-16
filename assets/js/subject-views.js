// Pages « matière » et « chapitre »
import { catalog, subject, fiche } from './data.js';
import { md, enhance } from './markdown.js';
import { icon } from './icons.js';
import { esc, daysUntil, formatDateLong, relDays, plural } from './util.js';
import * as store from './store.js';
import { mountFlashcards } from './flashcards.js';
import { mountQuiz } from './quiz.js';
import { mountExercises } from './exercises.js';

const GROUP_LABEL = { tronc: 'Tronc commun', dev: 'Spé Développement', asr: 'Spé Admin. systèmes & réseaux' };
const RES_TYPES = [
  ['devoir', 'Fiche pour le devoir'],
  ['cours', 'Supports de cours'],
  ['synthese', 'Synthèses'],
  ['exercice', 'Énoncés d\'exercices'],
  ['corrige', 'Corrigés'],
  ['code', 'Code source'],
  ['donnees', 'Données'],
  ['outil', 'Fichiers pour logiciels'],
];

export function resIcon(path) {
  if (/\.pdf$/i.test(path)) return 'file';
  if (/\.(cs|sql|lisp|py|js)$/i.test(path)) return 'fileCode';
  if (/\.(png|jpe?g|svg|gif)$/i.test(path)) return 'image';
  if (/\.db$/i.test(path)) return 'database';
  return 'folder';
}
const fileName = (p) => p.split('/').pop();
const isViewable = (p) => /\.(pdf|png|jpe?g|svg|gif|txt|cs)$/i.test(p);

export function resourceItem(r) {
  const path = typeof r === 'string' ? r : r.fichier;
  const title = typeof r === 'string' ? fileName(r) : r.titre;
  const view = isViewable(path);
  return `
    <a class="card res" href="${esc(path)}" ${view ? 'target="_blank" rel="noopener"' : 'download'}>
      <span class="ico">${icon(resIcon(path))}</span>
      <span><b>${esc(title)}</b><small>${esc(fileName(path))}</small></span>
      <span class="dl">${icon(view ? 'external' : 'download')}</span>
    </a>`;
}

export function examPill(m) {
  if (!m.examen?.date) return '';
  const d = daysUntil(m.examen.date);
  if (d < 0) return `<span class="pill">${icon('calendar')} Examen passé</span>`;
  const cls = d <= 14 ? 'pill-ko' : d <= 45 ? 'pill-warn' : '';
  return `<span class="pill ${cls}" title="${esc(formatDateLong(m.examen.date))}, ${esc(m.examen.creneau || '')}">${icon('calendar')} Examen ${relDays(d)}</span>`;
}

export function subjectProgress(s) {
  const cards = s.chapitres.flatMap((c) => c.flashcards);
  const mastered = cards.filter((c) => store.isMastered(c.id)).length;
  return { total: cards.length, mastered, pct: cards.length ? Math.round((mastered / cards.length) * 100) : 0 };
}

function subjectHero(s, cat) {
  const counts = {
    cards: s.chapitres.reduce((n, c) => n + c.flashcards.length, 0),
    quiz: s.chapitres.reduce((n, c) => n + c.quiz.length, 0),
  };
  return `
    <nav class="breadcrumb"><a href="#/">Matières</a>${icon('chevronRight')}<span>${esc(s.code)}</span></nav>
    <section class="card subject-hero fade-in">
      <div class="hero-pills">
        <span class="pill pill-c">${icon(s.icone)} ${esc(s.code)}</span>
        <span class="pill">${esc(GROUP_LABEL[s.groupe] || '')}</span>
        <span class="pill">${s.ects} ECTS · ${s.heures} h</span>
        ${examPill(s)}
      </div>
      <h1>${esc(s.titre)}</h1>
      ${s.intro ? `<div class="lead prose">${md(s.intro)}</div>` : ''}
      ${s.note ? `<p class="muted" style="margin:8px 0 0">${esc(s.note)}</p>` : ''}
      ${s.contenu && s.chapitres.length ? `
      <div class="btn-row">
        <a class="btn btn-primary" href="#/m/${s.id}/reviser/flashcards">${icon('cards')} Flashcards de la matière (${counts.cards})</a>
        <a class="btn" href="#/m/${s.id}/reviser/quiz">${icon('quiz')} Quiz général (${counts.quiz})</a>
      </div>` : ''}
    </section>`;
}

function subjectTabs(s, tab) {
  const nExo = s.chapitres.reduce((n, c) => n + c.exercices.length, 0);
  const t = (id, label, ic, count) => `<a href="#/m/${s.id}${id === 'chapitres' ? '' : '/' + id}" class="${tab === id ? 'active' : ''}">${icon(ic)} ${label}${count != null ? ` <span class="count">${count}</span>` : ''}</a>`;
  return `<nav class="tabs" aria-label="Sections de la matière">
    ${t('chapitres', 'Chapitres', 'book', s.chapitres.length)}
    ${t('exercices', 'Exercices', 'pencil', nExo)}
    ${t('ressources', 'Ressources', 'folder', (s.ressources || []).length)}
    ${t('examen', 'Examen', 'target')}
  </nav>`;
}

export async function subjectView(ctx, id, tab = 'chapitres') {
  const [cat, s] = await Promise.all([catalog(), subject(id)]);
  if (!ctx.alive()) return;
  ctx.setSubject(s);
  ctx.title(s.court || s.titre);

  if (!s.contenu) {
    ctx.render(`
      ${subjectHero(s, cat)}
      <div class="card empty" style="margin-top:24px">
        <h3>Pas encore de contenu pour cette matière</h3>
        <p>Les fiches arriveront au fil des séances.${s.examen?.date ? ` Examen prévu le ${esc(formatDateLong(s.examen.date))}.` : ''}</p>
        <p>Tu as des notes de cours ? Ajoute-les en suivant le guide <a href="CONTRIBUER.md" target="_blank" rel="noopener">CONTRIBUER.md</a>.</p>
      </div>`);
    return;
  }

  let body = '';
  if (tab === 'chapitres') {
    body = `<div class="chapter-list">${s.chapitres.map((c, i) => {
      const cards = c.flashcards.length;
      const mastered = c.flashcards.filter((f) => store.isMastered(f.id)).length;
      const q = store.quizBest(c.key);
      const read = store.ficheRead(c.key);
      const done = read && cards && mastered === cards && q?.best >= 80;
      return `
        <a class="card chapter ${done ? 'chapter-done' : ''}" href="#/m/${s.id}/c/${c.id}">
          <span class="chapter-num">${done ? icon('check') : i + 1}</span>
          <span>
            <h3>${esc(c.titre)}</h3>
            <p>${esc(c.resume || '')}${c.seances ? ` <span class="muted">· ${esc(c.seances)}</span>` : ''}</p>
          </span>
          <span class="chapter-stats">
            ${read ? `<span class="pill pill-ok">${icon('check')} Fiche lue</span>` : `<span class="pill">${icon('book')} Fiche</span>`}
            ${cards ? `<span class="pill ${mastered === cards ? 'pill-ok' : ''}">${icon('cards')} ${mastered}/${cards}</span>` : ''}
            ${c.quiz.length ? `<span class="pill ${q ? (q.best >= 80 ? 'pill-ok' : 'pill-warn') : ''}">${icon('quiz')} ${q ? q.best + ' %' : c.quiz.length + ' Q'}</span>` : ''}
            ${c.exercices.length ? `<span class="pill">${icon('pencil')} ${c.exercices.length}</span>` : ''}
          </span>
        </a>`;
    }).join('')}</div>`;
  } else if (tab === 'exercices') {
    body = s.chapitres.filter((c) => c.exercices.length).map((c) => `
      <section class="section" style="margin-top:28px">
        <div class="section-head"><h2>${esc(c.titre)}</h2><a href="#/m/${s.id}/c/${c.id}">Voir la fiche</a></div>
        <div data-exos="${c.id}"></div>
      </section>`).join('') || '<div class="card empty"><h3>Pas encore d\'exercices</h3></div>';
  } else if (tab === 'ressources') {
    const res = s.ressources || [];
    body = RES_TYPES.map(([type, label]) => {
      const items = res.filter((r) => (r.type || 'cours') === type);
      if (!items.length) return '';
      return `<div class="res-group"><h3>${label}</h3><div class="res-list">${items.map(resourceItem).join('')}</div></div>`;
    }).join('') + (() => {
      const other = res.filter((r) => !RES_TYPES.some(([t]) => t === (r.type || 'cours')));
      return other.length ? `<div class="res-group"><h3>Autres</h3><div class="res-list">${other.map(resourceItem).join('')}</div></div>` : '';
    })();
    if (s.id === '7b') body = `<div class="notice" style="margin-bottom:22px">${icon('database')} La base <code>france.db</code> est utilisable directement dans le <a href="#/sql">bac à sable SQL</a>, sans rien installer.</div>` + body;
  } else if (tab === 'examen') {
    const d = s.examen?.date ? daysUntil(s.examen.date) : null;
    const fichesDevoir = (s.ressources || []).filter((r) => r.type === 'devoir');
    body = `
      <div class="grid-2">
        <div class="card" style="padding:22px 24px">
          <div class="eyebrow">Date de l'examen</div>
          ${s.examen?.date ? `<h2 style="margin:6px 0">${esc(formatDateLong(s.examen.date))}</h2><p class="muted">${esc(s.examen.creneau || '')} · ${d >= 0 ? relDays(d) : 'passé'}${s.examen.note ? ` · ${esc(s.examen.note)}` : ''}</p>` : '<p>Date non connue.</p>'}
          <p class="muted" style="font-size:13.5px;margin:0">D'après le planning prévisionnel, susceptible de changer.</p>
        </div>
        <div class="card" style="padding:22px 24px">
          <div class="eyebrow">S'entraîner</div>
          <div class="btn-row" style="margin-top:12px">
            <a class="btn btn-primary" href="#/m/${s.id}/reviser/quiz">${icon('quiz')} Quiz général</a>
            <a class="btn" href="#/m/${s.id}/reviser/flashcards">${icon('cards')} Toutes les flashcards</a>
            <a class="btn" href="#/m/${s.id}/exercices">${icon('pencil')} Exercices</a>
          </div>
        </div>
      </div>
      ${fichesDevoir.length ? `<div class="res-group" style="margin-top:20px"><h3>${icon('bookmark')} Fiche pour le devoir</h3><div class="res-list">${fichesDevoir.map(resourceItem).join('')}</div></div>` : ''}
      ${s.examenInfo ? `<div class="card prose" style="padding:24px;margin-top:20px;max-width:none">${md(s.examenInfo)}</div>` : ''}`;
  }

  ctx.render(`${subjectHero(s, cat)}${subjectTabs(s, tab)}<div class="fade-in">${body}</div>`);
  if (tab === 'exercices') {
    s.chapitres.forEach((c) => {
      const el = ctx.main.querySelector(`[data-exos="${c.id}"]`);
      if (el) mountExercises(el, c.exercices);
    });
  }
  enhance(ctx.main.querySelector('.subject-hero'));
  if (tab === 'examen') enhance(ctx.main);
}

// Révision transversale d'une matière (toutes les flashcards / tout le quiz)
export async function subjectStudyView(ctx, id, mode) {
  const s = await subject(id);
  if (!ctx.alive()) return;
  ctx.setSubject(s);
  ctx.title(`${mode === 'quiz' ? 'Quiz' : 'Flashcards'} · ${s.court}`);
  let selected = new Set(s.chapitres.map((c) => c.id));
  ctx.render(`
    <nav class="breadcrumb"><a href="#/">Matières</a>${icon('chevronRight')}<a href="#/m/${s.id}">${esc(s.code)}</a>${icon('chevronRight')}<span>${mode === 'quiz' ? 'Quiz général' : 'Flashcards'}</span></nav>
    <div class="chapter-head"><div class="eyebrow">${esc(s.titre)}</div><h1>${mode === 'quiz' ? 'Quiz général' : 'Toutes les flashcards'}</h1>
    <p>Choisis les chapitres à réviser.</p></div>
    <div class="examples" data-chips>${s.chapitres.map((c, i) => `<button type="button" class="btn btn-sm active-chip" data-ch="${c.id}">${i + 1}. ${esc(c.titre)}</button>`).join('')}</div>
    <div data-study style="margin-top:20px"></div>`);
  const chips = ctx.main.querySelectorAll('[data-ch]');
  const studyEl = ctx.main.querySelector('[data-study]');
  let cleanup = null;
  const mount = () => {
    cleanup?.();
    chips.forEach((b) => {
      const on = selected.has(b.dataset.ch);
      b.classList.toggle('btn-primary', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const chs = s.chapitres.filter((c) => selected.has(c.id));
    const short = (c) => `Ch. ${c.index + 1} · ${c.titre}`;
    if (mode === 'quiz') {
      const qs = chs.flatMap((c) => c.quiz.map((q) => ({ ...q, src: short(c) })));
      cleanup = mountQuiz(studyEl, qs, { key: selected.size === s.chapitres.length ? `${s.id}/all` : null, title: `Quiz · ${s.court}`, backHref: `#/m/${s.id}`, backLabel: 'Retour à la matière' });
    } else {
      const cs = chs.flatMap((c) => c.flashcards.map((f) => ({ ...f, src: short(c) })));
      cleanup = mountFlashcards(studyEl, cs, { title: `Flashcards · ${s.court}`, backHref: `#/m/${s.id}`, backLabel: 'Retour à la matière' });
    }
  };
  chips.forEach((b) => b.addEventListener('click', () => {
    const id2 = b.dataset.ch;
    if (selected.has(id2)) { if (selected.size > 1) selected.delete(id2); } else selected.add(id2);
    mount();
  }));
  mount();
  ctx.onLeave(() => cleanup?.());
}

// Page chapitre : fiche / flashcards / quiz / exercices
export async function chapterView(ctx, id, chapId, tab = 'fiche') {
  const s = await subject(id);
  const c = s.chapById[chapId];
  if (!c) throw new Error(`Chapitre introuvable : ${chapId}`);
  const src = tab === 'fiche' ? await fiche(id, c) : '';
  if (!ctx.alive()) return;
  ctx.setSubject(s);
  ctx.title(`${c.titre} · ${s.court}`);
  store.setLastVisited({ subject: s.id, chap: c.id, titre: c.titre, code: s.code, at: Date.now() });

  const prev = s.chapitres[c.index - 1];
  const next = s.chapitres[c.index + 1];
  const base = `#/m/${s.id}/c/${c.id}`;
  const t = (key, label, ic, count) => `<a href="${base}${key === 'fiche' ? '' : '/' + key}" class="${tab === key ? 'active' : ''}">${icon(ic)} ${label}${count != null ? ` <span class="count">${count}</span>` : ''}</a>`;

  ctx.render(`
    <nav class="breadcrumb"><a href="#/">Matières</a>${icon('chevronRight')}<a href="#/m/${s.id}">${esc(s.code)}</a>${icon('chevronRight')}<span>Chapitre ${c.index + 1}</span></nav>
    <header class="chapter-head fade-in">
      <div class="eyebrow">${esc(s.court)} · Chapitre ${c.index + 1}${c.seances ? ` · ${esc(c.seances)}` : ''}</div>
      <h1>${esc(c.titre)}</h1>
      ${c.resume ? `<p>${esc(c.resume)}</p>` : ''}
    </header>
    <nav class="tabs" aria-label="Sections du chapitre">
      ${t('fiche', 'Fiche', 'book')}
      ${t('flashcards', 'Flashcards', 'cards', c.flashcards.length)}
      ${t('quiz', 'Quiz', 'quiz', c.quiz.length)}
      ${t('exercices', 'Exercices', 'pencil', c.exercices.length)}
    </nav>
    <div data-tab></div>
    <nav class="chapter-nav">
      ${prev ? `<a class="card" href="#/m/${s.id}/c/${prev.id}${tab === 'fiche' ? '' : '/' + tab}"><small>${icon('arrowLeft')} Chapitre précédent</small><b>${esc(prev.titre)}</b></a>` : '<span></span>'}
      ${next ? `<a class="card next" href="#/m/${s.id}/c/${next.id}${tab === 'fiche' ? '' : '/' + tab}"><small>Chapitre suivant ${icon('arrowRight')}</small><b>${esc(next.titre)}</b></a>` : ''}
    </nav>`);
  ctx.main.querySelectorAll('.chapter-nav small svg').forEach((svg) => { svg.style.width = '13px'; svg.style.height = '13px'; svg.style.verticalAlign = '-2px'; });

  const el = ctx.main.querySelector('[data-tab]');
  if (tab === 'fiche') {
    el.innerHTML = `
      <div class="fiche-layout">
        <article class="prose fade-in" data-fiche>${src ? md(src) : '<p class="muted">Fiche en cours de rédaction.</p>'}
          <div data-end></div>
        </article>
        <aside class="toc" aria-label="Sommaire"></aside>
      </div>
      <div class="card" style="padding:20px 22px;margin-top:32px">
        <h3 style="margin-bottom:6px">Tu as lu la fiche ? Vérifie que c'est acquis</h3>
        <div class="btn-row" style="margin-top:12px">
          ${c.flashcards.length ? `<a class="btn btn-primary" href="${base}/flashcards">${icon('cards')} ${c.flashcards.length} flashcards</a>` : ''}
          ${c.quiz.length ? `<a class="btn" href="${base}/quiz">${icon('quiz')} Quiz (${c.quiz.length} questions)</a>` : ''}
          ${c.exercices.length ? `<a class="btn" href="${base}/exercices">${icon('pencil')} ${plural(c.exercices.length, 'exercice')}</a>` : ''}
        </div>
      </div>
      ${(c.ressources || []).length ? `<section class="section"><div class="section-head"><h2>Supports liés</h2></div><div class="res-list">${c.ressources.map((r) => {
        const full = (s.ressources || []).find((x) => x.fichier === r);
        return resourceItem(full || r);
      }).join('')}</div></section>` : ''}`;
    const article = el.querySelector('[data-fiche]');
    const toc = await enhance(article, { headings: true });
    const tocEl = el.querySelector('.toc');
    if (toc.length > 2) {
      tocEl.innerHTML = `<b>Sommaire</b>${toc.map((h) => `<a href="#" data-target="${h.id}" class="lvl${h.level}">${esc(h.text)}</a>`).join('')}`;
      tocEl.addEventListener('click', (e) => {
        const a = e.target.closest('[data-target]');
        if (!a) return;
        e.preventDefault();
        document.getElementById(a.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const links = new Map([...tocEl.querySelectorAll('[data-target]')].map((a) => [a.dataset.target, a]));
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            links.forEach((a) => a.classList.remove('active'));
            links.get(en.target.id)?.classList.add('active');
          }
        });
      }, { rootMargin: '-80px 0px -70% 0px' });
      toc.forEach((h) => { const n = document.getElementById(h.id); if (n) io.observe(n); });
      ctx.onLeave(() => io.disconnect());
    } else {
      tocEl.remove();
      el.querySelector('.fiche-layout').style.gridTemplateColumns = '1fr';
    }
    // Fiche « lue » quand on arrive en bas
    const end = el.querySelector('[data-end]');
    const io2 = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { store.markFicheRead(c.key); io2.disconnect(); }
    });
    io2.observe(end);
    ctx.onLeave(() => io2.disconnect());
  } else if (tab === 'flashcards') {
    ctx.onLeave(mountFlashcards(el, c.flashcards, { title: `Flashcards · ${c.titre}`, backHref: base, backLabel: 'Retour à la fiche' }));
  } else if (tab === 'quiz') {
    ctx.onLeave(mountQuiz(el, c.quiz, { key: c.key, title: `Quiz · ${c.titre}`, backHref: base, backLabel: 'Retour à la fiche' }));
  } else if (tab === 'exercices') {
    mountExercises(el, c.exercices);
  }
}
