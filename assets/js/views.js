// Pages : accueil, révision du jour, examens, recherche
import { catalog, allSubjectsWithContent, fiche } from './data.js';
import { icon } from './icons.js';
import { esc, daysUntil, formatDateLong, formatDateShort, formatMonth, formatWeekday, relDays, plural, normalize, toast } from './util.js';
import * as store from './store.js';
import { mountFlashcards } from './flashcards.js';
import { examPill, subjectProgress, resourceItem } from './subject-views.js';

const subjStyle = (m) => `style="--c-base:${m.couleur}"`;

function upcomingExams(cat) {
  return cat.matieres
    .filter((m) => m.examen?.date && daysUntil(m.examen.date) >= 0)
    .sort((a, b) => a.examen.date.localeCompare(b.examen.date));
}

function heroDeco(cat) {
  const cols = cat.matieres.slice(0, 3).map((m) => m.couleur);
  return `<svg class="hero-deco" viewBox="0 0 220 220" aria-hidden="true">
    <rect x="40" y="50" width="130" height="90" rx="16" fill="${cols[2]}" opacity=".18" transform="rotate(-14 105 95)"/>
    <rect x="50" y="60" width="130" height="90" rx="16" fill="${cols[1]}" opacity=".28" transform="rotate(-5 115 105)"/>
    <rect x="60" y="72" width="130" height="90" rx="16" fill="${cols[0]}" opacity=".9" transform="rotate(6 125 117)"/>
    <path d="M100 112 l14 14 l26 -30" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" transform="rotate(6 125 117)"/>
  </svg>`;
}

function subjectCard(m, s) {
  const prog = s ? subjectProgress(s) : null;
  const inner = `
    <div class="subject-top">
      <span class="subject-ico">${icon(m.icone)}</span>
      <span class="subject-code">${esc(m.code)}</span>
    </div>
    <h3>${esc(m.titre)}</h3>
    ${prog && prog.total ? `
      <div>
        <div class="subject-progress"><span>${prog.mastered}/${prog.total} cartes maîtrisées</span><span>${prog.pct}%</span></div>
        <div class="progress"><span style="width:${prog.pct}%"></span></div>
      </div>` : ''}
    <div class="subject-meta">
      ${m.contenu ? `<span class="pill pill-c">${icon('book')} ${s ? plural(s.chapitres.length, 'chapitre') : 'Disponible'}</span>` : '<span class="pill">Bientôt</span>'}
      ${examPill(m)}
    </div>`;
  return m.contenu
    ? `<a class="card subject subj" ${subjStyle(m)} href="#/m/${m.id}">${inner}</a>`
    : `<a class="card subject subj soon" ${subjStyle(m)} href="#/m/${m.id}">${inner}</a>`;
}

export async function homeView(ctx) {
  const [cat, subs] = await Promise.all([catalog(), allSubjectsWithContent()]);
  if (!ctx.alive()) return;
  ctx.setSubject(null);
  ctx.title(null);
  const byId = Object.fromEntries(subs.map((s) => [s.id, s]));
  const allCards = subs.flatMap((s) => s.chapitres.flatMap((c) => c.flashcards));
  const mastered = allCards.filter((c) => store.isMastered(c.id)).length;
  const due = allCards.filter((c) => store.isDue(c.id)).length;
  const reviewed = allCards.filter((c) => !store.isNew(c.id)).length;
  const exams = upcomingExams(cat);
  const next = exams[0];
  const last = store.lastVisited();
  const lastSubj = last && cat.byId[last.subject];

  const groups = cat.groupes.map((g) => {
    const ms = cat.matieres.filter((m) => m.groupe === g.id);
    // matières avec contenu d'abord, puis par date d'examen
    ms.sort((a, b) => (b.contenu - a.contenu) || (a.examen?.date || '9').localeCompare(b.examen?.date || '9'));
    return `
      <section class="section">
        <div class="section-head"><h2>${esc(g.titre)}</h2><p>${esc(g.description)}</p></div>
        <div class="subject-grid">${ms.map((m) => subjectCard(m, byId[m.id])).join('')}</div>
      </section>`;
  }).join('');

  ctx.render(`
    <section class="hero fade-in">
      <div class="card hero-main">
        <div class="eyebrow">${esc(cat.formation)} · ${esc(cat.annee)}</div>
        <h1>Nos révisions,<br>au même endroit.</h1>
        <p>Des fiches claires, des flashcards qui reviennent au bon moment, des quiz corrigés et des exercices pour chaque matière du planning.</p>
        <div class="btn-row">
          <a class="btn btn-primary btn-lg" href="#/revision">${icon('flame')} Révision du jour${due ? ` · ${due} cartes` : ''}</a>
          <a class="btn btn-lg" href="#/examens">${icon('calendar')} Les examens</a>
        </div>
        ${heroDeco(cat)}
      </div>
      <div class="hero-side">
        ${next ? `
        <a class="card next-exam subj" ${subjStyle(next)} href="#/m/${next.id}/examen">
          <div class="countdown"><div><b>${daysUntil(next.examen.date)}</b><small>jour${daysUntil(next.examen.date) > 1 ? 's' : ''}</small></div></div>
          <div>
            <div class="eyebrow">Prochain examen</div>
            <h3>${esc(next.titre)}</h3>
            <p>${esc(formatDateLong(next.examen.date))} · ${esc(next.examen.creneau || '')}</p>
          </div>
        </a>` : ''}
        <div class="stat-grid">
          <div class="card stat"><b>${mastered}</b><span>cartes maîtrisées</span></div>
          <div class="card stat"><b>${reviewed}</b><span>cartes déjà vues</span></div>
          <div class="card stat"><b>${store.streak()}</b><span>jour${store.streak() > 1 ? 's' : ''} de suite</span></div>
        </div>
        ${last && lastSubj ? `
        <a class="card today-card subj" ${subjStyle(lastSubj)} href="#/m/${last.subject}/c/${last.chap}">
          <span class="ico" style="background:var(--c-soft);color:var(--c)">${icon('book')}</span>
          <span><p>Reprendre là où tu t'es arrêté·e</p><b>${esc(last.titre)}</b></span>
          <span class="arrow">${icon('arrowRight')}</span>
        </a>` : `
        <a class="card today-card" href="#/m/${(exams.find((m) => m.contenu) || cat.matieres[0]).id}">
          <span class="ico">${icon('sparkles')}</span>
          <span><p>Pour commencer</p><b>Ouvre la matière dont l'examen arrive en premier</b></span>
          <span class="arrow">${icon('arrowRight')}</span>
        </a>`}
      </div>
    </section>
    ${groups}
    <section class="section">
      <div class="section-head"><h2>Comment réviser avec le site</h2><p>Quatre étapes par chapitre, dans cet ordre.</p></div>
      <div class="mode-grid">
        ${[
          ['book', 'Lire la fiche', 'Les encadrés « À retenir » et « Attention » sont l\'essentiel. Le prof a insisté sur les encadrés « Dit en cours ».'],
          ['cards', 'Flashcards', 'Réponds dans ta tête avant de retourner la carte, et sois honnête : les cartes ratées reviennent plus vite.'],
          ['quiz', 'Quiz', 'Vise 80 % ou plus. Chaque réponse est expliquée : lis aussi les explications des questions réussies.'],
          ['pencil', 'Exercices', 'Cherche vraiment avant d\'ouvrir la correction. Les exercices niveau « Examen » ressemblent aux sujets.'],
        ].map(([ic, t, d], i) => `<div class="card mode"><span class="ico">${icon(ic)}</span><h3>${i + 1}. ${t}</h3><p>${d}</p></div>`).join('')}
      </div>
    </section>`);
}

// ---------- Révision du jour ----------
export async function revisionView(ctx) {
  const subs = await allSubjectsWithContent();
  if (!ctx.alive()) return;
  ctx.setSubject(null);
  ctx.title('Révision du jour');
  const selected = new Set(subs.map((s) => s.id));
  let size = 20;

  const pool = () => {
    const due = [];
    const fresh = [];
    subs.filter((s) => selected.has(s.id)).forEach((s) => s.chapitres.forEach((c) => c.flashcards.forEach((f) => {
      const card = { ...f, src: `${s.code} · ${c.titre}` };
      if (store.isNew(f.id)) fresh.push(card);
      else if (store.isDue(f.id)) due.push(card);
    })));
    due.sort((a, b) => (store.cardState(a.id).box - store.cardState(b.id).box));
    return { due, fresh };
  };

  function renderSetup() {
    const { due, fresh } = pool();
    const total = Math.min(size, due.length + fresh.length);
    ctx.render(`
      <div class="chapter-head fade-in">
        <div class="eyebrow">Répétition espacée</div>
        <h1>Révision du jour</h1>
        <p>Les cartes que tu as déjà vues reviennent après 1, 2, 4, 8 puis 16 jours si tu les sais, et tout de suite si tu les rates. On commence par celles qui sont dues, puis on ajoute des nouvelles.</p>
      </div>
      <div class="grid-2" style="margin-top:24px">
        <div class="card setup" style="margin:0;max-width:none">
          <div class="setup-row" style="margin-top:0">
            <label>Matières</label>
            <div class="check-list">
              ${subs.map((s) => {
                const cards = s.chapitres.flatMap((c) => c.flashcards);
                const d = cards.filter((c) => !store.isNew(c.id) && store.isDue(c.id)).length;
                const n = cards.filter((c) => store.isNew(c.id)).length;
                return `<label class="subj" ${subjStyle(s)}><input type="checkbox" data-s="${s.id}" ${selected.has(s.id) ? 'checked' : ''}> <span><b>${esc(s.code)}</b> ${esc(s.court)} <span class="muted">· ${d} à revoir, ${n} nouvelles</span></span></label>`;
              }).join('')}
            </div>
          </div>
          <div class="setup-row">
            <label>Taille de la session</label>
            <div class="seg" data-k="size">${[10, 20, 40].map((n) => `<button type="button" data-v="${n}" class="${size === n ? 'active' : ''}">${n} cartes</button>`).join('')}</div>
          </div>
          <div class="btn-row" style="margin-top:20px">
            <button class="btn btn-primary btn-lg" type="button" data-start ${total ? '' : 'disabled'}>${icon('play')} Commencer (${total} carte${total > 1 ? 's' : ''})</button>
          </div>
          <p class="muted" style="font-size:13.5px;margin:14px 0 0">${due.length} carte${due.length > 1 ? 's' : ''} à revoir aujourd'hui · ${fresh.length} jamais vue${fresh.length > 1 ? 's' : ''}</p>
        </div>
        <div class="card" style="padding:24px 26px">
          <h3>Ma progression</h3>
          <p class="muted" style="font-size:14.5px;margin-top:6px">Elle est enregistrée dans ce navigateur uniquement. Pour la retrouver sur un autre appareil, exporte-la puis importe-la là-bas.</p>
          <div class="btn-row">
            <button class="btn btn-sm" type="button" data-export>${icon('download')} Exporter</button>
            <label class="btn btn-sm" style="cursor:pointer">${icon('folder')} Importer<input type="file" accept="application/json,.json" data-import hidden></label>
            <button class="btn btn-sm btn-ghost" type="button" data-reset>${icon('rotate')} Tout remettre à zéro</button>
          </div>
        </div>
      </div>
      <div data-study style="margin-top:24px"></div>`);

    ctx.main.querySelectorAll('[data-s]').forEach((cb) => cb.addEventListener('change', () => {
      if (cb.checked) selected.add(cb.dataset.s); else selected.delete(cb.dataset.s);
      renderSetup();
    }));
    ctx.main.querySelectorAll('[data-k="size"] button').forEach((b) => b.addEventListener('click', () => { size = +b.dataset.v; renderSetup(); }));
    ctx.main.querySelector('[data-start]').addEventListener('click', () => {
      const list = [...due, ...fresh].slice(0, size);
      const el = ctx.main.querySelector('[data-study]');
      ctx.main.querySelector('.grid-2').remove();
      ctx.onLeave(mountFlashcards(el, list, { autostart: true, order: 'seq', title: 'Révision du jour', backHref: '#/', backLabel: 'Accueil', onFinish: () => {} }));
      el.scrollIntoView({ behavior: 'smooth' });
    });
    ctx.main.querySelector('[data-export]').addEventListener('click', () => {
      const blob = new Blob([store.exportProgress()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'progression-revisions-l3.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    ctx.main.querySelector('[data-import]').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { store.importProgress(await f.text()); toast('Progression importée'); renderSetup(); } catch (err) { toast(err.message); }
    });
    ctx.main.querySelector('[data-reset]').addEventListener('click', () => {
      if (confirm('Effacer toute ta progression (cartes, quiz, fiches lues) sur cet appareil ?')) { store.resetAll(); toast('Progression remise à zéro'); renderSetup(); }
    });
  }
  renderSetup();
}

// ---------- Examens ----------
export async function examsView(ctx) {
  const cat = await catalog();
  if (!ctx.alive()) return;
  ctx.setSubject(null);
  ctx.title('Examens');
  const items = [
    ...cat.matieres.filter((m) => m.examen?.date).map((m) => ({ date: m.examen.date, m, titre: m.titre, sub: `${m.code} · ${m.examen.creneau || ''}${m.examen.note ? ' · ' + m.examen.note : ''}` })),
    ...(cat.evenements || []).map((e) => ({ date: e.date, titre: e.titre, sub: 'Événement' })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let month = '';
  const rows = items.map((it) => {
    const d = daysUntil(it.date);
    const mo = formatMonth(it.date);
    const head = mo !== month ? `<div class="tl-month">${esc(mo)}</div>` : '';
    month = mo;
    const tag = it.m ? 'a' : 'div';
    return `${head}<${tag} class="card tl-item ${d < 0 ? 'past' : ''} ${it.m ? 'subj' : ''}" ${it.m ? `${subjStyle(it.m)} href="#/m/${it.m.id}/examen"` : ''}>
      <div class="tl-date">${esc(formatWeekday(it.date))} ${esc(formatDateShort(it.date))}<small>${d < 0 ? 'passé' : relDays(d)}</small></div>
      <div><h3><span class="dot"></span>${esc(it.titre)}</h3><p>${esc(it.sub)}</p></div>
      ${it.m && it.m.contenu && d >= 0 ? `<span class="pill pill-c">${icon('book')} Réviser</span>` : '<span></span>'}
    </${tag}>`;
  }).join('');
  ctx.render(`
    <div class="chapter-head fade-in">
      <div class="eyebrow">${esc(cat.formation)} · ${esc(cat.annee)}</div>
      <h1>Calendrier des examens</h1>
      <p>Dates tirées du planning prévisionnel (cours de ${esc(cat.horaires)}). Il peut changer : vérifie sur l'ENF.</p>
      <div class="btn-row" style="margin-top:14px"><a class="btn btn-sm" href="${esc(cat.planning)}" target="_blank" rel="noopener">${icon('file')} Planning complet (PDF)</a></div>
    </div>
    <div class="timeline" style="margin-top:18px">${rows}</div>`);
}

// ---------- Fiches pour le devoir ----------
export async function fichesView(ctx) {
  const [cat, subs] = await Promise.all([catalog(), allSubjectsWithContent()]);
  if (!ctx.alive()) return;
  ctx.setSubject(null);
  ctx.title('Fiches pour le devoir');
  const examKey = (m) => m.examen?.date || '9';
  const withFiche = subs
    .map((s) => ({ s, items: (s.ressources || []).filter((r) => r.type === 'devoir') }))
    .filter((x) => x.items.length)
    .sort((a, b) => examKey(a.s).localeCompare(examKey(b.s)));
  const blocks = withFiche.map(({ s, items }) => `
    <section class="card fiche-ue subj" ${subjStyle(s)}>
      <div class="fiche-ue-head">
        <span class="subject-ico">${icon(s.icone)}</span>
        <div class="fiche-ue-title">
          <div class="eyebrow">UE ${esc(s.code)}</div>
          <h2>${esc(s.titre)}</h2>
          ${s.examen?.date ? `<p class="muted">Devoir le ${esc(formatDateLong(s.examen.date))}${s.examen.creneau ? ` · ${esc(s.examen.creneau)}` : ''}</p>` : ''}
        </div>
        ${examPill(s)}
      </div>
      <div class="res-list">${items.map(resourceItem).join('')}</div>
      <div class="btn-row">
        <a class="btn btn-sm" href="#/m/${s.id}">${icon('book')} Réviser l'UE</a>
        <a class="btn btn-sm" href="#/m/${s.id}/reviser/quiz">${icon('quiz')} Quiz général</a>
      </div>
    </section>`).join('');
  const missing = upcomingExams(cat).filter((m) => m.contenu && !withFiche.some((x) => x.s.id === m.id));
  ctx.render(`
    <div class="chapter-head fade-in">
      <div class="eyebrow">${esc(cat.formation)} · ${esc(cat.annee)}</div>
      <h1>Fiches pour le devoir</h1>
      <p>La fiche de chaque UE à relire avant le devoir, classées par date d'examen.</p>
    </div>
    <div class="fiche-list fade-in">${blocks || '<div class="card empty"><h3>Pas encore de fiche pour le devoir</h3></div>'}</div>
    ${missing.length ? `<p class="muted fiche-missing">Pas encore de fiche pour : ${missing.map((m) => `<a href="#/m/${m.id}">${esc(m.code)}</a>`).join(', ')}.</p>` : ''}`);
}

// ---------- Recherche ----------
function stripMd(s) {
  return String(s || '')
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*/g, ' '))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^>\s?\[![A-Za-z]+\]/gm, '')
    .replace(/[#>*_`|]/g, ' ')
    .replace(/\\\(|\\\)|\$\$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function snippet(text, nq, words) {
  const nt = normalize(text);
  let pos = nt.indexOf(nq);
  if (pos < 0) pos = Math.max(0, ...words.map((w) => nt.indexOf(w)));
  const start = Math.max(0, pos - 70);
  let out = (start > 0 ? '…' : '') + text.slice(start, pos + 160) + (pos + 160 < text.length ? '…' : '');
  let html = esc(out);
  words.forEach((w) => {
    if (w.length < 2) return;
    // surligne sans tenir compte des accents
    const nh = normalize(html);
    let res = '';
    let i = 0;
    let k;
    while ((k = nh.indexOf(w, i)) >= 0) {
      res += html.slice(i, k) + '<mark>' + html.slice(k, k + w.length) + '</mark>';
      i = k + w.length;
    }
    html = res + html.slice(i);
  });
  return html;
}

export async function searchView(ctx, q = '') {
  q = (q || '').trim();
  const input = document.getElementById('search-input');
  if (input && input.value !== q) input.value = q;
  ctx.setSubject(null);
  ctx.title(q ? `Recherche : ${q}` : 'Recherche');
  if (!q) {
    ctx.render('<div class="card empty"><h3>Que cherches-tu ?</h3><p>Tape un mot dans la barre de recherche (ex. « cardinalité », « polymorphisme », « GROUP BY »).</p></div>');
    return;
  }
  ctx.render('<div class="loading">Recherche…</div>');
  const subs = await allSubjectsWithContent();
  const nq = normalize(q);
  const words = nq.split(/\s+/).filter(Boolean);
  const matches = (t) => { const n = normalize(t); return words.every((w) => n.includes(w)); };
  const results = [];
  for (const s of subs) {
    for (const c of s.chapitres) {
      const base = `#/m/${s.id}/c/${c.id}`;
      const where = `${s.code} · ${c.titre}`;
      let text = '';
      try { text = await fiche(s.id, c); } catch (e) { /* fiche absente */ }
      // découpe la fiche par sections pour un résultat plus précis
      const sections = text.split(/\n(?=#{2,3} )/);
      sections.forEach((sec) => {
        const title = (sec.match(/^#{2,3} (.+)/) || [])[1] || c.titre;
        const plain = stripMd(sec);
        if (matches(plain)) results.push({ s, type: 'Fiche', ic: 'book', href: base, where, title, text: plain, score: normalize(title).includes(nq) ? 3 : 2 });
      });
      c.flashcards.forEach((f) => { const t = `${f.q} — ${f.r}`; if (matches(t)) results.push({ s, type: 'Flashcard', ic: 'cards', href: `${base}/flashcards`, where, title: stripMd(f.q), text: stripMd(f.r), score: 2 }); });
      c.quiz.forEach((x) => { const t = `${x.q} ${x.choix.join(' ')} ${x.explication || ''}`; if (matches(t)) results.push({ s, type: 'Quiz', ic: 'quiz', href: `${base}/quiz`, where, title: stripMd(x.q), text: stripMd(x.explication || ''), score: 1 }); });
      c.exercices.forEach((x) => { const t = `${x.titre} ${x.enonce}`; if (matches(t)) results.push({ s, type: 'Exercice', ic: 'pencil', href: `${base}/exercices`, where, title: x.titre, text: stripMd(x.enonce), score: 1 }); });
    }
  }
  if (!ctx.alive()) return;
  results.sort((a, b) => b.score - a.score);
  const shown = results.slice(0, 80);
  ctx.render(`
    <div class="chapter-head"><div class="eyebrow">Recherche</div><h1>« ${esc(q)} »</h1><p>${plural(results.length, 'résultat')}${results.length > shown.length ? ` (${shown.length} affichés)` : ''}</p></div>
    <div class="search-results" style="margin-top:20px">
      ${shown.map((r) => `
        <a class="card sr subj" ${subjStyle(r.s)} href="${r.href}">
          <div class="where"><span class="pill pill-c">${icon(r.ic)} ${r.type}</span> ${esc(r.where)}</div>
          <b>${snippet(r.title, nq, words)}</b>
          ${r.text ? `<p>${snippet(r.text, nq, words)}</p>` : ''}
        </a>`).join('') || '<div class="card empty"><h3>Aucun résultat</h3><p>Essaie un autre mot, sans faute de frappe.</p></div>'}
    </div>`);
}
