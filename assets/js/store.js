// Progression de l'étudiant, stockée dans le navigateur (localStorage).
// Rien n'est envoyé nulle part : chaque appareil garde sa propre progression.

const KEY = 'rl3-progress-v1';
// Répétition espacée (boîtes de Leitner) : intervalle en jours avant de revoir une carte
export const INTERVALS = [0, 1, 2, 4, 8, 16];
export const MAX_BOX = INTERVALS.length - 1;

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return { cards: {}, quiz: {}, fiches: {}, exos: {}, streak: { last: null, count: 0 }, ...s };
    }
  } catch (e) { /* stockage indisponible : on garde un état en mémoire */ }
  return { cards: {}, quiz: {}, fiches: {}, exos: {}, streak: { last: null, count: 0 } };
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignoré */ }
}

function dayStamp(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function touchStreak() {
  const t = dayStamp();
  const s = state.streak;
  if (s.last === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  s.count = s.last === dayStamp(y) ? s.count + 1 : 1;
  s.last = t;
}

// ---------- flashcards ----------
export function cardState(id) {
  return state.cards[id] || null;
}

export function isDue(id) {
  const c = state.cards[id];
  if (!c) return true;
  const due = new Date(c.last);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + INTERVALS[c.box]);
  return due <= new Date();
}

export function isNew(id) {
  return !state.cards[id];
}

export function isMastered(id) {
  const c = state.cards[id];
  return !!c && c.box >= 3;
}

export function gradeCard(id, knew) {
  const c = state.cards[id] || { box: 0, seen: 0 };
  c.box = knew ? Math.min(MAX_BOX, c.box + 1) : 0;
  c.seen = (c.seen || 0) + 1;
  c.last = Date.now();
  state.cards[id] = c;
  touchStreak();
  save();
  return c;
}

// ---------- quiz ----------
export function quizBest(key) {
  return state.quiz[key] || null;
}
export function recordQuiz(key, score, total) {
  const prev = state.quiz[key];
  const pct = total ? Math.round((score / total) * 100) : 0;
  state.quiz[key] = {
    best: Math.max(prev?.best ?? 0, pct),
    last: pct,
    tries: (prev?.tries ?? 0) + 1,
    at: Date.now(),
  };
  touchStreak();
  save();
  return state.quiz[key];
}

// ---------- fiches lues ----------
export function markFicheRead(key) {
  if (!state.fiches[key]) {
    state.fiches[key] = Date.now();
    save();
  }
}
export function ficheRead(key) {
  return !!state.fiches[key];
}

// ---------- exercices ----------
export function markExo(key, ok) {
  state.exos[key] = { ok: !!ok, at: Date.now() };
  touchStreak();
  save();
}
export function exoState(key) {
  return state.exos[key] || null;
}

// ---------- divers ----------
export function streak() {
  const s = state.streak;
  if (!s.last) return 0;
  const t = dayStamp();
  const y = new Date(); y.setDate(y.getDate() - 1);
  return s.last === t || s.last === dayStamp(y) ? s.count : 0;
}

export function setLastVisited(info) {
  state.lastVisited = info;
  save();
}
export function lastVisited() {
  return state.lastVisited || null;
}

export function resetAll() {
  state = { cards: {}, quiz: {}, fiches: {}, exos: {}, streak: { last: null, count: 0 } };
  save();
}

export function exportProgress() {
  return JSON.stringify(state);
}
export function importProgress(json) {
  const s = JSON.parse(json);
  if (typeof s !== 'object' || !s.cards) throw new Error('Fichier de progression invalide');
  state = { cards: {}, quiz: {}, fiches: {}, exos: {}, streak: { last: null, count: 0 }, ...s };
  save();
}
