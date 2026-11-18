// Chargement des contenus (JSON + Markdown) avec cache
import { hash } from './util.js';

const cache = new Map();

async function getText(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${url} : ${r.status}`);
      return r.text();
    }).catch((e) => { cache.delete(url); throw e; }));
  }
  return cache.get(url);
}

async function getJson(url) {
  const t = await getText(url);
  try {
    return JSON.parse(t);
  } catch (e) {
    throw new Error(`JSON invalide dans ${url} : ${e.message}`);
  }
}

let catalogPromise;
export function catalog() {
  if (!catalogPromise) {
    catalogPromise = getJson('content/matieres.json').then((c) => {
      c.byId = Object.fromEntries(c.matieres.map((m) => [m.id, m]));
      return c;
    });
  }
  return catalogPromise;
}

const subjectCache = new Map();
// Charge une matière complète et enrichit chaque élément avec des identifiants stables
export function subject(id) {
  if (!subjectCache.has(id)) {
    subjectCache.set(id, (async () => {
      const cat = await catalog();
      const meta = cat.byId[id];
      if (!meta) throw new Error(`Matière inconnue : ${id}`);
      if (!meta.contenu) return { ...meta, chapitres: [], ressources: [] };
      const data = await getJson(`content/${id}/matiere.json`);
      // « examen » : objet {date, creneau} dans matieres.json, texte Markdown dans matiere.json
      const s = { ...meta, ...data, id, examen: meta.examen, examenInfo: typeof data.examen === 'string' ? data.examen : data.examenInfo };
      s.chapitres = (s.chapitres || []).map((ch, i) => {
        const base = `${id}/${ch.id}`;
        return {
          ...ch,
          index: i,
          key: base,
          flashcards: (ch.flashcards || []).map((f) => ({ ...f, id: `${base}/c/${hash(f.q)}`, chap: ch.id })),
          quiz: (ch.quiz || []).map((q) => ({ ...q, id: `${base}/q/${hash(q.q)}`, chap: ch.id })),
          exercices: (ch.exercices || []).map((e) => ({ ...e, id: `${base}/e/${hash(e.titre + e.enonce)}`, chap: ch.id })),
        };
      });
      s.chapById = Object.fromEntries(s.chapitres.map((c) => [c.id, c]));
      return s;
    })().catch((e) => { subjectCache.delete(id); throw e; }));
  }
  return subjectCache.get(id);
}

export async function fiche(subjectId, chapter) {
  if (!chapter.fiche) return '';
  return getText(`content/${subjectId}/${chapter.fiche}`);
}

export async function allSubjectsWithContent() {
  const cat = await catalog();
  const ids = cat.matieres.filter((m) => m.contenu).map((m) => m.id);
  const res = await Promise.allSettled(ids.map((id) => subject(id)));
  return res.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}
