// Page « Bac à sable SQL »
import { icon } from './icons.js';
import { esc, toast } from './util.js';
import { readOnlyDb, writableDb, run, tableHtml, summary, friendlyError, wireEditor } from './sqlplay.js';

const EXAMPLES = [
  ['Aperçu des départements', 'SELECT *\nFROM departement\nLIMIT 10;'],
  ['Villes les plus peuplées', 'SELECT ville_nom, ville_departement, ville_population_2012\nFROM villes_france_free\nORDER BY ville_population_2012 DESC\nLIMIT 10;'],
  ['Filtre avec LIKE', "SELECT ville_nom, ville_code_postal\nFROM villes_france_free\nWHERE ville_nom LIKE 'Saint-%'\nLIMIT 20;"],
  ['Agrégat + GROUP BY', 'SELECT ville_departement, COUNT(*) AS nb_villes, SUM(ville_population_2012) AS population\nFROM villes_france_free\nGROUP BY ville_departement\nORDER BY population DESC\nLIMIT 10;'],
  ['Jointure', 'SELECT d.departement_nom, COUNT(*) AS nb_villes\nFROM villes_france_free v\nJOIN departement d ON d.departement_code = v.ville_departement\nGROUP BY d.departement_nom\nHAVING COUNT(*) > 800\nORDER BY nb_villes DESC;'],
  ['Sous-requête', 'SELECT ville_nom, ville_surface\nFROM villes_france_free\nWHERE ville_surface = (SELECT MAX(ville_surface) FROM villes_france_free);'],
];

const LS_KEY = 'rl3-sql-playground';

export async function sqlView(ctx) {
  ctx.setSubject({ couleur: '#16a34a' });
  ctx.title('Bac à sable SQL');
  let writable = false;
  let wdb = null;
  let saved = '';
  try { saved = localStorage.getItem(LS_KEY) || ''; } catch (e) { /* ignoré */ }

  ctx.render(`
    <div class="chapter-head fade-in">
      <div class="eyebrow">USSI 7B · SQLite dans ton navigateur</div>
      <h1>Bac à sable SQL</h1>
      <p>La base <code>france.db</code> du cours (départements et ${'36 699'} communes françaises), prête à interroger. Rien à installer, rien n'est envoyé sur un serveur.</p>
    </div>
    <div class="sql-layout" style="margin-top:22px">
      <aside class="card schema" aria-label="Schéma de la base"><h3>${icon('database')} Schéma</h3><div data-schema class="muted">Chargement…</div></aside>
      <div>
        <div class="examples">${EXAMPLES.map(([t], i) => `<button class="btn btn-sm" type="button" data-ex="${i}">${esc(t)}</button>`).join('')}</div>
        <textarea class="sql-editor" spellcheck="false" style="min-height:190px" aria-label="Requête SQL">${esc(saved || EXAMPLES[1][1])}</textarea>
        <div class="sql-bar">
          <button class="btn btn-primary" type="button" data-run>${icon('play')} Exécuter</button>
          <label class="pill" style="cursor:pointer"><input type="checkbox" data-write style="accent-color:var(--c)"> Autoriser les modifications</label>
          <button class="btn btn-sm btn-ghost" type="button" data-reset hidden>${icon('rotate')} Réinitialiser la base</button>
          <span class="hint">Ctrl/⌘ + Entrée</span>
        </div>
        <div class="sql-result" data-out></div>
      </div>
    </div>`);

  const ta = ctx.main.querySelector('textarea');
  const out = ctx.main.querySelector('[data-out]');
  const resetBtn = ctx.main.querySelector('[data-reset]');
  ta.addEventListener('input', () => { try { localStorage.setItem(LS_KEY, ta.value); } catch (e) { /* ignoré */ } });

  async function db() {
    if (!writable) return readOnlyDb();
    if (!wdb) wdb = await writableDb();
    return wdb;
  }

  async function exec() {
    out.innerHTML = '<div class="sql-msg info">Exécution…</div>';
    let d;
    try { d = await db(); } catch (e) { out.innerHTML = `<div class="sql-msg err">Impossible de charger la base : ${esc(e.message)}</div>`; return; }
    try {
      const r = run(d, ta.value);
      const info = !r.columns.length ? `<div class="sql-msg ok">Requête exécutée${r.changes ? ` · ${r.changes} ligne(s) modifiée(s)` : ''}.</div>` : '';
      out.innerHTML = `${info}${r.columns.length ? `<div class="muted" style="font-size:13px;margin-bottom:6px">${summary(r)}</div>${tableHtml(r)}` : ''}`;
      if (writable && /\b(create|drop|alter)\b/i.test(ta.value)) loadSchema();
    } catch (e) {
      out.innerHTML = `<div class="sql-msg err">${esc(friendlyError(e))}</div>`;
    }
  }

  async function loadSchema() {
    const el = ctx.main.querySelector('[data-schema]');
    try {
      const d = await db();
      const tables = run(d, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").values.map((r) => r[0]);
      el.classList.remove('muted');
      el.innerHTML = tables.map((t) => {
        const cols = run(d, `PRAGMA table_info("${t.replace(/"/g, '""')}")`).values; // cid, name, type, notnull, dflt, pk
        return `<details ${t !== 'villes_france_free' ? 'open' : ''}><summary>${esc(t)}</summary><ul>${cols.map((c) => `<li data-col="${esc(c[1])}"><span>${c[5] ? '<span class="k">🔑</span> ' : ''}${esc(c[1])}</span><span class="t">${esc(c[2] || '')}</span></li>`).join('')}</ul></details>`;
      }).join('') + '<p class="muted" style="font-size:12px;margin:8px 0 0">Clic sur une colonne pour l\'insérer.</p>';
      el.querySelectorAll('[data-col]').forEach((li) => li.addEventListener('click', () => {
        ta.focus();
        ta.setRangeText(li.dataset.col, ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      }));
    } catch (e) {
      el.textContent = 'Base indisponible : ' + e.message;
    }
  }

  wireEditor(ta, exec);
  ctx.main.querySelector('[data-run]').addEventListener('click', exec);
  ctx.main.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => {
    ta.value = EXAMPLES[+b.dataset.ex][1];
    ta.dispatchEvent(new Event('input'));
    exec();
  }));
  ctx.main.querySelector('[data-write]').addEventListener('change', (e) => {
    writable = e.target.checked;
    resetBtn.hidden = !writable;
    toast(writable ? 'Mode écriture : tes modifications restent dans cet onglet' : 'Retour en lecture seule');
    loadSchema();
  });
  resetBtn.addEventListener('click', async () => {
    wdb?.close();
    wdb = null;
    await loadSchema();
    toast('Base réinitialisée');
  });
  out.innerHTML = '<div class="sql-msg info">Chargement de la base (≈14 Mo, une seule fois)…</div>';
  await loadSchema();
  if (ctx.alive()) exec();
}
