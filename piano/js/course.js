// Curriculum navigation and mastery rules.
import { LEVELS } from './curriculum.js';
import { PIECES } from './pieces.js';
import { fromLibrary } from './musicxml.js';
import { generate } from './generators.js';
import { normalize, handsAvailable } from './exercise.js';
import { get } from './store.js';

export { LEVELS, PIECES };

export const ALL = [];
const byId = new Map();
LEVELS.forEach((lv) => lv.units.forEach((u) => u.items.forEach((it) => {
  const rec = { ...it, level: lv.id, unit: u.id, unitTitle: u.title };
  ALL.push(rec);
  byId.set(it.id, rec);
})));

export const item = (id) => byId.get(id);
// Course pieces, then music imported on this tablet (ids starting "my-").
export const piece = (id) => PIECES.find((p) => p.id === id) || (String(id).startsWith('my-') ? myPiece(id) : undefined);
function myPiece(id) {
  const e = fromLibrary(id);
  return e ? { id: e.id, title: e.title, composer: e.composer || 'Imported', ex: e.ex, mine: true, report: e.report } : undefined;
}
export const isDone = (id) => !!(get().items[id] && get().items[id].done);

/** The first unfinished item in course order: mastery gates the path. */
export function nextItem() { return ALL.find((it) => !isDone(it.id)) || null; }

export function currentLevel() {
  const n = nextItem();
  return n ? LEVELS.find((l) => l.id === n.level) : LEVELS[LEVELS.length - 1];
}

export function levelProgress(lv) {
  const its = lv.units.flatMap((u) => u.items);
  const done = its.filter((it) => isDone(it.id)).length;
  return { done, total: its.length, pct: its.length ? done / its.length : 0 };
}

export function unitProgress(u) {
  const done = u.items.filter((it) => isDone(it.id)).length;
  return { done, total: u.items.length };
}

/** A level is open when every earlier level is at least 80% done (lets fast learners move on). */
export function levelOpen(lv) {
  return LEVELS.filter((l) => l.id < lv.id).every((l) => levelProgress(l).pct >= 0.8);
}

/** Resolve an exercise item (literal, generator spec or piece) into a normalised exercise. */
export function exerciseFor(it, seed) {
  if (it.type === 'piece') {
    const p = piece(it.pieceId);
    return p ? normalize({ ...p.ex, id: p.ex.id || p.id, title: p.ex.title || p.title }) : null;
  }
  const src = it.ex || it.gen;
  if (!src) return null;
  if (src.gen) {
    const s = seed ?? hash(it.id);
    return normalize({ title: it.title, ...generate(src, s), id: it.id });
  }
  return normalize({ title: it.title, ...src, id: src.id || it.id });
}

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/*
 * Exercise mastery, per hand stage:
 *   1. Wait mode ≥ 90%  (notes and fingers learned, no clock)
 *   2. Tempo mode ≥ 90% at the target tempo (the tempo ladder climbs there)
 * The item is done when the last stage (hands together, or the only hand) passes at tempo.
 */
export function stagesFor(ex, it = {}) {
  const avail = handsAvailable(ex);
  if (it.hands) return it.hands.filter((h) => avail.includes(h));
  return avail;
}

export function exProgress(id) {
  return get().items[id] || { stages: {} };
}

export function piecesForLevel(n) { return PIECES.filter((p) => p.level === n); }
