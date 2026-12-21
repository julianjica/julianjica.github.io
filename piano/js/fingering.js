// Automatic fingering. Fills a finger for every note an author left blank, keeps every finger an
// author wrote, and records where the hand changes position so the app can show and announce it.
//
// Model: a hand sits in a five-finger position, described by where its thumb would be, counted in
// steps of the key's scale. Finger f of the right hand lies f-1 scale steps above the thumb (1 C,
// 2 D, 3 E, 4 F, 5 G in C position); the left hand mirrors that downwards. Notes that keep the thumb where it was cost
// nothing; a stretch costs a little; passing the thumb under (or a finger over the thumb), as in
// scales, costs more; lifting the hand to a new place costs most, and less after a rest or a long
// note, where pianists normally move. A dynamic-programming pass picks the cheapest fingering for
// the whole line, the usual way fingering is computed (Parncutt et al. 1997; Hart, Bosch & Tsai 2000).
import { keyInfo, isBlack } from './theory.js';

// Scale-step index of a MIDI note in a key: C4 in C major is 28; notes outside the scale sit halfway.
function diaOf(key) {
  const info = keyInfo(key);
  const t = key.endsWith('m') ? (info.tonic + 3) % 12 : info.tonic;
  const sc = [0, 2, 4, 5, 7, 9, 11].map((x) => (x + t) % 12);
  const idx = new Map();
  for (let pc = 0; pc < 12; pc++) {
    const i = sc.indexOf(pc);
    if (i >= 0) idx.set(pc, i);
    else { const lo = sc.indexOf((pc + 11) % 12); idx.set(pc, (lo >= 0 ? lo : sc.indexOf((pc + 10) % 12)) + 0.5); }
  }
  // Count steps from the scale's own C-side start so octaves line up.
  return (m) => { const pc = ((m - t) % 12 + 12) % 12; const oct = Math.floor((m - t) / 12); return oct * 7 + idx.get((pc + t) % 12) - idx.get(t); };
}

// All increasing finger choices for n notes (n <= 5).
function combos(n) {
  const out = [];
  const rec = (start, acc) => {
    if (acc.length === n) { out.push(acc.slice()); return; }
    for (let f = start; f <= 5; f++) { acc.push(f); rec(f + 1, acc); acc.pop(); }
  };
  rec(1, []);
  return out;
}
const COMBOS = [null, combos(1), combos(2), combos(3), combos(4), combos(5)];

// A state: fingers for the event's notes sorted low to high, the thumb position, and its own cost.
function statesFor(sorted, hand, fixed, dia) {
  const n = sorted.length;
  if (!n || n > 5) return null;
  const out = [];
  for (const c of COMBOS[n]) {
    // Right hand: low notes take low fingers. Left hand: low notes take high fingers.
    const fs = hand === 'R' ? c : c.slice().reverse();
    if (fixed != null) {
      const at = hand === 'R' ? n - 1 : 0;   // an author's finger on a chord is on its top (RH) or bottom (LH) note
      if (fs[at] !== fixed) continue;
    }
    const thumbs = sorted.map((m, i) => (hand === 'R' ? dia(m) - (fs[i] - 1) : dia(m) + (fs[i] - 1)));
    const pos = thumbs.reduce((a, b) => a + b, 0) / n;
    const spread = Math.max(...thumbs) - Math.min(...thumbs);
    if (spread > 2.5) continue;
    let cost = spread * 0.6;
    sorted.forEach((m, i) => {
      if (isBlack(m) && fs[i] === 1) cost += n === 1 ? 1.2 : 0.8;
      if (isBlack(m) && fs[i] === 5 && n === 1) cost += 0.2;
      if (fs[i] === 4 && n === 1) cost += 0.1;
    });
    out.push({ fs, pos, cost });
  }
  return out.length ? out : null;
}

// Cost of going from state a (event A) to state b (event B).
function step(A, a, B, b, hand, gap, dia) {
  const dPos = b.pos - a.pos;
  if (A.sorted.length === 1 && B.sorted.length === 1) {
    const ma = A.sorted[0], mb = B.sorted[0], fa = a.fs[0], fb = b.fs[0];
    const out = hand === 'R' ? dia(mb) - dia(ma) : dia(ma) - dia(mb);   // > 0: away from the thumb side, in scale steps
    if (ma === mb) return fa === fb ? 0 : { cost: 2.5, kind: 'shift' };
    if (fa === fb) return { cost: gap ? 2 : 6, kind: 'shift' };
    if (fa >= 2 && fb === 1 && out > 0 && out <= 2.5) return { cost: 2 + (fa === 2 ? 0.4 : 0), kind: 'cross' };
    if (fa === 1 && fb >= 2 && fb <= 4 && out < 0 && out >= -2.5) return { cost: 2 + (fb === 2 ? 0.4 : 0), kind: 'cross' };
    // Moving the right way along the fingers but crossing them otherwise is not playable.
    if ((fb > fa) !== (out > 0) && Math.abs(dPos) < 2) return { cost: 50, kind: 'shift' };
  }
  const d = Math.abs(dPos);
  if (d < 0.01) return 0;
  if (d <= 0.5) return 0.3;
  if (d <= 1) return 1.2;   // a stretch of one key
  if (d <= 1.5) return 2;
  return { cost: (gap === 2 ? 1.2 : gap ? 1.8 : 3.2) + 0.1 * d, kind: 'shift' };
}
const costOf = (r) => (typeof r === 'number' ? r : r.cost);
const kindOf = (r) => (typeof r === 'number' ? null : r.kind);

/** Fill fingers for one staff's events in place. hand: 'R' | 'L'. */
export function fingerLine(events, hand, key = 'C', barLen = 4) {
  const dia = diaOf(key);
  const items = [];
  let restBefore = true, prevLong = false, beat = 0;
  events.forEach((ev) => {
    const at = beat; beat += ev.d;
    const barStart = Math.abs(at / barLen - Math.round(at / barLen)) < 1e-6;
    if (ev.rest || !ev.notes || !ev.notes.length) { restBefore = true; return; }
    const sorted = [...ev.notes].sort((x, y) => x - y);
    const st = statesFor(sorted, hand, ev.finger, dia);
    // gap 2: a rest or a long note before, the easiest place to move; 1: a new bar.
    items.push({ ev, sorted, states: st || statesFor(sorted, hand, null, dia), gap: restBefore || prevLong ? 2 : barStart ? 1 : 0 });
    restBefore = false;
    prevLong = ev.d >= 2;
  });
  // A chord too wide for one hand (or two notes on one key) breaks the line into separate runs.
  const runs = [];
  let cur = [];
  items.forEach((it) => { if (!it.states) { if (cur.length) runs.push(cur); cur = []; } else cur.push(it); });
  if (cur.length) runs.push(cur);

  for (const run of runs) {
    // Viterbi over the run.
    const best = run.map((it) => it.states.map(() => ({ c: Infinity, from: -1 })));
    run[0].states.forEach((s, j) => { best[0][j].c = s.cost; });
    for (let i = 1; i < run.length; i++) {
      const A = run[i - 1], B = run[i];
      B.states.forEach((b, j) => {
        A.states.forEach((a, k) => {
          const c = best[i - 1][k].c + costOf(step(A, a, B, b, hand, B.gap, dia)) + b.cost;
          if (c < best[i][j].c) best[i][j] = { c, from: k };
        });
      });
    }
    let j = best[run.length - 1].reduce((bi, x, i, arr) => (x.c < arr[bi].c ? i : bi), 0);
    for (let i = run.length - 1; i >= 0; i--) { run[i].pick = j; j = best[i][j].from; }
    run.forEach((it, i) => {
      const s = it.states[it.pick];
      const byNote = new Map(it.sorted.map((m, k) => [m, s.fs[k]]));
      it.ev.fingers = it.ev.notes.map((m) => byNote.get(m));
      if (it.ev.finger == null) { it.ev.finger = it.ev.notes.length === 1 ? s.fs[0] : (hand === 'R' ? s.fs[s.fs.length - 1] : s.fs[0]); it.ev.autoFinger = true; }
      it.ev.thumb = s.pos;
      it.ev.move = i === 0 ? 'start' : kindOf(step(run[i - 1], run[i - 1].states[run[i - 1].pick], it, s, hand, it.gap, dia));
    });
  }
  return events;
}

// The five keys under the hand from each event on, for the on-screen keyboard: { finger: midi }.
// Keys the music uses with that finger in this position win; the rest follow the key's scale.
function positions(events, hand, key) {
  const info = keyInfo(key);
  const majorTonic = key.endsWith('m') ? (info.tonic + 3) % 12 : info.tonic;
  const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((x) => (x + majorTonic) % 12));
  const inScale = (m) => scale.has(((m % 12) + 12) % 12);
  const notes = events.filter((ev) => ev.fingers);
  let seg = [];
  const flush = () => {
    if (!seg.length) return;
    const known = new Map();
    const used = new Set();
    // First key each finger plays in this position; a key already claimed by another finger is
    // left out (inversions can put two fingers on one key across chords).
    seg.forEach((ev) => ev.notes.forEach((m, i) => { const f = ev.fingers[i]; if (f && !known.has(f) && !used.has(m)) { known.set(f, m); used.add(m); } }));
    const pos = {};
    known.forEach((m, f) => { pos[f] = m; });
    // Fill the missing fingers by scale steps from the nearest known finger.
    for (let f = 1; f <= 5; f++) {
      if (pos[f] != null) continue;
      let g = null;
      for (let d = 1; d < 5 && g == null; d++) { if (pos[f - d] != null && f - d >= 1) g = f - d; else if (pos[f + d] != null && f + d <= 5) g = f + d; }
      if (g == null) continue;
      const steps = f - g;   // > 0: towards finger 5
      const dir = (hand === 'R' ? 1 : -1) * Math.sign(steps);
      let m = pos[g], k = Math.abs(steps);
      while (k > 0) { m += dir; if (inScale(m)) k--; }
      if (!used.has(m)) { pos[f] = m; used.add(m); }
    }
    seg.forEach((ev) => { ev.pos = pos; });
    seg = [];
  };
  notes.forEach((ev) => { if (ev.move && ev.move !== 'start' && seg.length) flush(); seg.push(ev); });
  flush();
}

/** Fill fingering for a whole exercise (treble = right hand, bass = left hand). */
export function applyFingering(ex) {
  if (ex.anyPitch || ex.noFingering) return ex;
  try {
    const bl = ((ex.time || [4, 4])[0] * 4) / (ex.time || [4, 4])[1];
    fingerLine(ex.treble, 'R', ex.key || 'C', bl); positions(ex.treble, 'R', ex.key || 'C');
    fingerLine(ex.bass, 'L', ex.key || 'C', bl); positions(ex.bass, 'L', ex.key || 'C');
  } catch (e) { console.error('fingering', e); }
  return ex;
}
