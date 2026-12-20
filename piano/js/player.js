// Practice engine: wait mode (the music waits for you) and tempo mode (play with the metronome).
import { input } from './input.js';
import { Metronome, audio, playNote, audioToPerf, timingOffset } from './audio.js';
import { timeline, otherHandEvents, barBeats } from './exercise.js';

export class Player {
  /**
   * @param ex normalised exercise
   * @param view handle from renderExercise
   * @param kb keyboard handle (optional)
   * @param opts { hands, mode: 'wait'|'tempo', bpm, metronome, accompany, volume, onStep, onDone, onCount }
   */
  constructor(ex, view, kb, opts) {
    this.ex = ex; this.view = view; this.kb = kb;
    this.o = { hands: 'both', mode: 'wait', bpm: ex.startTempo, metronome: true, accompany: true, volume: 0.6, ...opts };
    this.steps = timeline(ex, this.o.hands);
    this.off = [];
    this.running = false;
  }

  start() {
    this.stop();
    this.view.clearMarks();
    this.running = true;
    this.res = { total: 0, hits: 0, misses: 0, extras: 0, timingErr: [], cleanSteps: 0 };
    this.steps.forEach((s) => (this.res.total += s.notes.length));
    this.t0 = null;
    if (this.o.mode === 'wait') this.startWait(); else this.startTempo();
  }

  stop() {
    this.running = false;
    this.off.forEach((f) => f());
    this.off = [];
    if (this.met) this.met.stop();
    cancelAnimationFrame(this.raf);
    this.stopAccomp?.forEach((s) => s());
    this.stopAccomp = [];
    this.kb?.hint([]);
  }

  // ---------- wait mode ----------
  startWait() {
    this.i = 0;
    this.stepState = { hit: new Set(), wrong: 0 };
    this.showStep();
    this.off.push(input.on('noteon', (e) => this.onWaitNote(e)));
  }
  showStep() {
    const st = this.steps[this.i];
    if (!st) return this.finish();
    this.view.mark(st, 'n-cur');
    this.kb?.hint(this.o.showHints === false ? [] : st.notes.map((n) => n.midi));
    this.o.onStep?.(this.i, this.steps.length, this.view.stepBox(st));
  }
  onWaitNote({ midi }) {
    if (!this.running) return;
    if (this.t0 == null) this.t0 = performance.now();
    const st = this.steps[this.i];
    if (!st) return;
    const expected = st.notes.map((n) => n.midi);
    if (expected.includes(midi)) {
      this.stepState.hit.add(midi);
      if (expected.every((m) => this.stepState.hit.has(m))) {
        const clean = this.stepState.wrong === 0;
        this.view.mark(st, clean ? 'n-ok' : 'n-late');
        this.res.hits += clean ? expected.length : 0;
        this.res.misses += clean ? 0 : expected.length;
        if (clean) this.res.cleanSteps++;
        this.i++;
        this.stepState = { hit: new Set(), wrong: 0 };
        this.showStep();
      }
    } else {
      this.stepState.wrong++;
      this.res.extras++;
      this.kb?.flash(midi, 'is-bad');
      this.view.mark(st, 'n-bad');
      setTimeout(() => this.running && this.steps[this.i] === st && this.view.mark(st, 'n-cur'), 350);
    }
  }

  // ---------- tempo mode ----------
  async startTempo() {
    const ac = audio();
    // Android lets the audio clock sleep; times read from a sleeping clock are wrong.
    if (ac.state !== 'running') { try { await ac.resume(); } catch {} }
    if (!this.running) return;
    const bpm = this.o.bpm;
    const spb = 60 / bpm;
    const countBeats = barBeats(this.ex.time);
    // In x/8 time the click is on the dotted quarter, so a bar of count-in has fewer clicks.
    const countClicks = this.ex.time[1] === 8 ? Math.round(countBeats / 1.5) : countBeats;
    const startAt = ac.currentTime + 0.25;
    this.met = new Metronome({
      bpm, beatsPerBar: this.ex.time[1] === 8 ? this.ex.time[0] / 3 : this.ex.time[0],
      volume: this.o.volume, audible: this.o.metronome,
      onBeat: (b) => { this.o.onCount?.(b < countClicks ? countClicks - b : 0); this.o.onBeat?.(b); },
      // Re-anchor the score to every click as it is scheduled: the same measurement the
      // timing check uses, so the two agree even if the first estimate was off.
      onSchedule: (b, at) => this.anchor(at + (countBeats - b * clickQ) * this.msPerBeat + timingOffset()),
    });
    const clickQ = this.ex.time[1] === 8 ? 1.5 : 1;   // quarter notes per click
    this.anchors = [];
    // In 6/8 the metronome clicks dotted quarters; keep quarter maths for the score.
    if (this.ex.time[1] === 8) this.met.bpm = bpm / 1.5;
    this.msPerBeat = spb * 1000;
    const musicStart = startAt + countBeats * spb;
    // When the first beat is heard, shifted by this tablet's measured key-to-app delay.
    // anchor() refines this from every click.
    this.t0 = audioToPerf(musicStart) + timingOffset();
    this.expect = [];
    this.met.start(startAt);

    // Expected notes, as offsets from the first beat (absolute time is this.t0 + x.t).
    this.steps.forEach((st, si) => st.notes.forEach((n) => this.expect.push({ ...n, si, t: st.beat * this.msPerBeat, done: false })));
    this.stepResult = this.steps.map((s) => ({ need: s.notes.length, ok: 0, bad: false }));

    // Accompaniment: the app plays the other hand.
    this.stopAccomp = [];
    if (this.o.accompany) {
      otherHandEvents(this.ex, this.o.hands).forEach((ev) => ev.notes.forEach((m) => {
        this.stopAccomp.push(playNote(m, { velocity: 55, when: musicStart + ev.beat * spb, duration: ev.d * spb * 0.95 }));
      }));
    }

    this.off.push(input.on('noteon', (e) => this.onTempoNote(e)));
    const endBeat = this.ex.length + 0.5;
    const loop = () => {
      if (!this.running) return;
      const now = performance.now();
      const beat = (now - this.t0) / this.msPerBeat;
      // Cursor follows the beat.
      let cur = -1;
      for (let i = 0; i < this.steps.length; i++) if (this.steps[i].beat <= beat + 0.02) cur = i;
      if (cur !== this.cur && cur >= 0) {
        this.cur = cur;
        this.o.onStep?.(cur, this.steps.length, this.view.stepBox(this.steps[cur]));
        this.kb?.hint(this.o.showHints === false ? [] : (this.steps[cur + 1] || this.steps[cur]).notes.map((n) => n.midi));
      }
      // Expire unplayed notes.
      const win = this.window();
      this.expect.forEach((x) => {
        if (!x.done && now > this.t0 + x.t + win) { x.done = true; x.missed = true; this.res.misses++; this.stepResult[x.si].bad = true; this.paint(x.si); }
      });
      if (beat > endBeat) return this.finish();
      this.raf = requestAnimationFrame(loop);
    };
    this.cur = -1;
    this.raf = requestAnimationFrame(loop);
  }
  anchor(t0) {
    const a = this.anchors;
    a.push(t0);
    if (a.length > 8) a.shift();
    const s = [...a].sort((x, y) => x - y);
    this.t0 = s[s.length >> 1];
  }
  window() { return Math.max(160, Math.min(320, this.msPerBeat * 0.35)); }
  // A note counts as on time within this many ms of the beat; beyond it, it is marked late or early.
  clean() { return Math.max(100, Math.min(180, this.msPerBeat * 0.18)); }
  onTempoNote({ midi, time }) {
    if (!this.running) return;
    const win = this.window();
    let best = null;
    for (const x of this.expect) {
      if (x.done || x.midi !== midi) continue;
      const dt = time - (this.t0 + x.t);
      if (Math.abs(dt) <= win && (!best || Math.abs(dt) < Math.abs(best.dt))) best = { x, dt };
    }
    if (best) {
      best.x.done = true;
      this.res.hits++;
      this.res.timingErr.push(best.dt);
      const sr = this.stepResult[best.x.si];
      sr.ok++;
      if (Math.abs(best.dt) > this.clean()) sr.late = true;
      this.paint(best.x.si);
    } else if (time > this.t0 - this.msPerBeat * 0.5) {
      this.res.extras++;
      this.kb?.flash(midi, 'is-bad');
    }
  }
  paint(si) {
    const sr = this.stepResult[si];
    const st = this.steps[si];
    if (sr.bad) this.view.mark(st, 'n-bad');
    else if (sr.ok === sr.need) this.view.mark(st, sr.late ? 'n-late' : 'n-ok');
  }

  finish() {
    if (!this.running) return;
    const r = this.res;
    const denom = r.total + r.extras * 0.5;
    const acc = denom ? r.hits / denom : 0;
    const errs = r.timingErr;
    const meanAbs = errs.length ? errs.reduce((s, x) => s + Math.abs(x), 0) / errs.length : 0;
    const bias = errs.length ? errs.reduce((s, x) => s + x, 0) / errs.length : 0;
    const result = {
      mode: this.o.mode, hands: this.o.hands, bpm: this.o.bpm,
      acc: Math.max(0, Math.min(1, acc)), hits: r.hits, misses: r.misses, extras: r.extras, total: r.total,
      timingMs: Math.round(meanAbs), biasMs: Math.round(bias),
      seconds: this.t0 ? (performance.now() - this.t0) / 1000 : 0,
    };
    this.stop();
    this.o.onDone?.(result);
  }
}
