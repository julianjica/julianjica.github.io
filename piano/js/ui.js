// Small UI helpers shared by views.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function html(strings, ...vals) {
  return strings.reduce((out, s, i) => out + s + (i < vals.length ? (vals[i] && vals[i].__raw ? vals[i].v : Array.isArray(vals[i]) ? vals[i].join('') : esc(vals[i])) : ''), '');
}
export const raw = (v) => ({ __raw: true, v });

export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

const ICONS = {
  read: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/>',
  exercise: '<path d="M6 4v16l13-8z"/>',
  drill: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  piece: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  improv: '<path d="M3 12c3-6 6 6 9 0s6 6 9 0"/>',
  offline: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  again: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
  sound: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
};
export const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

export const KIND_LABEL = { read: 'Lesson', exercise: 'Play', drill: 'Drill', piece: 'Piece', improv: 'Create', offline: 'Task' };

export function pct(x) { return Math.round(x * 100) + '%'; }

export function seg(name, options, value) {
  return `<div class="seg" role="group" aria-label="${esc(name)}">${options.map(([v, label, dis]) =>
    `<button type="button" data-v="${esc(v)}" aria-pressed="${v === value}" ${dis ? 'disabled' : ''}>${esc(label)}</button>`).join('')}</div>`;
}
export function bindSeg(root, onChange) {
  root.querySelectorAll('.seg').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    onChange(g.getAttribute('aria-label'), b.dataset.v);
  }));
}

let wakeLock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* not allowed: ignore */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wakeLock === null && document.body.dataset.practising) keepAwake(true); });
