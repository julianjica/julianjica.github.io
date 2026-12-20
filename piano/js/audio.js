// Web Audio: a light piano-like synth for demos and the on-screen keyboard, plus a metronome.

let ctx = null;
let master = null;

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const voices = new Map();

/** Start a note; returns a stop function. `when` is AudioContext time. */
export function playNote(midi, { velocity = 80, when = 0, duration = null } = {}) {
  const ac = audio();
  const t = Math.max(ac.currentTime, when || ac.currentTime);
  const v = (velocity / 127) * 0.32;
  const out = ac.createGain();
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(9000, freq(midi) * 7), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq(midi) * 2), t + 1.2);
  filter.connect(out).connect(master);
  // Partials with slightly detuned upper harmonics give a struck-string colour.
  const partials = [[1, 1], [2, 0.42], [3, 0.18], [4, 0.09], [5.02, 0.04]];
  const oscs = partials.map(([h, a]) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = freq(midi) * h;
    g.gain.value = a;
    o.connect(g).connect(filter);
    o.start(t);
    return o;
  });
  const decay = midi < 48 ? 3.2 : midi < 72 ? 2.2 : 1.4;
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(v, t + 0.006);
  out.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0008, t + decay);
  const stop = (at = ac.currentTime) => {
    // Stopped before it started (e.g. accompaniment after Stop): never sound it.
    if (at < t) { oscs.forEach((o) => { try { o.stop(at); } catch {} }); out.disconnect(); return; }
    const s = Math.max(at, t + 0.02);
    out.gain.cancelScheduledValues(s);
    out.gain.setTargetAtTime(0, s, 0.06);
    oscs.forEach((o) => o.stop(s + 0.4));
  };
  if (duration != null) stop(t + duration);
  else oscs.forEach((o) => o.stop(t + decay + 0.1));
  return stop;
}

export function noteStart(midi, velocity) {
  noteStop(midi);
  voices.set(midi, playNote(midi, { velocity }));
}
export function noteStop(midi) {
  const s = voices.get(midi);
  if (s) { s(); voices.delete(midi); }
}

export function click(when, accent = false, volume = 0.6) {
  const ac = audio();
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1760 : 1175;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.25 * volume, when + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + 0.06);
}

/** Converts between AudioContext time and performance.now() ms. */
/**
 * performance.now() time at which audio scheduled for AudioContext time `t` is actually heard.
 * Tablets put 50-200 ms between scheduling a sound and the speaker playing it, so the
 * output latency is included: notes are judged against the click you hear, not the one scheduled.
 */
export function audioToPerf(t) {
  const ac = audio();
  const naive = performance.now() + (t - ac.currentTime) * 1000;
  const lat = outputLatencyMs();
  return naive + lat;
}

/** Best estimate of the delay between scheduling and hearing, in ms. */
export function outputLatencyMs() {
  const ac = audio();
  if (ac.getOutputTimestamp && ac.state === 'running') {
    const ts = ac.getOutputTimestamp();
    if (ts && ts.performanceTime > 0 && ts.contextTime > 0) {
      // Sample at ts.contextTime is heard at ts.performanceTime.
      const heardNow = ts.performanceTime + (ac.currentTime - ts.contextTime) * 1000;
      const lat = heardNow - performance.now();
      if (lat >= 0 && lat < 500) return lat;
    }
  }
  const lat = ((ac.outputLatency || 0) + (ac.baseLatency || 0)) * 1000;
  return lat >= 0 && lat < 500 ? lat : 0;
}

// Measured gap between a key press on the piano and the app receiving it, plus any rest of the
// audio delay the browser does not report. One value per tablet, set by the timing check.
const OFFSET_KEY = 'keyed.device.timingOffset';
export function timingOffset() { const v = +localStorage.getItem(OFFSET_KEY); return Number.isFinite(v) ? v : 0; }
export function setTimingOffset(ms) { localStorage.setItem(OFFSET_KEY, String(Math.round(ms))); }

/**
 * Metronome with lookahead scheduling.
 * onBeat(beatIndex, perfTimeMs) fires (roughly on time) for visual sync.
 */
export class Metronome {
  constructor({ bpm = 60, beatsPerBar = 4, volume = 0.6, audible = true, onBeat = null, onSchedule = null } = {}) {
    Object.assign(this, { bpm, beatsPerBar, volume, audible, onBeat, onSchedule });
    this.timer = null;
    this.pending = [];
  }
  start(startAt = null) {
    const ac = audio();
    this.stop();
    this.next = startAt ?? ac.currentTime + 0.12;
    this.beat = 0;
    this.t0 = this.next;
    const tick = () => {
      while (this.next < ac.currentTime + 0.12) {
        const b = this.beat;
        if (this.audible) click(this.next, b % this.beatsPerBar === 0, this.volume);
        const at = audioToPerf(this.next);
        // Called as each click is scheduled (about 0.1 s ahead), with the time it will be heard.
        if (this.onSchedule && ac.state === 'running') this.onSchedule(b, at);
        if (this.onBeat) { this.pending.push(setTimeout(() => this.onBeat(b, at), Math.max(0, at - performance.now()))); if (this.pending.length > 16) this.pending.shift(); }
        this.next += 60 / this.bpm;
        this.beat++;
      }
    };
    tick();
    this.timer = setInterval(tick, 25);
    return audioToPerf(this.t0);
  }
  stop() { clearInterval(this.timer); this.timer = null; (this.pending || []).forEach(clearTimeout); this.pending = []; }
  get running() { return !!this.timer; }
}
