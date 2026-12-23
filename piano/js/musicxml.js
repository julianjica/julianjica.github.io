// MusicXML import: turns a score file (.musicxml / .xml, or compressed .mxl) into the app's
// exercise format, and keeps imported pieces in this browser only (localStorage "keyed.lib").
// Nothing imported is ever sent anywhere: the files are the learner's own music.
//
// The app plays one line of notes or chords per hand, so the score is simplified honestly:
//   * a piano part's upper staff becomes the right hand, the lower staff the left hand;
//   * several voices on one staff merge into chords on their shared beats;
//   * ties join into one note; a note held across a bar line, or of a length the notation cannot
//     show without a tie, is shortened and followed by a rest;
//   * triplets and other tuplets are rounded to the nearest 32nd note;
//   * grace notes are left out; the first key, time signature and tempo are used throughout.
// Every simplification is listed in the import report so the learner knows what changed.

const LIB = 'keyed.lib';
const DUR = [4, 3.5, 3, 2, 1.75, 1.5, 1, 0.875, 0.75, 0.5, 0.375, 0.25, 0.125];
const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJOR_BY_FIFTHS = { '-7': 'Cb', '-6': 'Gb', '-5': 'Db', '-4': 'Ab', '-3': 'Eb', '-2': 'Bb', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#' };
const MINOR_BY_FIFTHS = { '-6': 'Ebm', '-5': 'Bbm', '-4': 'Fm', '-3': 'Cm', '-2': 'Gm', '-1': 'Dm', 0: 'Am', 1: 'Em', 2: 'Bm', 3: 'F#m', 4: 'C#m', 5: 'G#m' };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// ---------- reading the file ----------

/** Read a File into MusicXML text. Handles plain XML and zipped .mxl. */
export async function readScoreFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0x50 && buf[1] === 0x4b) return unzipMusicXML(buf);
  return new TextDecoder().decode(buf);
}

async function unzipMusicXML(buf) {
  const files = readZip(buf);
  const text = async (name) => {
    const f = files.find((x) => x.name === name);
    return f ? new TextDecoder().decode(await inflate(buf, f)) : null;
  };
  const container = await text('META-INF/container.xml');
  let root = null;
  if (container) {
    const m = /full-path="([^"]+)"/.exec(container);
    if (m) root = m[1];
  }
  if (!root) root = (files.find((f) => !f.name.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(f.name)) || {}).name;
  const xml = root && (await text(root));
  if (!xml) throw new Error('This .mxl file has no score inside it.');
  return xml;
}

// Minimal zip reader: the central directory gives each entry's name, method and data offset.
function readZip(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This .mxl file is damaged (no zip directory).');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
    out.push({ name, method, csize, local });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

async function inflate(buf, f) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const start = f.local + 30 + dv.getUint16(f.local + 26, true) + dv.getUint16(f.local + 28, true);
  const data = buf.subarray(start, start + f.csize);
  if (f.method === 0) return data;
  if (f.method !== 8) throw new Error('This .mxl file uses a compression the app cannot read.');
  const ds = new DecompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
}

// ---------- parsing ----------

const $ = (el, sel) => el.querySelector(sel);
const txt = (el, sel) => { const x = el && $(el, sel); return x ? x.textContent.trim() : ''; };
const num = (el, sel, d = 0) => { const v = parseFloat(txt(el, sel)); return Number.isFinite(v) ? v : d; };

/** Parse MusicXML text. Returns { title, composer, ex, report: { bars, notes, warnings } }. */
export function parseMusicXML(xml, fallbackTitle = 'Imported piece') {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('This file is not valid MusicXML.');
  const score = doc.querySelector('score-partwise');
  if (!score) {
    if (doc.querySelector('score-timewise')) throw new Error('This file is "timewise" MusicXML. Export it again as standard (partwise) MusicXML.');
    throw new Error('No MusicXML score found in this file.');
  }
  const warn = new Set();
  const title = txt(score, 'work > work-title') || txt(score, 'movement-title') || txt(score, 'credit[page="1"] credit-words') || fallbackTitle;
  const composer = txt(score, 'identification > creator[type="composer"]') || txt(score, 'identification > creator') || '';

  const parts = [...score.querySelectorAll(':scope > part')];
  if (!parts.length) throw new Error('The score has no parts.');
  const read = parts.map(readPart);
  // Choose the piano: the first part with two staves; else the first two parts as right and left hand.
  let tre = [], bas = [], meta = read[0].meta;
  const grand = read.find((r) => r.staves >= 2);
  if (grand) {
    meta = grand.meta;
    tre = grand.notes.filter((n) => n.staff === 1);
    bas = grand.notes.filter((n) => n.staff === 2);
    if (grand.staves > 2) warn.add('Only the first two staves of the piano part are used.');
    if (read.length > 1) warn.add(`Only the piano part is used; ${read.length - 1} other part${read.length > 2 ? 's were' : ' was'} left out.`);
  } else {
    const first = read[0];
    const second = read[1];
    if (second) {
      tre = first.notes; bas = second.notes;
      if (read.length > 2) warn.add(`Only the first two parts are used; ${read.length - 2} other part${read.length > 3 ? 's were' : ' was'} left out.`);
    } else if (first.clef[1] === 'F') bas = first.notes;
    else tre = first.notes;
  }
  read.forEach((r) => r.warnings.forEach((w) => warn.add(w)));

  // Time signature: halves become quarters (2/2 plays as 4/4) so the metronome counts quarters.
  let [beats, beatType] = meta.time;
  if (beatType === 2) { beats *= 2; beatType = 4; warn.add(`Time signature ${meta.time.join('/')} is counted in quarter notes (${beats}/4).`); }
  if (![4, 8].includes(beatType)) { warn.add(`Time signature ${meta.time.join('/')} is not supported; shown as 4/4.`); beats = 4; beatType = 4; }
  const barLen = (beats * 4) / beatType;
  const key = (meta.mode === 'minor' ? MINOR_BY_FIFTHS : MAJOR_BY_FIFTHS)[meta.fifths] || 'C';
  // A pickup bar is filled with rests in front, so bar lines fall where the score has them.
  const shift = meta.pickup > 0 && meta.pickup < barLen ? barLen - meta.pickup : 0;
  const total = meta.length + shift;
  const treble = lineFrom(tre, shift, barLen, total, warn);
  const bass = lineFrom(bas, shift, barLen, total, warn);
  if (!treble.notes && !bass.notes) throw new Error('No notes found in this score.');
  const tempo = Math.round(Math.min(200, Math.max(30, meta.tempo || 80)));
  return {
    title, composer,
    ex: { key, time: [beats, beatType], tempo, startTempo: Math.max(30, Math.round(tempo * 0.6)), treble: treble.str, bass: bass.str },
    report: { bars: Math.ceil(total / barLen - 1e-6), notes: treble.notes + bass.notes, warnings: [...warn] },
  };
}

// One part: every note with its staff, start and length in quarter notes.
function readPart(part) {
  const notes = [];
  const warnings = [];
  const meta = { fifths: 0, mode: 'major', time: [4, 4], tempo: 0, pickup: 0, length: 0 };
  let div = 1, staves = 1, clef = ['G', 'G'], at = 0, firstMeasure = true, gotKey = false, gotTime = false;
  let changes = false;
  for (const m of part.querySelectorAll(':scope > measure')) {
    let pos = 0, max = 0, lastOnset = 0;
    for (const el of m.children) {
      const tag = el.tagName;
      if (tag === 'attributes') {
        if ($(el, 'divisions')) div = num(el, 'divisions', 1) || 1;
        if ($(el, 'staves')) staves = num(el, 'staves', 1);
        if ($(el, 'key')) { const f = num(el, 'key fifths', 0); const md = txt(el, 'key mode') || 'major'; if (gotKey && (f !== meta.fifths)) changes = true; if (!gotKey) { meta.fifths = f; meta.mode = md; gotKey = true; } }
        if ($(el, 'time')) { const t = [num(el, 'time beats', 4), num(el, 'time beat-type', 4)]; if (gotTime && t.join() !== meta.time.join()) changes = true; if (!gotTime) { meta.time = t; gotTime = true; } }
        el.querySelectorAll('clef').forEach((c) => { const n = parseInt(c.getAttribute('number') || '1', 10); clef[n - 1] = txt(c, 'sign') || 'G'; });
      } else if (tag === 'direction' || tag === 'sound') {
        const s = tag === 'sound' ? el : $(el, 'sound');
        const t = s && parseFloat(s.getAttribute('tempo'));
        const pm = num(el, 'metronome per-minute', 0);
        const unit = txt(el, 'metronome beat-unit');
        const dotted = !!$(el, 'metronome beat-unit-dot');
        if (!meta.tempo) {
          if (t) meta.tempo = t;
          else if (pm) meta.tempo = pm * ({ half: 2, quarter: 1, eighth: 0.5, whole: 4 }[unit] || 1) * (dotted ? 1.5 : 1);
        }
      } else if (tag === 'backup') pos -= num(el, 'duration') / div;
      else if (tag === 'forward') { pos += num(el, 'duration') / div; max = Math.max(max, pos); }
      else if (tag === 'note') {
        if ($(el, 'grace')) { warnings.push('Grace notes are left out.'); continue; }
        if ($(el, 'cue')) continue;
        const dur = num(el, 'duration') / div;
        const chord = !!$(el, 'chord');
        const onset = chord ? lastOnset : pos;
        if (!chord) { lastOnset = pos; pos += dur; max = Math.max(max, pos); }
        if ($(el, 'rest')) continue;
        const step = txt(el, 'pitch step');
        if (!step) continue;   // unpitched (percussion)
        const alter = Math.round(num(el, 'pitch alter', 0));
        const oct = num(el, 'pitch octave', 4);
        const midi = (oct + 1) * 12 + STEP_PC[step] + alter;
        const name = Math.abs(alter) === 1 ? `${step}${alter > 0 ? '#' : 'b'}${oct}` : alter === 0 ? `${step}${oct}` : null;
        const ties = [...el.querySelectorAll('tie')].map((t) => t.getAttribute('type'));
        const finger = parseInt(txt(el, 'notations technical fingering'), 10);
        if ($(el, 'time-modification')) warnings.push('Triplets and other tuplets are rounded to the nearest 32nd note.');
        notes.push({
          staff: parseInt(txt(el, 'staff') || '1', 10), onset: at + onset, dur, midi, name,
          tieStart: ties.includes('start'), tieStop: ties.includes('stop'), finger: finger >= 1 && finger <= 5 ? finger : null,
        });
      }
    }
    const barLen = (meta.time[0] * 4) / meta.time[1];
    if (firstMeasure && (m.getAttribute('implicit') === 'yes' || (max > 0 && max < barLen - 1e-6))) meta.pickup = max;
    firstMeasure = false;
    at += max || barLen;
  }
  meta.length = at;
  if (changes) warnings.push('The key or time signature changes during the piece; the first one is used throughout.');
  return { notes, staves, clef, meta, warnings };
}

// Representable lengths: greedy, largest first.
function splitDur(d) {
  const out = [];
  let r = Math.round(d * 8) / 8;
  while (r > 1e-6) {
    const x = DUR.find((v) => v <= r + 1e-6);
    if (!x) break;
    out.push(x);
    r = Math.round((r - x) * 8) / 8;
  }
  return out;
}

// One hand's notes into a melody string the app reads ("C4:1/3 [E4 G4]:2 r:1 ...").
function lineFrom(notes, shift, barLen, total, warn) {
  if (!notes.length) return { str: '', notes: 0 };
  const q = (x) => Math.round(x * 8) / 8;
  // Ties: a note that continues an earlier tied note of the same pitch lengthens it.
  const merged = [];
  const open = new Map();
  [...notes].sort((a, b) => a.onset - b.onset).forEach((n) => {
    const prev = open.get(n.midi);
    if (n.tieStop && prev && Math.abs(prev.onset + prev.dur - n.onset) < 1e-3) {
      prev.dur += n.dur;
      if (!n.tieStart) open.delete(n.midi);
      return;
    }
    const c = { ...n };
    merged.push(c);
    if (n.tieStart) open.set(n.midi, c); else open.delete(n.midi);
  });
  // Group by start time (rounded to a 32nd); each group is one note or chord.
  const groups = new Map();
  merged.forEach((n) => {
    const t = q(n.onset + shift);
    if (Math.abs(t - (n.onset + shift)) > 1e-3) warn.add('Triplets and other tuplets are rounded to the nearest 32nd note.');
    if (!groups.has(t)) groups.set(t, []);
    groups.get(t).push(n);
  });
  const starts = [...groups.keys()].sort((a, b) => a - b);
  const tokens = [];
  let pos = 0, count = 0, cutHeld = false, cutBar = false, cutOdd = false;
  const rest = (len) => {
    // Rests are split at bar lines and into lengths the notation can show.
    while (len > 1e-6) {
      const toBar = q(barLen - (pos % barLen)) || barLen;
      const part = Math.min(len, toBar);
      splitDur(part).forEach((d) => tokens.push(`r:${d}`));
      pos = q(pos + part); len = q(len - part);
    }
  };
  starts.forEach((t, i) => {
    if (t > pos + 1e-6) rest(t - pos);
    if (t < pos - 1e-6) return;   // rounding put two groups together
    const g = groups.get(t);
    const next = i + 1 < starts.length ? starts[i + 1] : total;
    let len = q(Math.max(...g.map((n) => n.dur)));
    if (len > next - t + 1e-6) { len = q(next - t); if (g.some((n) => n.dur > next - t + 0.13)) cutHeld = true; }
    const toBar = q(barLen - (t % barLen)) || barLen;
    if (len > toBar + 1e-6) { len = toBar; cutBar = true; }
    if (len <= 0) len = 0.125;
    const parts = splitDur(len);
    if (parts.length > 1) cutOdd = true;
    const seen = new Set();
    const uniq = g.filter((n) => (seen.has(n.midi) ? false : seen.add(n.midi)));
    const names = uniq.map((n) => n.name || (SHARP_NAMES[((n.midi % 12) + 12) % 12] + (Math.floor(n.midi / 12) - 1)));
    const head = names.length === 1 ? names[0] : `[${names.join(' ')}]`;
    const f = uniq.length === 1 && uniq[0].finger ? `/${uniq[0].finger}` : '';
    tokens.push(`${head}:${parts[0]}${f}`);
    count += uniq.length;
    pos = q(t + parts[0]);
    const after = q(len - parts[0]);
    if (after > 0) rest(after);
  });
  if (pos < total - 1e-6) rest(total - pos);
  // End on a full bar.
  if (pos % barLen > 1e-6) rest(barLen - (pos % barLen));
  if (cutHeld) warn.add('Long notes held under other moving notes are shortened to the next note.');
  if (cutBar) warn.add('Notes tied across a bar line are shortened to the bar line.');
  if (cutOdd) warn.add('Some note lengths that need a tie are shortened, with a rest after them.');
  return { str: tokens.join(' '), notes: count };
}

// ---------- the library on this tablet ----------

export function library() {
  try { const l = JSON.parse(localStorage.getItem(LIB)); return Array.isArray(l) ? l : []; } catch { return []; }
}
function saveLibrary(l) {
  try { localStorage.setItem(LIB, JSON.stringify(l)); }
  catch { throw new Error('There is no room left on this tablet for more imported music. Delete a piece first.'); }
}
export function addToLibrary(parsed, fileName) {
  const id = 'my-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const entry = { id, title: parsed.title, composer: parsed.composer, added: Date.now(), file: fileName, report: parsed.report, ex: { ...parsed.ex, id } };
  saveLibrary([entry, ...library()]);
  return entry;
}
export function removeFromLibrary(id) { saveLibrary(library().filter((p) => p.id !== id)); }
export function fromLibrary(id) { return library().find((p) => p.id === id) || null; }
