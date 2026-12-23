// App shell: router, MIDI status, sound routing, service worker.
import { input, connectMIDI } from './input.js';
import { noteStart, noteStop } from './audio.js';
import { get, currentProfile, profiles } from './store.js';
import { session } from './session.js';
import * as V from './views/screens.js';
import { paintChip } from './views/screens.js';

const view = document.getElementById('view');
let cleanup = null;
let updateReady = false;
const CALM = new Set(['today', 'path', 'level', 'practice', 'pieces', 'progress', 'settings', 'connect', 'who']);

function route() {
  const [path, qs] = (location.hash.slice(1) || '/today').split('?');
  const query = new URLSearchParams(qs || '');
  const parts = path.split('/').filter(Boolean);
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  // A new version arrived: switch to it on the next move to a screen with nothing in progress.
  if (updateReady && CALM.has(parts[0] || 'today')) { location.reload(); return; }
  const nav = { today: 'today', session: 'today', path: 'path', level: 'path', item: 'path', practice: 'practice', drill: 'practice', gen: 'practice', improv: 'practice', review: 'today', break: 'today', pieces: 'pieces', piece: 'pieces', progress: 'progress', settings: 'settings', connect: 'settings', who: 'who' }[parts[0]] || 'today';
  const navKey = session.active() && ['item', 'gen', 'piece', 'drill', 'review', 'break', 'improv'].includes(parts[0]) ? 'today' : nav;
  document.querySelectorAll('[data-nav]').forEach((a) => (a.dataset.nav === navKey ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));

  // Who's practising: ask when nobody is chosen, and once per app launch when several people share the tablet.
  const needPick = !currentProfile() || (profiles().length > 1 && !sessionStorage.getItem('keyed.picked'));
  if (needPick && parts[0] !== 'who') { location.replace('#/who'); return; }
  paintChip();

  try {
    switch (parts[0]) {
      case 'who': V.whoView(view); break;
      case 'session': if (parts[1] === 'next') session.next(); else session.start(+parts[1]); return;
      case 'path': V.pathView(view); break;
      case 'level': V.levelView(view, parts[1]); break;
      case 'item': cleanup = V.itemView(view, decodeURIComponent(parts[1])); break;
      case 'gen': cleanup = V.genView(view, query); break;
      case 'piece': cleanup = V.pieceView(view, parts[1], query); break;
      case 'drill': cleanup = V.drillView(view, parts[1], query); break;
      case 'review': cleanup = V.reviewView(view); break;
      case 'practice': V.practiceView(view); break;
      case 'pieces': V.piecesView(view); break;
      case 'progress': V.progressView(view); break;
      case 'settings': cleanup = V.settingsView(view); break;
      case 'connect': cleanup = V.connectView(view); break;
      case 'break': cleanup = V.breakView(view); break;
      case 'improv': cleanup = V.improvView(view, parts[1]); break;
      default: V.todayView(view);
    }
  } catch (e) {
    console.error(e);
    view.innerHTML = `<section class="page"><div class="panel empty"><h2>Something went wrong on this screen.</h2><p>${String(e.message || e).replace(/</g, '&lt;')}</p><a class="btn" href="#/today">Back to Today</a></div></section>`;
  }
  view.scrollTop = 0;
}

// MIDI status in the rail.
function paintStatus() {
  const el = document.getElementById('midiStatus');
  const st = input.status;
  el.classList.toggle('is-on', st.connected);
  const dev = st.devices.find((d) => d.state === 'connected');
  el.querySelector('.label').textContent = st.connected ? (dev ? dev.name : 'Piano connected') : 'Piano not connected';
  el.title = el.querySelector('.label').textContent;
}
input.on('status', paintStatus);

// Sound: the piano sounds itself; the tablet sounds screen/computer-keyboard notes.
input.on('noteon', ({ midi, velocity, source }) => {
  const s = get().settings;
  if ((source === 'midi' && s.soundWhenMidi) || (source !== 'midi' && s.screenSound)) noteStart(midi, velocity);
});
input.on('noteoff', ({ midi }) => noteStop(midi));

window.addEventListener('hashchange', route);
function boot() {
  paintStatus();
  route();
  // Chrome remembers the MIDI permission; reconnect silently when it was granted.
  if (navigator.permissions && input.status.supported) {
    navigator.permissions.query({ name: 'midi' }).then((p) => { if (p.state === 'granted') connectMIDI(); }).catch(() => {});
  }
}
if (window.Vex) boot(); else window.addEventListener('load', boot);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;   // first install: this page is already current
    updateReady = true;
    const here = (location.hash.slice(1) || '/today').split('?')[0].split('/').filter(Boolean)[0] || 'today';
    if (CALM.has(here)) location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
