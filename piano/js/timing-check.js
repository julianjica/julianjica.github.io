// Timing check: measures the gap between the click you hear and the key press the app receives,
// so tempo mode judges "on the beat" the way it sounds on this tablet with this piano.
import { Metronome, audio, outputLatencyMs, timingOffset, setTimingOffset } from './audio.js';
import { input } from './input.js';

const BPM = 80;
const LEAD = 4;      // clicks to listen to before playing
const PLAY = 12;     // clicks to play along with

const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function mountTimingCheck(el) {
  let met = null, off = null, done = null;
  const paint = (msg = '') => {
    const o = timingOffset();
    el.innerHTML = `
      <p class="muted small">Run this if tempo mode says you are early or late when you feel in time. Play any key on the piano with each click: listen to ${LEAD} clicks first, then play along with the next ${PLAY}.</p>
      <div class="tc-row"><button class="btn" id="tcGo">Start timing check</button>${o ? '<button class="btn ghost" id="tcReset">Reset</button>' : ''}</div>
      <p class="tc-status" aria-live="polite">${msg || (o ? `Allowing ${Math.abs(o)} ms ${o > 0 ? 'after' : 'before'} the click on this tablet.` : 'Not measured yet. Sound delay is allowed for automatically.')}</p>`;
    el.querySelector('#tcGo').onclick = run;
    const r = el.querySelector('#tcReset');
    if (r) r.onclick = () => { setTimingOffset(0); paint('Reset. The app now judges against the click alone.'); };
  };
  const status = (t) => { const s = el.querySelector('.tc-status'); if (s) s.textContent = t; };

  function stop() { met?.stop(); met = null; off?.(); off = null; clearTimeout(done); }

  function run() {
    stop();
    if (!input.status.connected) { paint('Connect the piano first: the check needs real key presses.'); return; }
    const clicks = [];
    const presses = [];
    el.querySelector('#tcGo').disabled = true;
    off = input.on('noteon', ({ time }) => presses.push(time));
    met = new Metronome({
      bpm: BPM, beatsPerBar: 4, volume: 0.8, audible: true,
      onBeat: (b, at) => {
        clicks[b] = at;
        status(b < LEAD ? `Listen… ${LEAD - b}` : `Play with the click: ${b - LEAD + 1} of ${PLAY}`);
      },
    });
    met.start(audio().currentTime + 0.3);
    const ms = 60000 / BPM;
    done = setTimeout(() => {
      met.stop();
      setTimeout(() => {
        stop();
        const heard = clicks.slice(LEAD, LEAD + PLAY).filter(Boolean);
        const dts = [];
        for (const p of presses) {
          let best = null;
          for (const c of heard) { const dt = p - c; if (Math.abs(dt) < ms * 0.4 && (best == null || Math.abs(dt) < Math.abs(best))) best = dt; }
          if (best != null) dts.push(best);
        }
        if (dts.length < 6) { paint(`Only ${dts.length} presses landed near a click. Try again and play one key with each click.`); return; }
        // Spread tells whether the measurement can be trusted.
        const m = median(dts);
        const spread = median(dts.map((d) => Math.abs(d - m)));
        if (spread > 60) { paint('Those presses were too uneven to measure. Try again, keeping a steady one key per click.'); return; }
        const offset = Math.max(-100, Math.min(250, m));
        setTimingOffset(offset);
        paint(`Done. The tablet's sound arrives ${Math.round(outputLatencyMs())} ms after it is sent, which the app allows for; your presses landed ${Math.abs(Math.round(m))} ms ${m >= 0 ? 'after' : 'before'} the click you hear, so that is now "on the beat".`);
      }, ms);
    }, (LEAD + PLAY) * ms + 400);
  }

  paint();
  return stop;
}
