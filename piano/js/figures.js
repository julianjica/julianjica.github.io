// Lesson figures: keyboard diagrams and short lines of music inside lesson text.
// Keyboards are live: keys light up as they are played on the piano.
import { keyboard } from './keyboard.js';
import { renderLine } from './notation.js';
import { midiFromName } from './theory.js';

const names = (s) => (s || '').split(/\s+/).filter(Boolean);

export function mountFigures(root) {
  const kbs = [];
  root.querySelectorAll('[data-kb]').forEach((fig) => {
    const box = fig.querySelector('.fig-kb');
    const [lo, hi] = fig.dataset.kb.split('-').map(midiFromName);
    const text = Object.fromEntries((fig.dataset.text || '').split(';').filter(Boolean).map((p) => {
      const [n, t] = p.split('=');
      return [midiFromName(n), t];
    }));
    const kb = keyboard(box, { lo, hi, playable: true, labels: 'none' });
    kbs.push(kb);
    const mark = (list, cls) => names(list).forEach((n) => box.querySelector(`[data-midi="${midiFromName(n)}"]`)?.classList.add(cls));
    mark(fig.dataset.mark, 'is-mark');
    mark(fig.dataset.mark2, 'is-mark2');
    Object.entries(text).forEach(([m, t]) => {
      const el = box.querySelector(`[data-midi="${m}"]`);
      if (!el) return;
      const s = document.createElement('span');
      s.textContent = t;
      el.appendChild(s);
    });
  });
  const lines = [...root.querySelectorAll('[data-staff]')];
  const drawLines = () => lines.forEach((fig) => {
    const d = fig.dataset;
    try {
      renderLine(fig.querySelector('.fig-staff'), {
        clef: d.staff,
        tokens: names(d.notes),
        bass: d.bass ? names(d.bass) : null,
        labels: (d.labels || '').split('|'),
        bassLabels: (d.bassLabels || '').split('|'),
        above: (d.above || '').split('|'),
        slurs: d.slurs || '',
        key: d.key || 'C',
        time: d.time || null,
        dyn: !!d.dyn,
      });
    } catch (e) {
      console.error('figure failed', d.notes, e);
      fig.querySelector('.fig-staff').innerHTML = '';
    }
  });
  drawLines();
  let w = root.clientWidth;
  const onResize = () => { if (Math.abs(root.clientWidth - w) > 40) { w = root.clientWidth; drawLines(); } };
  window.addEventListener('resize', onResize);
  return () => { kbs.forEach((k) => k.destroy()); window.removeEventListener('resize', onResize); };
}
