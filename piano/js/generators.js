// Exercise generators. Every generator takes (params, seed) and returns an Exercise as defined in
// ARCHITECTURE.md (events arrays, never melody strings). Output is deterministic for a given seed.
//
//   generate({ gen: 'scale', key: 'G', octaves: 2, hand: 'both' }, 1234)
//   scale({ key: 'G', octaves: 2 }, 1234)        // same result
//
// Durations are quarter-note beats and only ever take the values the renderer knows:
// 4, 3, 2, 1.5, 1, 0.5, 0.25. Every staff is built through `Staff`, which refuses events that would
// cross a barline, so bars always sum exactly.

import {
  MAJOR_KEYS, MINOR_KEYS, SCALES, CHORDS, MAJOR_FINGERING, scaleNotes, chordNotes, diatonicTriad, chordName,
} from './theory.js';

// ------------------------------------------------------------------------------------ utilities

/** Small, fast seeded PRNG. Returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mod = (n, m) => ((n % m) + m) % m;
const pickR = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Weighted choice; returns null when every weight is 0. */
function wpick(items, weights, rnd) {
  const total = weights.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return null;
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) < 0) return items[i];
  return items[items.length - 1];
}

/** Key-order-independent JSON, so equal specs hash equally. */
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
const randomSeed = () => Math.floor(Math.random() * 2 ** 32) >>> 0;
const toSeed = (s) => (s == null ? randomSeed() : typeof s === 'number' ? s >>> 0 : fnv(String(s)));

// ----------------------------------------------------------------------------------- durations

const LEGAL = [4, 3, 2, 1.5, 1, 0.5, 0.25];

/** Split a length (a multiple of 0.25) into legal durations, longest first. */
function splitDur(d) {
  const out = [];
  for (const v of LEGAL) while (d >= v - 1e-9) { out.push(v); d -= v; }
  return out;
}

/** One staff under construction. Positions and durations are exact multiples of 1/4. */
class Staff {
  constructor(barLen) { this.barLen = barLen; this.ev = []; this.pos = 0; }
  room() { return this.barLen - mod(this.pos, this.barLen); }
  note(notes, d, finger) {
    if (d > this.room() + 1e-9) throw new Error(`event of ${d} crosses barline at ${this.pos}`);
    const e = { notes: [...notes], d };
    if (finger) e.finger = finger;
    this.ev.push(e);
    this.pos += d;
    return this;
  }
  rest(d) {
    while (d > 1e-9) {
      const chunk = Math.min(d, this.room());
      for (const p of splitDur(chunk)) { this.ev.push({ notes: [], d: p, rest: true }); this.pos += p; }
      d -= chunk;
    }
    return this;
  }
  /** Durations array where negative numbers are rests. */
  seq(durs, notesFor) {
    durs.forEach((d, i) => (d < 0 ? this.rest(-d) : this.note(...notesFor(i, d))));
  }
  /** Final note: as long as the bar allows, then rests to the barline. */
  hold(notes, finger) {
    const parts = splitDur(this.room());
    this.note(notes, parts[0], finger);
    parts.slice(1).forEach((p) => this.rest(p));
    return this;
  }
  restTo(total) { if (total > this.pos) this.rest(total - this.pos); return this; }
}

// ------------------------------------------------------------------------------------------ keys

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

function keyByPc(table, pc, preferred) {
  if (preferred && table[preferred] && table[preferred].tonic === pc) return preferred;
  const c = Object.entries(table).filter(([, v]) => v.tonic === pc).sort((a, b) => Math.abs(a[1].acc) - Math.abs(b[1].acc));
  return c.length ? c[0][0] : null;
}
const majorKeyByPc = (pc, pref) => keyByPc(MAJOR_KEYS, mod(pc, 12), pref) || 'C';
const minorKeyByPc = (pc, pref) => keyByPc(MINOR_KEYS, mod(pc, 12), pref) || 'Am';

/**
 * Parse 'G', 'Eb', 'F#m', 'Bbm'… → { name (always a key of MAJOR_KEYS/MINOR_KEYS), pc, minor }.
 * `wantMinor` overrides the trailing-m convention. Enharmonics are respelled ('Dbm' → 'C#m').
 */
function parseKey(key = 'C', wantMinor) {
  const m = /^([A-Ga-g])([#b]?)(m?)$/.exec(String(key).trim());
  if (!m) return parseKey('C', wantMinor);
  const tonic = m[1].toUpperCase() + m[2];
  const pc = mod(LETTER_PC[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), 12);
  const minor = wantMinor ?? !!m[3];
  return { name: minor ? minorKeyByPc(pc, tonic + 'm') : majorKeyByPc(pc, tonic), pc, minor };
}

const parseHand = (h) => (h === 'L' || h === 'both' ? h : 'R');
const handLabel = (h) => (h === 'L' ? 'left hand' : h === 'both' ? 'hands together' : 'right hand');

function parseTime(t) {
  if (Array.isArray(t) && t.length === 2) return [t[0], t[1]];
  if (typeof t === 'string' && /^\d+\/\d+$/.test(t)) return t.split('/').map(Number);
  return null;
}

/** Diatonic index → MIDI. Index 0 is `tonic`, 7 the octave above. */
const idxMidi = (tonic, sc, i) => tonic + 12 * Math.floor(i / sc.length) + sc[mod(i, sc.length)];

/** Pitch-class placement: the MIDI note of `pc` in [lo, lo + 11]. */
const placePc = (pc, lo) => lo + mod(pc - lo, 12);

/** RH starting tonic for a run of `octaves`: from middle C for one octave, lower for longer runs
 *  so the top stays reasonable (the LH starts an octave below). */
const startTonic = (pc, octaves) => placePc(pc, octaves <= 1 ? 60 : octaves === 2 ? 53 : 48);

// ------------------------------------------------------------------------------------ fingering

function majorFingering(pc) {
  for (const [name, info] of Object.entries(MAJOR_KEYS)) if (info.tonic === pc && MAJOR_FINGERING[name]) return MAJOR_FINGERING[name];
  return null;
}

/**
 * Fingering table for a 7-note scale, or null when we don't give one.
 * Natural/harmonic minors on white-key tonics (A E B D G C F) use the same fingering as their
 * parallel major in both hands — standard practice. Black-key minors, melodic minor, modes,
 * pentatonics, blues and chromatic get no fingering rather than a guess.
 */
function scaleFingering(pc, type) {
  if (type === 'major') return majorFingering(pc);
  if ((type === 'naturalMinor' || type === 'harmonicMinor') && WHITE_PCS.has(pc)) return majorFingering(pc);
  return null;
}

/**
 * midi → finger over an ascending multi-octave run. RH: interior tonics take the starting finger
 * (thumb-under continues the pattern), only the top note takes rh[7]. LH: only the bottom note takes
 * lh[0]; every later tonic takes lh[7]. Descending uses the same finger on the same key.
 */
function scaleFingerMap(asc, fing, hand) {
  const map = new Map();
  const top = asc.length - 1;
  asc.forEach((m, i) => {
    const f = hand === 'R' ? (i === top ? fing.rh[7] : fing.rh[i % 7]) : (i === 0 ? fing.lh[0] : fing.lh[((i - 1) % 7) + 1]);
    map.set(m, f);
  });
  return map;
}

// ------------------------------------------------------------------------------------- assembly

/** Pad staves to whole, equal bars and produce the Exercise object. */
function assemble(name, params, seed, o) {
  const barLen = (o.time[0] * 4) / o.time[1];
  const staves = [o.treble, o.bass].filter(Boolean);
  const total = Math.ceil(Math.max(...staves.map((s) => s.pos)) / barLen - 1e-9) * barLen;
  staves.forEach((s) => s.restTo(total));
  const tempo = Math.round(o.tempo);
  const ex = {
    id: `gen-${name}-${fnv(stable(params)).toString(36)}-${seed.toString(36)}`,
    title: o.title,
    key: o.key,
    time: o.time,
    tempo,
    startTempo: Math.round(o.startTempo ?? tempo * 0.6),
  };
  if (o.treble) ex.treble = o.treble.ev;
  if (o.bass) ex.bass = o.bass.ev;
  if (o.chords) ex.chords = o.chords;
  ex.anyPitch = !!o.anyPitch;
  ex.pedal = false;
  if (o.notes) ex.notes = o.notes.slice(0, 200);
  return ex;
}

/** Wrap an implementation `(params, rnd) → parts` as a public `(params, seed) → Exercise`. */
function generator(name, impl) {
  return (params = {}, seed) => {
    const s = toSeed(seed);
    return assemble(name, params, s, impl(params, mulberry32(s)));
  };
}

// ---------------------------------------------------------------------------------- fiveFinger

// Five-finger patterns as scale degrees 0-4 (quarter notes, multiples of 4 so the ending lands on a
// downbeat). The last entry is the closing whole note (an array = block chord).
const FIVE_PATTERNS = {
  updown: [[0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1], 0],
  thirds: [[0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 2, 4, 3, 1], 0],
  steps: [[0, 1, 2, 1, 1, 2, 3, 2, 2, 3, 4, 3, 4, 3, 2, 1], 0],
  broken: [[0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 2, 1, 3, 4, 3], [0, 2, 4]],
};

const fiveFingerImpl = (p) => {
  const k = parseKey(p.key ?? 'C');
  const hand = parseHand(p.hand);
  const pattern = FIVE_PATTERNS[p.pattern] ? p.pattern : 'updown';
  const [body, end] = FIVE_PATTERNS[pattern];
  const sc = SCALES[k.minor ? 'naturalMinor' : 'major'];
  const rhT = 60 + k.pc;
  const lhT = rhT - 12; // hands an octave apart
  const build = (tonic, isR) => {
    const st = new Staff(4);
    const f = (d) => (isR ? d + 1 : 5 - d); // RH thumb on tonic, LH pinky on tonic
    body.forEach((d) => st.note([tonic + sc[d]], 1, f(d)));
    if (Array.isArray(end)) st.note(end.map((d) => tonic + sc[d]), 4);
    else st.note([tonic + sc[end]], 4, f(end));
    return st;
  };
  return {
    title: `Five-finger ${pattern}, ${k.name} position, ${handLabel(hand)}`,
    key: k.name, time: [4, 4], tempo: p.tempo ?? 80,
    treble: hand !== 'L' ? build(rhT, true) : null,
    bass: hand !== 'R' ? build(lhT, false) : null,
    notes: 'Curve your fingers and keep each finger over its own key. Listen for an even sound.',
  };
};

// --------------------------------------------------------------------------------------- scale

const MINOR_TYPES = new Set(['naturalMinor', 'harmonicMinor', 'melodicMinor', 'minorPentatonic', 'blues']);
const SCALE_TITLES = {
  major: 'major', naturalMinor: 'natural minor', harmonicMinor: 'harmonic minor', melodicMinor: 'melodic minor',
  majorPentatonic: 'major pentatonic', minorPentatonic: 'minor pentatonic', blues: 'blues', dorian: 'Dorian',
  mixolydian: 'Mixolydian', chromatic: 'chromatic',
};

/** Key signature an exercise on scale `type` starting at `pc` should carry. */
function scaleKeyName(pc, type, pref) {
  if (MINOR_TYPES.has(type)) return minorKeyByPc(pc, pref + 'm');
  if (type === 'dorian') return majorKeyByPc(pc - 2);
  if (type === 'mixolydian') return majorKeyByPc(pc + 5);
  if (type === 'chromatic') return 'C';
  return majorKeyByPc(pc, pref);
}

const scaleImpl = (p) => {
  const raw = String(p.key ?? 'C');
  const k = parseKey(raw);
  const type = SCALES[p.type] ? p.type : k.minor ? 'harmonicMinor' : 'major';
  const hand = parseHand(p.hand);
  const contrary = !!p.contrary && hand === 'both';
  // Contrary motion is capped at 2 octaves so the descending left hand stays on the keyboard.
  const octaves = clamp(Math.round(p.octaves ?? 1), 1, contrary ? 2 : 4);
  const r = [1, 0.5, 0.25].includes(p.rhythm) ? p.rhythm : 1;
  const tonicName = raw.replace(/m$/, '');
  const keyName = scaleKeyName(k.pc, type, tonicName);

  // RH starts near middle C (lower for longer scales); LH always an octave below the RH.
  const rhT = contrary ? 60 + k.pc : startTonic(k.pc, octaves);
  const lhT = rhT - 12;
  const fing = type === 'melodicMinor' ? null : scaleFingering(k.pc, type);

  const line = (bottom, isR, startTop) => {
    const st = new Staff(4);
    const all = scaleNotes(bottom, type, octaves, true); // up then down
    const mid = (all.length - 1) / 2;
    // A contrary-motion LH starts at the top: down first, then back up.
    const seq = startTop ? all.slice(mid).concat(all.slice(1, mid + 1)) : all;
    const fmap = fing && scaleFingerMap(scaleNotes(bottom, type, octaves, false), fing, isR ? 'R' : 'L');
    seq.forEach((m, i) => {
      const f = fmap ? fmap.get(m) : undefined;
      if (i === seq.length - 1) st.hold([m], f);
      else st.note([m], r, f);
    });
    return st;
  };

  const treble = hand !== 'L' ? line(rhT, true, false) : null;
  const bass = hand === 'R' ? null : contrary ? line(lhT - 12 * octaves, false, true) : line(lhT, false, false);
  const tempoDef = r === 1 ? 92 : r === 0.5 ? 76 : 60;
  return {
    title: `${tonicName} ${SCALE_TITLES[type]} scale${contrary ? ' in contrary motion' : ''}, ${octaves} octave${octaves > 1 ? 's' : ''}, ${handLabel(hand)}`,
    key: keyName, time: [4, 4], tempo: p.tempo ?? tempoDef, treble, bass,
    notes: fing
      ? 'Pass the thumb under smoothly without twisting the wrist. Keep the beat steady through the turn at the top.'
      : 'Play slowly and evenly; choose a comfortable fingering and use the same one every time.',
  };
};

// ------------------------------------------------------------------------------------ arpeggio

const ARP = { maj: [0, 4, 7], min: [0, 3, 7], dom7: [0, 4, 7, 10], dim7: [0, 3, 6, 9] };
// Root-position triad arpeggio fingerings we are certain of (white-key triads only).
// RH 1-2-3 (thumb on each root, 5 on the top). LH 5-4-2-1 (then 4-2-1 per octave).
const ARP_RH_OK = { maj: new Set([0, 5, 7]), min: new Set([9, 2, 4]) }; // C F G | Am Dm Em
const ARP_LH_OK = { maj: new Set([0, 5, 7]), min: new Set([9, 4]) };   // C F G | Am Em

const arpeggioImpl = (p) => {
  const raw = String(p.key ?? 'C');
  const quality = ARP[p.quality] ? p.quality : /m$/.test(raw) ? 'min' : 'maj';
  const k = parseKey(raw, quality === 'min');
  const hand = parseHand(p.hand);
  const octaves = clamp(Math.round(p.octaves ?? 2), 1, 4);
  const r = [1, 0.5, 0.25].includes(p.rhythm) ? p.rhythm : 1;
  const iv = ARP[quality];
  // Exercise key: the key the chord naturally lives in.
  const keyName = quality === 'maj' ? majorKeyByPc(k.pc, raw)
    : quality === 'min' ? minorKeyByPc(k.pc, raw.replace(/m?$/, 'm'))
      : quality === 'dom7' ? majorKeyByPc(k.pc + 5) : 'C';   // dim7: no key signature, every accidental written
  const rhT = startTonic(k.pc, octaves);

  const line = (tonic, isR) => {
    const up = [];
    for (let o = 0; o < octaves; o++) iv.forEach((s) => up.push(tonic + 12 * o + s));
    up.push(tonic + 12 * octaves);
    const ok = (isR ? ARP_RH_OK : ARP_LH_OK)[quality];
    const fmap = new Map();
    if (ok && ok.has(k.pc)) {
      up.forEach((m, i) => {
        const pos = i % 3;
        let f;
        if (isR) f = i === up.length - 1 ? 5 : [1, 2, 3][pos];
        else f = i === 0 ? 5 : [1, 4, 2][pos];
        fmap.set(m, f);
      });
    }
    const seq = up.concat(up.slice(0, -1).reverse());
    const st = new Staff(4);
    seq.forEach((m, i) => (i === seq.length - 1 ? st.hold([m], fmap.get(m)) : st.note([m], r, fmap.get(m))));
    // A diminished 7th is a stack of thirds by letter from its root: C Eb Gb Bbb, never C D# F# A.
    if (quality === 'dim7') {
      const L = 'CDEFGAB', LPC = [0, 2, 4, 5, 7, 9, 11];
      const r0 = Math.max(0, L.indexOf(raw[0].toUpperCase()));
      const name = (m) => {
        const j = { 0: 0, 3: 1, 6: 2, 9: 3 }[mod(m - tonic, 12)] ?? 0;
        const li = (r0 + 2 * j) % 7;
        let a = mod(m - LPC[li], 12); if (a > 6) a -= 12;
        const acc = a > 0 ? '#'.repeat(a) : 'b'.repeat(-a);
        return L[li] + acc + (Math.floor((m - a) / 12) - 1);
      };
      st.ev.forEach((e) => { if (e.notes.length) e.names = e.notes.map(name); });
    }
    return st;
  };
  const sym = chordName(k.pc, quality === 'dom7' ? 'dom7' : quality === 'dim7' ? 'dim7' : quality, keyName);
  return {
    title: `${sym} arpeggio, ${octaves} octave${octaves > 1 ? 's' : ''}, ${handLabel(hand)}`,
    key: keyName, time: [4, 4], tempo: p.tempo ?? (r === 1 ? 84 : 66),
    treble: hand !== 'L' ? line(rhT, true) : null,
    bass: hand !== 'R' ? line(rhT - 12, false) : null,
    notes: 'Let the wrist and arm glide sideways; the thumb moves under early, without a bump in the sound.',
  };
};

// ---------------------------------------------------------------------------- chordProgression

function triadQuality(t) {
  const a = t[1] - t[0], b = t[2] - t[0];
  if (a === 4 && b === 7) return 'maj';
  if (a === 3 && b === 7) return 'min';
  if (a === 3 && b === 6) return 'dim';
  return 'aug';
}

/** Diatonic triad on a degree: { root (pc), q, iv:[0,3rd,5th] }. Minor keys use harmonic minor. */
function triadOn(tonicPc, degree, minor) {
  const d = mod(Math.round(degree) - 1, 7) + 1;
  const t = diatonicTriad(60 + tonicPc, d, minor ? 'minor' : 'major');
  const q = triadQuality(t);
  return { root: t[0] % 12, q, iv: CHORDS[q].iv, degree: d };
}

/** All voicings (inversions × octaves) of a chord whose notes fit in [lo, hi]. */
function voicings(ch, lo, hi) {
  const out = [];
  for (let inv = 0; inv < 3; inv++) {
    const base = chordNotes(placePc(ch.root, 0), ch.q, inv);
    for (let k = 0; k < 11; k++) {
      const v = base.map((m) => m + 12 * k);
      if (v[0] >= lo && v[v.length - 1] <= hi) out.push({ v, inv });
    }
  }
  return out;
}
/** Root position near `center`, or the voicing closest to `prev` (voice leading). */
function voiceChord(ch, prev, lo, hi, center = 48) {
  const all = voicings(ch, lo, hi);
  if (!prev) {
    const roots = all.filter((x) => x.inv === 0);
    return (roots.length ? roots : all).sort((a, b) => Math.abs(a.v[0] - center) - Math.abs(b.v[0] - center))[0].v;
  }
  const cost = (x) => x.v.reduce((s, m, i) => s + Math.abs(m - prev[i]), 0) + (x.inv ? 0.5 : 0);
  return all.sort((a, b) => cost(a) - cost(b))[0].v;
}

/** One bar of left-hand accompaniment in a style. `v` voicing, `R` bass root, `ch` the chord. */
function accompBar(st, style, v, R, ch, barLen) {
  const t = R + ch.iv[1], f = R + ch.iv[2];
  const N = (m, d) => st.note(Array.isArray(m) ? m : [m], d);
  switch (style) {
    case 'block': return N(v, barLen);
    case 'halves': // 4/4: two half-note chords; 3/4 / 6/8 / 2/4 fall back sensibly
      if (barLen === 4) { N(v, 2); return N(v, 2); }
      return N(v, barLen);
    case 'broken': // broken chord on the (possibly inverted) voicing: low-high-middle-high
      if (barLen === 4) return [v[0], v[2], v[1], v[2]].forEach((m) => N(m, 1));
      if (barLen === 3) return [v[0], v[1], v[2]].forEach((m) => N(m, 1));
      return [v[0], v[2]].forEach((m) => N(m, 1));
    case 'broken6/8': N(R, 1.5); return N([t, f], 1.5);
    case 'alberti': {
      const pat = [v[0], v[2], v[1], v[2]];
      for (let i = 0; i < barLen * 2; i++) N(pat[i % 4], 0.5);
      return;
    }
    case 'alberti6/8': return [v[0], v[2], v[1], v[2], v[1], v[2]].forEach((m) => N(m, 0.5));
    case 'waltz': // bass note, then the chord on beats 2 and 3
      N(R, 1);
      for (let b = 1; b < barLen; b++) N(v, 1);
      return;
    case 'waltz6/8': N(R, 1.5); return N(v, 1.5);
    case 'ballad': // 1-5-8-10 rising eighths, then a held 5th + 10th
      [R, f, R + 12, t + 12].forEach((m) => N(m, 0.5));
      if (barLen === 4) N([f, t + 12], 2);
      else if (barLen === 3) N([f, t + 12], 1);
      return;
    case 'arpeggio': { // rising and falling over an octave and a half
      const arch = [R, f, R + 12, t + 12, R + 12, f, R + 12, f];
      for (let i = 0; i < barLen * 2; i++) N(arch[i % 8], 0.5);
      return;
    }
    case 'arpeggio6/8': return [R, f, R + 12, t + 12, R + 12, f].forEach((m) => N(m, 0.5));
    default: return N(v, barLen);
  }
}

const progressionImpl = (p, rnd) => {
  const k = parseKey(p.key ?? 'C');
  const style = ['block', 'broken', 'alberti', 'waltz', 'ballad'].includes(p.style) ? p.style : 'block';
  const time = style === 'waltz' ? [3, 4] : [4, 4];
  const barLen = time[0];
  let prog = Array.isArray(p.progression) && p.progression.length ? p.progression : [1, 4, 5, 1];
  if (prog.length <= 4) prog = prog.concat(prog); // short progressions are played twice
  const chordsOf = prog.map((d) => triadOn(k.pc, d, k.minor));

  const bass = new Staff(barLen);
  const chords = [];
  // Close-position chords live in [41, 64]; waltz/ballad bass roots in [36, 47] with the chord above.
  const lowBass = style === 'waltz' || style === 'ballad';
  const [lo, hi] = lowBass ? [48, 62] : [41, 60]; // LH stays below the RH melody (which starts at E4)
  let prev = null;
  chordsOf.forEach((ch, b) => {
    chords.push({ beat: b * barLen, name: chordName(ch.root, ch.q, k.name) });
    // Waltz and ballad keep the root in the bass (only the upper chord is voice-led).
    const v = p.inversions ? voiceChord(ch, prev, lo, hi, lowBass ? 55 : 48) : voiceChord(ch, null, lo, hi, lowBass ? 55 : 48);
    prev = v;
    const R = placePc(ch.root, 36);
    if (b === chordsOf.length - 1) { // final bar: held chord (after the bass note in waltz/ballad)
      if (lowBass) { bass.note([R], barLen - 2); bass.note(v, 2); } else bass.note(v, barLen);
    }
    else accompBar(bass, style, v, R, ch, barLen);
  });

  let treble = null;
  if (p.melody) {
    // Simple chord-tone melody, mostly moving to the nearest chord tone.
    treble = new Staff(barLen);
    const RHY = barLen === 4 ? [[2, 2], [1, 1, 2], [1, 1, 1, 1], [2, 1, 1], [3, 1], [1, 1, 2]] : [[2, 1], [1, 1, 1], [3], [1, 2]];
    let last = 72;
    let reps = 0;
    chordsOf.forEach((ch, b) => {
      const tones = [];
      for (let m = 64; m <= 81; m++) if (ch.iv.some((s) => mod(m - ch.root - s, 12) === 0)) tones.push(m);
      const final = b === chordsOf.length - 1;
      const rhy = final ? [barLen] : pickR(RHY, rnd);
      rhy.forEach((d, i) => {
        let m;
        if (final) m = tones.filter((x) => x % 12 === ch.root).sort((a, c) => Math.abs(a - last) - Math.abs(c - last))[0];
        else {
          const w = tones.map((x) => {
            const dist = Math.abs(x - last);
            if (dist === 0) return reps >= 1 ? 0 : 0.4;
            return dist <= 4 ? 3 : dist <= 7 ? 1 : 0.15;
          });
          m = wpick(tones, w, rnd) ?? tones[0];
        }
        reps = m === last ? reps + 1 : 0;
        last = m;
        treble.note([m], d);
      });
    });
  }
  const romans = (Array.isArray(p.progression) && p.progression.length ? p.progression : [1, 4, 5, 1]).join('-');
  return {
    title: `Progression ${romans} in ${k.name}, ${style}${p.inversions ? ' with inversions' : ''}`,
    key: k.name, time, tempo: p.tempo ?? (style === 'alberti' || style === 'ballad' ? 72 : 84),
    treble, bass, chords,
    notes: p.inversions
      ? 'Move each finger to the nearest note of the next chord. Notes shared by both chords stay put.'
      : 'Feel the chord shape before you play it, and change chords right on the barline.',
  };
};

// ---------------------------------------------------------------------------------- rhythm cells

// Rhythm cells: durations (negative = rest), level of introduction, weight. Bars are built by
// concatenating cells, so nothing ever crosses a barline. Cells longer than a beat obey simple
// placement rules (see fits()).
const SIMPLE_CELLS = [
  { c: [4], lv: 1, w: 1.2, long: true }, { c: [2], lv: 1, w: 3, long: true }, { c: [1], lv: 1, w: 4 },
  { c: [3], lv: 2, w: 1, long: true }, { c: [-1], lv: 2, w: 0.5, rest: true },
  { c: [0.5, 0.5], lv: 3, w: 2.5 }, { c: [-2], lv: 4, w: 0.25, rest: true },
  { c: [1.5, 0.5], lv: 4, w: 2 },
  { c: [-0.5, 0.5], lv: 5, w: 0.6, rest: true }, { c: [0.5, -0.5], lv: 6, w: 0.4, rest: true },
  { c: [0.5, 1, 0.5], lv: 7, w: 1.4 }, { c: [1, 2, 1], lv: 7, w: 0.7 }, // syncopation
  { c: [0.25, 0.25, 0.25, 0.25], lv: 8, w: 1.2 }, { c: [0.5, 0.25, 0.25], lv: 8, w: 1 },
  { c: [0.25, 0.25, 0.5], lv: 9, w: 1 }, { c: [0.25, 0.25, -0.25, 0.25], lv: 10, w: 0.5, rest: true },
];
const COMPOUND_CELLS = [ // 6/8: bar = 3 quarter-beats, beat = 1.5
  { c: [3], lv: 1, w: 1, long: true }, { c: [1.5], lv: 1, w: 3, long: true }, { c: [1, 0.5], lv: 1, w: 3 },
  { c: [0.5, 0.5, 0.5], lv: 1, w: 2.5 }, { c: [1, -0.5], lv: 5, w: 0.6, rest: true },
  { c: [-1.5], lv: 5, w: 0.25, rest: true }, { c: [-0.5, 0.5, 0.5], lv: 6, w: 0.5, rest: true },
  { c: [0.5, 1], lv: 7, w: 1 }, { c: [0.5, 0.25, 0.25, 0.5], lv: 8, w: 1 },
  { c: [0.25, 0.25, 0.25, 0.25, 0.5], lv: 9, w: 1 },
];

function fits(cell, pos, len, barLen, compound) {
  const s = cell.c.reduce((a, d) => a + Math.abs(d), 0);
  if (s > len - pos + 1e-9) return false;
  if (compound) return s === 3 ? pos === 0 : mod(pos, 1.5) === 0;
  if (s === 4) return pos === 0;
  if (s === 3) return barLen === 3 ? pos === 0 : pos <= 1;
  if (s === 2 && barLen !== 3) return mod(pos, 2) === 0;
  return true;
}

/** Durations filling [0, len) of a bar. `rests`: allow rest cells; `restBoost` multiplies their weight. */
function rhythmFill(len, barLen, compound, level, rnd, { rests = true, restBoost = 1 } = {}) {
  const cells = (compound ? COMPOUND_CELLS : SIMPLE_CELLS).filter((c) => c.lv <= level && (rests || !c.rest));
  const out = [];
  let pos = 0;
  while (pos < len - 1e-9) {
    const ok = cells.filter((c) => fits(c, pos, len, barLen, compound));
    const w = ok.map((c) => c.w * (c.long ? Math.max(0.25, 1 - (level - 1) * 0.12) : 1)
      * (c.lv === level && level > 1 ? 1.5 : 1) * (c.rest ? restBoost : 1));
    const cell = wpick(ok, w, rnd) ?? { c: [Math.min(compound ? 0.5 : 1, len - pos)] };
    out.push(...cell.c);
    pos += cell.c.reduce((a, d) => a + Math.abs(d), 0);
  }
  return out;
}

// --------------------------------------------------------------------------------- sightReading

const SR_TEMPO = [0, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92];
const SR_NOTES = [
  '',
  'Find your hand position first. Keep your eyes on the music; don\'t stop for mistakes.',
  'Look for steps and skips before you start. Keep your eyes on the music; don\'t stop for mistakes.',
  'Count one bar aloud before playing. Keep your eyes on the music; don\'t stop for mistakes.',
  'Check the key signature and where the hand moves. Keep your eyes on the music; don\'t stop for mistakes.',
  'Scan for accidentals and the left-hand chord shapes. Keep your eyes on the music; don\'t stop for mistakes.',
  'Read in groups: patterns, chords, phrases. Keep your eyes on the music; don\'t stop for mistakes.',
  'Look one bar ahead while you play. Keep your eyes on the music; don\'t stop for mistakes.',
  'Keep the pulse even through syncopations and sixteenths. Keep your eyes on the music; don\'t stop for mistakes.',
  'Look for the shape of each phrase and the bass line. Keep your eyes on the music; don\'t stop for mistakes.',
  'Keep the pulse above all: simplify rather than stop. Keep your eyes on the music; don\'t stop for mistakes.',
];
// Melodic motion weights by diatonic step size (0 = repeated note) for each level band.
const STEP_W = (lv) => (lv <= 1 ? { 0: 0.15, 1: 1 }
  : lv === 2 ? { 0: 0.15, 1: 1, 2: 0.5 }
    : lv === 3 ? { 0: 0.15, 1: 1, 2: 0.5, 3: 0.08 }
      : lv === 4 ? { 0: 0.12, 1: 1, 2: 0.5, 3: 0.1, 4: 0.05 }
        : lv <= 6 ? { 0: 0.1, 1: 1, 2: 0.4, 3: 0.1, 4: 0.08, 5: 0.02 }
          : lv <= 8 ? { 0: 0.08, 1: 1, 2: 0.4, 3: 0.12, 4: 0.1, 5: 0.04, 7: 0.04 }
            : { 0: 0.06, 1: 1, 2: 0.45, 3: 0.15, 4: 0.12, 5: 0.06, 7: 0.06 });
// Free melody ranges (MIDI) once fixed hand positions are left behind (levels 5+).
const SR_RANGE = { R: [[60, 79], [57, 84], [55, 88]], L: [[41, 60], [38, 64], [36, 67]] };

function srKeys(level) {
  if (level <= 1) return ['C'];
  if (level === 2) return ['C', 'G'];
  if (level === 3) return ['C', 'G', 'F'];
  const max = level === 4 ? 2 : level === 5 ? 3 : level <= 7 ? 4 : level === 8 ? 5 : 6;
  return [...Object.entries(MAJOR_KEYS), ...Object.entries(MINOR_KEYS)].filter(([, v]) => Math.abs(v.acc) <= max).map(([n]) => n);
}
function srTimes(level) {
  if (level <= 1) return [[4, 4]];
  if (level === 2) return [[4, 4], [3, 4]];
  if (level <= 4) return [[4, 4], [3, 4], [2, 4]];
  return [[4, 4], [3, 4], [2, 4], [6, 8]];
}

/** Functional chord plan, one chord (scale degree) per bar, with cadences at phrase ends. */
function harmonyPlan(nBars, phraseEnds, minor, rnd) {
  const next = minor
    ? { 1: [4, 5, 6, 4], 4: [5, 1, 5], 5: [1, 6, 1], 6: [4, 5] }
    : { 1: [4, 5, 6, 2, 4], 2: [5], 4: [5, 1, 2], 5: [1, 6, 1], 6: [4, 2] };
  const plan = [1];
  for (let b = 1; b < nBars; b++) {
    if (b === nBars - 1) plan.push(1);
    else if (b === nBars - 2) plan.push(5);
    else if (phraseEnds.has(b)) plan.push(rnd() < 0.7 ? 5 : 1);
    else plan.push(pickR(next[plan[b - 1]], rnd));
  }
  return plan;
}

/**
 * Choose diatonic indices for a run of note slots. Soft rules: weighted step sizes, leaps resolve by
 * step in the opposite direction, no note three times in a row, downbeats prefer chord tones.
 * Hard rules: phrase ends land on chord tones, the penultimate note is a step from the tonic,
 * the last note is the tonic.
 */
function walkMelody(slots, { level, rnd, chordDegs }) {
  const W = STEP_W(level);
  let prev = null, move = 0, reps = 0;
  for (const s of slots) {
    const [lo, hi] = s.win;
    const cands = [];
    for (let i = lo; i <= hi; i++) cands.push(i);
    const chordTone = (i) => chordDegs[s.bar].includes(mod(i, 7));
    let allowed = cands;
    if (s.final) allowed = cands.filter((i) => mod(i, 7) === 0 && (prev == null || Math.abs(i - prev) <= 1));
    else if (s.penult) allowed = cands.filter((i) => (mod(i, 7) === 1 && i - 1 >= lo) || (mod(i, 7) === 6 && i + 1 <= hi));
    else if (s.phraseEnd || s.start) allowed = cands.filter((i) => chordTone(i));
    if (!allowed.length) allowed = s.final ? cands.filter((i) => mod(i, 7) === 0) : cands;
    let choice;
    if (prev == null || s.start) {
      // Phrase start: a chord tone, preferring the tonic and the middle of the window.
      const mid = (lo + hi) / 2;
      choice = wpick(allowed, allowed.map((i) => (mod(i, 7) === 0 ? 3 : 1) / (1 + Math.abs(i - mid) / 3)), rnd);
    } else {
      const w = allowed.map((i) => {
        const m = i - prev, a = Math.abs(m);
        let x = W[a] ?? 0;
        if (a === 0 && reps >= 1) x = 0;
        if (Math.abs(move) >= 3) x *= a === 1 && Math.sign(m) === -Math.sign(move) ? 8 : a >= 2 ? 0.1 : 1;
        if (s.downbeat && level >= 2) x *= chordTone(i) ? 2.5 : 0.5;
        return x;
      });
      choice = wpick(allowed, w, rnd) ?? allowed.slice().sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev))[0];
    }
    if (prev != null && !s.start) { move = choice - prev; reps = move === 0 ? reps + 1 : 0; } else { move = 0; reps = 0; }
    s.idx = choice;
    prev = choice;
  }
}

const sightReadingImpl = (p, rnd) => {
  const level = clamp(Math.round(p.level ?? 1), 1, 10);
  const hand = parseHand(p.hand);
  const nBars = clamp(Math.round(p.bars ?? 8), 4, 16);
  const k = parseKey(p.key ?? pickR(srKeys(level), rnd));
  const time = parseTime(p.time) ?? pickR(srTimes(level), rnd);
  const barLen = (time[0] * 4) / time[1];
  const compound = time[1] === 8 && time[0] % 3 === 0;
  const natural = SCALES[k.minor ? 'naturalMinor' : 'major'];
  const harmonic = SCALES.harmonicMinor;

  // Phrases of 2 bars (≤ 4 bars) or 4 bars; a leftover single bar joins the last phrase.
  const plen = nBars <= 4 ? 2 : 4;
  const phrases = [];
  for (let b = 0; b < nBars; b += plen) phrases.push([b, Math.min(nBars, b + plen)]);
  if (phrases.length > 1 && phrases[phrases.length - 1][1] - phrases[phrases.length - 1][0] < 2) {
    phrases[phrases.length - 2][1] = nBars; phrases.pop();
  }
  const phraseEnds = new Set(phrases.map(([, e]) => e - 1));
  const plan = harmonyPlan(nBars, phraseEnds, k.minor, rnd);
  const chords = plan.map((d) => triadOn(k.pc, d, k.minor));
  const chordDegs = plan.map((d) => [d - 1, d + 1, d + 3].map((x) => mod(x, 7)));

  // Which hand plays the melody in each phrase. Levels 1-2 "both": hands take turns.
  const melHand = phrases.map((_, i) => (hand === 'both' ? (level <= 2 ? (i % 2 ? 'L' : 'R') : 'R') : hand));
  const tonic0 = { R: 60 + k.pc, L: placePc(k.pc, 43) };

  // Note windows (diatonic indices) per phrase. Levels 1-4: five-finger positions (with fingering).
  const fixedPos = level <= 4;
  const windows = phrases.map((_, i) => {
    const h = melHand[i];
    const last = i === phrases.length - 1;
    if (level === 1) return [0, 4];
    if (level === 2) return k.name === 'C' && rnd() < 0.5 ? (h === 'R' ? [4, 8] : [-3, 1]) : [0, 4];
    if (level === 3) return [0, 4];
    if (level === 4) { const s = last ? pickR([0, 3], rnd) : pickR([0, 1, 2, 3], rnd); return [s, s + 4]; }
    let [mlo, mhi] = SR_RANGE[h][level <= 6 ? 0 : level <= 8 ? 1 : 2];
    if (hand === 'both' && h === 'R') mlo = Math.max(mlo, 60); // keep clear of the LH accompaniment
    let lo = -14, hi = 14;
    while (idxMidi(tonic0[h], natural, lo) < mlo) lo++;
    while (idxMidi(tonic0[h], natural, hi) > mhi) hi--;
    return [lo, hi];
  });
  // Level 2 keeps one position for the whole piece per hand (no shifts yet).
  if (level === 2) phrases.forEach((_, i) => { const j = melHand.indexOf(melHand[i]); windows[i] = windows[j]; });

  // Rhythm: phrase-end bars finish on a long note; the last bar is one held note.
  const rests = level >= 2;
  const bars = [];
  for (let b = 0; b < nBars; b++) {
    if (b === nBars - 1) { bars.push([barLen]); continue; }
    let durs;
    do {
      if (phraseEnds.has(b)) {
        const endLen = compound ? pickR([1.5, 3], rnd) : barLen === 4 ? 2 : barLen === 3 ? pickR([2, 3], rnd) : pickR([1, 2], rnd);
        durs = endLen === barLen ? [barLen] : [...rhythmFill(barLen - endLen, barLen, compound, level, rnd, { rests: rests && b > 0 }), endLen];
      } else {
        durs = rhythmFill(barLen, barLen, compound, level, rnd, { rests: rests && b > 0 && !phrases.some(([s]) => s === b) });
      }
    } while (!durs.some((d) => d > 0));
    bars.push(durs);
  }

  // Note slots and melody.
  const slots = [];
  phrases.forEach(([s, e], pi) => {
    for (let b = s; b < e; b++) {
      let pos = 0;
      bars[b].forEach((d) => {
        if (d > 0) slots.push({ bar: b, phrase: pi, win: windows[pi], downbeat: pos === 0, hand: melHand[pi] });
        pos += Math.abs(d);
      });
    }
  });
  phrases.forEach((_, pi) => {
    const ps = slots.filter((x) => x.phrase === pi);
    ps[0].start = true;
    ps[ps.length - 1].phraseEnd = true;
  });
  slots[slots.length - 1].final = true;
  slots[slots.length - 2].penult = true;
  // Phrases with a new hand or new position start fresh; otherwise the walk continues.
  for (const x of slots) if (x.start && x.phrase > 0 && !fixedPos && melHand[x.phrase] === melHand[x.phrase - 1]) x.start = false;
  walkMelody(slots, { level, rnd, chordDegs });

  // Indices → MIDI, with minor-key leading tones and (5+) chromatic approach notes.
  const chromP = level >= 7 ? 0.2 : level >= 5 ? 0.12 : 0;
  const nextOf = (i) => (slots[i + 1] && slots[i + 1].hand === slots[i].hand ? slots[i + 1] : null);
  if (k.minor) {
    // Minor keys: the 7th is raised (harmonic minor) when it rises to the tonic or sounds over V,
    // unless it falls to the 6th. A 6th rising to a raised 7th is raised too (melodic minor),
    // so the melody never contains an augmented 2nd.
    slots.forEach((x, i) => {
      const nx = nextOf(i);
      x.raised = mod(x.idx, 7) === 6 && ((nx && nx.idx === x.idx + 1) || (plan[x.bar] === 5 && !(nx && nx.idx === x.idx - 1)));
    });
    slots.forEach((x, i) => {
      const nx = nextOf(i);
      if (mod(x.idx, 7) === 5 && nx && nx.idx === x.idx + 1 && nx.raised) x.raised6 = true;
    });
  }
  slots.forEach((x, i) => {
    const t = tonic0[x.hand];
    const nx = nextOf(i);
    let m = idxMidi(t, x.raised ? harmonic : natural, x.idx);
    if (x.raised6) { m += 1; x.raised = true; }
    if (!x.raised && chromP && nx && !x.downbeat && !x.phraseEnd && !x.start && i > 0
      && nx.idx === x.idx + 1 && idxMidi(t, natural, nx.idx) - idxMidi(t, natural, x.idx) === 2 && rnd() < chromP) m += 1;
    x.midi = m;
    if (fixedPos && (x.start || i === 0)) {
      const lo = x.win[0];
      x.finger = x.hand === 'R' ? x.idx - lo + 1 : 5 - (x.idx - lo);
    }
  });

  // Write the staves.
  const treble = hand !== 'L' ? new Staff(barLen) : null;
  const bass = hand !== 'R' ? new Staff(barLen) : null;
  let si = 0;
  const accompany = hand === 'both' && level >= 3;
  const lhStyle = !accompany ? null
    : level === 3 ? 'root'
      : level === 4 ? 'long'
        : level <= 6 ? (compound ? 'broken6/8' : 'broken')
          : pickR(compound ? ['waltz6/8', 'alberti6/8', 'arpeggio6/8'] : barLen === 3 ? ['waltz', 'alberti', 'arpeggio'] : ['halves', 'alberti', 'arpeggio'], rnd);
  let prevV = null;
  for (let b = 0; b < nBars; b++) {
    const pi = phrases.findIndex(([s, e]) => b >= s && b < e);
    const mel = melHand[pi] === 'R' ? treble : bass;
    const other = melHand[pi] === 'R' ? bass : treble;
    bars[b].forEach((d) => {
      if (d < 0) mel.rest(-d);
      else { const x = slots[si++]; mel.note([x.midi], d, x.finger); }
    });
    if (!other) continue;
    if (!accompany) { other.rest(barLen); continue; }
    // Left-hand accompaniment under a right-hand melody.
    const ch = chords[b];
    const R = placePc(ch.root, lhStyle === 'arpeggio' || lhStyle === 'arpeggio6/8' ? 31 : 41); // arpeggio arch tops out at R+10th, below middle C
    const fifth = R + ch.iv[2];
    const v = voiceChord(ch, prevV, lhStyle === 'alberti' || lhStyle === 'alberti6/8' ? 43 : 47, 59, 52);
    prevV = v;
    if (b === nBars - 1) bass.note(level <= 4 ? [R, fifth] : R >= 41 ? [R, R + ch.iv[1], fifth] : [R, R + 7, R + 12], barLen);
    else if (lhStyle === 'root') bass.note([R], barLen);
    else if (lhStyle === 'long') {
      if (barLen === 4 && rnd() < 0.5) { bass.note([R], 2); bass.note([fifth], 2); } else bass.note(rnd() < 0.5 ? [R] : [R, fifth], barLen);
    } else accompBar(bass, lhStyle, v, R, ch, barLen);
  }

  const tsig = `${time[0]}/${time[1]}`;
  return {
    title: `Sight-reading, level ${level}: ${k.name}, ${tsig}, ${handLabel(hand)}`,
    key: k.name, time, tempo: p.tempo ?? SR_TEMPO[level],
    treble, bass, notes: SR_NOTES[level],
  };
};

// ---------------------------------------------------------------------------------------- rhythm

const rhythmImpl = (p, rnd) => {
  const level = clamp(Math.round(p.level ?? 1), 1, 10);
  const nBars = clamp(Math.round(p.bars ?? 8), 2, 32);
  const time = parseTime(p.time) ?? pickR(level <= 1 ? [[4, 4]] : level === 2 ? [[4, 4], [3, 4]] : level <= 4 ? [[4, 4], [3, 4], [2, 4]] : [[4, 4], [3, 4], [2, 4], [6, 8]], rnd);
  const barLen = (time[0] * 4) / time[1];
  const compound = time[1] === 8 && time[0] % 3 === 0;
  // Rhythm reading includes rests from level 1 (quarter rests); the cell table gates the rest.
  const rlv = Math.max(level, 2);
  const bars = [];
  for (let b = 0; b < nBars; b++) {
    if (b === nBars - 1) bars.push([barLen]);
    else bars.push(rhythmFill(barLen, barLen, compound, level === 1 ? 1 : rlv, rnd, { rests: b > 0, restBoost: 2.5 }));
  }
  // Level 1 cells contain no rests: add a quarter rest at the end of every other bar.
  if (level === 1) {
    for (let b = 1; b < nBars - 1; b += 2) {
      const bar = bars[b];
      if (bar[bar.length - 1] === 1) bar[bar.length - 1] = -1;
    }
  }
  if (!bars.some((bar) => bar.some((d) => d < 0))) {
    // Guarantee at least one rest: the second bar (or the first, in a 2-bar exercise) ends with one.
    bars[nBars > 2 ? 1 : 0] = compound ? [1.5, -1.5] : [...Array(barLen - 1).fill(1), -1];
  }
  const st = new Staff(barLen);
  bars.forEach((bar) => st.seq(bar, (i, d) => [[60], d]));
  return {
    title: `Rhythm, level ${level} (${time[0]}/${time[1]})`,
    key: 'C', time, tempo: p.tempo ?? [0, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92][level],
    treble: st, anyPitch: true,
    notes: compound
      ? 'Feel two big beats per bar, each split in three. Count along and treat rests as part of the rhythm.'
      : 'Count aloud and keep the beat steady. Rests get exactly their value: lift your hand.',
  };
};

// ---------------------------------------------------------------------------------- intervalsPlay

const intervalsImpl = (p, rnd) => {
  const k = parseKey(p.key ?? 'C');
  const hand = parseHand(p.hand);
  const maxI = clamp(Math.round(p.maxInterval ?? 5), 2, 8);
  const nBars = clamp(Math.round(p.bars ?? 8), 3, 16);
  const sc = SCALES[k.minor ? 'naturalMinor' : 'major'];
  const ranges = { R: [60, 79], L: [43, 62] };
  const tonic0 = { R: 60 + k.pc, L: placePc(k.pc, 43) };
  const treble = hand !== 'L' ? new Staff(4) : null;
  const bass = hand !== 'R' ? new Staff(4) : null;
  let lastN = 0;
  for (let b = 0; b < nBars - 1; b++) {
    const h = hand === 'both' ? (b % 2 ? 'L' : 'R') : hand;
    const st = h === 'R' ? treble : bass;
    const other = h === 'R' ? bass : treble;
    let n;
    do n = 2 + Math.floor(rnd() * (maxI - 1)); while (n === lastN && maxI > 2);
    lastN = n;
    const t = tonic0[h], [mlo, mhi] = ranges[h];
    const steps = n - 1;
    const up = rnd() < 0.5;
    // Up to a 5th, the hand stays in its five-finger position on the tonic (one finger per key,
    // as in every beginner method), so each scale step has one finger and the hand never moves.
    // Wider intervals need the hand to move: the thumb (RH) or fifth finger (LH) takes the lower note.
    const inPos = maxI <= 5;
    const ok = [];
    for (let i = inPos ? 0 : -10; i <= (inPos ? 4 : 14); i++) {
      const j = up ? i + steps : i - steps;
      if (inPos && (j < 0 || j > 4)) continue;
      const a = idxMidi(t, sc, i), c = idxMidi(t, sc, j);
      if (a >= mlo && a <= mhi && c >= mlo && c <= mhi) ok.push(i);
    }
    const i = pickR(ok, rnd);
    const j = up ? i + steps : i - steps;
    const fingerAt = (x) => (h === 'R' ? x + 1 : 5 - x);
    const lowF = inPos ? fingerAt(Math.min(i, j)) : h === 'R' ? 1 : 5;
    const highF = inPos ? fingerAt(Math.max(i, j)) : h === 'R' ? Math.min(n, 5) : Math.max(6 - n, 1);
    st.note([idxMidi(t, sc, i)], 2, up ? lowF : highF);
    st.note([idxMidi(t, sc, j)], 2, up ? highF : lowF);
    if (other) other.rest(4);
  }
  if (treble) treble.note([tonic0.R], 4, 1);
  if (bass) bass.note([tonic0.L], 4, 5);
  return {
    title: `Intervals up to a ${['', '', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave'][maxI]} in ${k.name}, ${handLabel(hand)}`,
    key: k.name, time: [4, 4], tempo: p.tempo ?? 60, treble, bass,
    notes: 'Name each interval before you play it: line to space, skip a line, and so on. Feel the distance in your hand.',
  };
};

// ---------------------------------------------------------------------------------------- hanon

/*
 * Hanon, "The Virtuoso Pianist" (1873, public domain). Only No. 1 is implemented note-for-note:
 * each bar of sixteenths is the cell 1-3-4-5-6-5-4-3 (C E F G A G F E) starting one degree higher
 * each bar; the descent mirrors it from the top (G E D C B C D E…) one degree lower each bar, its
 * last bar being that same G E D C B C D E cell (dipping to the B below the tonic), then the tonic.
 * Nos. 2-5 are not reproduced from memory; any other number falls back to No. 1.
 * `full: true` gives Hanon's two-octave span (14 bars up, 15 down); the default is a one-octave
 * version (8 up, 9 down) that keeps the right hand inside the treble staff.
 */
const hanonImpl = (p) => {
  const k = parseKey(p.key ?? 'C', false);
  const hand = parseHand(p.hand ?? 'both');
  const n = p.full ? 14 : 8;
  const sc = SCALES.major;
  const rhT = 60 + k.pc, lhT = rhT - 12;
  const groups = [];
  for (let g = 0; g < n; g++) groups.push({ up: true, idx: [0, 2, 3, 4, 5, 4, 3, 2].map((x) => g + x) });
  for (let s = n + 4; s >= 4; s--) groups.push({ up: false, idx: [0, -2, -3, -4, -5, -4, -3, -2].map((x) => s + x) });
  const fingered = k.pc === 0; // Hanon's fingering is written for C major.
  const F = { R: { up: [1, 2, 3, 4, 5, 4, 3, 2], down: [5, 4, 3, 2, 1, 2, 3, 4] }, L: { up: [5, 4, 3, 2, 1, 2, 3, 4], down: [1, 2, 3, 4, 5, 4, 3, 2] } };
  const line = (t, h) => {
    const st = new Staff(2);
    groups.forEach((g) => g.idx.forEach((i, j) => st.note([idxMidi(t, sc, i)], 0.25, fingered ? F[h][g.up ? 'up' : 'down'][j] : undefined)));
    st.note([t], 2, fingered ? (h === 'R' ? 1 : 5) : undefined);
    return st;
  };
  return {
    title: `Hanon No. 1 in ${k.name}, ${handLabel(hand)}`,
    key: k.name, time: [2, 4], tempo: p.tempo ?? 60,
    treble: hand !== 'L' ? line(rhT, 'R') : null,
    bass: hand !== 'R' ? line(lhT, 'L') : null,
    notes: (p.number && p.number !== 1 ? 'Hanon No. 1 shown. ' : '') + 'Lift each finger and play from the knuckle; every note equally loud. Speed up only when it is perfectly even.',
  };
};

// ---------------------------------------------------------------------------------------- public

export const fiveFinger = generator('fiveFinger', fiveFingerImpl);
export const scale = generator('scale', scaleImpl);
export const arpeggio = generator('arpeggio', arpeggioImpl);
export const chordProgression = generator('chordProgression', progressionImpl);
export const sightReading = generator('sightReading', sightReadingImpl);
export const rhythm = generator('rhythm', rhythmImpl);
export const intervalsPlay = generator('intervalsPlay', intervalsImpl);
export const hanon = generator('hanon', hanonImpl);

export const GENERATORS = { fiveFinger, scale, arpeggio, chordProgression, sightReading, rhythm, intervalsPlay, hanon };

/** Build an Exercise from a curriculum spec `{ gen, ...params }`. Without a seed a random one is used. */
export function generate(spec, seed) {
  const { gen, ...params } = spec || {};
  const fn = GENERATORS[gen];
  if (!fn) throw new Error(`Unknown generator "${gen}"`);
  return fn(params, seed);
}
