// Sheet music rendering with VexFlow (global `Vex`, vendored in lib/vexflow.js).
import { vfKey, keyInfo, midiFromName } from './theory.js';
import { barsOf, barBeats } from './exercise.js';

const VF = () => window.Vex.Flow;

const DUR = { 4: 'w', 3: 'hd', 2: 'h', 1.5: 'qd', 1: 'q', 0.75: '8d', 0.5: '8', 0.375: '16d', 0.25: '16', 0.125: '32' };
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
    const sorted = [...ev.notes].sort((a, b) => a - b);
    note = new F.StaveNote({ clef, keys: sorted.map((m) => vfKey(m, key)), duration: dur, auto_stem: true });
    if (ev.finger && opts.fingering) {
      const f = new F.FretHandFinger(String(ev.finger));
      f.setPosition(clef === 'bass' ? F.Modifier.Position.BELOW : F.Modifier.Position.ABOVE);
      note.addModifier(f, clef === 'bass' ? 0 : sorted.length - 1);
    }
  }
  if (dur.endsWith('d')) F.Dot.buildAndAttach([note], { all: true });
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
        beams.push(...F.Beam.generateBeams(notes.filter((n) => !n.isRest()), groups ? { groups } : {}));
        voices.push({ v, stave });
        return v;
      };
      if (ts) build(tBars, 'treble', ts);
      if (bs) build(bBars, 'bass', bs);
      if (voices.length) {
        F.Accidental.applyAccidentals(voices.map((x) => x.v), keySpec(ex.key));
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
    /** Geometry of a timeline step in SVG units. */
    stepBox(step) {
      const n = noteRefs[step.notes[0].staff][step.notes[0].idx];
      const s = sysOfNote(n);
      return { x: n.getAbsoluteX() + 6, top: s.top, bottom: s.bottom };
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
 * A short line of music for lesson figures.
 * tokens: "C4:q", "C4+E4:h", "r:w", "F#4:8", "|" (bar line). Durations: w h q 8 hd qd.
 * labels: one text per note or rest, printed under it ('' for none).
 */
export function renderLine(container, { clef = 'treble', tokens = [], key = 'C', labels = [], time = null }) {
  const F = VF();
  container.innerHTML = '';
  const zoom = container.clientWidth > 520 ? 1.35 : 1.1;
  const width = Math.max(260, (container.clientWidth || 520) / zoom);
  const h = labels.some(Boolean) ? 150 : 124;
  const r = new F.Renderer(container, F.Renderer.Backends.SVG);
  r.resize(width, h);
  const ctx = r.getContext();
  const svg = container.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${h}`);
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  const st = new F.Stave(6, 10, width - 12).addClef(clef);
  if (key !== 'C') st.addKeySignature(key);
  if (time) st.addTimeSignature(time);
  st.setContext(ctx).draw();
  const restKey = clef === 'bass' ? 'd/3' : 'b/4';
  let li = 0;
  const tickables = tokens.map((t) => {
    if (t === '|') return new F.BarNote();
    const [pitch, dur = 'q'] = t.split(':');
    const rest = pitch === 'r';
    const keys = rest ? [restKey] : pitch.split('+').map((n) => vfKey(midiFromName(n), key));
    const n = new F.StaveNote({ clef, keys, duration: dur.replace('d', '') + (rest ? 'r' : '') });
    if (dur.endsWith('d')) F.Dot.buildAndAttach([n], { all: true });
    n.__label = labels[li++] || '';
    return n;
  });
  const voice = new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT).addTickables(tickables);
  F.Accidental.applyAccidentals([voice], key);
  const beams = F.Beam.generateBeams(tickables.filter((t) => t instanceof F.StaveNote));
  new F.Formatter().joinVoices([voice]).format([voice], width - st.getNoteStartX() - 24);
  voice.draw(ctx, st);
  beams.forEach((b) => b.setContext(ctx).draw());
  // Labels on one baseline under the staff, centred on each note.
  const y = st.getYForLine(4) + 44;
  tickables.forEach((n) => {
    if (!n.__label) return;
    const bb = n.getBoundingBox();
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', bb ? bb.getX() + bb.getW() / 2 : n.getAbsoluteX());
    t.setAttribute('y', y);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'fig-label');
    t.textContent = n.__label;
    svg.appendChild(t);
  });
}
