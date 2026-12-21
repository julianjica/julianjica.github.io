// Builds today's interleaved practice session from the course position and the review queue.
import { get, update, today } from './store.js';
import { nextItem, currentLevel, ALL, isDone, PIECES, LEVELS } from './course.js';
import { dueCards, stats } from './srs.js';

const PLAN_V = 3; // bump when the plan format changes (today's ticks are kept)
const CIRCLE = ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb', 'E', 'Ab', 'B', 'Db', 'F#'];

/** Keys a learner at this level should be working in. */
export function keysForLevel(n) {
  const count = [2, 2, 3, 5, 7, 9, 12, 12, 12, 12][n - 1] || 12;
  return CIRCLE.slice(0, count);
}

// Days since 1970 by the tablet's local calendar, so the rotation changes at local midnight.
function dayIndex() { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
// Key for scale-degree drills: they come every third day, so rotate on that count.
const earKey = (level) => { const k = keysForLevel(level); return k[Math.floor(dayIndex() / 3) % k.length]; };

export function techniqueSpec(level) {
  const keys = keysForLevel(level);
  const key = keys[dayIndex() % keys.length];
  if (level <= 2) return { gen: 'fiveFinger', key, hand: level === 1 ? 'R' : 'both', pattern: ['updown', 'steps', 'thirds'][dayIndex() % 3], tempo: 80 };
  const minor = level >= 5 && dayIndex() % 2 === 1;
  const octaves = level <= 4 ? 1 : level <= 6 ? 2 : level <= 8 ? 3 : 4;
  const rhythm = level <= 5 ? 1 : level <= 7 ? 0.5 : 0.25;
  const tempo = [0, 0, 70, 80, 88, 96, 104, 112, 120, 132][level - 1];
  if (dayIndex() % 3 === 2 && level >= 4) return { gen: 'arpeggio', key, quality: minor ? 'min' : 'maj', octaves: Math.min(octaves, 2 + (level >= 8)), hand: 'both', rhythm, tempo };
  return { gen: 'scale', key, type: minor ? 'harmonicMinor' : 'major', octaves, hand: 'both', rhythm, tempo, contrary: level >= 6 && dayIndex() % 4 === 1 };
}

export function sightSpec(level) {
  return { gen: 'sightReading', level, hand: level <= 2 ? (dayIndex() % 2 ? 'L' : 'R') : 'both', bars: level <= 3 ? 8 : 12 };
}

// Ear training follows what the path has taught, from the first day:
//   1. higher or lower (melodic direction), no names needed;
//   2. after C position: play back a note from C–G, and same/step/skip;
//   3. a whole octave of C by ear, then intervals once they are taught (level 2),
//      scale degrees once the cadence and degrees are taught (level 3).
export function earParams(level) {
  const d = dayIndex();
  if (level <= 1) {
    if (!isDone('l1-u1-i6')) return { drill: 'pitchDirection', params: { gaps: ['far', 'near'] } };
    if (!isDone('l1-u4-i5')) return d % 2
      ? { drill: 'echo', params: { notes: ['C4', 'D4', 'E4', 'F4', 'G4'] } }
      : { drill: 'pitchDirection', params: { gaps: ['near', 'close'], same: true } };
    return d % 2 ? { drill: 'echo', params: { notes: ['C4', 'D4', 'E4', 'F4', 'G4'] } } : { drill: 'stepSkip', params: {} };
  }
  const octave = { drill: 'echo', params: { notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] } };
  if (level === 2) return isDone('l2-u3-i6') && d % 2 ? { drill: 'intervals', params: { set: [2, 4, 5, 7], mode: 'up' } } : octave;
  if (level === 3) return [
    { drill: 'intervals', params: { set: [2, 3, 4, 5, 7, 12], mode: 'up' } },
    isDone('l3-u3-i6') ? { drill: 'scaleDegrees', params: { key: 'C' } } : octave,
  ][d % 2];
  if (level <= 5) return [
    { drill: 'intervals', params: { set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12], mode: dayIndex() % 2 ? 'down' : 'up' } },
    { drill: 'chords', params: { qualities: ['maj', 'min', 'dim', 'aug'] } },
    { drill: 'scaleDegrees', params: { key: earKey(level) } },
  ][dayIndex() % 3];
  return [
    { drill: 'intervals', params: { set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mode: 'harmonic' } },
    { drill: 'chords', params: { qualities: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7'] } },
    { drill: 'scaleDegrees', params: { key: earKey(level) } },
  ][dayIndex() % 3];
}

function currentPiece(level) {
  const pieceItems = ALL.filter((it) => it.type === 'piece' && it.level <= level);
  const open = pieceItems.find((it) => !isDone(it.id));
  if (open) return { route: `#/item/${open.id}`, title: titleOfPiece(open.pieceId) };
  const p = PIECES.filter((x) => x.level <= level).sort((a, b) => b.level - a.level)[0];
  return p ? { route: `#/piece/${p.id}`, title: p.title, polish: true } : null;
}
const titleOfPiece = (id) => (PIECES.find((p) => p.id === id) || {}).title || 'Your piece';

const enc = (o) => encodeURIComponent(JSON.stringify(o));

export function buildPlan() {
  const s = get();
  const total = s.settings.dailyMinutes || 60;
  const f = total / 60;
  const lv = currentLevel();
  const level = lv.id;
  const nxt = nextItem();
  const due = dueCards().length;
  const ear = earParams(level);
  const piece = currentPiece(level);
  const m = (x) => Math.max(2, Math.round(x * f));

  const blocks = [
    { kind: 'technique', title: 'Warm-up: technique', minutes: m(8),
      detail: 'Scales and patterns, slow and even. Loose wrists, curved fingers.', route: `#/gen?spec=${enc(techniqueSpec(level))}` },
    { kind: 'review', title: 'Spaced review', minutes: m(8),
      detail: due ? `${due} item${due === 1 ? '' : 's'} due: notes, intervals, keys you learned before.` : 'Quick recall of earlier material, mixed together.', route: '#/review' },
    { kind: 'new', title: 'New material', minutes: m(18),
      detail: nxt ? `Continue the path from “${nxt.title}” (${lv.name} · ${nxt.unitTitle}). Each step leads into the next.` : 'You have finished the path. Choose repertoire to deepen.', route: nxt ? `#/item/${nxt.id}` : '#/pieces' },
    { kind: 'break', title: 'Break', minutes: total >= 45 ? 3 : 0,
      detail: 'Stand up, shake out your hands, drink water. Rest helps the new skill settle.', route: '#/break' },
    { kind: 'sight', title: 'Sight-reading', minutes: m(7),
      detail: 'New music every day. Play it once through at a slow tempo; keep going after mistakes.', route: `#/gen?spec=${enc(sightSpec(level))}&sight=1&seed=${dayIndex()}` },
    { kind: 'ear', title: 'Ear training', minutes: m(6),
      detail: {
        pitchDirection: 'Two notes: is the second higher or lower? The first step in ear training.',
        stepSkip: 'Two notes in C position: same, step or skip?',
        echo: 'Hear a note after C and find it on the piano.',
        intervals: 'Hear an interval, find it on the piano.', chords: 'Hear a chord, name its quality.', scaleDegrees: 'Hear a note in a key, play it back.' }[ear.drill],
      route: `#/drill/${ear.drill}?p=${enc(ear.params)}` },
    { kind: 'piece', title: piece ? `Repertoire: ${piece.title}` : 'Repertoire', minutes: m(9),
      detail: piece && piece.polish ? 'Polish a piece you know: dynamics, phrasing, a performance run.' : 'Work in short sections, hands separately first.', route: piece ? piece.route : '#/pieces' },
    { kind: 'improv', title: 'Create', minutes: m(5),
      detail: 'Improvise over a backing groove using the notes of this level. No wrong answers.', route: `#/improv/${level}` },
  ].filter((b) => b.minutes > 0);
  // The first days: nothing to review and no notes to read yet. Give that time to new material.
  const doneCount = Object.values(s.items).filter((x) => x.done).length;
  const hasCards = stats().total > 0;
  const skip = new Set();
  if (!hasCards && !due) skip.add('review');
  if (level === 1 && doneCount < 12) { skip.add('sight'); skip.add('improv'); }
  if (level === 1 && doneCount < 5) skip.add('technique');
  const freed = blocks.filter((b) => skip.has(b.kind)).reduce((a, b) => a + b.minutes, 0);
  for (let i = blocks.length - 1; i >= 0; i--) if (skip.has(blocks[i].kind)) blocks.splice(i, 1);
  // Freed time: new material up to 35 minutes, the rest to ear training and repertoire (played work).
  const nb = blocks.find((b) => b.kind === 'new');
  const add = nb ? Math.min(freed, Math.max(0, 35 - nb.minutes)) : 0;
  if (nb) nb.minutes += add;
  let rest = freed - add;
  for (const k of ['piece', 'ear']) {
    const b = blocks.find((x) => x.kind === k);
    if (b && rest > 0) { const g = Math.ceil(rest / 2); b.minutes += g; rest -= g; }
  }
  if (total >= 90) blocks.splice(6, 0, { kind: 'break', title: 'Break', minutes: 3, detail: 'Second short rest.', route: '#/break' });
  return { date: today(), level, blocks: blocks.map((b, i) => ({ ...b, i, done: false })) };
}

/** Today's plan, kept stable through the day once generated. */
export function todaysPlan(force = false) {
  const s = get();
  if (!force && s.plan && s.plan.v === PLAN_V && s.plan.date === today() && s.plan.minutes === s.settings.dailyMinutes) return s.plan;
  const p = { ...buildPlan(), minutes: s.settings.dailyMinutes, v: PLAN_V };
  // A rebuilt plan on the same day keeps the blocks already ticked off.
  if (s.plan && s.plan.date === p.date) {
    const was = new Set(s.plan.blocks.filter((b) => b.done).map((b) => b.kind));
    p.blocks.forEach((b) => { if (was.has(b.kind)) b.done = true; });
  }
  update((st) => { st.plan = p; });
  return p;
}

export function markBlock(i, done = true) {
  update((s) => { if (s.plan && s.plan.blocks[i]) s.plan.blocks[i].done = done; });
}

export { LEVELS };
