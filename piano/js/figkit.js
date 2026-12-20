// Authoring helpers for lesson figures. Each returns an HTML string that sits inside a lesson body;
// js/figures.js draws the live parts (keyboards and music) when the lesson opens.
const at = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const cap = (c) => (c ? `<figcaption>${c}</figcaption>` : '');

/** Keyboard diagram. kbFig('C3-C5', { mark: 'C4 E4', mark2: 'F#4', text: 'C4=C;E4=E', cap }). Range ends on white keys. */
export const kbFig = (range, { mark = '', mark2 = '', text = '', cap: c = '' } = {}) =>
  `<figure class="fig" data-kb="${at(range)}" data-mark="${at(mark)}" data-mark2="${at(mark2)}" data-text="${at(text)}"><div class="fig-kb"></div>${cap(c)}</figure>`;

/**
 * Music example. staffFig('treble', 'C4:q D4:h | r:q', { labels: 'C|D|', key: 'G', time: '4/4', cap }).
 * Grand staff: staffFig('treble', rightHand, { bass: leftHand, bassLabels, ... }).
 * Options: labels, bass, bassLabels, above (chord symbols, '|'-separated), slurs ('0-3,b0-2'), dyn (labels as dynamics).
 * Token syntax: see renderLine in js/notation.js.
 */
export const staffFig = (clef, notes, { labels = '', bass = '', bassLabels = '', above = '', slurs = '', key = 'C', time = '', dyn = false, cap: c = '' } = {}) =>
  `<figure class="fig" data-staff="${at(clef)}" data-notes="${at(notes)}" data-labels="${at(labels)}" data-bass="${at(bass)}" data-bass-labels="${at(bassLabels)}" data-above="${at(above)}" data-slurs="${at(slurs)}" data-key="${at(key)}"${time ? ` data-time="${at(time)}"` : ''}${dyn ? ' data-dyn="1"' : ''}><div class="fig-staff"></div>${cap(c)}</figure>`;

/**
 * Form or timing diagram: lanes of segments laid along one line.
 * tlFig([{ label: 'Right hand', segs: [['Theme A', 4, 'a'], ['', 2], ['Theme B', 4, 'b']] }], { scale: 'Bars 1–10', cap })
 * Segment: [text, length, tone]; tone a (blue), b (pale blue), c (grey), d (green), e (amber), or none for a gap.
 */
export const tlFig = (lanes, { scale = '', cap: c = '' } = {}) => {
  const total = Math.max(...lanes.map((l) => l.segs.reduce((n, s) => n + s[1], 0)));
  const rows = lanes.map((l) => `<div class="tl-row"><div class="tl-label">${l.label || ''}</div><div class="tl-track">${
    l.segs.map(([t, len, tone]) => `<div class="tl-seg${tone ? ` t-${tone}` : ' gap'}" style="flex:${len} 1 0">${t ? `<span>${t}</span>` : ''}</div>`).join('')
  }${l.segs.reduce((n, s) => n + s[1], 0) < total ? `<div class="tl-seg gap" style="flex:${total - l.segs.reduce((n, s) => n + s[1], 0)} 1 0"></div>` : ''}</div></div>`).join('');
  return `<figure class="fig"><div class="tl">${rows}${scale ? `<div class="tl-row"><div class="tl-label"></div><div class="tl-scale">${scale}</div></div>` : ''}</div>${cap(c)}</figure>`;
};

/** Chord or count grid: gridFig([['C','C','C','C'], ['F','F','C','C']], { head: ['Bar 1', ...], cap }). Cells may be '' . */
export const gridFig = (rows, { head = null, cap: c = '' } = {}) =>
  `<figure class="fig"><table class="fig-grid">${head ? `<tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>` : ''}${
    rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')
  }</table>${cap(c)}</figure>`;

/** Circle of fifths: majors outside, relative minors inside, key-signature counts beside each. */
export const circleFig = ({ highlight = [], cap: c = '' } = {}) => {
  const MAJ = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MIN = ['a', 'e', 'b', 'f♯', 'c♯', 'g♯', 'd♯', 'b♭', 'f', 'c', 'g', 'd'];
  const SIG = ['', '1♯', '2♯', '3♯', '4♯', '5♯', '6♯', '5♭', '4♭', '3♭', '2♭', '1♭'];
  const pt = (i, r) => { const a = (i / 12) * 2 * Math.PI - Math.PI / 2; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; };
  const parts = MAJ.map((k, i) => {
    const [x1, y1] = pt(i, 150); const [x2, y2] = pt(i, 100); const [x3, y3] = pt(i, 186);
    const hi = highlight.includes(k);
    return `<circle cx="${x1}" cy="${y1}" r="27" class="cf-maj${hi ? ' hi' : ''}"/><text x="${x1}" y="${y1 + 6}" class="cf-t${hi ? ' hi' : ''}">${k}</text>`
      + `<text x="${x2}" y="${y2 + 5}" class="cf-m">${MIN[i]}</text><text x="${x3}" y="${y3 + 5}" class="cf-s">${SIG[i]}</text>`;
  }).join('');
  return `<figure class="fig"><svg class="fig-circle" viewBox="0 0 400 400" role="img" aria-label="Circle of fifths"><circle cx="200" cy="200" r="150" class="cf-ring"/><circle cx="200" cy="200" r="100" class="cf-ring"/>${parts}<text x="200" y="196" class="cf-c">Major outside</text><text x="200" y="216" class="cf-c">minor inside</text></svg>${cap(c)}</figure>`;
};
