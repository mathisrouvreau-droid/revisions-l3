// Bac à sable SQL : SQLite dans le navigateur (sql.js) sur la base du cours
import { loadScript, esc, toast } from './util.js';
import { icon } from './icons.js';

const SQLJS = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js';
const WASM = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.wasm';
export const DB_URL = 'ressources/7b/france.db';
const MAX_ROWS = 500;

let bytesPromise = null;
let sqlPromise = null;
let roDb = null;

function engine() {
  if (!sqlPromise) {
    sqlPromise = loadScript(SQLJS).then(() => window.initSqlJs({ locateFile: () => WASM }))
      .catch((e) => { sqlPromise = null; throw e; });
  }
  return sqlPromise;
}
function bytes() {
  if (!bytesPromise) {
    bytesPromise = fetch(DB_URL).then((r) => {
      if (!r.ok) throw new Error('Base introuvable (' + r.status + ')');
      return r.arrayBuffer();
    }).then((b) => new Uint8Array(b)).catch((e) => { bytesPromise = null; throw e; });
  }
  return bytesPromise;
}

// Base partagée en lecture seule (exercices)
export async function readOnlyDb() {
  if (!roDb) {
    const [SQL, b] = await Promise.all([engine(), bytes()]);
    roDb = new SQL.Database(b);
    roDb.run('PRAGMA query_only = ON;');
  }
  return roDb;
}
// Nouvelle base modifiable (bac à sable en mode écriture)
export async function writableDb() {
  const [SQL, b] = await Promise.all([engine(), bytes()]);
  return new SQL.Database(b);
}

export function run(db, sql) {
  const t0 = performance.now();
  const res = db.exec(sql);
  const ms = Math.round(performance.now() - t0);
  const last = res.length ? res[res.length - 1] : null;
  return { columns: last?.columns || [], values: last?.values || [], ms, statements: res.length, changes: db.getRowsModified() };
}

export function tableHtml(r) {
  if (!r.columns.length) return '';
  const rows = r.values.slice(0, MAX_ROWS);
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr>${r.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((v) => v === null ? '<td class="null">NULL</td>' : `<td class="${typeof v === 'number' ? 'num' : ''}" title="${esc(v)}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
}

export function summary(r) {
  const n = r.values.length;
  return `${n} ligne${n > 1 ? 's' : ''}${n > MAX_ROWS ? ` (${MAX_ROWS} affichées)` : ''} · ${r.ms} ms`;
}

// Comparaison de résultats : même nombre de colonnes, mêmes lignes (ordre ignoré)
export function sameResult(a, b) {
  if (a.columns.length !== b.columns.length) return { ok: false, why: `Ta requête renvoie ${a.columns.length} colonne(s), la correction en attend ${b.columns.length}.` };
  if (a.values.length !== b.values.length) return { ok: false, why: `Ta requête renvoie ${a.values.length} ligne(s), la correction en renvoie ${b.values.length}.` };
  const norm = (v) => (typeof v === 'number' ? Number(v.toFixed(6)) : v);
  const key = (row) => JSON.stringify(row.map(norm));
  const ka = a.values.map(key).sort();
  const kb = b.values.map(key).sort();
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return { ok: false, why: 'Même nombre de lignes, mais les valeurs diffèrent. Vérifie tes filtres et l\'ordre des colonnes.' };
  }
  return { ok: true };
}

export function friendlyError(e) {
  const m = String(e?.message || e);
  if (/attempt to write a readonly database|query_only/i.test(m)) return 'Ici la base est en lecture seule : seules les requêtes SELECT sont permises. Utilise le bac à sable en mode écriture pour INSERT/UPDATE/CREATE.';
  return m;
}

// Éditeur : Tab insère des espaces, Ctrl/Cmd+Entrée exécute
export function wireEditor(textarea, onRun) {
  textarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const s = textarea.selectionStart;
      textarea.setRangeText('  ', s, textarea.selectionEnd, 'end');
    }
  });
}

// Widget d'exercice SQL
export function mountSqlExercise(el, exo, { onSolved } = {}) {
  el.innerHTML = `
    <div class="sql-box">
      <textarea class="sql-editor" spellcheck="false" aria-label="Ta requête SQL" placeholder="SELECT …"></textarea>
      <div class="sql-bar">
        <button class="btn btn-primary btn-sm" type="button" data-run>${icon('play')} Exécuter</button>
        <button class="btn btn-sm" type="button" data-check>${icon('check')} Vérifier</button>
        <button class="btn btn-sm btn-ghost" type="button" data-sol>${icon('eye')} Voir la correction</button>
        <span class="hint">Ctrl/⌘ + Entrée pour exécuter</span>
      </div>
      <div class="sql-result"></div>
      <div class="sql-solution"></div>
    </div>`;
  const ta = el.querySelector('textarea');
  const out = el.querySelector('.sql-result');
  const solEl = el.querySelector('.sql-solution');
  const draftKey = 'rl3-sql-' + exo.id;
  try { ta.value = localStorage.getItem(draftKey) || ''; } catch (e) { /* ignoré */ }
  ta.addEventListener('input', () => { try { localStorage.setItem(draftKey, ta.value); } catch (e) { /* ignoré */ } });

  const loading = () => { out.innerHTML = '<div class="sql-msg info">Chargement de la base (≈14 Mo, une seule fois)…</div>'; };

  async function exec(check) {
    if (!ta.value.trim()) { out.innerHTML = '<div class="sql-msg warn">Écris d\'abord une requête.</div>'; return; }
    if (!roDb) loading();
    let db;
    try { db = await readOnlyDb(); } catch (e) { out.innerHTML = `<div class="sql-msg err">Impossible de charger le moteur SQL : ${esc(e.message)}</div>`; return; }
    let r;
    try { r = run(db, ta.value); } catch (e) { out.innerHTML = `<div class="sql-msg err">${esc(friendlyError(e))}</div>`; return; }
    let verdict = '';
    if (check) {
      let ref;
      try { ref = run(db, exo.correction); } catch (e) { out.innerHTML = `<div class="sql-msg err">La correction ne s'exécute pas : ${esc(e.message)}</div>`; return; }
      const cmp = sameResult(r, ref);
      verdict = cmp.ok
        ? '<div class="sql-msg ok">✓ Bravo, ton résultat est identique à celui de la correction !</div>'
        : `<div class="sql-msg warn">Pas encore : ${esc(cmp.why)}</div>`;
      if (cmp.ok) onSolved?.();
    }
    out.innerHTML = `${verdict}<div class="muted" style="font-size:13px;margin-bottom:6px">${summary(r)}</div>${tableHtml(r) || '<div class="sql-msg info">Requête exécutée, aucun résultat à afficher.</div>'}`;
  }

  wireEditor(ta, () => exec(false));
  el.querySelector('[data-run]').addEventListener('click', () => exec(false));
  el.querySelector('[data-check]').addEventListener('click', () => exec(true));
  el.querySelector('[data-sol]').addEventListener('click', async (e) => {
    if (solEl.innerHTML) { solEl.innerHTML = ''; e.currentTarget.innerHTML = `${icon('eye')} Voir la correction`; return; }
    e.currentTarget.innerHTML = `${icon('eye')} Masquer la correction`;
    solEl.innerHTML = `<div class="prose" style="margin-top:12px"><pre><code class="hljs language-sql">${window.hljs ? window.hljs.highlight(exo.correction, { language: 'sql' }).value : esc(exo.correction)}</code></pre></div>
      <div class="btn-row"><button class="btn btn-sm" type="button" data-copy-sol>Copier dans l'éditeur</button></div>`;
    solEl.querySelector('[data-copy-sol]').addEventListener('click', () => { ta.value = exo.correction; ta.dispatchEvent(new Event('input')); toast('Correction copiée dans l\'éditeur'); });
  });
}
