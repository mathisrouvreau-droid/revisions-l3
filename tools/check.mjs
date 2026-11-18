// Vérifie le contenu du site : node tools/check.mjs
// JSON valides, index des bonnes réponses, fichiers référencés, identifiants uniques,
// et (si sqlite3 est installé) exécution des corrections des exercices SQL.
import { readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const exists = (p) => access(join(root, p)).then(() => true, () => false);
let hasSqlite = true;
try { execFileSync('sqlite3', ['-version'], { stdio: 'ignore' }); } catch { hasSqlite = false; }

const cat = JSON.parse(await readFile(join(root, 'content/matieres.json'), 'utf8'));
const ids = new Set();
let totals = { chapitres: 0, flashcards: 0, quiz: 0, exercices: 0, sql: 0 };

for (const m of cat.matieres) {
  if (ids.has(m.id)) errors.push(`matieres.json : id en double ${m.id}`);
  ids.add(m.id);
  if (!m.contenu) continue;
  const file = `content/${m.id}/matiere.json`;
  let data;
  try {
    data = JSON.parse(await readFile(join(root, file), 'utf8'));
  } catch (e) {
    errors.push(`${file} : ${e.message}`);
    continue;
  }
  for (const r of data.ressources || []) {
    if (!r.fichier || !(await exists(r.fichier))) errors.push(`${file} : ressource introuvable ${r.fichier}`);
  }
  const chapIds = new Set();
  for (const ch of data.chapitres || []) {
    const where = `${file} › ${ch.id}`;
    totals.chapitres++;
    if (!ch.id || !/^[\w-]+$/.test(ch.id)) errors.push(`${where} : id de chapitre invalide`);
    if (chapIds.has(ch.id)) errors.push(`${where} : id de chapitre en double`);
    chapIds.add(ch.id);
    if (ch.fiche && !(await exists(`content/${m.id}/${ch.fiche}`))) errors.push(`${where} : fiche introuvable ${ch.fiche}`);
    for (const r of ch.ressources || []) if (!(await exists(r))) errors.push(`${where} : ressource introuvable ${r}`);
    const qs = new Set();
    (ch.flashcards || []).forEach((f, i) => {
      totals.flashcards++;
      if (!f.q || !f.r) errors.push(`${where} : flashcard ${i + 1} sans q ou r`);
      if (qs.has(f.q)) warnings.push(`${where} : flashcard en double « ${f.q.slice(0, 50)} »`);
      qs.add(f.q);
    });
    (ch.quiz || []).forEach((q, i) => {
      totals.quiz++;
      if (!q.q || !Array.isArray(q.choix) || q.choix.length < 2) errors.push(`${where} : question ${i + 1} mal formée`);
      else if (!Number.isInteger(q.bonne) || q.bonne < 0 || q.bonne >= q.choix.length) errors.push(`${where} : question ${i + 1}, « bonne » hors limites`);
      if (!q.explication) warnings.push(`${where} : question ${i + 1} sans explication`);
    });
    for (const [i, x] of (ch.exercices || []).entries()) {
      totals.exercices++;
      if (!x.titre || !x.enonce || !x.correction) errors.push(`${where} : exercice ${i + 1} incomplet`);
      if (x.type === 'sql') {
        totals.sql++;
        if (hasSqlite) {
          try {
            const out = execFileSync('sqlite3', ['-readonly', join(root, 'ressources/7b/france.db'), x.correction], { encoding: 'utf8' });
            if (!out.trim()) warnings.push(`${where} : exercice SQL « ${x.titre} » renvoie un résultat vide`);
          } catch (e) {
            errors.push(`${where} : exercice SQL « ${x.titre} » ne s'exécute pas (${String(e.stderr || e.message).trim()})`);
          }
        }
      }
    }
  }
}

console.log(`Contenu : ${totals.chapitres} chapitres, ${totals.flashcards} flashcards, ${totals.quiz} questions de quiz, ${totals.exercices} exercices (dont ${totals.sql} SQL).`);
if (!hasSqlite) console.log('(sqlite3 absent : corrections SQL non exécutées)');
warnings.forEach((w) => console.log('⚠️ ', w));
errors.forEach((e) => console.log('❌', e));
if (errors.length) process.exit(1);
console.log('✅ Tout est bon.');
