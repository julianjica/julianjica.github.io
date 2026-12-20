// Spaced review (SM-2 family). Cards are created the first time an item is practised.
import { get, update } from './store.js';

const DAY = 86400000;

export function card(id) { return get().cards[id]; }

/**
 * Record an answer. quality: 0 (wrong) … 5 (instant, correct).
 * Wrong answers come back within the session (10 min) and reset the interval.
 */
export function grade(id, quality, meta = {}) {
  update((s) => {
    const now = Date.now();
    const c = s.cards[id] || { ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: now, ...meta };
    // A right answer moves the schedule on only when the card was due (or is new). Answering the
    // same item again in a round, or practising early, must not push it months away.
    if (quality >= 3 && s.cards[id] && c.due > now) { c.last = now; s.cards[id] = c; return; }
    if (quality < 3) {
      c.reps = 0;
      c.lapses++;
      c.ivl = 0;
      c.due = now + 10 * 60000;
    } else {
      c.reps++;
      c.ivl = c.reps === 1 ? 1 : c.reps === 2 ? 3 : Math.round(c.ivl * c.ease);
      c.due = now + c.ivl * DAY;
    }
    c.ease = Math.max(1.3, c.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    c.last = now;
    s.cards[id] = c;
  });
}

// Only these cards can be shown again in review; anything else must not count as due.
const REVIEWABLE = /^(note|int|chord|key|deg):|^ex:(?!gen:|piece:)/;
export const reviewable = (id) => REVIEWABLE.test(id);

export function dueCards(prefix = '', now = Date.now()) {
  return Object.entries(get().cards)
    .filter(([id, c]) => reviewable(id) && id.startsWith(prefix) && c.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id, c]) => ({ id, ...c }));
}

export function stats() {
  const all = Object.entries(get().cards).filter(([id]) => reviewable(id)).map(([, c]) => c);
  const now = Date.now();
  return {
    total: all.length,
    due: all.filter((c) => c.due <= now).length,
    learned: all.filter((c) => c.ivl >= 21).length,
  };
}

/** Quality from correctness and response time (ms). */
export function qualityFrom(correct, ms) {
  if (!correct) return 1;
  if (ms < 2000) return 5;
  if (ms < 5000) return 4;
  return 3;
}
