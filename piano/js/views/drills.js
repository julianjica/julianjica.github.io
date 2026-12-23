// Recall and ear-training drills. Every question is answered on the piano where possible.
import { renderFlash } from '../notation.js';
import { keyboard } from '../keyboard.js';
import { input } from '../input.js';
import { playNote, audio } from '../audio.js';
import { grade, qualityFrom, card } from '../srs.js';
import { noteName, midiFromName, isBlack, MAJOR_KEYS, MINOR_KEYS, CHORDS, INTERVALS, SCALES, chordNotes, pick, diatonicTriad } from '../theory.js';
import { get, update, practiceClock } from '../store.js';
import { esc, icon, pct } from '../ui.js';

const ROUND = 20;
const QUALITY_NAME = { maj: 'Major', min: 'Minor', dim: 'Diminished', aug: 'Augmented', sus2: 'Sus 2', sus4: 'Sus 4', maj7: 'Major 7', dom7: 'Dominant 7', min7: 'Minor 7', m7b5: 'Half-diminished', dim7: 'Diminished 7' };
const DEGREE_NAME = ['1 · do', '2 · re', '3 · mi', '4 · fa', '5 · sol', '6 · la', '7 · ti'];

export const DRILL_TITLE = {
  noteReading: 'Note reading', intervals: 'Intervals by ear', chords: 'Chord qualities by ear',
  keySignatures: 'Key signatures', scaleDegrees: 'Scale degrees by ear',
  pitchDirection: 'Ear: higher or lower?', stepSkip: 'Ear: same, step or skip?', echo: 'Ear: play it back',
};

// What each ear drill asks, in plain words, for the top of the drill page.
export const DRILL_INTRO = {
  pitchDirection: 'Ear training starts here: two notes, and you say whether the second is higher or lower. No note names needed. Tap Hear again as often as you like.',
  stepSkip: 'Two notes in C position. Is the second the same key, the next key (a step), or one key further (a skip)? The same shapes you read on the staff.',
  echo: 'You hear C, the home note, then one of the named keys. Hum it, then play it. You start with only E and G; a new note joins each time a round reaches 85% on the first try. A miss tells you whether the note was higher or lower and plays it again.',
  intervals: 'You hear two notes; the first is lit on the keyboard. Find the second by ear. Sing the reference tune from the lesson if you are stuck.',
  scaleDegrees: 'You hear a short chord progression that sets the key, then one note. Find that note on the piano.',
  chords: 'You hear a chord, then its notes one by one. Choose its quality.',
};

/**
 * Picks the next question of a round. Due and unseen items are likeliest, shaky ones a little
 * more than known ones, and every item becomes less likely each time it is asked this round.
 * It is a weighted draw, not "highest weight wins", so one weak item cannot take over; the last
 * few questions are never repeated; and a miss comes back once, a few questions later.
 */
export function picker(candidates) {
  const asked = new Map();
  const recent = [];
  const retry = [];   // { c, at }: missed items to ask again
  let n = 0;
  const weight = (c, now) => {
    const k = card(c.cardId);
    const base = !k ? 3 : k.due <= now ? 4 : k.lapses > 0 && k.reps < 3 ? 1.5 : 1;
    return base / (1 + 1.5 * (asked.get(c.cardId) || 0));
  };
  return {
    next() {
      const now = Date.now();
      // Avoid recent repeats, but leave the draw a real choice: with few items avoid only the last.
      const N = candidates.length;
      const avoid = new Set(N < 3 ? [] : recent.slice(N >= 6 ? -3 : -1));
      let c = null;
      const r = retry.findIndex((x) => x.at <= n && !avoid.has(x.c.cardId));
      if (r >= 0) c = retry.splice(r, 1)[0].c;
      else {
        const pool = candidates.filter((x) => !avoid.has(x.cardId));
        const ws = pool.map((x) => weight(x, now));
        let t = Math.random() * ws.reduce((a, b) => a + b, 0);
        c = pool[pool.length - 1];
        for (let i = 0; i < pool.length; i++) { t -= ws[i]; if (t <= 0) { c = pool[i]; break; } }
      }
      asked.set(c.cardId, (asked.get(c.cardId) || 0) + 1);
      recent.push(c.cardId);
      n++;
      return c;
    },
    missed(c) { if (!retry.some((x) => x.c.cardId === c.cardId)) retry.push({ c, at: n + 3 + Math.floor(Math.random() * 3) }); },
    reset() { asked.clear(); recent.length = 0; retry.length = 0; n = 0; },
  };
}

// ---------- Question factories ----------
function noteReadingQs(p) {
  const clef = p.clef || 'treble';
  const [lo, hi] = (p.range || (clef === 'bass' ? ['G2', 'C4'] : clef === 'grand' ? ['C3', 'C5'] : ['C4', 'G5'])).map(midiFromName);
  const out = [];
  for (let m = lo; m <= hi; m++) {
    if (isBlack(m) && !p.accidentals) continue;
    const staff = clef === 'grand' ? 'grand' : clef;
    out.push(noteQ(staff, m));
  }
  return out;
}
function noteQ(clef, m) {
  return {
    cardId: `note:${clef}:${m}`, kind: 'play',
    prompt: 'Play this note',
    show: (el) => renderFlash(el, { clef, notes: [m], width: 300 }),
    check: (x) => x === m,
    answer: noteName(m), kbRange: m < 60 ? [36, 72] : [48, 84],
  };
}

function intervalQs(p) {
  const mode = p.mode || 'up';
  return (p.set || [2, 4, 7, 12]).map((st) => intervalQ(mode, st));
}
function intervalQ(mode, st) {
  const iv = INTERVALS.find((i) => i.st === st) || { name: st + ' semitones' };
  return {
    cardId: `int:${mode}:${st}`, kind: 'play', fresh() {
      const root = mode === 'down' ? 60 + Math.floor(Math.random() * 12) : 52 + Math.floor(Math.random() * 12);
      const target = mode === 'down' ? root - st : root + st;
      return {
        prompt: mode === 'harmonic' ? `Hear two notes together. The lower is ${noteName(root)}. Play the upper one.` : `Hear two notes. The first is ${noteName(root)}. Play the second.`,
        play: () => mode === 'harmonic'
          ? [root, target].forEach((m) => playNote(m, { duration: 1.3 }))
          : (playNote(root, { duration: 0.8 }), playNote(target, { when: audio().currentTime + 0.85, duration: 1 })),
        hint: [root],
        check: (x) => x === target,
        answer: `${iv.name}: ${noteName(root)} → ${noteName(target)}`,
        kbRange: [Math.min(root, target) - 8, Math.max(root, target) + 8],
      };
    },
  };
}

// ---------- First ear skills: direction, step or skip, echo ----------
// Taught before intervals, as in Kodály and Gordon's sequence: hear the shape of a melody
// (up, down, same; step or leap), then match single pitches, then name distances.
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const GAPS = { far: [7, 12], near: [3, 5], close: [1, 2] };
function pitchDirectionQs(p) {
  const gaps = p.gaps || ['far', 'near'];
  const out = gaps.map((g) => ({
    cardId: `hl:${g}`, kind: 'choose', fresh() {
      const d = rnd(...GAPS[g]) * (Math.random() < 0.5 ? -1 : 1);
      const a = rnd(57, 69), b = a + d;
      return {
        prompt: p.same ? 'Is the second note higher, lower or the same?' : 'Is the second note higher or lower?',
        play: () => { playNote(a, { duration: 0.8 }); playNote(b, { when: audio().currentTime + 0.9, duration: 1 }); },
        choices: p.same ? [['up', 'Higher'], ['same', 'Same'], ['down', 'Lower']] : [['up', 'Higher'], ['down', 'Lower']],
        check: (x) => x === (d > 0 ? 'up' : 'down'),
        answer: `${d > 0 ? 'Higher' : 'Lower'}: ${noteName(a)} → ${noteName(b)}`,
      };
    },
  }));
  if (p.same) out.push({
    cardId: 'hl:same', kind: 'choose', fresh() {
      const a = rnd(57, 69);
      return {
        prompt: 'Is the second note higher, lower or the same?',
        play: () => { playNote(a, { duration: 0.8 }); playNote(a, { when: audio().currentTime + 0.9, duration: 1 }); },
        choices: [['up', 'Higher'], ['same', 'Same'], ['down', 'Lower']],
        check: (x) => x === 'same',
        answer: `Same: ${noteName(a)} twice`,
      };
    },
  });
  return out;
}
const C_POS = [60, 62, 64, 65, 67];   // C D E F G
function stepSkipQs() {
  const make = (kind, span) => ({
    cardId: `ss:${kind}`, kind: 'choose', fresh() {
      const dir = span && Math.random() < 0.5 ? -1 : 1;
      const i = dir > 0 ? rnd(0, 4 - span) : rnd(span, 4);
      const a = C_POS[i], b = C_POS[i + dir * span];
      return {
        prompt: 'Same key, a step, or a skip?',
        play: () => { playNote(a, { duration: 0.8 }); playNote(b, { when: audio().currentTime + 0.9, duration: 1 }); },
        choices: [['same', 'Same'], ['step', 'Step'], ['skip', 'Skip']],
        check: (x) => x === kind,
        answer: `${kind[0].toUpperCase() + kind.slice(1)}: ${noteName(a)} → ${noteName(b)}`,
      };
    },
  });
  return [make('same', 0), make('step', 1), make('skip', 2)];
}
// Play it back: matching a heard pitch, the first ear skill after direction (Kodály, Gordon).
// Guessing among many keys teaches nothing, so the set grows one note at a time: first mi and sol
// (E and G over home C, the classic first pair), then re, then fa, then la, ti and high do. A new
// note unlocks after a round of 20 at 85% or better on the first try, which chance alone almost
// never reaches. Only the possible keys are shaded and named on the keyboard, and a miss says
// whether the note was higher or lower, so every answer is a step of listening, not a guess.
export const ECHO_STAGES = [['E4', 'G4'], ['D4', 'E4', 'G4'], ['D4', 'E4', 'F4', 'G4'], ['D4', 'E4', 'F4', 'G4', 'A4'], ['D4', 'E4', 'F4', 'G4', 'A4', 'B4'], ['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']];
const ECHO_CAP = { five: 2, octave: ECHO_STAGES.length - 1 };
const SOLFA = { 0: 'do', 2: 're', 4: 'mi', 5: 'fa', 7: 'sol', 9: 'la', 11: 'ti' };
export function echoStage(range = 'five') {
  return Math.min(ECHO_CAP[range] ?? 2, (get().earEcho || {}).stage || 0);
}
function echoQs(p) {
  const home = 60;
  const notes = p.adaptive ? ECHO_STAGES[echoStage(p.adaptive)].map(midiFromName) : (p.notes || ['C4', 'D4', 'E4', 'F4', 'G4']).map(midiFromName).filter((m) => m !== home);
  const nm = (m) => noteName(m, 'C', false);
  const list = notes.map(nm);
  const choicesText = list.length === 2 ? `${list[0]} or ${list[1]}` : `${list.slice(0, -1).join(', ')} or ${list[list.length - 1]}`;
  const labels = { [`C`]: home };
  notes.forEach((m) => { labels[nm(m) + (m >= 72 ? '′' : '')] = m; });
  return notes.map((m) => ({
    cardId: `echo:${m}`, kind: 'play', fresh() {
      return {
        prompt: `Hear C, then a new note: ${choicesText}? Hum it, then play it.`,
        play: () => { playNote(home, { duration: 0.8 }); playNote(m, { when: audio().currentTime + 1, duration: 1.2, velocity: 90 }); },
        replay: () => playNote(m, { duration: 1.2, velocity: 90 }),
        lead: 1,
        hint: [home],
        labels,
        check: (x) => x === m,
        onWrong: (x) => `Not ${nm(x)}: the note is ${m > x ? 'higher' : 'lower'}. Listen again.`,
        answer: `${nm(m)} (${SOLFA[m % 12] || ''})`,
        kbRange: [55, Math.max(...notes) + 5],
      };
    },
  }));
}
/** After a round of the adaptive drill: unlock the next note at 85%. Returns a message, if any. */
export function echoRoundDone(range, acc) {
  const cur = echoStage(range);
  if (acc < 0.85) return `${pct(acc)} on the first try. A new note joins at 85%.`;
  if (cur >= (ECHO_CAP[range] ?? 2)) return range === 'five' ? 'All five notes of C position are secure. The next level adds A, B and high C.' : 'Every note of the C major scale is secure.';
  update((s) => { s.earEcho = { ...(s.earEcho || {}), stage: cur + 1 }; });
  const added = ECHO_STAGES[cur + 1].find((x) => !ECHO_STAGES[cur].includes(x));
  return `New note unlocked: ${added.replace(/\d/, '')} (${SOLFA[midiFromName(added) % 12]}). It joins the next round.`;
}

function chordQs(p) {
  const qs = p.qualities || ['maj', 'min'];
  return qs.map((q) => ({
    cardId: `chord:${q}`, kind: 'choose', fresh() {
      const root = 48 + Math.floor(Math.random() * 12);
      const notes = chordNotes(root, q, p.inversions ? Math.floor(Math.random() * 3) % CHORDS[q].iv.length : 0);
      return {
        prompt: 'What kind of chord is this?',
        play: () => { notes.forEach((m) => playNote(m, { duration: 1.6, velocity: 70 })); notes.forEach((m, i) => playNote(m, { when: audio().currentTime + 1.8 + i * 0.28, duration: 0.6, velocity: 60 })); },
        choices: qs.map((x) => [x, QUALITY_NAME[x]]),
        check: (x) => x === q,
        answer: `${QUALITY_NAME[q]} (${notes.map((m) => noteName(m, 'C', false)).join(' ')})`,
      };
    },
  }));
}

function keySigQs(p) {
  const max = p.maxAcc ?? 2;
  const out = [];
  Object.entries(MAJOR_KEYS).forEach(([k, v]) => { if (Math.abs(v.acc) <= max && k !== 'Cb' && !(k === 'Gb' && max < 7)) out.push(keyQ(k, v, false)); });
  if (p.minor) Object.entries(MINOR_KEYS).forEach(([k, v]) => { if (Math.abs(v.acc) <= max) out.push(keyQ(k, v, true)); });
  return out;
}
function keyQ(k, v, minor) {
  return {
    cardId: `key:${minor ? 'min' : 'maj'}:${k}`, kind: 'play',
    prompt: `Which ${minor ? 'minor' : 'major'} key? Play its tonic (any octave).`,
    show: (el) => renderFlash(el, { clef: 'treble', notes: [], key: k, width: 300 }),
    check: (x) => ((x - v.tonic) % 12 + 12) % 12 === 0,
    answer: `${k.replace('m', '')} ${minor ? 'minor' : 'major'} · ${Math.abs(v.acc)} ${v.acc < 0 ? 'flat' : 'sharp'}${Math.abs(v.acc) === 1 ? '' : 's'}`,
    kbRange: [48, 72],
  };
}

function degreeQs(p) {
  const key = p.key || 'C';
  const tonic = 60 + (MAJOR_KEYS[key] || MAJOR_KEYS.C).tonic - ((MAJOR_KEYS[key] || MAJOR_KEYS.C).tonic > 6 ? 12 : 0);
  return SCALES.major.map((stp, i) => ({
    cardId: `deg:${key}:${i + 1}`, kind: 'play', fresh() {
      const target = tonic + stp;
      return {
        prompt: `In ${key} major: hear the cadence, then one note. Play that note (any octave).`,
        play: () => {
          const t = audio().currentTime;
          [1, 4, 5, 1].forEach((d, j) => diatonicTriad(tonic - 12, d).forEach((m) => playNote(m, { when: t + j * 0.55, duration: 0.5, velocity: 60 })));
          playNote(target, { when: t + 2.6, duration: 1.2, velocity: 90 });
        },
        lead: 2.6,   // seconds from the start of the sound to the note being asked about
        hint: [tonic],
        check: (x) => ((x - target) % 12 + 12) % 12 === 0,
        answer: `Degree ${DEGREE_NAME[i]} (${noteName(target, key, false)})`,
        kbRange: [tonic - 5, tonic + 17],
      };
    },
  }));
}

export function questionsFor(drill, params = {}) {
  switch (drill) {
    case 'noteReading': return noteReadingQs(params);
    case 'intervals': return intervalQs(params);
    case 'chords': return chordQs(params);
    case 'keySignatures': return keySigQs(params);
    case 'scaleDegrees': return degreeQs(params);
    case 'pitchDirection': return pitchDirectionQs(params);
    case 'stepSkip': return stepSkipQs(params);
    case 'echo': return echoQs(params);
    default: return [];
  }
}

/** Rebuild a question from a stored card id, for mixed review. */
export function questionFromCard(id) {
  const [type, a, b] = id.split(':');
  try {
    if (type === 'note') return noteQ(a, +b);
    if (type === 'int') return intervalQ(a, +b);
    if (type === 'chord') {
      // Offer the chord kinds of the same family that this person has met, at least two.
      const fam = ['maj', 'min', 'dim', 'aug'].includes(a) ? ['maj', 'min', 'dim', 'aug'] : ['maj7', 'dom7', 'min7', 'm7b5', 'dim7'];
      if (!fam.includes(a)) return null;
      const set = fam.filter((x) => x === a || card(`chord:${x}`));
      for (const x of fam) if (set.length < 2 && !set.includes(x)) set.push(x);
      return chordQs({ qualities: set }).find((c) => c.cardId === id) || null;
    }
    if (type === 'key') return keySigQs({ maxAcc: 7, minor: a === 'min' }).find((q) => q.cardId === id) || null;
    if (type === 'deg') return degreeQs({ key: a })[+b - 1];
  } catch { /* unknown card */ }
  return null;
}

/**
 * opts: { title, questions, id (item id for mastery), back, banner, mixed (array of questions in fixed order) }
 */
export function mountDrill(root, opts) {
  const qs = opts.questions;
  if (!qs || !qs.length) {
    root.innerHTML = `<section class="page"><div class="panel empty">This drill has no questions. <a href="${esc(opts.back || '#/practice')}">Back</a></div></section>`;
    return () => {};
  }
  const total = opts.mixed ? Math.min(qs.length, 30) : ROUND;
  let n = 0, right = 0, q = null, shownAt = 0, missed = false, locked = false;
  const marks = [];
  const t0 = performance.now();
  const clock = practiceClock();
  // Timers belong to this drill; they are cleared when it unmounts so they cannot act on the next screen.
  let dead = false;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); };
  const chooser = opts.mixed ? null : picker(qs);
  let base = null;

  root.innerHTML = `
  ${opts.banner || ''}
  <section class="page drill-page">
    <div class="page-head">
      <div><a class="btn ghost" href="${esc(opts.back || '#/practice')}">${icon('back')}<span>Back</span></a>
      <h1 style="margin-top:4px">${esc(opts.title)}</h1>
      <p>${esc(opts.subtitle || 'Answer on the piano. Wrong answers come back sooner; right ones fade out to longer gaps.')}</p></div>
      <div class="tally" id="tally" aria-label="Answers"></div>
    </div>
    <div class="drill">
      <div class="panel flash">
        <div class="prompt" id="prompt"></div>
        <div class="stage" id="stage"></div>
        <div class="choices" id="choices"></div>
        <div class="feedback" id="fb" role="status"></div>
        <div style="display:flex;gap:10px">
          <button class="btn" id="replay" hidden>${icon('sound')}<span>Hear again</span></button>
          <button class="btn" id="skip">I don’t know</button>
        </div>
      </div>
      <div class="side">
        <div class="panel"><div class="stat-row"><span>Question</span><b id="count">1 / ${total}</b></div><div class="stat-row"><span>Correct</span><b id="score">–</b></div></div>
        <p class="muted small">Mastery: ${opts.mixed ? 'review keeps each item fresh.' : '90% or better over 20 answers.'}</p>
      </div>
    </div>
    <div id="kb" class="kb compact" style="margin-top:18px"></div>
  </section>`;
  const $ = (s) => root.querySelector(s);
  let kb = keyboard($('#kb'), { lo: 48, hi: 84 });

  function tally() {
    $('#tally').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${marks[i] || ''}"></i>`).join('');
    $('#count').textContent = `${Math.min(n + 1, total)} / ${total}`;
    $('#score').textContent = n ? pct(right / n) : '–';
  }

  function ask() {
    if (n >= total) return finish();
    base = opts.mixed ? qs[n] : chooser.next();
    q = base.fresh ? { ...base, ...base.fresh() } : base;
    missed = false; locked = false;
    $('#prompt').textContent = q.prompt;
    $('#fb').textContent = ''; $('#fb').className = 'feedback';
    $('#stage').innerHTML = '';
    if (q.show) q.show($('#stage'));
    $('#replay').hidden = !q.play;
    if (q.play) later(() => q.play(), 250);
    if (q.kbRange) {
      const [lo, hi] = q.kbRange;
      kb.destroy();
      kb = keyboard($('#kb'), { lo: Math.max(21, Math.min(lo, 48)), hi: Math.min(108, Math.max(hi, lo + 24)) });
    }
    kb.hint(q.hint || []);
    kb.position?.(q.labels ? [q.labels] : []);   // the keys that can be the answer, named
    $('#choices').innerHTML = q.choices ? q.choices.map(([v, l]) => `<button class="btn" data-v="${esc(v)}">${esc(l)}</button>`).join('') : '';
    // Response time runs from when the asked-about sound starts, not from when the screen changed.
    shownAt = performance.now() + (q.play ? 250 + (q.lead || 0) * 1000 : 0);
    tally();
  }

  function answer(val) {
    if (locked) return;
    const ok = q.check(val);
    // Playing the given reference note (the root or the home note) to get your bearings is not an answer.
    if (!ok && typeof val === 'number' && (q.hint || []).includes(val)) return;
    if (ok) {
      locked = true;
      if (!missed) { right++; grade(q.cardId, qualityFrom(true, performance.now() - shownAt)); }   // a miss was already graded
      marks[n] = missed ? 'bad' : 'ok';
      $('#fb').textContent = (missed ? 'Now you have it: ' : 'Yes. ') + q.answer;
      $('#fb').className = 'feedback ok';
      n++;
      later(ask, missed ? 1600 : 900);
    } else {
      if (!missed) { grade(q.cardId, 1); chooser?.missed(base); }
      missed = true;
      if (typeof val === 'number') kb.flash(val, 'is-bad');
      $('#fb').textContent = q.onWrong ? q.onWrong(val) : q.kind === 'choose' ? 'Not quite. Listen again.' : `Not that one${typeof val === 'number' ? ` (${noteName(val)})` : ''}. Try again.`;
      $('#fb').className = 'feedback bad';
      if (q.play && q.kind === 'choose') later(() => q.play(), 500);
      if (q.replay) later(() => q.replay(), 700);   // hear the asked note again, right after your wrong one
    }
    tally();
  }

  function finish() {
    const acc = right / total;
    if (opts.id && acc >= 0.9) update((s) => { s.items[opts.id] = { ...(s.items[opts.id] || {}), done: true, best: { acc } }; });
    $('#prompt').textContent = acc >= 0.9 ? 'Mastered.' : 'Round complete.';
    const extra = opts.onRound?.(acc);
    $('#stage').innerHTML = `<p class="prose" style="text-align:center">${pct(acc)} correct. ${extra ? esc(extra) : acc >= 0.9 ? 'These items now return on a spaced schedule.' : 'The ones you missed will come back first. Another round?'}</p>`;
    $('#choices').innerHTML = `<button class="btn primary" id="again">${icon('again')}<span>Another round</span></button>${opts.after || ''}`;
    $('#fb').textContent = '';
    $('#replay').hidden = true; $('#skip').hidden = true;
    $('#again').onclick = () => { if (opts.restart) return opts.restart(); n = 0; right = 0; marks.length = 0; chooser?.reset(); $('#skip').hidden = false; ask(); };
    opts.onComplete?.(acc);
  }

  const off = input.on('noteon', ({ midi }) => { if (q && q.kind === 'play' && n < total) answer(midi); });
  $('#choices').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b && q && q.kind === 'choose') answer(b.dataset.v); });
  $('#replay').onclick = () => q?.play?.();
  $('#skip').onclick = () => {
    if (!q || locked) return;
    q.replay?.();
    if (!missed) { grade(q.cardId, 0); chooser?.missed(base); }
    marks[n] = 'bad'; locked = true;
    $('#fb').textContent = 'Answer: ' + q.answer; $('#fb').className = 'feedback bad';
    if (q.check && q.kind === 'play' && q.hint === undefined) { /* nothing */ }
    n++; tally(); later(ask, 2000);
  };
  ask();

  return () => { dead = true; timers.forEach(clearTimeout); off(); kb.destroy(); clock.stop(); };
}
