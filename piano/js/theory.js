// Music theory helpers: pitch spelling, keys, scales, chords, intervals.

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Major keys with their signatures. `acc` > 0 sharps, < 0 flats.
export const MAJOR_KEYS = {
  C: { tonic: 0, acc: 0 }, G: { tonic: 7, acc: 1 }, D: { tonic: 2, acc: 2 }, A: { tonic: 9, acc: 3 },
  E: { tonic: 4, acc: 4 }, B: { tonic: 11, acc: 5 }, 'F#': { tonic: 6, acc: 6 }, 'C#': { tonic: 1, acc: 7 },
  F: { tonic: 5, acc: -1 }, Bb: { tonic: 10, acc: -2 }, Eb: { tonic: 3, acc: -3 }, Ab: { tonic: 8, acc: -4 },
  Db: { tonic: 1, acc: -5 }, Gb: { tonic: 6, acc: -6 }, Cb: { tonic: 11, acc: -7 },
};
// Relative minors (VexFlow key spec uses e.g. "Am").
export const MINOR_KEYS = {
  Am: { tonic: 9, acc: 0 }, Em: { tonic: 4, acc: 1 }, Bm: { tonic: 11, acc: 2 }, 'F#m': { tonic: 6, acc: 3 },
  'C#m': { tonic: 1, acc: 4 }, 'G#m': { tonic: 8, acc: 5 }, Dm: { tonic: 2, acc: -1 }, Gm: { tonic: 7, acc: -2 },
  Cm: { tonic: 0, acc: -3 }, Fm: { tonic: 5, acc: -4 }, Bbm: { tonic: 10, acc: -5 }, Ebm: { tonic: 3, acc: -6 },
};

export function keyInfo(key) {
  return MAJOR_KEYS[key] || MINOR_KEYS[key] || MAJOR_KEYS.C;
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/** Spell a MIDI note as {letter, acc ('', '#', 'b', '##', 'bb', 'n'), octave} inside a key. */
export function spell(midi, key = 'C') {
  const { acc } = keyInfo(key);
  const pc = ((midi % 12) + 12) % 12;
  // Diatonic letters of the key with their altered pitch classes.
  const alter = {};
  LETTERS.forEach((l) => (alter[l] = 0));
  if (acc > 0) SHARP_ORDER.slice(0, acc).forEach((l) => (alter[l] = 1));
  if (acc < 0) FLAT_ORDER.slice(0, -acc).forEach((l) => (alter[l] = -1));
  for (const l of LETTERS) {
    if ((LETTER_PC[l] + alter[l] + 12) % 12 === pc) {
      const a = alter[l];
      return mk(l, a === 1 ? '#' : a === -1 ? 'b' : '', midi, a);
    }
  }
  // Chromatic note: raise or lower a diatonic letter. Minor and sharp keys raise
  // (leading tone, raised 6th), flat keys lower; C major raises except B-flat.
  const isMinor = key in MINOR_KEYS;
  const preferRaise = isMinor || acc > 0 || (acc === 0 && pc !== 10);
  const find = (d) => LETTERS.find((l) => (LETTER_PC[l] + alter[l] + d + 24) % 12 === pc);
  const tonicPc = keyInfo(key).tonic;
  const rel = (pc - tonicPc + 12) % 12;
  // Minor: the leading tone (7) and raised 6th are always raised spellings.
  let order = preferRaise ? [1, -1] : [-1, 1];
  if (!(isMinor && (rel === 11 || rel === 9))) {
    // Otherwise cancelling the key signature with a natural beats a new accidental.
    const nat = order.find((d) => { const l = find(d); return l && alter[l] + d === 0; });
    if (nat !== undefined) order = [nat, -nat];
  }
  for (const d of order) {
    const l = find(d);
    if (l) {
      const a = alter[l] + d;
      return mk(l, ACC_STR[a], midi, a);
    }
  }
  const n = (acc < 0 ? FLAT_NAMES : SHARP_NAMES)[pc];
  return mk(n[0], n.slice(1), midi, n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
}
const ACC_STR = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };
function mk(letter, accStr, midi, a) {
  // Octave of the written letter (B# / Cb cross octave boundaries).
  const octave = Math.floor((midi - a) / 12) - 1;
  return { letter, acc: accStr, octave };
}

export function noteName(midi, key = 'C', withOctave = true) {
  const s = spell(midi, key);
  const acc = s.acc.replaceAll('#', '♯').replaceAll('b', '♭');
  return s.letter + acc + (withOctave ? s.octave : '');
}

/** VexFlow key string like "c#/4". */
export function vfKey(midi, key = 'C') {
  const s = spell(midi, key);
  return `${s.letter.toLowerCase()}${s.acc}/${s.octave}`;
}

export const isBlack = (midi) => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  melodicMinor: [0, 2, 3, 5, 7, 9, 11],
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export const CHORDS = {
  maj: { iv: [0, 4, 7], sym: '' },
  min: { iv: [0, 3, 7], sym: 'm' },
  dim: { iv: [0, 3, 6], sym: '°' },
  aug: { iv: [0, 4, 8], sym: '+' },
  sus2: { iv: [0, 2, 7], sym: 'sus2' },
  sus4: { iv: [0, 5, 7], sym: 'sus4' },
  maj7: { iv: [0, 4, 7, 11], sym: 'maj7' },
  dom7: { iv: [0, 4, 7, 10], sym: '7' },
  min7: { iv: [0, 3, 7, 10], sym: 'm7' },
  m7b5: { iv: [0, 3, 6, 10], sym: 'm7♭5' },
  dim7: { iv: [0, 3, 6, 9], sym: '°7' },
};

export const INTERVALS = [
  { st: 0, name: 'Unison', short: 'P1' }, { st: 1, name: 'Minor 2nd', short: 'm2' },
  { st: 2, name: 'Major 2nd', short: 'M2' }, { st: 3, name: 'Minor 3rd', short: 'm3' },
  { st: 4, name: 'Major 3rd', short: 'M3' }, { st: 5, name: 'Perfect 4th', short: 'P4' },
  { st: 6, name: 'Tritone', short: 'TT' }, { st: 7, name: 'Perfect 5th', short: 'P5' },
  { st: 8, name: 'Minor 6th', short: 'm6' }, { st: 9, name: 'Major 6th', short: 'M6' },
  { st: 10, name: 'Minor 7th', short: 'm7' }, { st: 11, name: 'Major 7th', short: 'M7' },
  { st: 12, name: 'Octave', short: 'P8' },
];

export function scaleNotes(tonicMidi, type = 'major', octaves = 1, descending = true) {
  const iv = SCALES[type];
  const up = [];
  for (let o = 0; o < octaves; o++) iv.forEach((s) => up.push(tonicMidi + o * 12 + s));
  up.push(tonicMidi + octaves * 12);
  if (!descending) return up;
  // Melodic minor descends as natural minor.
  if (type === 'melodicMinor') {
    const nat = scaleNotes(tonicMidi, 'naturalMinor', octaves, false);
    return up.concat(nat.slice(0, -1).reverse());
  }
  return up.concat(up.slice(0, -1).reverse());
}

export function chordNotes(rootMidi, quality = 'maj', inversion = 0) {
  const notes = CHORDS[quality].iv.map((i) => rootMidi + i);
  for (let i = 0; i < inversion; i++) notes.push(notes.shift() + 12);
  return notes;
}

/** Diatonic triad on scale degree (1-7) in a major key. */
export function diatonicTriad(tonicMidi, degree, mode = 'major') {
  const sc = SCALES[mode === 'major' ? 'major' : 'harmonicMinor'];
  const idx = degree - 1;
  const at = (i) => tonicMidi + sc[i % 7] + 12 * Math.floor(i / 7);
  return [at(idx), at(idx + 2), at(idx + 4)];
}

export function chordName(rootPc, quality, key = 'C') {
  const r = spell(60 + rootPc, key);
  return r.letter + r.acc.replaceAll('#', '♯').replaceAll('b', '♭') + CHORDS[quality].sym;
}

export const ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];

/*
 * Standard major-scale fingerings (two octaves pattern repeats).
 * rh / lh give fingers ascending for one octave, starting on the tonic.
 */
export const MAJOR_FINGERING = {
  C: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  G: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  D: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  A: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  E: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  B: { rh: [1, 2, 3, 1, 2, 3, 4, 5], lh: [4, 3, 2, 1, 4, 3, 2, 1] },
  F: { rh: [1, 2, 3, 4, 1, 2, 3, 4], lh: [5, 4, 3, 2, 1, 3, 2, 1] },
  Bb: { rh: [4, 1, 2, 3, 1, 2, 3, 4], lh: [3, 2, 1, 4, 3, 2, 1, 3] },
  Eb: { rh: [3, 1, 2, 3, 4, 1, 2, 3], lh: [3, 2, 1, 4, 3, 2, 1, 3] },
  Ab: { rh: [3, 4, 1, 2, 3, 1, 2, 3], lh: [3, 2, 1, 4, 3, 2, 1, 3] },
  Db: { rh: [2, 3, 1, 2, 3, 4, 1, 2], lh: [3, 2, 1, 4, 3, 2, 1, 3] },
  'F#': { rh: [2, 3, 4, 1, 2, 3, 1, 2], lh: [4, 3, 2, 1, 3, 2, 1, 4] },
};

export function midiFromName(name) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('Bad note ' + name);
  const pc = LETTER_PC[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return (parseInt(m[3], 10) + 1) * 12 + pc;
}
/** Parse a compact melody string: "C4:1 D4:1 E4:2 r:1 [C4 E4 G4]:4". */
export function parseMelody(str) {
  const out = [];
  const re = /(\[[^\]]+\]|[A-Ga-g][#b]?-?\d|r)(?::([\d.]+))?(?:\/(\d))?/g;
  let m;
  while ((m = re.exec(str))) {
    const d = m[2] ? parseFloat(m[2]) : 1;
    const finger = m[3] ? parseInt(m[3], 10) : undefined;
    // names keep the author's spelling (A-flat stays A-flat even where the key would say G-sharp).
    if (m[1] === 'r') out.push({ notes: [], d, rest: true });
    else {
      const names = m[1][0] === '[' ? m[1].slice(1, -1).trim().split(/\s+/) : [m[1]];
      out.push({ notes: names.map(midiFromName), names, d, finger });
    }
  }
  return out;
}

export function pick(arr, rnd = Math.random) {
  return arr[Math.floor(rnd() * arr.length)];
}
