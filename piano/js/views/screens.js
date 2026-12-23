// Screens: Who's playing, Today, Path, items, review, pieces, progress, settings, connect, break, improvise.
import { LEVELS, ALL, item, piece, isDone, nextItem, currentLevel, levelProgress, unitProgress, levelOpen, exerciseFor, PIECES, hash } from '../course.js';
import { todaysPlan, markBlock, keysForLevel } from '../planner.js';
import { get, update, streak, today, exportJSON, readBackup, applyBackup, reset, practiceClock, profiles, currentProfile, profileData, addProfile, renameProfile, deleteProfile, useProfile, PROFILE_COLORS } from '../store.js';
import { stats as srsStats, dueCards, grade } from '../srs.js';
import { input, connectMIDI } from '../input.js';
import { generate } from '../generators.js';
import { normalize, sliceBars } from '../exercise.js';
import { readScoreFile, parseMusicXML, addToLibrary, removeFromLibrary, library } from '../musicxml.js';
import { mountPlayer } from './play.js';
import { mountDrill, questionsFor, questionFromCard, DRILL_TITLE, DRILL_INTRO, echoRoundDone } from './drills.js';
import { keyboard } from '../keyboard.js';
import { Metronome, playNote, audio } from '../audio.js';
import { noteName, SCALES, MAJOR_KEYS, diatonicTriad, chordName } from '../theory.js';
import { esc, icon, KIND_LABEL, pct, toast, seg, bindSeg, keepAwake } from '../ui.js';
import { session } from '../session.js';
import { mountFigures } from '../figures.js';
import { LESSON_FIGS } from '../lesson-figs.js';
import { mountTimingCheck } from '../timing-check.js';

const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`);

// ---------------- Today ----------------
export function todayView(root) {
  const plan = todaysPlan();
  const lv = currentLevel();
  const lp = levelProgress(lv);
  const nxt = nextItem();
  const sr = srsStats();
  const s = get();
  const mins = s.log[today()] || 0;
  const total = plan.blocks.reduce((a, b) => a + b.minutes, 0);
  const firstOpen = plan.blocks.findIndex((b) => !b.done);
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  root.innerHTML = `
  <section class="page">
    <div class="page-head">
      <div><h1>Today’s practice</h1><p>${esc(date)} · ${total} minutes, ${plan.blocks.filter((b) => b.kind !== 'break').length} focused blocks</p></div>
      ${!input.status.connected ? `<a class="btn" href="#/connect">Connect your piano</a>` : ''}
    </div>
    <div class="today">
      <div class="panel">
        <div class="timetable">
          ${plan.blocks.map((b, i) => `
            <div class="block ${b.kind === 'break' ? 'is-break' : ''} ${b.done ? 'is-done' : ''}">
              <div class="mins">${b.minutes}<small>min</small></div>
              <div><h3>${esc(b.title)}</h3><p>${esc(b.detail)}</p></div>
              ${b.done ? '<span class="tag ok">Done</span>' : `<a class="btn ${i === firstOpen ? 'primary' : ''}" href="#/session/${i}">${i === firstOpen ? 'Start' : 'Open'}</a>`}
            </div>`).join('')}
        </div>
        <div class="today-start">
          <div><b>${firstOpen < 0 ? 'Session complete.' : firstOpen === 0 ? 'Run the whole session' : 'Continue the session'}</b>
            <div class="muted small">${firstOpen < 0 ? 'Great work. Free play, or polish a piece.' : 'Blocks run in order with a timer; the piano drives everything.'}</div></div>
          ${firstOpen >= 0 ? `<a class="btn primary big" href="#/session/${firstOpen}">${icon('play')}<span>${firstOpen === 0 ? 'Start session' : 'Continue'}</span></a>` : ''}
        </div>
      </div>
      <aside class="side">
        <div class="cover-plate">
          <div class="cartouche">
            <h2>Level ${lv.id} · ${esc(lv.name)}</h2>
            <div class="meter"><i style="width:${lp.pct * 100}%"></i></div>
            <div class="small muted" style="margin-top:6px">${lp.done} of ${lp.total} steps mastered</div>
          </div>
          ${nxt ? `<p class="next">Next on the path: <b>${esc(nxt.title)}</b>, in ${esc(nxt.unitTitle)}.</p>` : ''}
        </div>
        <div class="panel">
          <div class="stat-row"><span>Practised today</span><b>${fmtMin(mins)}</b></div>
          <div class="stat-row"><span>Days in a row</span><b>${streak()}</b></div>
          <div class="stat-row"><span>Review items due</span><b>${sr.due}</b></div>
          <div class="stat-row"><span>Items in long-term review</span><b>${sr.learned}</b></div>
        </div>
        <button class="btn ghost" id="replan">Rebuild today’s plan</button>
      </aside>
    </div>
  </section>`;
  root.querySelector('#replan').onclick = () => { todaysPlan(true); todayView(root); toast('Plan rebuilt from your latest progress.'); };
}

// ---------------- Path ----------------
export function pathView(root) {
  const cur = currentLevel();
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>The path</h1><p>Ten levels from your first key to advanced repertoire. Each step unlocks when you master the one before.</p></div></div>
    <div class="levels">
      ${LEVELS.map((lv) => {
        const p = levelProgress(lv);
        const open = levelOpen(lv);
        return `<a class="panel level ${lv.id === cur.id ? 'is-current' : ''} ${open ? '' : 'is-locked'}" href="#/level/${lv.id}">
          <div class="num">${lv.id}</div>
          <div><h3>${esc(lv.name)}</h3><p>${esc(lv.summary)}</p>
            <div class="meter light" style="max-width:420px"><i style="width:${p.pct * 100}%"></i></div></div>
          <div style="text-align:right">${open ? '' : '<div class="tag" style="margin-bottom:6px">Locked</div>'}<div class="tag">${p.done}/${p.total}</div><div class="small muted" style="margin-top:6px">${esc(lv.months || '')}${lv.months ? ' months' : ''}</div></div>
        </a>`;
      }).join('')}
    </div>
  </section>`;
}

export function levelView(root, id) {
  const lv = LEVELS.find((l) => l.id === +id) || LEVELS[0];
  const nxt = nextItem();
  const open = levelOpen(lv);
  root.innerHTML = `
  <section class="page">
    <div class="page-head">
      <div><a class="btn ghost" href="#/path">${icon('back')}<span>All levels</span></a>
        <h1 style="margin-top:8px">Level ${lv.id}: ${esc(lv.name)}</h1><p>${esc(lv.summary)}</p></div>
      ${open ? '' : '<span class="tag late">Finish 80% of the earlier levels to unlock</span>'}
    </div>
    ${lv.units.map((u) => {
      const up = unitProgress(u);
      return `<div class="panel unit">
        <div class="unit-head"><div><h3>${esc(u.id)} · ${esc(u.title)}</h3><p>${esc(u.goal || '')}</p></div><span class="tag ${up.done === up.total ? 'ok' : ''}">${up.done}/${up.total}</span></div>
        <ul class="items">
          ${u.items.map((it) => {
            const d = isDone(it.id);
            const isNext = nxt && nxt.id === it.id;
            const title = it.type === 'piece' ? (piece(it.pieceId) || {}).title || it.title : it.title;
            return `<li><a href="#/item/${esc(it.id)}" class="${d ? 'is-done' : ''} ${isNext ? 'is-next' : ''}">
              <span class="ico">${icon(d ? 'done' : it.type)}</span>
              <span>${esc(title || 'Untitled')}</span>
              <span class="kind">${isNext ? 'Next' : KIND_LABEL[it.type] || ''}</span></a></li>`;
          }).join('')}
        </ul></div>`;
    }).join('')}
  </section>`;
}

// ---------------- Items ----------------
function nextAfter(id) {
  const i = ALL.findIndex((x) => x.id === id);
  return ALL[i + 1] || null;
}
// Inside a session's "new material" block, finishing a step moves along the path;
// in other blocks the session decides what comes next.
const inNewBlock = () => session.active() && (session.current() || {}).kind === 'new';
function afterBtn(it) {
  if (session.active() && !inNewBlock()) return '';
  const n = nextAfter(it.id);
  return n ? `<a class="btn" href="#/item/${esc(n.id)}">${icon('next')}<span>Next step</span></a>` : '';
}

export function itemView(root, id) {
  const it = item(id);
  if (!it) { root.innerHTML = `<section class="page"><div class="empty">That step no longer exists. <a href="#/path">Back to the path</a>.</div></section>`; return; }
  const back = session.active() ? '#/today' : `#/level/${it.level}`;
  const banner = session.banner();
  const sub = `Level ${it.level} · ${it.unitTitle}`;

  if (it.type === 'read' || it.type === 'offline') {
    const done = isDone(id);
    root.innerHTML = `${banner}
    <section class="page">
      <div class="page-head"><div><a class="btn ghost" href="${back}">${icon('back')}<span>Back</span></a>
        <h1 style="margin-top:8px">${esc(it.title)}</h1><p>${esc(sub)}</p></div></div>
      <div class="read-page">
        <article class="panel read-card prose">${it.body || ''}${LESSON_FIGS[id] || ''}</article>
        <aside class="side"><div class="panel">
          <p class="muted small">${it.type === 'offline' ? 'The app can’t check this one. Do it properly, then tick it off.' : 'Read it once, then put it straight into practice in the next step.'}</p>
          <button class="btn primary" id="done" style="width:100%">${done ? 'Done' : it.type === 'offline' ? 'I did this' : 'Got it'}</button>
          <div style="margin-top:10px">${afterBtn(it)}</div>
        </div></aside>
      </div>
    </section>`;
    root.querySelector('#done').onclick = () => {
      update((s) => { s.items[id] = { ...(s.items[id] || {}), done: true }; });
      const n = nextAfter(id);
      if (session.active() && !inNewBlock()) session.next(); else if (n) location.hash = `#/item/${n.id}`;
    };
    return mountFigures(root.querySelector('.read-card'));
  }

  if (it.type === 'drill') {
    return mountDrill(root, {
      title: it.title || DRILL_TITLE[it.drill], subtitle: DRILL_INTRO[it.drill] || sub,
      questions: questionsFor(it.drill, it.params), id, back, banner, after: afterBtn(it),
    });
  }

  if (it.type === 'improv') return improvView(root, null, it, banner, back);

  // exercise / piece
  const ex = exerciseFor(it);
  if (!ex) { root.innerHTML = `<section class="page"><div class="empty">This exercise could not be loaded.</div></section>`; return null; }
  const p = it.type === 'piece' ? piece(it.pieceId) : null;
  return mountPlayer(root, {
    ex, id, stages: it.hands, back, banner,
    subtitle: p ? `${p.composer}${p.year ? ', ' + p.year : ''} · ${sub}` : sub,
    after: afterBtn(it),
  });
}

export function genView(root, query) {
  const spec = JSON.parse(query.get('spec') || '{}');
  const seed = query.get('seed') ? +query.get('seed') : Math.floor(Math.random() * 1e9);
  const sight = query.get('sight') === '1';
  const ex = normalize(generate(spec, seed));
  return mountPlayer(root, {
    ex, sight, id: sight ? `sight-${today()}` : `gen:${spec.gen}:${spec.key || ''}:${spec.type || spec.quality || ''}:${spec.hand || ''}`,
    back: session.active() ? '#/today' : '#/practice', banner: session.banner(),
    subtitle: sight ? 'Read ahead, keep the pulse, don’t go back.' : 'Generated exercise',
  });
}

export function pieceView(root, id, query) {
  const p = piece(id);
  if (!p) { root.innerHTML = '<section class="page"><div class="empty">Piece not found. Imported music lives only on the tablet it was imported on.</div></section>'; return null; }
  const it = ALL.find((x) => x.type === 'piece' && x.pieceId === id);
  const from = parseInt(query?.get('from') || '', 10), to = parseInt(query?.get('to') || '', 10);
  const part = from >= 1 && to >= from;
  const src = part ? sliceBars(p.ex, from, to) : p.ex;
  const ex = normalize({ ...src, title: part ? `${p.title}, bars ${from}–${to}` : p.title });
  return mountPlayer(root, {
    ex, id: it && !part ? it.id : `piece:${id}${part ? `:${from}-${to}` : ''}`, back: session.active() ? '#/today' : '#/pieces', banner: session.banner(),
    subtitle: `${p.composer}${p.year ? ', ' + p.year : ''}${p.arrangement ? ' · ' + p.arrangement : ''}`,
  });
}

// ---------------- Review ----------------
export function reviewView(root) {
  const due = dueCards();
  const exDue = due.filter((c) => c.id.startsWith('ex:')).map((c) => item(c.id.slice(3))).filter(Boolean);
  let qs = due.map((c) => questionFromCard(c.id)).filter(Boolean);
  // Nothing due: interleave a short mixed recall of what you have seen.
  if (!qs.length) {
    const seen = Object.keys(get().cards).map(questionFromCard).filter(Boolean);
    qs = seen.sort(() => Math.random() - 0.5).slice(0, 12);
  }
  qs = qs.sort(() => Math.random() - 0.5).slice(0, 30);
  if (!qs.length && !exDue.length) {
    root.innerHTML = `${session.banner()}<section class="page"><div class="page-head"><div><h1>Spaced review</h1><p>Nothing to review yet. Items join this queue as you master them on the path.</p></div></div>
      <div class="panel empty">Start with the next step on the path; review grows from there.<div style="margin-top:14px"><a class="btn primary" href="#/session/next">Skip to the next block</a></div></div></section>`;
    return null;
  }
  const exList = exDue.length ? `<div class="panel" style="padding:16px 20px;margin-top:18px"><h3>Pieces and exercises due</h3><p class="muted small">Play each once with the metronome at its goal tempo.</p>
     <ul class="items">${exDue.slice(0, 6).map((it) => `<li><a href="#/item/${esc(it.id)}"><span class="ico">${icon(it.type)}</span><span>${esc(it.title || (piece(it.pieceId) || {}).title)}</span><span class="kind">Level ${it.level}</span></a></li>`).join('')}</ul></div>` : '';
  if (!qs.length) {
    root.innerHTML = `${session.banner()}<section class="page"><div class="page-head"><div><h1>Spaced review</h1></div></div>${exList}</section>`;
    // Exercise review cards are re-graded when replayed and mastered again.
    return null;
  }
  const cleanup = mountDrill(root, { title: 'Spaced review', subtitle: 'A mix of everything due today. Mixing topics is harder, and it makes memory stick.', questions: qs, mixed: true, back: '#/today', banner: session.banner() });
  if (exList) root.querySelector('.page').insertAdjacentHTML('beforeend', exList);
  return cleanup;
}

// ---------------- Practice hub ----------------
export function practiceView(root) {
  const lv = currentLevel().id;
  const keys = Object.keys(MAJOR_KEYS).filter((k) => k !== 'Cb');
  const enc = (o) => encodeURIComponent(JSON.stringify(o));
  const tools = [
    ['read', 'Note reading: treble', 'Name and play notes on the treble staff.', `#/drill/noteReading?p=${enc({ clef: 'treble', range: ['C4', 'C6'] })}`],
    ['read', 'Note reading: bass', 'Name and play notes on the bass staff.', `#/drill/noteReading?p=${enc({ clef: 'bass', range: ['C2', 'C4'] })}`],
    ['read', 'Note reading: grand staff with sharps & flats', 'Both clefs, ledger lines, accidentals.', `#/drill/noteReading?p=${enc({ clef: 'grand', range: ['A2', 'E5'], accidentals: true })}`],
    ['read', 'Key signatures', 'Recognise every major key signature.', `#/drill/keySignatures?p=${enc({ maxAcc: 7 })}`],
    ['ear', 'Intervals by ear', 'Hear two notes and find the second.', `#/drill/intervals?p=${enc({ set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mode: 'up' })}`],
    ['ear', 'Chord qualities by ear', 'Major, minor, diminished, augmented, sevenths.', `#/drill/chords?p=${enc({ qualities: ['maj', 'min', 'dim', 'aug', 'dom7', 'maj7', 'min7'] })}`],
    ['ear', 'Scale degrees by ear', 'Hear a note in a key and play it back.', `#/drill/scaleDegrees?p=${enc({ key: 'C' })}`],
    ['read', 'Sight-reading', `New music at level ${lv}, every time.`, `#/gen?spec=${enc({ gen: 'sightReading', level: lv, hand: 'both', bars: 8 })}&sight=1`],
    ['read', 'Rhythm', 'Rhythm reading on one key.', `#/gen?spec=${enc({ gen: 'rhythm', level: lv, bars: 8, tempo: 80 })}`],
    ['ear', 'Improvise', 'Backing groove with the notes of your level.', `#/improv/${lv}`],
  ];
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>Practice tools</h1><p>Everything from the path, available any time. Today’s plan already mixes these for you.</p></div></div>
    <h2 class="section-title">Technique</h2>
    <div class="panel form-row" id="techForm">
      <div class="field"><label for="tk">Key</label><select id="tk">${keys.map((k) => `<option ${k === 'C' ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
      <div class="field"><label for="tt">Exercise</label><select id="tt">
        <option value="scale:major">Major scale</option><option value="scale:naturalMinor">Natural minor scale</option><option value="scale:harmonicMinor">Harmonic minor scale</option><option value="scale:melodicMinor">Melodic minor scale</option>
        <option value="scale:majorPentatonic">Major pentatonic</option><option value="scale:blues">Blues scale</option><option value="scale:chromatic">Chromatic scale</option>
        <option value="arpeggio:maj">Major arpeggio</option><option value="arpeggio:min">Minor arpeggio</option><option value="arpeggio:dom7">Dominant 7th arpeggio</option><option value="arpeggio:dim7">Diminished 7th arpeggio</option>
        <option value="chords:block">I–IV–V–I block chords</option><option value="chords:alberti">I–IV–V–I Alberti bass</option><option value="five:updown">Five-finger pattern</option><option value="hanon:1">Hanon No. 1</option>
      </select></div>
      <div class="field"><label for="to">Octaves</label><select id="to"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></div>
      <div class="field"><label for="th">Hands</label><select id="th"><option value="R">Right</option><option value="L">Left</option><option value="both" selected>Together</option></select></div>
      <div class="field"><label for="tr">Notes per beat</label><select id="tr"><option value="1">1</option><option value="0.5" selected>2</option><option value="0.25">4</option></select></div>
      <button class="btn primary" id="tgo">${icon('play')}<span>Practise</span></button>
    </div>
    <div class="two tool-groups">
      ${[['read', 'Reading and rhythm'], ['ear', 'Ear and improvising']].map(([g, title]) => `
        <div><h2 class="section-title">${title}</h2>
        <div class="panel"><ul class="items tools">${tools.filter(([k]) => k === g).map(([, t, d, h]) => `
          <li><a href="${h}"><span class="ico">${icon(t === 'Improvise' ? 'improv' : t === 'Sight-reading' || t === 'Rhythm' ? 'exercise' : 'drill')}</span>
            <span class="two-line"><b>${esc(t)}</b><span>${esc(d)}</span></span><span class="go">${icon('next')}</span></a></li>`).join('')}
        </ul></div></div>`).join('')}
    </div>
  </section>`;
  root.querySelector('#tgo').onclick = () => {
    const key = root.querySelector('#tk').value;
    const [kind, v] = root.querySelector('#tt').value.split(':');
    const octaves = +root.querySelector('#to').value;
    const hand = root.querySelector('#th').value;
    const rhythm = +root.querySelector('#tr').value;
    const spec = kind === 'scale' ? { gen: 'scale', key, type: v, octaves, hand, rhythm, tempo: 100 }
      : kind === 'arpeggio' ? { gen: 'arpeggio', key, quality: v, octaves, hand, rhythm, tempo: 88 }
      : kind === 'chords' ? { gen: 'chordProgression', key, progression: [1, 4, 5, 1], style: v, inversions: true, tempo: 80 }
      : kind === 'hanon' ? { gen: 'hanon', number: 1, key: 'C', hand: 'both', tempo: 96 }
      : { gen: 'fiveFinger', key, hand, pattern: 'updown', tempo: 90 };
    location.hash = `#/gen?spec=${enc(spec)}`;
  };
}

export function drillView(root, name, query) {
  const params = JSON.parse(query.get('p') || '{}');
  // The adaptive play-back drill is rebuilt after each round, so a newly unlocked note joins in.
  let stop = null;
  const mount = () => {
    stop = mountDrill(root, {
      title: DRILL_TITLE[name] || 'Drill', subtitle: DRILL_INTRO[name], questions: questionsFor(name, params), back: session.active() ? '#/today' : '#/practice', banner: session.banner(),
      ...(name === 'echo' && params.adaptive ? { onRound: (acc) => echoRoundDone(params.adaptive, acc), restart: () => { stop?.(); mount(); } } : {}),
    });
  };
  mount();
  return () => stop?.();
}

// ---------------- Pieces ----------------
export function piecesView(root) {
  const lv = currentLevel().id;
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>Pieces</h1><p>Public-domain music, graded. Learn in sections, hands separately first, then together, then up to tempo.</p></div></div>
    <h2 class="section-title">Your music <span class="muted">· on this tablet only</span></h2>
    <div class="panel" id="mine" style="padding:16px 20px"></div>
    ${[...new Set(PIECES.map((p) => p.level))].sort((a, b) => a - b).map((L) => `
      <h2 class="section-title">Level ${L} <span class="muted">· ${esc(LEVELS.find((x) => x.id === L)?.name || '')}</span></h2>
      <div class="panel"><ul class="items pieces">
      ${PIECES.filter((p) => p.level === L).map((p) => {
        const it = ALL.find((x) => x.type === 'piece' && x.pieceId === p.id);
        const d = it && isDone(it.id);
        const st = d ? '<span class="tag ok">Mastered</span>' : L <= lv ? '<span class="tag">Ready</span>' : L === lv + 1 ? '<span class="tag">Next level</span>' : '<span class="tag">Later</span>';
        return `<li><a href="#/piece/${esc(p.id)}" class="${d ? 'is-done' : ''}">
          <span class="ico">${icon(d ? 'done' : 'piece')}</span>
          <span class="two-line"><b>${esc(p.title)}</b><span>${esc(p.composer)}${p.year ? `, ${esc(String(p.year))}` : ''}</span>${p.arrangement ? `<span class="note">${esc(p.arrangement)}</span>` : ''}</span>
          ${st}</a></li>`;
      }).join('')}
      </ul></div>`).join('')}
    <p class="muted small" style="margin-top:14px">From level 8 on, the path names repertoire to study from printed scores (IMSLP has free editions). The app trains the skills those pieces need; it doesn’t score whole sonatas.</p>
  </section>`;
  mountMyMusic(root.querySelector('#mine'));
}

// Imported MusicXML: kept in this browser only, never uploaded.
function mountMyMusic(el, note = '') {
  const lib = library();
  const SECTION = 8;
  el.innerHTML = `
    <p class="muted small" style="margin:0 0 12px">Import a score you own as MusicXML (<b>.musicxml</b>, <b>.xml</b> or <b>.mxl</b>; MuseScore and most notation apps export it: File → Export). It stays in this browser and is never uploaded.</p>
    <label class="btn primary" style="cursor:pointer">${icon('piece')}<span>Import MusicXML</span><input type="file" id="mxl" accept=".musicxml,.xml,.mxl,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml" hidden></label>
    <div id="mxlNote" role="status">${note}</div>
    ${lib.length ? `<ul class="items pieces" style="margin-top:12px">${lib.map((p) => {
      const bars = p.report?.bars || 0;
      const secs = bars > 12 ? Array.from({ length: Math.ceil(bars / SECTION) }, (_, i) => [i * SECTION + 1, Math.min(bars, (i + 1) * SECTION)]) : [];
      // A last section of under four bars joins the one before it.
      if (secs.length > 1 && secs[secs.length - 1][1] - secs[secs.length - 1][0] < 3) secs[secs.length - 2][1] = secs.pop()[1];
      return `<li><a href="#/piece/${esc(p.id)}">
          <span class="ico">${icon('piece')}</span>
          <span class="two-line"><b>${esc(p.title)}</b><span>${esc(p.composer || 'Imported')} · ${bars} bars · ${esc(p.ex.key)} · ${p.ex.time.join('/')}</span></span>
          <span class="tag">Whole piece</span></a>
        ${secs.length ? `<div class="sec-links">${secs.map(([a, b]) => `<a class="chip" href="#/piece/${esc(p.id)}?from=${a}&to=${b}">Bars ${a}–${b}</a>`).join('')}</div>` : ''}
        <button class="linkish small del" data-id="${esc(p.id)}">Delete</button></li>`;
    }).join('')}</ul>` : ''}`;
  el.querySelector('#mxl').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = parseMusicXML(await readScoreFile(file), file.name.replace(/\.(musicxml|xml|mxl)$/i, ''));
      const entry = addToLibrary(parsed, file.name);
      const w = parsed.report.warnings;
      mountMyMusic(el, `<div class="callout ok"><b>Imported “${esc(entry.title)}”</b>: ${parsed.report.bars} bars, ${parsed.report.notes} notes, ${esc(entry.ex.key)}, ${entry.ex.time.join('/')}, goal ${entry.ex.tempo} bpm.${w.length ? `<br>Simplified for the app:<ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`);
    } catch (err) {
      mountMyMusic(el, `<div class="callout bad"><b>Could not import ${esc(file.name)}.</b> ${esc(err.message || String(err))}</div>`);
    }
  };
  el.querySelectorAll('.del').forEach((b) => { b.onclick = () => {
    const p = lib.find((x) => x.id === b.dataset.id);
    if (p && confirm(`Delete “${p.title}” from this tablet? Your practice history for it stays, but the music is removed.`)) { removeFromLibrary(p.id); mountMyMusic(el); }
  }; });
}

// ---------------- Progress ----------------
export function progressView(root) {
  const s = get();
  const sr = srsStats();
  const days = [];
  const d = new Date(); d.setDate(d.getDate() - 7 * 52 - d.getDay());
  for (let i = 0; i < 7 * 53; i++) { days.push(today(d)); d.setDate(d.getDate() + 1); }
  const totalMin = Object.values(s.log).reduce((a, b) => a + b, 0);
  const lvl = (m) => (!m ? 0 : m < 15 ? 1 : m < 35 ? 2 : m < 60 ? 3 : 4);
  const tempos = Object.entries(s.items).filter(([, v]) => v.best && v.best.tempo).slice(-8);
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>Progress</h1><p>${fmtMin(totalMin)} practised in total · ${streak()} days in a row</p></div></div>
    <div class="panel" style="padding:18px 20px"><h3 style="margin-bottom:12px">Practice calendar</h3>
      <div class="cal" aria-label="Minutes practised per day over the last year">${days.map((k) => `<i data-l="${lvl(s.log[k])}" title="${k}: ${Math.round(s.log[k] || 0)} min"></i>`).join('')}</div>
      <p class="small muted" style="margin-top:10px">Darker means longer. Short daily sessions beat occasional long ones.</p></div>
    <div class="two" style="margin-top:20px">
      <div class="panel" style="padding:18px 20px"><h3 style="margin-bottom:8px">Levels</h3>
        ${LEVELS.map((lv) => { const p = levelProgress(lv); return `<div class="stat-row"><span>${lv.id}. ${esc(lv.name)}</span><b>${pct(p.pct)}</b></div>`; }).join('')}</div>
      <div class="panel" style="padding:18px 20px"><h3 style="margin-bottom:8px">Memory</h3>
        <div class="stat-row"><span>Items in spaced review</span><b>${sr.total}</b></div>
        <div class="stat-row"><span>Due now</span><b>${sr.due}</b></div>
        <div class="stat-row"><span>Stable (3+ weeks between reviews)</span><b>${sr.learned}</b></div>
        <h3 style="margin:18px 0 8px">Recently mastered</h3>
        ${tempos.length ? tempos.reverse().map(([id, v]) => { const it = item(id); return `<div class="stat-row"><span>${esc(it ? it.title || (piece(it.pieceId) || {}).title : id)}</span><b>${esc(String(v.best.tempo))} bpm</b></div>`; }).join('') : '<p class="muted small">Mastered exercises appear here with their tempo.</p>'}
      </div>
    </div>
  </section>`;
}

// ---------------- Settings ----------------
export function settingsView(root) {
  const s = get().settings;
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>Settings</h1></div></div>
    <div class="two">
      <div class="panel" style="padding:18px 22px">
        <h3>Practice</h3>
        <div class="field" style="margin-top:12px"><label for="dm">Daily practice time</label>
          <select id="dm">${[20, 30, 45, 60, 75, 90, 120].map((m) => `<option value="${m}" ${s.dailyMinutes === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></div>
        <label class="toggle"><input type="checkbox" id="metro" ${s.metronome ? 'checked' : ''}> Metronome clicks in tempo mode</label>
        <div class="field"><label for="mv">Metronome volume</label><input type="range" id="mv" min="0.1" max="1" step="0.05" value="${s.metronomeVolume}"></div>
        <div class="field"><label for="tm">Timing with the metronome</label>
          <select id="tm">${[['relaxed', 'Relaxed: right notes count, timing is a tip'], ['standard', 'Standard: notes must land near the click'], ['strict', 'Strict: notes must land on the click']].map(([v, l]) => `<option value="${v}" ${(s.timing || 'relaxed') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <p class="muted small" id="tmHelp"></p>
        <div class="field"><label for="cm">Position marker in the music</label>
          <select id="cm">${[['glide', 'Glides along with the beat'], ['jump', 'Jumps from note to note']].map(([v, l]) => `<option value="${v}" ${(s.cursorMotion || 'glide') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="fn">Finger numbers in the music</label>
          <select id="fn">${[['all', 'On every note'], ['moves', 'Only where the hand moves']].map(([v, l]) => `<option value="${v}" ${(s.fingerNumbers || 'all') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
      <div class="panel" style="padding:18px 22px">
        <h3>Timing check</h3>
        <div id="timingCheck"></div>
      </div>
      <div class="panel" style="padding:18px 22px">
        <h3>Sound</h3>
        <label class="toggle"><input type="checkbox" id="sm" ${s.soundWhenMidi ? 'checked' : ''}> Tablet also sounds the notes I play on the piano</label>
        <p class="muted small">Leave this off: your piano makes its own sound, and doubling it adds delay.</p>
        <label class="toggle"><input type="checkbox" id="ss" ${s.screenSound ? 'checked' : ''}> Sound for the on-screen keyboard</label>
        <button class="btn" id="test">${icon('sound')}<span>Test sound</span></button>
      </div>
      <div class="panel" style="padding:18px 22px">
        <h3>Profile: ${esc(currentProfile()?.name || '')}</h3>
        <p class="muted small">These settings and all progress belong to this person. Others who share the tablet have their own.</p>
        <a class="btn" href="#/who">Switch person or edit profiles</a>
      </div>
      <div class="panel" style="padding:18px 22px">
        <h3>${esc(currentProfile()?.name || 'Your')}’s progress</h3>
        <p class="muted small">Progress is stored on this tablet in Chrome. Clearing Chrome’s site data erases it, so export a backup now and then.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="exp">Export backup</button>
        <label class="btn" for="imp">Import backup</label><input type="file" id="imp" accept="application/json" hidden></div>
      </div>
      <div class="panel" style="padding:18px 22px">
        <h3>Start over</h3>
        <p class="muted small">Erase ${esc(currentProfile()?.name || 'this profile')}’s progress and start from Level 1. Other profiles are not touched. Export first if you might want it back.</p>
        <button class="btn danger" id="rst">Erase this profile’s progress</button>
      </div>
    </div>
  </section>`;
  const $ = (q) => root.querySelector(q);
  $('#dm').onchange = (e) => update((st) => { st.settings.dailyMinutes = +e.target.value; });
  $('#metro').onchange = (e) => update((st) => { st.settings.metronome = e.target.checked; });
  $('#mv').oninput = (e) => update((st) => { st.settings.metronomeVolume = +e.target.value; });
  const TM_HELP = {
    relaxed: 'Best when starting. A note counts if it is the right key at roughly the right moment (within about half a beat). Afterwards you get a tip if you tend to be early or late.',
    standard: 'A note counts within about a third of a beat of the click, and is marked if it is noticeably early or late. Use it once Relaxed feels easy.',
    strict: 'For polishing: a note counts only close to the click, and small slips are marked.',
  };
  const tmHelp = () => { $('#tmHelp').textContent = TM_HELP[$('#tm').value]; };
  tmHelp();
  $('#tm').onchange = (e) => { update((st) => { st.settings.timing = e.target.value; }); tmHelp(); };
  $('#cm').onchange = (e) => update((st) => { st.settings.cursorMotion = e.target.value; });
  $('#fn').onchange = (e) => update((st) => { st.settings.fingerNumbers = e.target.value; });
  $('#sm').onchange = (e) => update((st) => { st.settings.soundWhenMidi = e.target.checked; });
  $('#ss').onchange = (e) => update((st) => { st.settings.screenSound = e.target.checked; });
  $('#test').onclick = () => [60, 64, 67, 72].forEach((m, i) => playNote(m, { when: audio().currentTime + i * 0.2, duration: 0.6 }));
  $('#exp').onclick = exportJSON;
  $('#imp').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';   // so choosing the same file again still works
    if (!file) return;
    try {
      const data = await readBackup(file);
      const me = currentProfile()?.name || 'this profile';
      const from = data.profileName ? `${data.profileName}’s backup` : 'this backup';
      if (!confirm(`Replace ${me}’s progress with ${from}? ${me}’s current progress will be lost.`)) return;
      applyBackup(data);
      toast('Progress restored.');
      location.hash = '#/progress';
    } catch (err) { toast(err.message); }
  };
  $('#rst').onclick = () => { if (confirm(`Erase all of ${currentProfile()?.name || 'this profile'}’s progress? This cannot be undone.`)) { reset(); toast('Progress erased.'); location.hash = '#/today'; } };
  return mountTimingCheck($('#timingCheck'));
}

// ---------------- Connect ----------------
export function connectView(root) {
  root.innerHTML = `
  <section class="page">
    <div class="page-head"><div><h1>Connect your piano</h1><p>Keyed listens to your RockJam over USB-MIDI and checks every note you play.</p></div></div>
    <div class="connect">
      <div class="panel" style="padding:22px 24px">
        <ol class="steps">
          <li><div><b>Use the port labelled “MIDI”, not “USB”.</b><br><span class="muted">On the back of the RJ88DP, the square port labelled <strong>MIDI</strong> (USB-B, like a printer’s) carries your notes. The flat port labelled <strong>USB</strong> is only for playing MP3s from a USB stick. You need a USB-B to USB-C cable, or a USB-A to USB-B printer cable plus a USB-C OTG adapter.</span></div></li>
          <li><div><b>Turn the piano on, then plug in.</b><br><span class="muted">If Android shows USB options, set “USB controlled by” to “This device”. Don’t pick “MIDI”: that makes the tablet act as the instrument.</span></div></li>
          <li><div><b>Allow MIDI.</b><br><span class="muted">Press the button below. Chrome asks once whether this site may use MIDI devices.</span></div></li>
          <li><div><b>Play any key.</b><br><span class="muted">The note appears here. If it does, everything works.</span></div></li>
        </ol>
        <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary big" id="conn">Allow MIDI and connect</button><button class="btn big" id="recheck">Check again</button></div>
        <p class="small" id="status" style="margin-top:14px;font-weight:700" role="status"></p>
        <div class="small muted" id="devs"></div>
        <details style="margin-top:16px"><summary style="cursor:pointer;font-weight:700">Piano not found?</summary>
          <ul class="prose small" style="margin-top:8px">
            <li>Swipe down from the top of the tablet while the piano is plugged in. Find the Android “USB” notification and tap it.</li>
            <li>Set <strong>USB controlled by</strong> to <strong>This device</strong>. The tablet must be in charge.</li>
            <li>Do <strong>not</strong> choose “MIDI” under “Use USB for”: that turns the tablet itself into a MIDI device and hides the piano.</li>
            <li>Check the cable is in the square port labelled <strong>MIDI</strong>, not the flat <strong>USB</strong> port (that one is for USB sticks).</li>
            <li>No USB notification at all? The cable or adapter isn’t carrying data. Many cables only charge; adapters must be OTG.</li>
            <li>Unplug and replug the piano, then press <strong>Check again</strong>.</li>
          </ul></details>
      </div>
      <div class="panel" style="padding:22px 24px;text-align:center">
        <p class="muted">Last note played</p>
        <div class="live-note" id="live">–</div>
        <p class="muted small" id="src"></p>
        <div id="kb" class="kb compact" style="margin-top:18px"></div>
        <p class="small muted" style="margin-top:12px">No piano nearby? Tap the keys above, or use a computer keyboard (A W S E D F …).</p>
      </div>
    </div>
  </section>`;
  const $ = (q) => root.querySelector(q);
  const kb = keyboard($('#kb'), { lo: 48, hi: 72 });
  const showStatus = () => {
    const st = input.status;
    $('#status').textContent = st.error ? st.error
      : st.connected ? `Connected: ${st.devices.filter((d) => d.state === 'connected').map((d) => d.name).join(', ')}`
      : st.devices.length === 0 && st.supported ? 'MIDI allowed, but no device found yet. Check the cable and that the piano is on.' : '';
  };
  const showDevs = () => {
    const st = input.status;
    if (!st.checkedAt) { $('#devs').textContent = ''; return; }
    const list = (xs) => (xs && xs.length ? xs.map((d) => `${esc(d.name)} (${esc(d.state)})`).join(', ') : 'none');
    $('#devs').innerHTML = `Inputs seen by Chrome: ${list(st.devices)}<br>Outputs: ${list(st.outputs)}<br>Last checked ${new Date(st.checkedAt).toLocaleTimeString()}`;
  };
  $('#conn').onclick = async () => { await connectMIDI(); showStatus(); showDevs(); };
  $('#recheck').onclick = async () => { await connectMIDI(); showStatus(); showDevs(); toast(input.status.connected ? 'Piano found.' : 'Still no MIDI device.'); };
  const off1 = input.on('status', () => { showStatus(); showDevs(); });
  const off2 = input.on('noteon', ({ midi, source, velocity }) => {
    $('#live').textContent = noteName(midi);
    $('#src').textContent = source === 'midi' ? `From the piano · velocity ${velocity}` : source === 'keys' ? 'From the computer keyboard' : 'From the screen';
  });
  showStatus(); showDevs();
  return () => { off1(); off2(); kb.destroy(); };
}

// ---------------- Break ----------------
export function breakView(root) {
  const block = session.current();
  let left = (block ? block.minutes : 3) * 60;
  root.innerHTML = `${session.banner()}<section class="page"><div class="break-screen">
    <div><div class="clock" id="clock"></div><h2 style="margin-top:12px">Rest your hands</h2>
    <p class="muted prose" style="margin:10px auto 0">Stand up, roll your shoulders, shake out your wrists. Short breaks keep practice sharp and help what you just learned settle.</p></div>
    </div></section>`;
  const tick = () => {
    const c = root.querySelector('#clock');
    if (!c) return;
    c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (left-- <= 0) { clearInterval(h); playNote(72, { duration: 0.6 }); }
  };
  const h = setInterval(tick, 1000); tick();
  return () => clearInterval(h);
}

// ---------------- Improvise ----------------
export function improvView(root, level, it = null, banner = session.banner(), back = session.active() ? '#/today' : '#/practice') {
  const lvl = +(level || (it && it.level) || currentLevel().id);
  const keys = keysForLevel(lvl);
  const bk = it && it.backing ? it.backing : null;
  const key = bk ? bk.key : keys[Math.floor(Date.now() / 86400000) % keys.length];
  const scaleName = (it && it.scale) || (lvl <= 3 ? 'majorPentatonic' : lvl <= 5 ? 'major' : lvl <= 7 ? 'blues' : 'dorian');
  const prog = bk ? bk.progression : lvl <= 3 ? [1, 5, 6, 4] : lvl <= 6 ? [1, 6, 4, 5] : [2, 5, 1, 1];
  let tempo = bk ? bk.tempo || 84 : 84;
  const tonicPc = (MAJOR_KEYS[key] || MAJOR_KEYS.C).tonic;
  const minorish = scaleName === 'blues' || scaleName === 'minorPentatonic' || scaleName === 'dorian';
  const scaleRoot = minorish && scaleName !== 'blues' ? tonicPc + 2 : tonicPc; // dorian on ii
  const scalePcs = SCALES[scaleName].map((s) => (scaleRoot + s) % 12);
  const names = scalePcs.map((pc) => noteName(60 + pc, key, false)).join(' ');
  const clock = practiceClock();

  root.innerHTML = `${banner}
  <section class="page">
    <div class="page-head"><div><a class="btn ghost" href="${back}">${icon('back')}<span>Back</span></a>
      <h1 style="margin-top:8px">${esc(it ? it.title : 'Improvise')}</h1>
      <p>${esc(key)} · ${esc(scaleName.replace(/([A-Z])/g, ' $1').toLowerCase())}: ${esc(names)} · progression ${prog.map((d) => chordName((tonicPc + SCALES.major[d - 1]) % 12, [1, 4, 5].includes(d) ? 'maj' : d === 7 ? 'dim' : 'min', key)).join(' – ')}</p></div>
      <div style="display:flex;gap:10px;align-items:center"><button class="btn" id="slow">−</button><b id="bpm">${tempo} bpm</b><button class="btn" id="fast">+</button>
      <button class="btn primary big" id="go">${icon('play')}<span>Start groove</span></button></div>
    </div>
    <div class="read-page">
      <div class="panel read-card prose">${it && it.body ? it.body : `<p><strong>Call and response.</strong> Play a short idea of two to four notes, then answer it with a variation: same rhythm, different notes, or the same notes in a new rhythm.</p><ul><li>Use only the highlighted keys. Every one sounds right over this backing.</li><li>Leave space. Rests make phrases.</li><li>End phrases on the key’s home note, ${esc(noteName(60 + tonicPc, key, false))}.</li></ul>`}</div>
      <aside class="side"><div class="panel"><div class="stat-row"><span>Notes played</span><b id="count">0</b></div><div class="stat-row"><span>In the scale</span><b id="inScale">–</b></div></div>
        ${it ? `<button class="btn" id="done" style="width:100%">Mark as done</button>` : ''}</aside>
    </div>
    <div id="kb" class="kb" style="margin-top:20px"></div>
  </section>`;
  const $ = (q) => root.querySelector(q);
  const kb = keyboard($('#kb'), { lo: 48, hi: 84 });
  const marks = []; for (let m = 48; m <= 84; m++) if (scalePcs.includes(m % 12)) marks.push(m);
  kb.hint(marks);
  let count = 0, good = 0;
  const off = input.on('noteon', ({ midi }) => { count++; if (scalePcs.includes(midi % 12)) good++; $('#count').textContent = count; $('#inScale').textContent = pct(good / count); });

  let met = null, chordTimer = null;
  const tonic = 48 + tonicPc;
  function startGroove() {
    stopGroove();
    const ac = audio();
    const spb = 60 / tempo;
    const t0a = ac.currentTime + 0.15;
    met = new Metronome({ bpm: tempo, volume: 0.35 });
    met.start(t0a);
    let bar = 0;
    const schedule = () => {
      const at = t0a + bar * 4 * spb;
      if (at > ac.currentTime + 2) return;
      const d = prog[bar % prog.length];
      const ch = diatonicTriad(tonic - 12, d);
      playNote(ch[0] - 12 + 12, { when: at, duration: spb * 1.9, velocity: 58 });
      ch.forEach((m) => playNote(m + 12, { when: at + spb, duration: spb * 0.9, velocity: 42 }));
      ch.forEach((m) => playNote(m + 12, { when: at + 3 * spb, duration: spb * 0.9, velocity: 38 }));
      playNote(ch[2], { when: at + 2 * spb, duration: spb * 1.8, velocity: 50 });
      bar++;
      schedule();
    };
    chordTimer = setInterval(schedule, 200);
    schedule();
    keepAwake(true);
    $('#go').innerHTML = `${icon('stop')}<span>Stop</span>`;
  }
  function stopGroove() { met?.stop(); clearInterval(chordTimer); met = null; $('#go').innerHTML = `${icon('play')}<span>Start groove</span>`; }
  $('#go').onclick = () => (met ? stopGroove() : startGroove());
  $('#slow').onclick = () => { tempo = Math.max(50, tempo - 6); $('#bpm').textContent = `${tempo} bpm`; if (met) startGroove(); };
  $('#fast').onclick = () => { tempo = Math.min(160, tempo + 6); $('#bpm').textContent = `${tempo} bpm`; if (met) startGroove(); };
  if (it) $('#done').onclick = () => { update((s) => { s.items[it.id] = { ...(s.items[it.id] || {}), done: true }; }); toast('Marked as done.'); if (session.active() && !inNewBlock()) session.next(); else { const n = nextAfter(it.id); if (n) location.hash = `#/item/${n.id}`; } };
  return () => { stopGroove(); off(); kb.destroy(); keepAwake(false); clock.stop(); };
}

// ---------------- Who's playing ----------------
function profileSummary(id) {
  const d = profileData(id);
  const done = Object.values(d.items || {}).filter((x) => x && x.done).length;
  let n = 0;
  const day = new Date();
  if (!(d.log || {})[today(day)]) day.setDate(day.getDate() - 1);
  while ((d.log || {})[today(day)] > 0) { n++; day.setDate(day.getDate() - 1); }
  if (!done && !Object.keys(d.log || {}).length) return 'Not started yet';
  return `${done} step${done === 1 ? '' : 's'} done${n ? ` · ${n}-day streak` : ''}`;
}

export function whoView(root) {
  let managing = false;
  let confirmId = null;
  const paint = () => {
    const list = profiles();
    const cur = currentProfile();
    root.innerHTML = `
    <section class="page who">
      <div class="page-head"><div><h1>${list.length ? 'Who’s playing?' : 'Who’s learning?'}</h1>
        <p>${list.length ? 'Each person has their own path, daily plan, reviews and settings.' : 'Add your name to start. Everyone who shares this tablet gets their own profile and progress.'}</p>
        ${!managing && list.some((p) => p.name === 'Me') ? '<p>Your earlier progress is in “Me”. Tap <b>Edit profiles</b> to put your name on it.</p>' : ''}</div>
        ${list.length ? `<button class="btn" id="manage" aria-pressed="${managing}">${managing ? 'Done' : 'Edit profiles'}</button>` : ''}
      </div>
      <div class="who-grid">
        ${list.map((p) => `
          <div class="who-card${cur && cur.id === p.id ? ' is-current' : ''}" data-id="${p.id}">
            ${managing ? `
              <span class="av" style="background:${PROFILE_COLORS[p.color] || PROFILE_COLORS[0]}">${esc(p.name.slice(0, 1).toUpperCase())}</span>
              ${confirmId === p.id ? `
                <p class="who-confirm"><b>Delete ${esc(p.name)}?</b> All of this profile’s progress is erased. This can’t be undone.</p>
                <div class="who-actions"><button class="btn danger" data-del-yes="${p.id}">Delete ${esc(p.name)}</button><button class="btn" data-del-no>Cancel</button></div>`
              : `
                <div class="field"><label for="nm-${p.id}">Name</label><input id="nm-${p.id}" data-rename="${p.id}" value="${esc(p.name)}" maxlength="30" autocomplete="off"></div>
                <button class="btn danger" data-del="${p.id}">Delete profile</button>`}`
            : `
              <button class="who-pick" data-pick="${p.id}">
                <span class="av" style="background:${PROFILE_COLORS[p.color] || PROFILE_COLORS[0]}">${esc(p.name.slice(0, 1).toUpperCase())}</span>
                <span class="nm">${esc(p.name)}</span>
                <span class="sum">${esc(profileSummary(p.id))}</span>
              </button>`}
          </div>`).join('')}
        ${managing ? '' : `
          <form class="who-card who-add" id="addForm">
            <label for="newName"><b>${list.length ? 'Add a person' : 'Your name'}</b></label>
            <input id="newName" maxlength="30" autocomplete="off" placeholder="Name" required>
            <button class="btn primary">${list.length ? 'Add and start' : 'Start'}</button>
          </form>`}
      </div>
    </section>`;
    const $ = (q) => root.querySelector(q);
    $('#manage') && ($('#manage').onclick = () => { managing = !managing; confirmId = null; paint(); });
    root.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => useProfile(b.dataset.pick); });
    root.querySelectorAll('[data-rename]').forEach((inp) => { inp.onchange = () => { renameProfile(inp.dataset.rename, inp.value); paintChip(); }; });
    root.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { confirmId = b.dataset.del; paint(); }; });
    root.querySelectorAll('[data-del-no]').forEach((b) => { b.onclick = () => { confirmId = null; paint(); }; });
    root.querySelectorAll('[data-del-yes]').forEach((b) => {
      b.onclick = () => {
        const wasCurrent = deleteProfile(b.dataset.delYes);
        confirmId = null;
        if (wasCurrent) { location.hash = '#/who'; location.reload(); return; }
        if (!profiles().length) managing = false;
        paint();
      };
    });
    const form = $('#addForm');
    if (form) form.onsubmit = (e) => { e.preventDefault(); const name = $('#newName').value.trim(); if (name) useProfile(addProfile(name), '#/today'); };
  };
  paint();
}

/** The person chip in the rail. */
export function paintChip() {
  const el = document.getElementById('whoChip');
  if (!el) return;
  const p = currentProfile();
  el.hidden = !p;
  if (!p) return;
  el.querySelector('.av').textContent = p.name.slice(0, 1).toUpperCase();
  el.querySelector('.av').style.background = PROFILE_COLORS[p.color] || PROFILE_COLORS[0];
  el.querySelector('.label').textContent = p.name;
  el.title = `${p.name}: switch person`;
}
