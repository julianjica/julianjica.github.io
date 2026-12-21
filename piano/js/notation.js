// Sheet music rendering with VexFlow (global `Vex`, vendored in lib/vexflow.js).
import { vfKey, keyInfo, midiFromName } from './theory.js';
import { barsOf, barBeats } from './exercise.js';

const VF = () => window.Vex.Flow;

const DUR = { 4: 'w', 3.5: 'hdd', 3: 'hd', 2: 'h', 1.75: 'qdd', 1.5: 'qd', 1: 'q', 0.875: '8dd', 0.75: '8d', 0.5: '8', 0.375: '16d', 0.25: '16', 0.125: '32' };
const dotsOf = (dur) => (/d+$/.exec(dur) || [''])[0].length;
const attachDots = (F, note, dur) => { for (let i = 0; i < dotsOf(dur); i++) F.Dot.buildAndAttach([note], { all: true }); };
// "Ab3" -> "ab/3": VexFlow key in the author's spelling.
const vfName = (n) => { const m = /^([A-Ga-g])(#{1,2}|b{1,2}|)(-?\d)$/.exec(n); return m ? `${m[1].toLowerCase()}${m[2]}/${m[3]}` : null; };
function vfDur(d) {
  const k = Object.keys(DUR).find((x) => Math.abs(parseFloat(x) - d) < 1e-6);
  return k ? DUR[k] : 'q';
}

function keySpec(key) {
  // VexFlow accepts 'C', 'G', 'Bb', 'F#m', etc.
  return key;
}

function makeNote(ev, clef, key, opts) {
  const F = VF();
  const dur = vfDur(ev.d);
  let note;
  if (ev.rest || !ev.notes.length) {
    note = new F.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: dur + 'r' });
  } else {
    const pairs = ev.notes.map((m, i) => ({ m, k: (ev.names && vfName(ev.names[i])) || vfKey(m, key) })).sort((a, b) => a.m - b.m);
    const sorted = pairs.map((p) => p.m);
    note = new F.StaveNote({ clef, keys: pairs.map((p) => p.k), duration: dur, auto_stem: true });
    // Finger numbers: 'all' on every note, 'moves' only where the hand starts or changes position.
    const show = opts.fingering === 'moves' ? ev.move === 'start' || ev.move === 'shift' || ev.move === 'cross' : !!opts.fingering;
    if (show) {
      const pos = clef === 'bass' ? F.Modifier.Position.BELOW : F.Modifier.Position.ABOVE;
      if (ev.fingers && ev.fingers.length === ev.notes.length && ev.notes.length > 1) {
        // A chord: every note's finger, stacked beside its note head.
        pairs.forEach((p, i) => {
          const f = ev.fingers[ev.notes.indexOf(p.m)];
          if (!f) return;
          const fm = new F.FretHandFinger(String(f));
          fm.setPosition(F.Modifier.Position.LEFT);
          note.addModifier(fm, i);
        });
      } else if (ev.finger) {
        const f = new F.FretHandFinger(String(ev.finger));
        f.setPosition(pos);
        note.addModifier(f, clef === 'bass' ? 0 : sorted.length - 1);
      }
    }
  }
  attachDots(F, note, dur);
  return note;
}

/**
 * Render an exercise. Returns a handle with per-step geometry for cursors and colouring.
 * opts: { hands, fingering, chords, maxBarsPerLine }
 */
export function renderExercise(container, ex, opts = {}) {
  const F = VF();
  const o = { hands: 'both', fingering: true, chords: true, ...opts };
  container.innerHTML = '';
  const zoom = o.zoom || (container.clientWidth > 700 ? 1.5 : 1.15);
  const width = Math.max(320, (container.clientWidth || 900) / zoom);
  const bClef = ex.bassClef || 'bass';
  const showT = ex.treble.length > 0;
  const showB = ex.bass.length > 0;
  const tBars = barsOf(ex.treble, ex.time);
  const bBars = barsOf(ex.bass, ex.time);
  const nBars = ex.bars;
  const accCount = Math.abs(keyInfo(ex.key).acc);
  const firstExtra = 70 + accCount * 11 + 26;
  const perLine = Math.max(1, Math.min(o.maxBarsPerLine || 4, Math.floor((width - firstExtra) / 190)));
  const lines = Math.ceil(nBars / perLine);
  const staffGap = 120;
  const sysH = (showT && showB ? staffGap + 110 : 120) + (o.chords && ex.chords ? 18 : 0);
  const top = o.chords && ex.chords ? 30 : 16;
  const height = lines * sysH + top + 10;

  const renderer = new F.Renderer(container, F.Renderer.Backends.SVG);
  renderer.resize(width, height);
  const ctx = renderer.getContext();
  const svg = container.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.height = 'auto';

  const noteRefs = { treble: [], bass: [] }; // idx -> StaveNote
  const systems = [];
  const chordMarks = [];

  for (let line = 0; line < lines; line++) {
    const y = top + line * sysH;
    let x = 10;
    const first = line * perLine;
    const last = Math.min(nBars, first + perLine);
    const barsHere = last - first;
    const avail = width - 20 - firstExtra;
    const barW = avail / barsHere;
    const sys = { top: y, bottom: y + sysH - 20, staves: [] };
    for (let b = first; b < last; b++) {
      const isFirst = b === first;
      const w = barW + (isFirst ? firstExtra : 0);
      const staves = [];
      let ts = null, bs = null;
      if (showT) {
        ts = new F.Stave(x, y, w);
        if (isFirst) { ts.addClef('treble').addKeySignature(keySpec(ex.key)); if (b === 0) ts.addTimeSignature(`${ex.time[0]}/${ex.time[1]}`); }
        if (b === nBars - 1) ts.setEndBarType(F.Barline.type.END);
        ts.setContext(ctx).draw();
        staves.push(ts);
      }
      if (showB) {
        bs = new F.Stave(x, y + (showT ? staffGap : 0), w);
        if (isFirst) { bs.addClef(bClef).addKeySignature(keySpec(ex.key)); if (b === 0) bs.addTimeSignature(`${ex.time[0]}/${ex.time[1]}`); }
        if (b === nBars - 1) bs.setEndBarType(F.Barline.type.END);
        bs.setContext(ctx).draw();
        staves.push(bs);
      }
      if (isFirst && ts && bs) {
        new F.StaveConnector(ts, bs).setType(F.StaveConnector.type.BRACE).setContext(ctx).draw();
        new F.StaveConnector(ts, bs).setType(F.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
      }
      if (ts && bs) new F.StaveConnector(ts, bs).setType(F.StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();

      const voices = [];
      const beams = [];
      const build = (bars, staff, stave) => {
        const clef = staff === 'bass' ? bClef : 'treble';
        const items = bars[b] || [];
        const notes = items.map(({ ev, idx, beat }) => {
          const n = makeNote(ev, clef, ex.key, o);
          n.__beat = beat;
          noteRefs[staff][idx] = n;
          return n;
        });
        if (!notes.length) return null;
        const v = new F.Voice({ num_beats: ex.time[0], beat_value: ex.time[1] }).setMode(F.Voice.Mode.SOFT);
        v.addTickables(notes);
        const groups = ex.time[1] === 8 ? [new F.Fraction(3, 8)] : undefined;
        // Rests stay in the list so beam groups are counted from the right beats; beams break at them.
        beams.push(...F.Beam.generateBeams(notes, groups ? { groups } : {}));
        voices.push({ v, stave });
        return v;
      };
      if (ts) build(tBars, 'treble', ts);
      if (bs) build(bBars, 'bass', bs);
      if (voices.length) {
        // Each hand keeps its own accidentals: a sharp in one staff says nothing about the other.
        voices.forEach(({ v }) => F.Accidental.applyAccidentals([v], keySpec(ex.key)));
        const fmt = new F.Formatter();
        voices.forEach(({ v }) => fmt.joinVoices([v]));
        const startX = Math.max(...voices.map(({ stave }) => stave.getNoteStartX()));
        voices.forEach(({ stave }) => stave.setNoteStartX(startX));
        fmt.format(voices.map((x) => x.v), Math.max(40, x + w - startX - 16));
        voices.forEach(({ v, stave }) => v.draw(ctx, stave));
        beams.forEach((bm) => bm.setContext(ctx).draw());
      }
      sys.staves.push(...staves);
      x += w;
    }
    systems.push(sys);
  }

  // Chord symbols above the treble staff.
  if (o.chords && ex.chords && ex.chords.length) {
    const all = [...noteRefs.treble, ...noteRefs.bass].filter(Boolean);
    ex.chords.forEach((c) => {
      const n = all.find((nn) => Math.abs(nn.__beat - c.beat) < 1e-6);
      if (!n) return;
      const sysIdx = Math.floor(Math.floor(c.beat / barBeats(ex.time) + 1e-6) / perLine);
      const yy = systems[sysIdx].top - 8 + 20;
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', n.getAbsoluteX());
      t.setAttribute('y', yy);
      t.setAttribute('class', 'chord-sym');
      t.textContent = c.name;
      svg.appendChild(t);
      chordMarks.push(t);
    });
  }

  // Dim the staff the learner is not playing.
  if (o.hands !== 'both') {
    const dim = o.hands === 'R' ? 'bass' : 'treble';
    noteRefs[dim].forEach((n) => n && n.getSVGElement() && n.getSVGElement().classList.add('n-dim'));
  }

  const sysOfNote = (n) => {
    const y = n.getStave().getYForLine(0);
    return systems.find((s) => y >= s.top - 5 && y <= s.bottom + 5) || systems[0];
  };

  return {
    svg, width, height, systems,
    note(staff, idx) { return noteRefs[staff][idx]; },
    el(staff, idx) { const n = noteRefs[staff][idx]; return n && n.getSVGElement(); },
    /** Every onset in the music, notes and rests, on both staves: { beat, x, top, bottom, right }. */
    track() {
      const m = new Map();
      [...noteRefs.treble, ...noteRefs.bass].forEach((n) => {
        if (!n) return;
        const k = Math.round(n.__beat * 1000), x = n.getAbsoluteX() + 6, e = m.get(k);
        if (e && e.x <= x) return;
        const s = sysOfNote(n);
        const right = Math.max(...s.staves.map((st) => st.getX() + st.getWidth())) - 4;
        m.set(k, { beat: n.__beat, x, top: s.top, bottom: s.bottom, right });
      });
      return [...m.values()].sort((a, b) => a.beat - b.beat);
    },
    /** Geometry of a timeline step in SVG units. */
    stepBox(step) {
      const n = noteRefs[step.notes[0].staff][step.notes[0].idx];
      const s = sysOfNote(n);
      const right = Math.max(...s.staves.map((st) => st.getX() + st.getWidth())) - 4;
      return { x: n.getAbsoluteX() + 6, top: s.top, bottom: s.bottom, right };
    },
    mark(step, cls) {
      step.notes.forEach(({ staff, idx }) => {
        const el = noteRefs[staff][idx] && noteRefs[staff][idx].getSVGElement();
        if (el) { el.classList.remove('n-cur', 'n-ok', 'n-bad', 'n-late'); if (cls) el.classList.add(cls); }
      });
    },
    clearMarks() { svg.querySelectorAll('.n-cur,.n-ok,.n-bad,.n-late').forEach((el) => el.classList.remove('n-cur', 'n-ok', 'n-bad', 'n-late')); },
  };
}

/** A single chord or note on one staff, for reading drills. */
export function renderFlash(container, { clef = 'treble', notes = [], key = 'C', width = 260 }) {
  const F = VF();
  container.innerHTML = '';
  const grand = clef === 'grand';
  const h = grand ? 250 : 150;
  const r = new F.Renderer(container, F.Renderer.Backends.SVG);
  r.resize(width, h);
  const ctx = r.getContext();
  const svg = container.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${h}`);
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  const mk = (cl, y, ns) => {
    const st = new F.Stave(10, y, width - 20).addClef(cl).addKeySignature(key);
    st.setContext(ctx).draw();
    if (!ns.length) return st;
    const note = new F.StaveNote({ clef: cl, keys: ns.map((m) => vfKey(m, key)), duration: 'w' });
    const v = new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT).addTickables([note]);
    F.Accidental.applyAccidentals([v], key);
    new F.Formatter().joinVoices([v]).format([v], width - st.getNoteStartX() - 30);
    v.draw(ctx, st);
    return st;
  };
  if (grand) {
    const t = mk('treble', 10, notes.filter((m) => m >= 60));
    const b = mk('bass', 120, notes.filter((m) => m < 60));
    new F.StaveConnector(t, b).setType(F.StaveConnector.type.BRACE).setContext(ctx).draw();
    new F.StaveConnector(t, b).setType(F.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
  } else {
    mk(clef, 20, notes);
  }
}

/**
 * A short example of music for lesson figures: one staff, or a grand staff when `bass` is given.
 * Tokens: "C4:q", "C4+E4+G4:h" (chord), "r:w" (rest), "F#4:8", "|" (bar line).
 *   Durations: w h q 8 16, with a trailing d for dotted (hd, qd, 8d).
 *   Suffixes: "~" ties to the next note; ".st" staccato, ".ac" accent, ".te" tenuto, ".fe" fermata (combine: ".st.ac").
 * labels / bassLabels: text under each note or rest of that staff, on one baseline ('' for none).
 * above: text over each treble note (chord symbols). slurs: "0-3,4-7" (treble note indexes; "b0-3" for bass).
 * dyn: labels are dynamics, set in bold italic.
 */
export function renderLine(container, o) {
  const F = VF();
  const { clef = 'treble', tokens = [], bass = null, key = 'C', labels = [], bassLabels = [], above = [], slurs = '', time = null, dyn = false } = o;
  container.innerHTML = '';
  const zoom = container.clientWidth > 520 ? 1.35 : 1.1;
  const width = Math.max(260, (container.clientWidth || 520) / zoom);
  const top = 10;
  const grand = Array.isArray(bass) && bass.length > 0;
  const gap = 150; // between staff tops, with room for labels
  const h = top + (grand ? gap : 0) + (labels.some(Boolean) || bassLabels.some(Boolean) ? 132 : 112);
  const r = new F.Renderer(container, F.Renderer.Backends.SVG);
  r.resize(width, h);
  const ctx = r.getContext();
  const svg = container.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${h}`);
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  const x0 = grand ? 16 : 6;
  const mkStave = (y, cl) => {
    const st = new F.Stave(x0, y, width - x0 - 6).addClef(cl);
    if (key !== 'C') st.addKeySignature(key);
    if (time) st.addTimeSignature(time);
    return st.setContext(ctx);
  };
  const st1 = mkStave(top, grand ? 'treble' : clef);
  const st2 = grand ? mkStave(top + gap, 'bass') : null;
  if (grand) {
    const sx = Math.max(st1.getNoteStartX(), st2.getNoteStartX());
    st1.setNoteStartX(sx); st2.setNoteStartX(sx);
  }
  st1.draw();
  if (st2) {
    st2.draw();
    new F.StaveConnector(st1, st2).setType(F.StaveConnector.type.BRACE).setContext(ctx).draw();
    new F.StaveConnector(st1, st2).setType(F.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
  }
  const ART = { st: 'a.', ac: 'a>', te: 'a-', fe: 'a@a' };
  // Keep the spelling the author wrote (Eb4 stays E-flat, D#4 stays D-sharp).
  const asWritten = (n) => { midiFromName(n); const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(n); return `${m[1].toLowerCase()}${m[2]}/${m[3]}`; };
  const build = (toks, cl, labs, ab) => {
    const restKey = cl === 'bass' ? 'd/3' : 'b/4';
    let li = 0;
    const notes = [];
    const ticks = toks.map((t) => {
      if (t === '|') return new F.BarNote();
      const tie = t.endsWith('~');
      const [core, ...mods] = t.replace(/~$/, '').split('.');
      const [pitch, dur = 'q'] = core.split(':');
      const rest = pitch === 'r';
      const keys = rest ? [restKey] : pitch.split('+').map(asWritten);
      const n = new F.StaveNote({ clef: cl, keys, duration: dur + (rest ? 'r' : ''), auto_stem: !rest });
      attachDots(F, n, dur);
      mods.forEach((m) => { if (ART[m]) n.addModifier(new F.Articulation(ART[m]).setPosition(m === 'fe' ? F.Modifier.Position.ABOVE : F.Modifier.Position.BELOW), 0); });
      n.__label = labs[li] || '';
      n.__above = ab[li] || '';
      n.__tie = tie && !rest;
      li++;
      notes.push(n);
      return n;
    });
    return { ticks, notes };
  };
  const a = build(tokens, grand ? 'treble' : clef, labels, above);
  const b = grand ? build(bass, 'bass', bassLabels, []) : null;
  const mkVoice = (ticks) => new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT).addTickables(ticks);
  const v1 = mkVoice(a.ticks);
  const v2 = b ? mkVoice(b.ticks) : null;
  F.Accidental.applyAccidentals([v1], key);
  if (v2) F.Accidental.applyAccidentals([v2], key);
  const bg = time && String(time).split('/')[1] === '8' ? { groups: [new F.Fraction(3, 8)] } : {};
  const beams = [...F.Beam.generateBeams(a.notes, bg), ...(b ? F.Beam.generateBeams(b.notes, bg) : [])];
  const fmt = new F.Formatter();
  fmt.joinVoices([v1]);
  if (v2) fmt.joinVoices([v2]);
  fmt.format(v2 ? [v1, v2] : [v1], width - st1.getNoteStartX() - 24);
  v1.draw(ctx, st1);
  if (v2) v2.draw(ctx, st2);
  beams.forEach((bm) => bm.setContext(ctx).draw());
  // Ties and slurs.
  const curves = (notes) => notes.forEach((n, i) => {
    if (!n.__tie) return;
    const nx = notes.slice(i + 1).find((m) => !m.isRest());
    if (nx) new F.StaveTie({ first_note: n, last_note: nx, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
  });
  curves(a.notes);
  if (b) curves(b.notes);
  String(slurs || '').split(',').filter(Boolean).forEach((sp) => {
    const onBass = sp.startsWith('b');
    const [i, j] = sp.replace(/^b/, '').split('-').map(Number);
    const list = onBass && b ? b.notes : a.notes;
    if (list[i] && list[j]) new F.Curve(list[i], list[j], { cps: [{ x: 0, y: 14 }, { x: 0, y: 14 }] }).setContext(ctx).draw();
  });
  // Text on fixed baselines, centred on each note.
  const put = (n, txt, y, cls) => {
    const bb = n.getBoundingBox();
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', bb ? bb.getX() + bb.getW() / 2 : n.getAbsoluteX());
    t.setAttribute('y', y);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', cls);
    t.textContent = txt;
    svg.appendChild(t);
  };
  const labCls = dyn ? 'fig-label dyn' : 'fig-label';
  a.notes.forEach((n) => { if (n.__label) put(n, n.__label, st1.getYForLine(4) + 44, labCls); if (n.__above) put(n, n.__above, st1.getYForLine(0) - 24, 'chord-sym'); });
  if (b) b.notes.forEach((n) => { if (n.__label) put(n, n.__label, st2.getYForLine(4) + 44, labCls); });
}
