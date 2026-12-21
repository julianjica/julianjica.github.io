// Persistent state in localStorage, one record per person (profile), with export/import.
//   keyed.profiles   -> { list: [{ id, name, color, created }], current }
//   keyed.p.<id>     -> that person's progress, plan, review cards and settings
// The single-user record from before profiles (keyed.v1) becomes the first profile and is left in place as a backup.

const REG = 'keyed.profiles';
const LEGACY = 'keyed.v1';
const keyFor = (id) => `keyed.p.${id}`;
export const PROFILE_COLORS = ['#24405a', '#2c7650', '#9a5d08', '#5b4a86', '#2f6f73', '#7a4a2a'];

function readReg() {
  try {
    const r = JSON.parse(localStorage.getItem(REG));
    if (r && Array.isArray(r.list)) return r;
  } catch { /* fall through */ }
  const r = { list: [], current: null };
  const legacy = localStorage.getItem(LEGACY);
  if (legacy) {
    const id = newId();
    localStorage.setItem(keyFor(id), legacy);
    r.list.push({ id, name: 'Me', color: 0, created: Date.now() });
    r.current = id;
  }
  localStorage.setItem(REG, JSON.stringify(r));
  return r;
}
function writeReg() { localStorage.setItem(REG, JSON.stringify(reg)); }
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

let reg = readReg();
if (reg.current && !reg.list.some((p) => p.id === reg.current)) { reg.current = reg.list[0]?.id || null; writeReg(); }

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
    timing: 'relaxed',       // relaxed | standard | strict: how close to the click a note must land
    cursorMotion: 'glide',   // glide | jump: how the position marker moves through the music
    fingerNumbers: 'all',    // all | moves: finger numbers on every note, or only where the hand moves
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
  if (!reg.current) return DEFAULT();
  try {
    const raw = localStorage.getItem(keyFor(reg.current));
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
  saveTimer = setTimeout(flush, 150);
  listeners.forEach((fn) => fn(state));
}

let frozen = false; // set while switching person, so nothing is written under the wrong profile
function flush() {
  clearTimeout(saveTimer);
  if (!reg.current || frozen) return;
  try { localStorage.setItem(keyFor(reg.current), JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
}
window.addEventListener('pagehide', flush);

// Practice time is counted by clocks that pause while the app is hidden, so time is logged
// even if Android closes the app in the background (it does not reliably send pagehide).
const clocks = new Set();
export function practiceClock() {
  const c = {
    since: document.visibilityState === 'hidden' ? null : performance.now(),
    bank() { if (c.since != null) { addMinutes((performance.now() - c.since) / 60000); c.since = null; } },
    stop() { c.bank(); clocks.delete(c); },
  };
  clocks.add(c);
  return c;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { clocks.forEach((c) => c.bank()); flush(); }
  else clocks.forEach((c) => { if (c.since == null) c.since = performance.now(); });
});

// ---------- profiles ----------
export const profiles = () => reg.list.slice();
export const currentProfile = () => reg.list.find((p) => p.id === reg.current) || null;

/** Raw saved record of any profile, for the picker's summary line. */
export function profileData(id) {
  if (id === reg.current) return state;
  try { return merge(DEFAULT(), JSON.parse(localStorage.getItem(keyFor(id)) || '{}')); } catch { return DEFAULT(); }
}

export function addProfile(name) {
  const used = new Set(reg.list.map((p) => p.color));
  const color = PROFILE_COLORS.findIndex((_, i) => !used.has(i));
  const p = { id: newId(), name: name.trim().slice(0, 30), color: color < 0 ? reg.list.length % PROFILE_COLORS.length : color, created: Date.now() };
  localStorage.setItem(keyFor(p.id), JSON.stringify(DEFAULT()));
  reg.list.push(p);
  writeReg();
  return p.id;
}
export function renameProfile(id, name) {
  const p = reg.list.find((x) => x.id === id);
  if (p && name.trim()) { p.name = name.trim().slice(0, 30); writeReg(); }
}
/** Deletes a person and all their progress. Returns true if it was the active profile. */
export function deleteProfile(id) {
  const wasCurrent = id === reg.current;
  if (wasCurrent) { clearTimeout(saveTimer); frozen = true; }
  localStorage.removeItem(keyFor(id));
  reg.list = reg.list.filter((p) => p.id !== id);
  if (wasCurrent) reg.current = null;
  writeReg();
  return wasCurrent;
}
/** Switches person. Saves the current one first, then reloads the app so every screen starts clean. */
export function useProfile(id, to = '#/today') {
  flush();
  frozen = true;
  reg.current = id;
  writeReg();
  sessionStorage.setItem('keyed.picked', '1');
  location.hash = to;
  location.reload();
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
  const blob = new Blob([JSON.stringify({ ...state, profileName: currentProfile()?.name || '' }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const who = (currentProfile()?.name || 'progress').replace(/[^\w-]+/g, '-').toLowerCase();
  a.download = `keyed-${who}-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Reads a backup file; returns the data without applying it. */
export async function readBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { data = null; }
  const ok = isObj(data) && data.version === 1 && isObj(data.items)
    && ['cards', 'tempo', 'log', 'settings'].every((k) => data[k] === undefined || isObj(data[k]));
  if (!ok) throw new Error('This file is not a Keyed progress export.');
  return data;
}
export function applyBackup(data) {
  const { profileName, ...rest } = data;
  state = merge(DEFAULT(), rest);
  save(); flush();
}

/** Starts this profile over; settings such as daily time, sound and the piano are kept. */
export function reset() { const settings = state.settings; state = DEFAULT(); state.settings = settings; save(); }

/** Practice streak in days, counting today if practised, else from yesterday. */
export function streak() {
  let n = 0;
  const d = new Date();
  if (!state.log[today(d)]) d.setDate(d.getDate() - 1);
  while (state.log[today(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
