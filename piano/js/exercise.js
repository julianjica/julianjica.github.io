// Exercise model: normalise, split into bars, build the playing timeline.
import { parseMelody } from './theory.js';
import { applyFingering } from './fingering.js';

export const barBeats = (time) => (time[0] * 4) / time[1];

export function normalize(ex) {
  const e = { key: 'C', time: [4, 4], tempo: 80, ...ex };
  e.treble = typeof e.treble === 'string' ? parseMelody(e.treble) : (e.treble || []);
  e.bass = typeof e.bass === 'string' ? parseMelody(e.bass) : (e.bass || []);
  e.startTempo = e.startTempo || Math.max(30, Math.round(e.tempo * 0.6 / 2) * 2);
  e.length = Math.max(total(e.treble), total(e.bass));
  e.bars = Math.ceil(e.length / barBeats(e.time) - 1e-6);
  applyFingering(e);
  return e;
}
const total = (evs) => evs.reduce((s, x) => s + x.d, 0);

export function hasHand(ex, hand) {
  return hand === 'R' ? ex.treble.some((x) => !x.rest) : hand === 'L' ? ex.bass.some((x) => !x.rest) : true;
}
export function handsAvailable(ex) {
  const r = ex.treble.some((x) => !x.rest);
  const l = ex.bass.some((x) => !x.rest);
  return r && l ? ['R', 'L', 'both'] : r ? ['R'] : ['L'];
}

/** Bars from..to (1-based, inclusive) of an exercise whose staves may still be strings. */
export function sliceBars(ex, from, to) {
  const time = ex.time || [4, 4];
  const cut = (line) => {
    const evs = typeof line === 'string' ? parseMelody(line) : (line || []);
    return barsOf(evs, time).slice(from - 1, to).flat().filter(Boolean).map((x) => ({ ...x.ev }));
  };
  return { ...ex, treble: cut(ex.treble), bass: cut(ex.bass) };
}

/** Split a staff's events into bars: [[{ev, beat, idx}]] with beat relative to the piece. */
export function barsOf(events, time) {
  const bb = barBeats(time);
  const bars = [];
  let beat = 0;
  events.forEach((ev, idx) => {
    const b = Math.floor(beat / bb + 1e-6);
    (bars[b] ||= []).push({ ev, beat, idx });
    beat += ev.d;
  });
  return bars;
}

/**
 * Steps the learner must play, in time order.
 * hands: 'R' | 'L' | 'both'. Returns [{beat, dur, notes:[{midi, staff, idx}]}].
 */
export function timeline(ex, hands = 'both') {
  const map = new Map();
  const add = (staff, events) => {
    let beat = 0;
    events.forEach((ev, idx) => {
      if (!ev.rest && ev.notes.length) {
        const k = Math.round(beat * 1000);
        if (!map.has(k)) map.set(k, { beat, dur: ev.d, notes: [] });
        const st = map.get(k);
        st.dur = Math.min(st.dur, ev.d);
        ev.notes.forEach((midi) => st.notes.push({ midi, staff, idx }));
      }
      beat += ev.d;
    });
  };
  if (hands !== 'L') add('treble', ex.treble);
  if (hands !== 'R') add('bass', ex.bass);
  return [...map.values()].sort((a, b) => a.beat - b.beat);
}

/** Notes the app should play itself (the hand the learner is not playing), for accompaniment. */
export function otherHandEvents(ex, hands) {
  if (hands === 'both') return [];
  const staff = hands === 'R' ? 'bass' : 'treble';
  const out = [];
  let beat = 0;
  ex[staff].forEach((ev) => { if (!ev.rest) out.push({ beat, d: ev.d, notes: ev.notes }); beat += ev.d; });
  return out;
}

/*
 * Tempo ladder. Learners start slow and only speed up on clean runs.
 * Clean (≥ 97%) → +12%; good (≥ 93%) → +6%; pass (≥ 90%) → +3%; shaky (75–90%) → stay; below → −8%.
 * A clean run can also jump straight to a mastery test at the goal tempo.
 */
export function nextTempo(current, acc, ex) {
  const max = Math.round(ex.tempo * 1.15);
  let t = current;
  if (acc >= 0.97) t = current * 1.12;
  else if (acc >= 0.93) t = current * 1.06;
  else if (acc >= 0.9) t = current * 1.03;
  else if (acc < 0.75) t = current * 0.92;
  return Math.max(30, Math.min(max, Math.round(t)));
}

export const TEMPO_MARKS = [
  [40, 'Grave'], [46, 'Largo'], [56, 'Lento'], [66, 'Adagio'], [76, 'Andante'],
  [92, 'Moderato'], [108, 'Allegretto'], [120, 'Allegro'], [144, 'Vivace'], [168, 'Presto'], [200, 'Prestissimo'],
];
/** Plain-English meaning of each Italian tempo word. */
export const TEMPO_GLOSS = {
  Grave: 'very slow and heavy', Largo: 'broad and slow', Lento: 'slow', Adagio: 'slow and calm',
  Andante: 'a walking pace', Moderato: 'moderate', Allegretto: 'fairly quick', Allegro: 'quick and bright',
  Vivace: 'lively', Presto: 'very fast', Prestissimo: 'as fast as possible',
};
/** Clicks per bar and click rate for a time signature (compound metres click the dotted quarter). */
export function clickPlan(time, bpm) {
  const compound = time[1] === 8;
  return { perBar: compound ? Math.max(1, time[0] / 3) : time[0], rate: compound ? bpm / 1.5 : bpm, compound };
}
export function tempoName(bpm) {
  let name = TEMPO_MARKS[0][1];
  for (const [b, n] of TEMPO_MARKS) if (bpm >= b) name = n;
  return name;
}
