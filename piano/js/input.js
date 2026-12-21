// One note-event pipeline for USB-MIDI, the on-screen keyboard and the computer keyboard.

const handlers = { noteon: new Set(), noteoff: new Set(), status: new Set(), pedal: new Set() };
const held = new Set();
let pedalDown = false;

export const input = {
  on(type, fn) { handlers[type].add(fn); return () => handlers[type].delete(fn); },
  held,
  status: { supported: 'requestMIDIAccess' in navigator, connected: false, devices: [], error: null },
};

function emit(type, ev) { handlers[type].forEach((fn) => { try { fn(ev); } catch (e) { console.error(e); } }); }

export function noteOn(midi, velocity = 80, source = 'screen', time = performance.now(), lag = 0) {
  held.add(midi);
  emit('noteon', { midi, velocity, time, source, lag });
}
export function noteOff(midi, source = 'screen', time = performance.now()) {
  held.delete(midi);
  emit('noteoff', { midi, time, source });
}

// ---------- Web MIDI ----------
let access = null;

function refreshDevices() {
  const devices = [];
  if (access) access.inputs.forEach((inp) => devices.push({ id: inp.id, name: inp.name || 'MIDI device', state: inp.state }));
  input.status.devices = devices;
  input.status.outputs = [];
  if (access) access.outputs.forEach((o) => input.status.outputs.push({ name: o.name || 'MIDI output', state: o.state }));
  input.status.checkedAt = Date.now();
  input.status.connected = devices.some((d) => d.state === 'connected');
  emit('status', input.status);
}

function attach() {
  access.inputs.forEach((inp) => {
    inp.onmidimessage = (msg) => {
      const [st, d1, d2] = msg.data;
      const cmd = st & 0xf0;
      // timeStamp should be on the performance.now() clock. Some Android builds stamp messages
      // oddly; if the stamp is missing, in the future or far in the past, use the arrival time.
      const now = performance.now();
      const lag = msg.timeStamp ? now - msg.timeStamp : 0;
      const t = msg.timeStamp && lag >= 0 && lag < 150 ? msg.timeStamp : now;
      if (cmd === 0x90 && d2 > 0) noteOn(d1, d2, 'midi', t, Math.round(lag));
      else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1, 'midi', t);
      else if (cmd === 0xb0 && d1 === 64) {
        // Pedals send a stream of values; report only presses and releases.
        const down = d2 >= 64;
        if (down !== pedalDown) { pedalDown = down; emit('pedal', { down, time: t }); }
      }
    };
  });
}

export async function connectMIDI() {
  if (!input.status.supported) {
    input.status.error = 'This browser has no Web MIDI. Use Chrome on Android.';
    emit('status', input.status);
    return input.status;
  }
  try {
    access = await navigator.requestMIDIAccess({ sysex: false });
    access.onstatechange = () => { attach(); refreshDevices(); };
    attach();
    input.status.error = null;
    refreshDevices();
  } catch (e) {
    input.status.error = e && (e.name === 'SecurityError' || e.name === 'NotAllowedError')
      ? 'MIDI permission was refused. Allow MIDI for this site in Chrome’s site settings.'
      : 'Could not open MIDI: ' + (e.message || e);
    emit('status', input.status);
  }
  return input.status;
}

// ---------- Computer keyboard (for testing without a piano) ----------
// Two rows like a piano: a w s e d f t g y h u j k o l p ; → C4…E5. Z/X shift octave.
const KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
let kbOctave = 0;
const kbDown = new Map();
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const k = e.key.toLowerCase();
  if (k === 'z') { kbOctave = Math.max(-3, kbOctave - 1); return; }
  if (k === 'x') { kbOctave = Math.min(3, kbOctave + 1); return; }
  if (k in KEYMAP) {
    const midi = 60 + KEYMAP[k] + kbOctave * 12;
    kbDown.set(k, midi);
    noteOn(midi, 80, 'keys');
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (kbDown.has(k)) { noteOff(kbDown.get(k), 'keys'); kbDown.delete(k); }
});
