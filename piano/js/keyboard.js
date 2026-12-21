// On-screen keyboard: shows pressed and expected keys, and can be played by touch.
import { isBlack, noteName } from './theory.js';
import { noteOn, noteOff, input } from './input.js';

export function keyboard(container, { lo = 48, hi = 84, playable = true, labels = 'c' } = {}) {
  container.innerHTML = '';
  container.classList.add('kb');
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const wPct = 100 / whites.length;
  const els = new Map();
  whites.forEach((m, i) => {
    const k = document.createElement('div');
    k.className = 'kb-w';
    k.style.left = `${i * wPct}%`;
    k.style.width = `${wPct}%`;
    k.dataset.midi = m;
    if (labels === 'all' || (labels === 'c' && m % 12 === 0)) {
      const s = document.createElement('span');
      s.textContent = noteName(m);
      k.appendChild(s);
    }
    container.appendChild(k);
    els.set(m, k);
  });
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const leftWhite = whites.indexOf(m - 1);
    if (leftWhite < 0) continue;
    const k = document.createElement('div');
    k.className = 'kb-b';
    k.style.left = `${(leftWhite + 1) * wPct - wPct * 0.31}%`;
    k.style.width = `${wPct * 0.62}%`;
    k.dataset.midi = m;
    container.appendChild(k);
    els.set(m, k);
  }

  if (playable) {
    const active = new Map(); // pointerId -> midi
    const midiAt = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.closest('.kb') === container && el.closest('[data-midi]') ? +el.closest('[data-midi]').dataset.midi : null;
    };
    container.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const m = midiAt(e);
      if (m == null) return;
      container.setPointerCapture?.(e.pointerId);
      active.set(e.pointerId, m);
      noteOn(m, 90, 'screen');
    });
    container.addEventListener('pointermove', (e) => {
      if (!active.has(e.pointerId)) return;
      const m = midiAt(e);
      const prev = active.get(e.pointerId);
      if (m != null && m !== prev) { noteOff(prev, 'screen'); noteOn(m, 90, 'screen'); active.set(e.pointerId, m); }
    });
    const up = (e) => {
      if (!active.has(e.pointerId)) return;
      noteOff(active.get(e.pointerId), 'screen');
      active.delete(e.pointerId);
    };
    container.addEventListener('pointerup', up);
    container.addEventListener('pointercancel', up);
  }

  // Mirror every input source.
  const offOn = input.on('noteon', ({ midi }) => els.get(midi)?.classList.add('is-down'));
  const offOff = input.on('noteoff', ({ midi }) => els.get(midi)?.classList.remove('is-down', 'is-bad'));

  return {
    hint(midis = []) {
      els.forEach((el) => el.classList.remove('is-hint'));
      midis.forEach((m) => els.get(m)?.classList.add('is-hint'));
    },
    flash(midi, cls) {
      const el = els.get(midi);
      if (!el) return;
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), 450);
    },
    /** Big finger numbers on the keys to play now: { midi: finger }. */
    fingers(map = {}) {
      container.querySelectorAll('.kb-f').forEach((x) => x.remove());
      Object.entries(map).forEach(([m, f]) => {
        const el = els.get(+m);
        if (!el || !f) return;
        const b = document.createElement('i');
        b.className = 'kb-f';
        b.textContent = f;
        el.appendChild(b);
      });
    },
    /** Shade the five keys under each hand, numbered: [{ finger: midi }, ...]. */
    position(maps = []) {
      els.forEach((el) => el.classList.remove('is-pos'));
      container.querySelectorAll('.kb-p').forEach((x) => x.remove());
      maps.forEach((pos) => Object.entries(pos || {}).forEach(([f, m]) => {
        const el = els.get(+m);
        if (!el) return;
        el.classList.add('is-pos');
        const b = document.createElement('i');
        b.className = 'kb-p';
        b.textContent = f;
        el.appendChild(b);
      }));
    },
    mark(midis, cls) { midis.forEach((m) => els.get(m)?.classList.add(cls)); },
    clear(cls) { els.forEach((el) => el.classList.remove(cls)); },
    destroy() { offOn(); offOff(); },
  };
}

/** Pick a keyboard range that covers an exercise's notes with some room. */
export function rangeFor(midis, minSpan = 24) {
  if (!midis.length) return [48, 84];
  let lo = Math.min(...midis) - 3;
  let hi = Math.max(...midis) + 3;
  while (hi - lo < minSpan) { lo -= 1; hi += 1; }
  while (isBlack(lo)) lo--;
  while (isBlack(hi)) hi++;
  return [Math.max(21, lo), Math.min(108, hi)];
}
