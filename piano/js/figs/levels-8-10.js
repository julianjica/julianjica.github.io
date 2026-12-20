import { kbFig, staffFig, tlFig, gridFig, circleFig } from '../figkit.js';

export default {
  'l8-u1-i2':
    staffFig('treble', 'C4:16 D4:16 E4:16 F4:16 G4:q.fe | G4:16 A4:16 B4:16 C5:16 D5:q.fe', {
      labels: 'burst||||relax|burst||||relax',
      cap: 'One impulse carries each group of four to a held note, where the hand relaxes before the next burst. When each burst is easy, join two groups and stop after both.',
    })
    + staffFig('treble', 'C4:16 D4:16 E4:16 F4:16 | C4:8d D4:16 E4:8d F4:16 | C4:16 D4:8d E4:16 F4:8d', {
      labels: 'straight||||long–short||||short–long',
      cap: 'One group in three rhythms. A finger that is slow or weak shows up at once in the dotted versions; play them, then go back to straight.',
    }),

  'l8-u1-i6':
    kbFig('C4-C5', {
      mark2: 'F4 C5',
      text: 'C4=1;C#4=3;D4=1;D#4=3;E4=1;F4=2;F#4=3;G4=1;G#4=3;A4=1;A#4=3;B4=1;C5=2',
      cap: 'Right hand going up from C: 3 on every black key, 1 on the white keys, and 2 on F and C, the second key of each white pair.',
    })
    + kbFig('C3-C4', {
      mark2: 'E3 B3',
      text: 'C3=1;C#3=3;D3=1;D#3=3;E3=2;F3=1;F#3=3;G3=1;G#3=3;A3=1;A#3=3;B3=2;C4=1',
      cap: 'Left hand going up from C: the same 3s and 1s, but 2 falls on E and B, the first key of each white pair. Each key keeps the same finger on the way down.',
    }),

  'l8-u2-i2':
    staffFig('treble', 'G4:q B4:q D5:q F5:q G5:q', {
      labels: '1|2|3|4|1',
      cap: 'G7 in the right hand: fingers 1–2–3–4 cover one octave, then the thumb passes under to G to begin the next.',
    })
    + kbFig('B3-B4', {
      mark: 'B3 D4 F4 Ab4 B4',
      text: 'B3=B;D4=D;F4=F;Ab4=A♭;B4=B',
      cap: 'B–D–F–A♭–B: every gap is three half steps, so the four notes split the octave into equal parts.',
    }),

  'l8-u3-i2':
    staffFig('treble', 'r:16 C4:16 D4:16 E4:16 F4:16 D4:16 E4:16 C4:16 | r:16 G4:16 F4:16 E4:16 D4:16 F4:16 E4:16 G4:16', {
      labels: '|motif||||||||inverted',
      cap: 'The motif that opens Invention No. 1, then the same shape turned upside down, written here from G: each step up becomes a step down, and each leap down a leap up. Look for both forms as you mark the entries.',
    })
    + tlFig([
      { label: 'Right hand', segs: [['Motif', 2, 'a'], ['Its own line', 2, 'c']] },
      { label: 'Left hand', segs: [['', 2], ['Motif, octave lower', 2, 'a']] },
    ], {
      scale: 'Bar 1, beats 1–4',
      cap: 'In bar 1 the left hand imitates the motif half a bar after the right hand, while the right hand goes on with its own line. Bracket every entry like this in your score.',
    }),

  'l8-u4-i2':
    gridFig([
      ['Themes', 'Theme 1, transition, Theme 2', 'Themes broken up', 'Theme 1, transition, Theme 2'],
      ['Keys in K. 545', 'C, then G', 'Other keys', 'F, then C'],
    ], {
      head: ['', 'Exposition', 'Development', 'Recapitulation'],
      cap: 'Sonata form, read left to right, with the keys of Mozart’s K. 545, first movement. The second theme is in G the first time and in C at the end; the recapitulation starts its first theme in F.',
    }),

  'l8-u5-i2':
    tlFig([
      { label: 'Strict', segs: [['1', 1, 'c'], ['2', 1, 'c'], ['3', 1, 'c'], ['4', 1, 'c'], ['1', 1, 'c'], ['2', 1, 'c'], ['3', 1, 'c'], ['4', 1, 'c']] },
      { label: 'Rubato', segs: [['1', 0.9, 'c'], ['2', 0.95, 'c'], ['3', 1.15, 'e'], ['4', 1.4, 'e'], ['1', 1.1, 'e'], ['2', 0.9, 'b'], ['3', 0.85, 'b'], ['4', 0.75, 'b']] },
    ], {
      scale: 'Two bars of one phrase',
      cap: 'Rubato stretches the beats around the expressive point (amber) and gives the time back afterwards (pale blue). Both lines reach the next downbeat together.',
    }),

  'l8-u6-i2':
    staffFig('bass', 'F2+Eb3:w | Bb2+Ab3:w | C3+Bb3:w | F3+A3:h Bb2+Ab3:h', {
      key: 'F',
      above: 'F7|B♭7|C7|F7|B♭7',
      labels: 'R+7|R+7|R+7|R+3|R+7',
      cap: 'Root and 7th shells for the three blues chords, at the pitches of the exercise. In the last bar F7 is played root and 3rd, so its A slips down a half step to A♭, the 7th of B♭7.',
    })
    + gridFig([
      ['Bars 1–4', 'F7', 'B♭7', 'F7', 'F7'],
      ['Bars 5–8', 'B♭7', 'B♭7', 'F7', 'F7'],
      ['Bars 9–12', 'C7', 'B♭7', 'F7', 'C7'],
    ], {
      cap: 'The 12-bar blues in F as the exercise plays it, four bars to a line. B♭7 in bar 2 is the quick change.',
    }),

  'l9-u1-i2':
    gridFig([
      ['Days 1–3', 'C', 'G', 'D'],
      ['Days 4–6', 'A', 'E', 'B'],
      ['Days 7–9', 'F♯/G♭', 'D♭', 'A♭'],
      ['Days 10–12', 'E♭', 'B♭', 'F'],
    ], {
      cap: 'One way to order the rotation: around the circle of fifths, one key a day, so every key returns every twelve days. Each day the scales, arpeggios and cadence are all in that key.',
    }),

  'l9-u2-i2':
    tlFig([
      { label: 'Soprano', segs: [['', 2], ['Answer', 2, 'b'], ['Episode', 2, 'e'], ['', 2, 'c']] },
      { label: 'Alto', segs: [['Subject', 2, 'a'], ['Countersubj.', 2, 'd'], ['Episode', 2, 'e'], ['', 2, 'c']] },
      { label: 'Bass', segs: [['', 6], ['Subject', 2, 'a']] },
    ], {
      scale: 'Bars 1–8',
      cap: 'The opening of Bach’s C minor fugue, BWV 847: the subject in C minor (alto), the answer in G minor (soprano) against the countersubject, an episode, then the subject in the bass. Grey marks the upper voices accompanying it. Colour your score the same way.',
    }),

  'l9-u3-i2':
    staffFig('treble', 'C5:8 B4:8 C5:q G4:q.st G4:q.st | A4:8 G4:8 F4:8 E4:8 D4:q r:q', {
      time: '4/4',
      slurs: '0-2,5-9',
      labels: '||lift|short|short|||||lift',
      cap: 'Lift the hand on the last note under each slur, and keep the staccatos short. Notes with no marking in Classical music are often played slightly detached.',
    }),

  'l9-u4-i2':
    staffFig('treble', 'E5:h G5:q | F5:h D5:q', {
      bass: 'C3:q E3+G3:q E3+G3:q | G2:q B2+F3:q B2+F3:q',
      time: '3/4',
      dyn: true,
      labels: 'mf',
      bassLabels: 'mp|pp||mp|pp|',
      cap: 'Three layers at three levels: the melody on top, the bass notes a little softer, the accompanying chords softest of all.',
    }),

  'l9-u5-i2':
    staffFig('bass', 'F3+A3+C4+E4:w | F3+A3+B3+E4:w | E3+G3+B3+D4:w', {
      above: 'Dm9|G13|Cmaj9',
      labels: '3 5 7 9|7 9 3 13|3 5 7 9',
      cap: 'The left-hand voicings from the exercise, with each note’s place in its chord from the bottom up. From Dm9 to G13 only C moves, down to B; into Cmaj9, B stays and the other three notes step down.',
    }),

  'l9-u6-i2':
    staffFig('treble', 'E4:q F4:q G4:q E4:q | D4:q E4:q C4:h', {
      time: '4/4',
      above: '||||eyes',
      labels: '|hands',
      cap: 'While the hands play the F, the eyes are already on the D in the next bar, three beats ahead. Keep the eyes at least a beat in front, and further at the end of a phrase.',
    }),

  'l10-u1-i2':
    staffFig('treble', 'C4:16.ac D4:16 E4:16 F4:16 | C4:16 D4:16.ac E4:16 F4:16 | C4:16 D4:16 E4:16.ac F4:16', {
      cap: 'An accent variant: the accent moves one note later each time (then onto the fourth note), so every finger leads once. Do the same with a group taken from the passage you are learning.',
    }),

  'l10-u2-i2':
    gridFig([
      ['S', 'S+A', 'S+A+T', 'S+A+T+B'],
      ['A', 'S+T', 'S+A+B', ''],
      ['T', 'S+B', 'S+T+B', ''],
      ['B', 'A+T', 'A+T+B', ''],
      ['', 'A+B', '', ''],
      ['', 'T+B', '', ''],
    ], {
      head: ['Alone', 'Pairs', 'Trios', 'All'],
      cap: 'Four voices (soprano, alto, tenor, bass) give four single lines, six pairs and four trios before the full texture. Tick each one off as it becomes secure.',
    }),

  'l10-u3-i2':
    tlFig([
      { label: 'Plan', segs: [['Map', 2, 'a']] },
      { label: 'Sections', segs: [['', 1], ['Hardest first', 4, 'b'], ['The rest', 4, 'b']] },
      { label: 'Joins', segs: [['', 3], ['Transitions', 6, 'c']] },
      { label: 'Upkeep', segs: [['', 4], ['Run-throughs every few days', 6, 'd']] },
      { label: 'Whole', segs: [['', 9], ['Full runs', 3, 'e']] },
    ], {
      scale: 'From first reading to performance (not to scale)',
      cap: 'Map every movement first. After that the phases overlap: finished sections go into spaced upkeep while new ones are still being learned. Full run-throughs begin only once every section is secure.',
    }),

  'l10-u6-i2':
    gridFig([
      ['1', 'E♭', 'I  IV  vi'],
      ['2', 'F', 'ii  V'],
      ['3', 'G', 'I  vi'],
      ['4', 'A♭', 'ii  IV'],
      ['5', 'B♭', 'I  V'],
      ['6', 'C', 'ii  IV  vi'],
      ['7', 'D', 'V'],
    ], {
      head: ['Degree', 'In E♭', 'Chords that contain it'],
      cap: 'For each melody note, the chords among I, ii, IV, V and vi that contain it. Choose from these, then pick the one whose bass and inner voices move most smoothly.',
    })
    + staffFig('treble', 'E4+G4+C5:q D4+G4+D5:q E4+G4+C5:q F4+A4+C5:q | F4+G4+B4:h E4+G4+C5:h', {
      bass: 'C3:q B2:q C3:q F3:q | G2:h C3:h',
      time: '4/4',
      above: 'I|V6|I|IV|V7|I',
      bassLabels: '|6|||7|',
      cap: 'A figured bass in C with one realisation. 6 under a bass note means a first-inversion chord; 7 means a seventh chord; no number means a root-position triad.',
    }),
};
