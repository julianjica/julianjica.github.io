// "How speed works": the explanation behind the tempo controls, shaped to the exercise in front of the learner.
import { esc } from './ui.js';
import { clickPlan } from './exercise.js';
import { get } from './store.js';

const BEAT_NOTE = { 2: 'half note', 4: 'quarter note', 8: 'dotted quarter note' };

const timingLine = () => ({
  relaxed: 'Timing is set to <em>Relaxed</em>: a right note counts if it lands within about half a beat of the click, and timing comes back as a tip, not a score.',
  standard: 'Timing is set to <em>Standard</em>: a note counts within about a third of a beat of the click.',
  strict: 'Timing is set to <em>Strict</em>: a note counts only close to the click.',
})[get().settings.timing || 'relaxed'] + ' Change it in <a href="#/settings">Settings</a>.';

export function tempoHelpHTML(ex, bpm) {
  const [top, bottom] = ex.time;
  const { perBar, compound } = clickPlan(ex.time, bpm);
  const thisPiece = compound
    ? `In this exercise (${top}/${bottom}) the speed counts quarter notes, but the click falls on every <strong>dotted quarter</strong>, so you hear ${perBar} click${perBar > 1 ? 's' : ''} per bar. That is how ${top}/8 is felt.`
    : `In this exercise (${top}/${bottom}) one click is one <strong>${BEAT_NOTE[bottom] || 'beat'}</strong>, so every bar has ${perBar} clicks. The first click of each bar is higher.`;
  return `
    <h2 tabindex="-1" autofocus>How speed works</h2>
    <div class="prose">
      <p><strong>bpm means beats per minute:</strong> how many clicks you hear in a minute. 60 bpm is one click every second; 120 is two every second. You are at ${bpm} bpm, ${bpm < 56 ? 'slower than one click a second' : bpm <= 64 ? 'about one click a second' : 'faster than one click a second'}.</p>
      <p>${thisPiece}</p>
      <h3>Playing with the click</h3>
      <ul>
        <li><strong>Listen first.</strong> Press <em>Listen</em> and count along aloud before you play.</li>
        <li><strong>Count-in.</strong> After Start, one bar of clicks plays and the big numbers count down. Your first note goes on the click after the countdown.</li>
        <li><strong>Land with the click,</strong> not after it. The result tells you if you ran early or late.</li>
        <li><strong>How strict is it?</strong> ${timingLine()}</li>
        <li><strong>Marked late when you feel in time?</strong> Run the <a href="#/settings">timing check</a> in Settings once. It measures this tablet's delay so the app judges by the click you hear.</li>
        <li><strong>Keep going.</strong> If you miss a note, don’t stop. Rejoin on the next beat.</li>
      </ul>
      <h3>How the app sets your speed</h3>
      <p>Every exercise starts below its goal speed, and the app moves you after each run:</p>
      <table class="rule-table">
        <tr><th>97% or more</th><td>about 12% faster</td></tr>
        <tr><th>93–96%</th><td>about 6% faster</td></tr>
        <tr><th>90–92%</th><td>a small step faster</td></tr>
        <tr><th>75–89%</th><td>same speed, play it again</td></tr>
        <tr><th>under 75%</th><td>about 8% slower</td></tr>
      </table>
      <p>The goal marker is the finish line: 90% or better <em>at</em> the goal masters this hand. The filled bar on the scale shows the fastest speed you have played cleanly. You can always change the speed yourself with <em>Slower</em> and <em>Faster</em>.</p>
      <p><strong>Why slow first?</strong> Your hands learn exactly what they repeat. Clean, slow repetitions build the right movements; speeding up in small steps keeps them clean. Rushing builds mistakes you later have to unlearn.</p>
      <p>Learn mode has no clock: the music waits for each note. Use it to learn the notes, then switch to <em>With metronome</em>.</p>
    </div>
    <form method="dialog"><button class="btn primary">Got it</button></form>`;
}

/** Opens the explanation in a modal dialog. */
export function openTempoHelp(ex, bpm) {
  let d = document.getElementById('tempoHelp');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'tempoHelp';
    d.className = 'sheet';
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('a')) d.close(); });
    document.body.appendChild(d);
  }
  d.innerHTML = tempoHelpHTML(ex, bpm);
  d.setAttribute('aria-label', esc('How speed works'));
  d.showModal();
  d.scrollTop = 0;
  return d;
}
