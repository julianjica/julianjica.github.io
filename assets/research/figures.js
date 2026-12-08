// Research figures for the home page: each one is drawn from a paper.
//   [data-fig="memberships"]  Dynamic Competition for Customer Memberships (JEMS 2025)
//   [data-fig="generalists"]  Generalists: On the Organizational Benefits of Broad Skilling (HBS WP 27-056)
//   [data-fig="three-body"]   The restricted three-body problem (NDST 2021), classical limit
// Every figure is a still, like a journal figure: each maker draws one moment of its model
// (fig.still, in seconds of model time), redrawn only on resize or when the membership switch changes.

const MONO = getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace';

function colours(el) {
  const s = getComputedStyle(el);
  const v = (n, f) => (s.getPropertyValue(n).trim() || f);
  return { ink: v('--ink', '#ece4d3'), muted: v('--muted', '#b3b8a6'), accent: v('--action', '#c9df8a'), bg: v('--bg', '#10261c'), line: v('--line', 'rgba(236,228,211,.14)') };
}

function mulberry(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/* ------------------------------------------------------------ memberships */
// Two firms, a line of consumers between them. Period 1: each firm signs the customers on its side.
// Period 2: rivals poach the customers nearest the middle. Long-term memberships poach fewer
// (firms defend their old customers); short-term memberships poach more and earn higher profits.
function memberships(el) {
  const N = 44;
  const rnd = mulberry(11);
  const pts = Array.from({ length: N }, (_, i) => ({ u: (i + 0.5) / N, lane: rnd() }));
  const band = { long: 0.07, short: 0.17 };
  return {
    cycle: 6.4,
    still: 4.6,
    draw(ctx, w, h, t, c) {
      const mode = el.dataset.mode === 'short' ? 'short' : 'long';
      const k = t % this.cycle;
      const x0 = w * 0.17, x1 = w * 0.83, yMid = h * 0.52, spread = Math.min(h * 0.34, 120);
      ctx.font = `500 ${Math.max(11, Math.round(w / 48))}px ${MONO}`;
      ctx.textBaseline = 'middle';
      // the firms
      const fw = Math.max(34, w * 0.075), fh = spread * 1.6;
      [[w * 0.03, 'A'], [w * 0.97 - fw, 'B']].forEach(([fx, name], i) => {
        ctx.fillStyle = i === 0 ? c.accent : 'transparent';
        ctx.strokeStyle = i === 0 ? c.accent : c.ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.rect(fx, yMid - fh / 2, fw, fh); ctx.fill(); ctx.stroke();
        ctx.fillStyle = i === 0 ? c.bg : c.ink; ctx.textAlign = 'center';
        ctx.fillText(name, fx + fw / 2, yMid);
      });
      // the taste line
      ctx.strokeStyle = c.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, yMid + spread + 14); ctx.lineTo(x1, yMid + spread + 14); ctx.stroke();
      // phase label
      const p2 = k > 1.6;
      ctx.textAlign = 'left'; ctx.fillStyle = c.muted;
      ctx.fillText(p2 ? 'Period 2: rivals poach' : 'Period 1: memberships signed', x0, h * 0.08);
      // the poaching band
      const b = band[mode];
      const grow = ease((k - 1.6) / 1.4);
      if (p2) {
        ctx.fillStyle = c.line;
        const bx = x0 + (0.5 - b) * (x1 - x0), bw = 2 * b * (x1 - x0);
        ctx.fillRect(bx, yMid - spread - 8, bw, (spread + 8) * 2 * Math.min(1, grow * 1.5));
      }
      const r = Math.max(3.5, Math.min(6, w / 110));
      pts.forEach((p, i) => {
        const x = x0 + p.u * (x1 - x0);
        const y = yMid - spread + p.lane * spread * 2;
        const firstA = p.u < 0.5;
        const poached = Math.abs(p.u - 0.5) < b;
        const appear = ease((k - (i / N) * 0.9) / 0.4);
        if (appear <= 0) return;
        let nowA = firstA;
        if (p2 && poached) {
          // the arc to the rival
          const tx = firstA ? w * 0.97 - fw / 2 : w * 0.03 + fw / 2;
          const g = grow;
          ctx.strokeStyle = firstA ? c.ink : c.accent; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.quadraticCurveTo((x + tx) / 2, y - spread * 0.9, x + (tx - x) * g, y + (yMid - y) * g * g);
          ctx.stroke(); ctx.globalAlpha = 1;
          if (g > 0.6) nowA = !firstA;
        }
        ctx.globalAlpha = appear;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        if (nowA) { ctx.fillStyle = c.accent; ctx.fill(); }
        else { ctx.strokeStyle = c.ink; ctx.lineWidth = 1.4; ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
    },
  };
}

/* ------------------------------------------------------------ generalists */
// Five workers, five tasks; task 1 is critical. Each tick some workers are absent (the same draw for
// both crews). Specialists are trained on one task each, generalists on three. Each crew covers the
// critical task first; the bar is the share of weighted output produced, the line its running mean.
function generalists(el) {
  const W = 5, TASKS = 5, WEIGHT = [3, 1, 1, 1, 1], TOTAL = 7, TICK = 1.6;
  const crews = [
    { name: 'Specialists', trained: (w, k) => w === k },
    { name: 'Generalists', trained: (w, k) => (k - w + TASKS) % TASKS < 3 || (k === 0 && w === 4) },
  ];
  function absent(tick) { const r = mulberry(tick * 97 + 5); return Array.from({ length: W }, () => r() < 0.24); }
  function assign(crew, abs) {
    const used = new Set(), cover = Array(TASKS).fill(-1);
    for (let k = 0; k < TASKS; k++) for (let w = 0; w < W; w++) {
      if (!abs[w] && !used.has(w) && crew.trained(w, k)) { cover[k] = w; used.add(w); break; }
    }
    return cover;
  }
  const out = (cover) => cover.reduce((s, w, k) => s + (w >= 0 ? WEIGHT[k] : 0), 0) / TOTAL;
  return {
    cycle: TICK * 8,
    // round 7: two workers out, one of them the critical-task specialist
    still: TICK * 7 + 0.1,
    draw(ctx, w, h, t, c) {
      const tick = Math.floor(t / TICK);
      const abs = absent(tick);
      const stacked = w < 520;
      const pw = stacked ? w : w / 2, ph = stacked ? h / 2 : h;
      ctx.font = `500 ${Math.max(11, Math.round(Math.min(pw, 560) / 34))}px ${MONO}`;
      ctx.textBaseline = 'middle';
      crews.forEach((crew, ci) => {
        const ox = stacked ? 0 : ci * pw, oy = stacked ? ci * ph : 0;
        const pad = Math.min(pw, ph) * 0.09;
        const cell = Math.min((pw - pad * 2) / (TASKS + 1.6), (ph - pad * 2 - 56) / (W + 0.8));
        const gridH = 28 + (W + 0.9) * cell + 36;
        const gx = ox + pad + cell * 1.6, gy = oy + Math.max(pad, (ph - gridH) / 2) + 28;
        ctx.fillStyle = c.ink; ctx.textAlign = 'left';
        ctx.fillText(crew.name, ox + pad, gy - 22);
        ctx.fillStyle = c.muted; ctx.textAlign = 'center';
        for (let k = 0; k < TASKS; k++) ctx.fillText(k === 0 ? 'T1*' : 'T' + (k + 1), gx + (k + 0.5) * cell, gy + cell * 0.1);
        const cover = assign(crew, abs);
        for (let wk = 0; wk < W; wk++) {
          const y = gy + (wk + 0.6) * cell;
          ctx.textAlign = 'right'; ctx.fillStyle = abs[wk] ? c.muted : c.ink;
          ctx.fillText(abs[wk] ? 'absent' : 'W' + (wk + 1), gx - cell * 0.25, y + cell * 0.45);
          for (let k = 0; k < TASKS; k++) {
            const x = gx + k * cell + 3, s = cell - 6;
            if (!crew.trained(wk, k)) { ctx.fillStyle = c.line; ctx.fillRect(x + s / 2 - 1.5, y + s / 2 - 1.5, 3, 3); continue; }
            ctx.globalAlpha = abs[wk] ? 0.3 : 1;
            if (cover[k] === wk) { ctx.fillStyle = c.accent; ctx.fillRect(x, y, s, s); }
            else { ctx.strokeStyle = c.ink; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
            ctx.globalAlpha = 1;
          }
        }
        // output now and its running mean over the last 40 ticks
        let sum = 0; const n = 40;
        for (let j = 0; j < n; j++) sum += out(assign(crew, absent(tick - j)));
        const now = out(cover), mean = sum / n;
        const by = gy + (W + 0.9) * cell, bw = TASKS * cell - 6;
        ctx.fillStyle = c.line; ctx.fillRect(gx + 3, by, bw, 10);
        ctx.fillStyle = c.accent; ctx.fillRect(gx + 3, by, bw * now, 10);
        ctx.fillStyle = c.ink; ctx.fillRect(gx + 3 + bw * mean - 1, by - 5, 2, 20);
        ctx.textAlign = 'left'; ctx.fillStyle = c.muted;
        ctx.fillText(`output ${Math.round(now * 100)}%  mean ${Math.round(mean * 100)}%`, gx + 3, by + 28);
      });
    },
  };
}

/* ------------------------------------------------------------ three-body */
// The circular restricted three-body problem in the rotating frame (mass ratio mu): the two
// primaries, the five Lagrange points, and two test bodies integrated live with RK4, one librating
// round L4 (a tadpole orbit) and one on a horseshoe orbit round L3, L4 and L5. The paper adds the Schwarzschild-de Sitter
// corrections to this potential; the figure shows the classical limit.
function threeBody() {
  const mu = 0.001; // about the Sun-Jupiter ratio
  const acc = (x, y, vx, vy) => {
    const r1 = Math.hypot(x + mu, y), r2 = Math.hypot(x - 1 + mu, y);
    const a1 = (1 - mu) / (r1 * r1 * r1), a2 = mu / (r2 * r2 * r2);
    return [x + 2 * vy - a1 * (x + mu) - a2 * (x - 1 + mu), y - 2 * vx - a1 * y - a2 * y];
  };
  function step(s, dt) {
    const f = (q) => { const [ax, ay] = acc(q[0], q[1], q[2], q[3]); return [q[2], q[3], ax, ay]; };
    const k1 = f(s), k2 = f(s.map((v, i) => v + dt / 2 * k1[i])), k3 = f(s.map((v, i) => v + dt / 2 * k2[i])), k4 = f(s.map((v, i) => v + dt * k3[i]));
    return s.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  // collinear points from dOmega/dx = 0
  const fx = (x) => x - (1 - mu) * (x + mu) / Math.abs(x + mu) ** 3 - mu * (x - 1 + mu) / Math.abs(x - 1 + mu) ** 3;
  const root = (a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; (fx(a) * fx(m) <= 0) ? (b = m) : (a = m); } return (a + b) / 2; };
  const L = [
    ['L1', root(0.5, 1 - mu - 1e-3), 0], ['L2', root(1 - mu + 1e-3, 1.6), 0], ['L3', root(-1.6, -mu - 1e-3), 0],
    ['L4', 0.5 - mu, Math.sqrt(3) / 2], ['L5', 0.5 - mu, -Math.sqrt(3) / 2],
  ];
  const bodies = [
    { s0: [0.5 - mu + 0.02, Math.sqrt(3) / 2, 0, 0], trail: [], acc: true },
    { s0: [-1.005, 0, 0, 0], trail: [], acc: false },
  ];
  const DT = 0.004, RATE = 8; // time units per second
  let simT = 0;
  bodies.forEach((b) => { b.s = b.s0.slice(); });
  function advance(to) {
    let n = 0;
    while (simT < to && n < 200000) { bodies.forEach((b) => { b.s = step(b.s, DT); }); simT += DT; n++;
      if (n % 16 === 0) bodies.forEach((b) => { b.trail.push([b.s[0], b.s[1]]); if (b.trail.length > 3200) b.trail.shift(); }); }
    if (simT < to) simT = to;
  }
  return {
    cycle: 0,
    still: 50,
    draw(ctx, w, h, t, c) {
      advance(t * RATE);
      const sc = Math.min(w / 3.1, h / 2.4), cx = w / 2, cy = h / 2;
      const P = (x, y) => [cx + x * sc, cy - y * sc];
      ctx.font = `500 ${Math.max(11, Math.round(w / 70))}px ${MONO}`;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      // the unit circle the small primary runs on, in the inertial picture
      ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(...P(-mu, 0), sc, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      bodies.forEach((b) => {
        ctx.strokeStyle = b.acc ? c.accent : c.ink; ctx.lineWidth = 1.3;
        ctx.beginPath();
        b.trail.forEach(([x, y], i) => { const [px, py] = P(x, y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
        const [px, py] = P(b.s[0], b.s[1]);
        ctx.fillStyle = b.acc ? c.accent : c.ink; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      });
      // primaries
      ctx.fillStyle = c.ink;
      ctx.beginPath(); ctx.arc(...P(-mu, 0), Math.max(9, sc * 0.07), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(...P(1 - mu, 0), Math.max(4, sc * 0.025), 0, Math.PI * 2); ctx.fill();
      // Lagrange points
      L.forEach(([name, x, y]) => {
        const [px, py] = P(x, y);
        ctx.strokeStyle = c.muted; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py); ctx.moveTo(px, py - 5); ctx.lineTo(px, py + 5); ctx.stroke();
        ctx.fillStyle = c.muted;
        if (name === 'L1') { ctx.textAlign = 'right'; ctx.fillText(name, px - 8, py - 12); ctx.textAlign = 'left'; }
        else if (name === 'L2') ctx.fillText(name, px + 8, py + 14);
        else ctx.fillText(name, px + 8, py - 10);
      });
    },
  };
}

const MAKERS = { memberships, generalists, 'three-body': threeBody };

function mount(el) {
  const make = MAKERS[el.dataset.fig];
  if (!make) return;
  const fig = make(el);
  const canvas = document.createElement('canvas');
  el.prepend(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  function render() {
    const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const c = colours(el);
    ctx.fillStyle = getComputedStyle(el).getPropertyValue('--surface').trim() || c.bg;
    ctx.fillRect(0, 0, w, h);
    fig.draw(ctx, w, h, fig.still, c);
  }
  new ResizeObserver(render).observe(el);
  el.addEventListener('fig:redraw', render);
  document.fonts?.ready.then(render);
}

document.querySelectorAll('[data-fig]').forEach(mount);

// the memberships switch: Long-term / Short-term
document.querySelectorAll('[data-fig-switch]').forEach((group) => {
  const fig = document.getElementById(group.dataset.figSwitch);
  const note = group.parentElement.querySelector('[data-fig-note]');
  group.querySelectorAll('button[data-mode]').forEach((b) => b.addEventListener('click', () => {
    fig.dataset.mode = b.dataset.mode;
    group.querySelectorAll('button[data-mode]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    if (note) note.textContent = b.dataset.note;
    fig.dispatchEvent(new Event('fig:redraw'));
  }));
});
