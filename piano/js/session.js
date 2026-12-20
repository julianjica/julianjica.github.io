// Runs today's plan block by block, with a countdown banner on every screen.
import { todaysPlan, markBlock } from './planner.js';
import { esc } from './ui.js';

let state = null; // { i, endsAt }

export const session = {
  active: () => !!state,
  current() { return state ? todaysPlan().blocks[state.i] || null : null; },
  start(i) {
    const plan = todaysPlan();
    const b = plan.blocks[i];
    if (!b) { location.hash = '#/today'; return; }
    state = { i, endsAt: Date.now() + b.minutes * 60000, warned: false };
    location.replace(b.route);
  },
  next() {
    if (!state) { location.hash = '#/today'; return; }
    markBlock(state.i, true);
    const plan = todaysPlan();
    const n = plan.blocks.findIndex((b, j) => j > state.i && !b.done);
    if (n < 0) { state = null; location.hash = '#/today'; return 'done'; }
    this.start(n);
  },
  end() { state = null; location.hash = '#/today'; },
  banner() {
    if (!state) return '';
    const plan = todaysPlan();
    const b = plan.blocks[state.i];
    if (!b) { state = null; return ''; }   // the plan changed under us (new day, new daily time)
    const total = plan.blocks.length;
    return `<div class="session-bar" role="region" aria-label="Session">
      <span>Block ${state.i + 1} of ${total}</span><b>${esc(b.title)}</b><span class="grow"></span>
      <span id="sessClock" aria-live="off">${clock()}</span>
      <button class="btn" data-session="end">End session</button>
      <button class="btn primary" data-session="next">Next block</button></div>`;
  },
};

function clock() {
  if (!state) return '';
  const left = Math.round((state.endsAt - Date.now()) / 1000);
  const a = Math.abs(left);
  const t = `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
  return left >= 0 ? `${t} left` : `${t} over · move on when ready`;
}

setInterval(() => {
  const el = document.getElementById('sessClock');
  if (el) el.textContent = clock();
}, 1000);

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-session]');
  if (!b) return;
  if (b.dataset.session === 'next') session.next();
  else session.end();
});
