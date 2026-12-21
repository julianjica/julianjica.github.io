// The exercise player: music, cursor, hand stages, wait/tempo modes, tempo ladder, results.
import { renderExercise } from '../notation.js';
import { keyboard, rangeFor } from '../keyboard.js';
import { Player } from '../player.js';
import { nextTempo, tempoName, TEMPO_MARKS, TEMPO_GLOSS, clickPlan, handsAvailable } from '../exercise.js';
import { Metronome } from '../audio.js';
import { openTempoHelp } from '../tempo-help.js';
import { get, update, practiceClock } from '../store.js';
import { input } from '../input.js';
import { grade } from '../srs.js';
import { esc, icon, seg, bindSeg, pct, keepAwake } from '../ui.js';
import { noteName } from '../theory.js';

const HAND_LABEL = { R: 'Right hand', L: 'Left hand', both: 'Hands together' };

/**
 * opts: { ex, id (progress key, optional), stages ['R','L','both'], sight, back, onComplete, subtitle }
 */
export function mountPlayer(root, opts) {
  const { ex } = opts;
  const id = opts.id || null;
  const stages = opts.stages || handsAvailable(ex);
  const prog = () => (id ? get().items[id] : null) || { stages: {} };
  const stageState = (h) => prog().stages?.[h] || { wait: false, secure: 0 };

  // Choose where to start: first stage not passed.
  const firstOpen = stages.find((h) => !stageState(h).passed) || stages[stages.length - 1];
  const st = {
    hands: opts.sight ? stages[stages.length - 1] : firstOpen,
    mode: opts.sight ? 'tempo' : (stageState(firstOpen).wait ? 'tempo' : 'wait'),
    bpm: opts.sight ? ex.startTempo : Math.max(ex.startTempo, stageState(firstOpen).secure || ex.startTempo),
  };
  const s = get().settings;
  const t0 = performance.now();
  const clock = practiceClock();

  root.innerHTML = `
  <section class="player">
    <header>
      ${opts.banner || ''}
      <div class="player-bar">
        <a class="btn ghost" href="${esc(opts.back || '#/today')}" aria-label="Back">${icon('back')}</a>
        <div class="title"><h1>${esc(ex.title || 'Exercise')}</h1><p title="${esc(opts.subtitle || '')}">${esc(opts.subtitle || '')}</p></div>
        <div class="ctrls">
          ${opts.sight ? '' : seg('Hands', ['R', 'L', 'both'].map((h) => [h, h === 'both' ? 'Both' : h === 'R' ? 'Right' : 'Left', !stages.includes(h)]), st.hands)}
          ${opts.sight ? '' : seg('Mode', [['wait', 'Learn'], ['tempo', 'With metronome']], st.mode)}
          <button class="btn primary" id="go">${icon('play')}<span>Start</span></button>
        </div>
      </div>
      <div id="result"></div>
    </header>
    <div class="score-wrap" id="scoreWrap">
      <div class="coach" id="coach"></div>
      <div class="score" id="score"><div id="music"></div><div class="cursor" id="cursor" hidden></div><div class="countin" id="countin"></div></div>
    </div>
    <div class="dock">
      <div class="tempo" id="tempo">
        <div class="mode-line" id="modeLine"></div>
        <div class="readout">
          <div class="bpm"><b id="bpmNum"></b><span>beats per<br>minute</span></div>
          <div class="tname" id="tname"></div>
        </div>
        <div class="beats" id="beats" aria-hidden="true"></div>
        <div class="tempo-tools">
          <button class="btn" id="listen" aria-pressed="false">${icon('sound')}<span>Listen</span></button>
          <label class="toggle small"><input type="checkbox" id="metro" ${s.metronome ? 'checked' : ''}> Click sound</label>
          <button class="btn ghost help" id="tempoHelpBtn" aria-label="How speed works">?</button>
        </div>
        <div class="brk"></div>
        <button class="btn step" id="slower" aria-label="Slower, 4 bpm">−<span>Slower</span></button>
        <div class="ladder" id="ladder" role="img"></div>
        <button class="btn step" id="faster" aria-label="Faster, 4 bpm"><span>Faster</span>+</button>
      </div>
      <p class="tempo-note" id="tempoNote"></p>
      <div id="kb"></div>
    </div>
  </section>`;

  const $ = (sel) => root.querySelector(sel);
  const scoreEl = $('#score');
  const cursor = $('#cursor');
  let view, player, kb;
  const allMidis = [...ex.treble, ...ex.bass].flatMap((e) => e.notes || []);
  const [lo, hi] = rangeFor(allMidis, 25);
  kb = keyboard($('#kb'), { lo, hi });

  // Draw the score, shrinking it (never below printed-music size) so the next line is always in view.
  function draw() {
    const o = { hands: st.hands, maxBarsPerLine: 4, fingering: opts.sight ? 'moves' : (get().settings.fingerNumbers || 'all') };
    view = renderExercise($('#music'), ex, o);
    if (view.systems.length < 2) return;
    const k = view.svg.clientWidth / view.width;
    const sysPx = (view.systems[1].top - view.systems[0].top) * k;
    const avail = $('#scoreWrap').clientHeight - $('#coach').offsetHeight - 24;
    if (2 * sysPx + 16 > avail) {
      const z = Math.max(0.95, (k * (avail - 16)) / (2 * sysPx));
      if (z < k - 0.02) view = renderExercise($('#music'), ex, { ...o, zoom: z });
    }
  }

  // While playing, fold the speed panel down to one line to give the music the room.
  function setRunning(on) { root.querySelector('.player').classList.toggle('running', on); }

  // Glide: in time with the metronome the marker moves continuously with the beat instead of
  // jumping from note to note. Boxes are cached per drawing.
  let track = null, trackFor = null;
  const glide = () => (get().settings.cursorMotion || 'glide') === 'glide';
  function trackNow() {
    if (trackFor !== view) { track = view.track(); trackFor = view; }
    return track;
  }
  // Called every frame of a run with the metronome. Before the first note (count-in, opening
  // rests) the marker waits on the first beat of the music, in both motions; with Glide it then
  // moves continuously through notes and rests.
  function glideTo(beat) {
    if (!player?.running || st.mode !== 'tempo') return;
    const tr = trackNow();
    if (!tr.length) return;
    const gl = glide();
    if (!gl && player.cur >= 0) return;   // Jump: onStep moves the marker from the first note on
    let i = 0;
    while (i + 1 < tr.length && tr[i + 1].beat <= beat) i++;
    const a = tr[i], b = tr[i + 1];
    const k = view.svg.clientWidth / view.width;
    if (cursor.hidden || Math.abs(parseFloat(cursor.style.top) - a.top * k) > 2) {
      cursor.hidden = false;
      cursor.classList.toggle('glide', gl);
      cursor.classList.remove('ease');
      cursor.style.top = `${a.top * k}px`;
      cursor.style.height = `${(a.bottom - a.top) * k}px`;
    }
    if (!gl) { cursor.style.left = `${tr[0].x * k}px`; return; }
    const span = (b ? b.beat : ex.length) - a.beat;
    const f = span > 0 ? Math.max(0, Math.min(1, (beat - a.beat) / span)) : 0;
    // Along the line towards the next onset; at a line break or the end, on to the end of this line.
    const toX = b && Math.abs(b.top - a.top) < 2 ? b.x : a.right;
    cursor.style.left = `${(a.x + (toX - a.x) * f) * k}px`;
  }

  function placeCursor(box) {
    const k = view.svg.clientWidth / view.width;
    cursor.hidden = false;
    cursor.classList.toggle('glide', glide() && st.mode === 'tempo');
    cursor.classList.toggle('ease', glide() && st.mode !== 'tempo');
    if (!(glide() && st.mode === 'tempo' && player?.running)) cursor.style.left = `${box.x * k}px`;
    else if (Math.abs(parseFloat(cursor.style.top) - box.top * k) > 2) cursor.style.left = `${box.x * k}px`;
    cursor.style.top = `${box.top * k}px`;
    cursor.style.height = `${(box.bottom - box.top) * k}px`;
    // Read-ahead: keep the current line at the top so the next line is visible below it.
    // If both lines cannot fit, slide the next line into view during the last part of the current one.
    const wrap = $('#scoreWrap');
    const off = scoreEl.offsetTop;
    const i = view.systems.findIndex((sy) => Math.abs(sy.top - box.top) < 2);
    const nxt = view.systems[i + 1];
    let target = box.top * k + off - 12;
    if (nxt) {
      const needBottom = nxt.bottom * k + off + 12;
      const lookAhead = (box.x * k) / view.svg.clientWidth > 0.7;
      if (needBottom > target + wrap.clientHeight && lookAhead) target = Math.min(needBottom - wrap.clientHeight, box.top * k + off + 30);
    }
    target = i <= 0 && target < off + 40 ? 0 : Math.max(0, target);
    if (Math.abs(target - wrap.scrollTop) > 6) wrap.scrollTo({ top: target, behavior: 'smooth' });
  }

  function coach(msg, extra = '') {
    const stLabel = opts.sight ? 'Sight-reading: one pass, keep going' : `${HAND_LABEL[st.hands]} · ${st.mode === 'wait' ? 'Learn: the music waits for you' : `${st.bpm} bpm with metronome`}`;
    $('#coach').innerHTML = `<span class="tag">${esc(stLabel)}</span><span class="say">${esc(msg)}</span>${extra}`;
  }

  // Tempo names, thinned so labels never collide at the ladder's width.
  function ticks(lo, hi, at) {
    const w = $('#ladder').clientWidth || 600;
    let last = -1e9;
    return TEMPO_MARKS.filter(([b]) => b >= lo && b <= hi).map(([b, n]) => {
      const x = ((b - lo) / (hi - lo)) * w;
      const show = x - last >= 92 && x <= w - 36;
      if (show) last = x;
      return `<div class="tick" style="left:${at(b)}">${show ? `<span>${n}</span>` : ''}</div>`;
    }).join('');
  }

  function ladder() {
    const lo = 30, hi = Math.max(ex.tempo * 1.2, 120);
    const at = (b) => `${((b - lo) / (hi - lo)) * 100}%`;
    const secure = stageState(st.hands).secure || 0;
    const near = Math.abs(st.bpm - ex.tempo) / (hi - lo) < 0.09;
    $('#ladder').innerHTML = `<div class="scale"></div>
      ${secure ? `<div class="fill" style="left:0;width:${at(secure)}"></div>` : ''}
      ${ticks(lo, hi, at)}
      ${near ? '' : `<div class="mark goal" style="left:${at(ex.tempo)}"><b>Goal ${ex.tempo}</b><i></i></div>`}
      <div class="mark now${near ? ' at-goal' : ''}" style="left:${at(st.bpm)}"><b>${st.bpm}${near ? ` · goal ${ex.tempo}` : ''}</b><i></i></div>`;
    $('#ladder').setAttribute('aria-label', `Speed ${st.bpm} beats per minute; goal ${ex.tempo}${secure ? `; fastest clean run ${secure}` : ''}`);
    const name = tempoName(st.bpm);
    $('#bpmNum').textContent = st.bpm;
    $('#tname').innerHTML = `<i>${name}</i> · ${TEMPO_GLOSS[name]}`;
    const plan = clickPlan(ex.time, st.bpm);
    $('#beats').innerHTML = Array.from({ length: plan.perBar }, (_, i) => `<i class="${i ? '' : 'one'}"></i>`).join('');
    if (listenMet) listenMet.bpm = plan.rate;
    $('#modeLine').innerHTML = st.mode === 'wait' && !opts.sight
      ? '<b>Learn mode:</b> no clock, the music waits for each note.'
      : `<b>${st.bpm} bpm</b> · ${name.toLowerCase()} · goal ${ex.tempo}`;
    const note = $('#tempoNote');
    if (opts.sight) note.textContent = `Sight-reading runs once at ${st.bpm} bpm. Keep going through mistakes.`;
    else if (st.mode === 'wait') note.innerHTML = `<b>Learn mode has no clock:</b> the music waits for each note. The speed above is used when you switch to <em>With metronome</em>.`;
    else note.innerHTML = `<b>Goal: ${ex.tempo} bpm at 90% or better.</b> ${secure ? `Fastest clean run so far: ${secure} bpm. ` : ''}The app raises the speed after clean runs and lowers it after rough ones.`;
    $('#tempo').classList.toggle('idle', st.mode === 'wait' && !opts.sight);
  }

  // Beat lights: one per click in a bar, the first one larger.
  function lightBeat(b) {
    const dots = root.querySelectorAll('#beats i');
    if (!dots.length) return;
    dots.forEach((d, i) => d.classList.toggle('on', b !== null && i === b % dots.length));
  }

  // Listen: hear the speed before playing.
  let listenMet = null;
  function stopListen() {
    listenMet?.stop(); listenMet = null;
    $('#listen').setAttribute('aria-pressed', 'false');
    $('#listen').querySelector('span').textContent = 'Listen';
    lightBeat(null);
  }
  function startListen() {
    stopRun();
    const plan = clickPlan(ex.time, st.bpm);
    listenMet = new Metronome({ bpm: plan.rate, beatsPerBar: plan.perBar, volume: get().settings.metronomeVolume, audible: true, onBeat: (b) => listenMet && lightBeat(b) });
    listenMet.start();
    $('#listen').setAttribute('aria-pressed', 'true');
    $('#listen').querySelector('span').textContent = 'Stop listening';
  }

  // The first time the metronome comes into play, explain how speed works.
  function maybeHelp(then) {
    if (opts.sight || st.mode !== 'tempo' || get().settings.tempoHelpSeen) return then?.();
    update((s) => { s.settings.tempoHelpSeen = true; });
    const d = openTempoHelp(ex, st.bpm);
    d.addEventListener('close', () => then?.(), { once: true });
  }

  function intro() {
    if (st.mode === 'wait') coach(opts.sight ? '' : 'Play the highlighted notes. Take your time; accuracy first.', ex.notes ? `<span>${esc(ex.notes)}</span>` : '');
    else coach('Press Start (or tap the sustain pedal). One bar of clicks counts you in.', ex.notes ? `<span>${esc(ex.notes)}</span>` : '');
  }

  let restartTimer = null, mounted = true, moveAt = null;
  function run(keepResult = false) {
    clearTimeout(restartTimer);
    if (!mounted) return;
    player?.stop();
    if (listenMet) stopListen();
    setRunning(true);
    if (!keepResult) $('#result').innerHTML = '';
    else clearOnPlay = true;
    moveAt = null;
    draw();
    const countEl = $('#countin');
    player = new Player(ex, view, kb, {
      hands: st.hands, mode: st.mode, bpm: st.bpm,
      metronome: $('#metro').checked, volume: get().settings.metronomeVolume,
      accompany: true,
      onStep: (i, n, box) => {
        placeCursor(box);
        // Once past a hand move, the coach line goes back to its usual words.
        if (moveAt != null && i > moveAt) { moveAt = null; if (st.mode === 'tempo') coach('Keep going; don’t stop for mistakes.'); else intro(); }
      },
      onProgress: (beat) => glideTo(beat),
      onMove: (m) => {
        moveAt = m.step;
        const key = noteName(m.midi);
        const f = m.finger ? `finger ${m.finger}` : 'a finger';
        coach(m.kind === 'cross'
          ? (m.finger === 1 ? `Thumb under: pass your ${m.hand} thumb under to ${key}.` : `Cross over: bring ${f} of your ${m.hand} hand over the thumb to ${key}.`)
          : `Move your ${m.hand} hand: ${f} on ${key}. The shaded keys show the new position.`);
      },
      onEarly: (beats) => coach(`Too early${beats >= 1.5 ? `, by about ${Math.round(beats)} beats` : ''}: that note did not count. Wait until its key lights up, then play it.`),
      timing: get().settings.timing || 'relaxed',
      onCount: (c) => { countEl.textContent = c || ''; countEl.classList.toggle('show', !!c); },
      onBeat: (b) => { if (player?.running) lightBeat(b); },
      onDone: done,
    });
    player.start();
    keepAwake(true);
    document.body.dataset.practising = '1';
    $('#go').innerHTML = `${icon('stop')}<span>Stop</span>`;
    if (st.mode === 'tempo') coach('Listen to the count-in, then play. Don’t stop for mistakes.');
    else intro();
  }

  function stopRun() {
    clearTimeout(restartTimer);
    player?.stop();
    $('#go').innerHTML = `${icon('play')}<span>Start</span>`;
    $('#countin').classList.remove('show');
    lightBeat(null);
    setRunning(false);
  }

  function saveStage(patch) {
    if (!id) return;
    update((s) => {
      const it = s.items[id] || { attempts: 0, stages: {} };
      it.stages = it.stages || {};
      it.stages[st.hands] = { ...(it.stages[st.hands] || {}), ...patch };
      it.attempts = (it.attempts || 0) + 1;
      it.updated = Date.now();
      s.items[id] = it;
    });
  }

  function done(r) {
    $('#go').innerHTML = `${icon('play')}<span>Start</span>`;
    lightBeat(null);
    $('#countin').classList.remove('show');
    const pass = r.acc >= 0.9;
    let testGoal = null;
    let verdict, next = null, cls = pass ? 'ok' : r.acc >= 0.75 ? 'late' : 'bad', advance = null;
    const relaxed = (r.timing || 'relaxed') === 'relaxed';
    const timing = r.mode === 'tempo' && r.hits && !relaxed ? ` · timing ±${r.timingMs} ms${Math.abs(r.biasMs) > 40 ? (r.biasMs > 0 ? ', a little late' : ', a little early') : ''}` : '';
    // Relaxed timing: the score counts notes only; timing comes back as a friendly tip.
    const tip = r.mode === 'tempo' && r.hits && relaxed && Math.abs(r.biasMs) > 60
      ? `<p class="muted small" style="margin-top:6px">Tip: on average your notes came ${Math.abs(r.biasMs)} ms ${r.biasMs > 0 ? 'after' : 'before'} the click. That is normal when starting; try to land ${r.biasMs > 0 ? 'with' : 'with, not ahead of,'} the click. It does not affect your score.</p>` : '';

    if (opts.sight) {
      verdict = pass ? 'Clean reading. Tomorrow brings a new one.' : 'Good: you kept going. Accuracy grows with daily reading.';
    } else if (r.mode === 'wait') {
      if (pass) {
        saveStage({ wait: true, secure: Math.max(stageState(st.hands).secure || 0, 0) });
        verdict = `Notes learned. Next: play it in time with the metronome, starting at ${st.bpm} bpm (goal ${ex.tempo}).`;
        advance = () => { st.mode = 'tempo'; syncSeg(); };
      } else {
        verdict = r.extras > r.total * 0.2 ? 'Several wrong keys. Slow down and look one note ahead.' : 'Almost. Play it once more, calmly.';
      }
    } else {
      const reached = st.bpm >= ex.tempo;
      next = nextTempo(st.bpm, r.acc, ex);
      if (pass) saveStage({ wait: true, secure: Math.max(stageState(st.hands).secure || 0, st.bpm) });
      if (pass && reached) {
        saveStage({ passed: true });
        const i = stages.indexOf(st.hands);
        const nextStage = stages[i + 1];
        if (nextStage) {
          verdict = `${HAND_LABEL[st.hands]} mastered at ${st.bpm} bpm. Next: ${HAND_LABEL[nextStage].toLowerCase()}.`;
          advance = () => { st.hands = nextStage; st.mode = stageState(nextStage).wait ? 'tempo' : 'wait'; st.bpm = Math.max(ex.startTempo, stageState(nextStage).secure || ex.startTempo); syncSeg(); };
        } else {
          verdict = 'Mastered. This goes into your spaced review.';
          if (id) {
            update((s) => { s.items[id].done = true; s.items[id].best = { acc: r.acc, tempo: st.bpm }; });
            grade(`ex:${id}`, 5);
          }
          opts.onComplete?.(r);
        }
      } else if (pass) {
        verdict = `Clean at ${st.bpm} bpm, so the speed goes up: next ${next} bpm (goal ${ex.tempo}).`;
        advance = () => { st.bpm = next; ladder(); };
        if (r.acc >= 0.97 && next < ex.tempo) testGoal = () => { st.bpm = ex.tempo; ladder(); };
      } else if (r.acc >= 0.75) {
        verdict = `Nearly there. Stay at ${st.bpm} bpm: the speed goes up after a run of 90% or better.`;
      } else {
        verdict = `Too fast for now. Drop to ${next} bpm${r.acc < 0.6 ? ', or go back to Learn mode' : ''}: slow and clean teaches your hands faster than fast and patchy.`;
        advance = () => { st.bpm = next; ladder(); };
      }
    }

    const minutes = (performance.now() - t0) / 60000;
    $('#result').innerHTML = `
      <div class="result ${cls}" role="status">
        <div class="score-big">${pct(r.acc)}<small>${r.hits} of ${r.total} notes${r.extras ? ` · ${r.extras} wrong key${r.extras > 1 ? 's' : ''}` : ''}${timing}</small></div>
        <div class="verdict"><b>${esc(verdict)}</b>${tip}</div>
        <div class="actions">
          ${advance ? `<button class="btn primary" id="adv">${icon('next')}<span>${next && next !== st.bpm && r.mode === 'tempo' && !(pass && st.bpm >= ex.tempo) ? `Continue at ${next} bpm` : 'Continue'}</span></button>` : ''}
          ${testGoal ? `<button class="btn" id="goal">Test at ${ex.tempo} bpm</button>` : ''}
          <button class="btn" id="again">${icon('again')}<span>Again</span></button>
          ${opts.after ? opts.after : ''}
        </div>
        ${r.report ? `<button class="linkish small" id="rep">Copy run report</button>` : ''}
      </div>`;
    $('#again').onclick = () => run();
    if (r.report) $('#rep').onclick = async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(r.report); b.textContent = 'Copied. Paste it in a message to check the scoring.'; }
      catch { b.replaceWith(Object.assign(document.createElement('textarea'), { value: r.report, rows: 8, className: 'rep-text', readOnly: true })); }
    };
    if (advance) $('#adv').onclick = () => { advance(); maybeHelp(run); };
    if (testGoal) $('#goal').onclick = () => { testGoal(); run(); };
    coach(pass ? 'Press Continue, or tap the sustain pedal to go on.' : 'Play again when ready.');
    opts.onResult?.(r);
    if (id) update((s) => { s.items[id] = { ...(s.items[id] || {}), last: { acc: r.acc, bpm: st.bpm, mode: r.mode, at: Date.now() } }; });
    // Hands-free: in Learn mode, playing the first note again restarts.
    if (r.mode === 'wait' && !advance) restartTimer = setTimeout(() => { if (mounted && st.mode === 'wait' && !player?.running) run(true); }, 600);
    else setRunning(false);
    ladder();
    void minutes;
  }

  function syncSeg() {
    root.querySelectorAll('.seg').forEach((g) => {
      const v = g.getAttribute('aria-label') === 'Hands' ? st.hands : st.mode;
      g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    });
    ladder();
    draw();
    intro();
  }

  bindSeg(root, (name, v) => {
    stopRun();
    if (name === 'Hands') {
      st.hands = v;
      st.bpm = Math.max(ex.startTempo, stageState(v).secure || ex.startTempo);
    } else st.mode = v;
    syncSeg();
    if (st.mode === 'wait') run(); else maybeHelp();
  });
  $('#go').onclick = () => (player?.running ? stopRun() : run());
  $('#slower').onclick = () => { st.bpm = Math.max(30, st.bpm - 4); ladder(); };
  $('#faster').onclick = () => { st.bpm = Math.min(240, st.bpm + 4); ladder(); };
  $('#listen').onclick = () => (listenMet ? stopListen() : startListen());
  $('#tempoHelpBtn').onclick = () => openTempoHelp(ex, st.bpm);
  $('#metro').onchange = (e) => update((s) => { s.settings.metronome = e.target.checked; });

  const offPedal = input.on('pedal', ({ down }) => {
    if (!down || player?.running || document.getElementById('tempoHelp')?.open) return;
    const adv = $('#adv');
    if (adv) adv.click(); else if (st.mode === 'tempo') run();
  });
  let clearOnPlay = false;
  const offWrong = input.on('noteon', ({ midi }) => {
    if (clearOnPlay && player?.running) { clearOnPlay = false; $('#result').innerHTML = ''; }
    if (!player?.running || st.mode !== 'wait' || ex.anyPitch) return;
    const step = player.steps[player.i];
    if (step && !step.notes.some((n) => n.midi === midi)) {
      coach(`You played ${noteName(midi, ex.key)}; the music asks for ${step.notes.map((n) => noteName(n.midi, ex.key)).join(' + ')}.`);
    }
  });
  const onResize = () => { if (!player?.running) draw(); };
  window.addEventListener('resize', onResize);

  document.body.classList.add('focus');
  ladder();
  draw();
  intro();
  if (st.mode === 'wait') run(); else maybeHelp();

  return () => {
    mounted = false;
    clearTimeout(restartTimer);
    player?.stop();
    listenMet?.stop();
    document.getElementById('tempoHelp')?.close();
    kb?.destroy();
    offPedal(); offWrong();
    window.removeEventListener('resize', onResize);
    keepAwake(false);
    document.body.classList.remove('focus');
    delete document.body.dataset.practising;
    clock.stop();
  };
}
