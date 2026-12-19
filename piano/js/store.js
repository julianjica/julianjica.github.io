// Persistent state in localStorage, with export/import.

const KEY = 'keyed.v1';

const DEFAULT = () => ({
  version: 1,
  created: Date.now(),
  settings: {
    dailyMinutes: 60,
    soundWhenMidi: false,   // the piano makes its own sound
    screenSound: true,
    metronome: true,
    metronomeVolume: 0.6,
    showNoteNames: false,
    midiInput: null,         // preferred device id
  },
  items: {},     // itemId -> { done, best: {acc, tempo}, attempts, stage, updated }
  tempo: {},     // exerciseId -> { secure, attempts, history: [[ts, tempo, acc]] }
  cards: {},     // srs card id -> { due, ivl, ease, reps, lapses, last }
  log: {},       // 'YYYY-MM-DD' -> minutes practised
  plan: null,    // today's plan cache { date, blocks }
  onboarded: false,
});

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT();
    return merge(DEFAULT(), JSON.parse(raw));
  } catch {
    return DEFAULT();
  }
}
function merge(base, saved) {
  const out = { ...base, ...saved };
  out.settings = { ...base.settings, ...(saved.settings || {}) };
  return out;
}

let saveTimer = null;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
  }, 150);
  listeners.forEach((fn) => fn(state));
}

export const get = () => state;
export function update(fn) { fn(state); save(); }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function today(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function addMinutes(min) {
  update((s) => { const k = today(); s.log[k] = Math.round(((s.log[k] || 0) + min) * 10) / 10; });
}

export function itemState(id) { return state.items[id] || null; }
export function setItem(id, patch) {
  update((s) => { s.items[id] = { ...(s.items[id] || { attempts: 0 }), ...patch, updated: Date.now() }; });
}

export function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `keyed-progress-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function importJSON(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || typeof data.items !== 'object') throw new Error('This file is not a Keyed progress export.');
  state = merge(DEFAULT(), data);
  save();
}

export function reset() { state = DEFAULT(); save(); }

/** Practice streak in days, counting today if practised, else from yesterday. */
export function streak() {
  let n = 0;
  const d = new Date();
  if (!state.log[today(d)]) d.setDate(d.getDate() - 1);
  while (state.log[today(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
