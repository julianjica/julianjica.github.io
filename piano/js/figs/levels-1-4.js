import { kbFig, staffFig, tlFig, gridFig, circleFig } from '../figkit.js';

const beats = (n) => Array.from({ length: n }, (_, i) => [String((i % 4) + 1), 1, i % 4 === 0 ? 'a' : 'b']);

export default {
  'l1-u1-i3b':
    tlFig([
      { label: '60 bpm', segs: [['1', 2, 'a'], ['2', 2, 'b'], ['3', 2, 'b'], ['4', 2, 'b']] },
      { label: '120 bpm', segs: beats(8) },
    ], { scale: 'Four seconds', cap: 'At 60 bpm one bar of 4/4 takes four seconds; at 120 bpm two bars fit in the same time. The dark block is beat 1, where the higher click sounds.' }),

  'l1-u2-i2':
    tlFig([
      { label: 'Click', segs: beats(4) },
      { label: 'On time', segs: [['C', 1, 'd'], ['C', 1, 'd'], ['C', 1, 'd'], ['C', 1, 'd']] },
      { label: 'Late', segs: [['', 0.3], ['C', 1, 'e'], ['C', 1, 'e'], ['C', 1, 'e'], ['C', 0.7, 'e']] },
    ], { scale: 'One bar of 4/4', cap: 'Each note should start exactly where its click starts, as in the middle row. In the bottom row every note comes a little after its click; listen for that gap and close it.' }),

  'l1-u4-i2':
    tlFig([
      { label: 'Chunk 1', segs: [['Bars 1–2', 2, 'a'], ['', 0.4, 'e']] },
      { label: 'Chunk 2', segs: [['', 2], ['Bars 3–4', 2, 'a'], ['', 0.4, 'e']] },
      { label: 'Chunk 3', segs: [['', 4], ['Bars 5–6', 2, 'a'], ['', 0.4, 'e']] },
      { label: 'Chunk 4', segs: [['', 6], ['Bars 7–8', 2, 'a']] },
    ], { scale: 'Bars 1–8', cap: 'Work two bars at a time, and end each chunk on the first note of the next one, the short amber block. The chunks then join without a seam.' })
    + staffFig('treble', 'G4:q E4:q E4:h | F4:q D4:q D4:h | C4:q', {
      labels: '5|3|3|4|2|2|1',
      cap: 'Chunk 1 of Lightly Row: bars 1–2, then stop on the C that starts bar 3. Finger numbers are under the notes.',
    }),

  'l2-u3-i5':
    staffFig('treble', 'C4:q D4:q | C4:q E4:q | C4:q F4:q | C4:q C4:q G4:q G4:q', {
      labels: 'Frè-|re|Oh|when|A-|ma|Twin-|kle|twin-|kle',
      above: '|M2||M3||P4|||P5|',
      cap: 'The four reference openings, each moved to start on C (rhythm simplified): Frère Jacques, When the Saints, Amazing Grace, Twinkle. M2 is a major 2nd, M3 a major 3rd, P4 a perfect 4th, P5 a perfect 5th.',
    }),

  'l2-u4-i4':
    kbFig('F4-F5', {
      mark: 'G4 A4 B4 C5 D5',
      text: 'G4=1;A4=2;B4=3;C5=4;D5=5',
      cap: 'G position, right hand: whole, whole, half, whole. The half step is B–C, between fingers 3 and 4.',
    })
    + kbFig('C4-C5', {
      mark: 'D4 E4 G4 A4',
      mark2: 'F#4',
      text: 'D4=1;E4=2;F#4=3;G4=4;A4=5',
      cap: 'D position: the same pattern from D needs F♯, the shaded black key, under finger 3.',
    }),

  'l2-u5-i4':
    staffFig('treble', 'E4:q G4:q F4:q E4:q | D4:8 E4:8 C4:q D4:h', {
      labels: 'first|high|||||low|',
      time: '4/4',
      cap: 'What to spot before playing these two bars: no sharps or flats, 4/4, first note E with finger 3 in C position, highest G, lowest C. Count the eighth notes in bar 2 before you start.',
    }),

  'l3-u1-i2':
    staffFig('treble', 'C4:q D4:q E4:q F4:q G4:q', {
      bass: 'C3:q B2:q A2:q G2:q F2:q',
      labels: '1|2|3|4|5',
      bassLabels: '1|2|3|4|5',
      cap: 'Contrary motion: the hands move apart from C with the same finger in each hand at every moment.',
    })
    + staffFig('treble', 'C4:q D4:q E4:q F4:q G4:q', {
      bass: 'C3:q D3:q E3:q F3:q G3:q',
      labels: '1|2|3|4|5',
      bassLabels: '5|4|3|2|1',
      cap: 'Parallel motion: both hands move up together, but the finger numbers run in opposite directions. Only finger 3 on E is shared.',
    }),

  'l3-u2-i2':
    staffFig('treble', 'C4:hd D4:q | E4:qd F4:8 G4:qd F4:8', {
      labels: '1|4|1 (2)|and|3 (4)|and',
      time: '4/4',
      cap: 'A dotted half fills beats 1–3. A dotted quarter is held through the next beat, and its eighth falls on the "and".',
    })
    + staffFig('treble', 'E4:h G4:h~ | G4:h C4:h', {
      labels: '1|3|hold|3',
      time: '4/4',
      cap: 'The tie joins the two Gs: play G once on beat 3 and hold it through beat 2 of the next bar, four beats in all.',
    }),

  'l3-u3-i3':
    staffFig('treble', 'C4:q D4:q E4:q F4:q G4:q A4:q B4:q C5:q', {
      bass: 'C3:q D3:q E3:q F3:q G3:q A3:q B3:q C4:q',
      labels: '1|2|3|1|2|3|4|5',
      bassLabels: '5|4|3|2|1|3|2|1',
      cap: 'C major scale fingering. The right thumb passes under finger 3 to play F; left-hand finger 3 crosses over the thumb from G to A.',
    }),

  'l3-u5-i4':
    staffFig('treble', 'E4:q G4:q A4:h | G4:h D4:q r:q | E4:q G4:q A4:h | E4:h C4:q r:q', {
      above: 'Call||||||Response',
      time: '4/4',
      cap: 'The call ends on D and sounds unfinished; a beat of rest follows each phrase. The response keeps the rhythm, changes two notes and ends on C.',
    }),

  'l4-u1-i2':
    staffFig('treble', 'C4+E4+G4:w C4+Eb4+G4:w', {
      labels: 'C|Cm',
      cap: 'Root, third and fifth stack as a snowman, here all on lines. Only the middle note changes between C and Cm.',
    })
    + kbFig('C4-C5', {
      mark: 'C4 E4 G4',
      mark2: 'Eb4',
      text: 'C4=C;E4=E;G4=G;Eb4=E♭',
      cap: 'C major: 4 half steps from C up to E, then 3 up to G. Lower E a half step to E♭, the shaded key, and the chord becomes C minor.',
    }),

  'l4-u1-i4':
    staffFig('treble', 'C4+E4+G4:w F4+A4+C5:w G4+B4+D5:w', {
      labels: 'I|IV|V',
      above: 'C|F|G',
      cap: 'The primary chords of C major, each a triad built on its scale degree.',
    })
    + gridFig([
      ['C major', 'C E G', 'F A C', 'G B D'],
      ['G major', 'G B D', 'C E G', 'D F♯ A'],
      ['F major', 'F A C', 'B♭ D F', 'C E G'],
    ], { head: ['Key', 'I', 'IV', 'V'], cap: 'I, IV and V in the three keys of this unit. In each row the three chords together use all seven notes of the scale.' }),

  'l4-u2-i2':
    staffFig('treble', 'C4+E4+G4:w E4+G4+C5:w G4+C5+E5:w', {
      labels: 'root pos.|1st inv.|2nd inv.',
      cap: 'C E G with C, then E, then G at the bottom. In both inversions the 4th is G–C, and its upper note, C, is the root.',
    }),

  'l4-u2-i4':
    staffFig('treble', 'C4+E4+G4:h F4+A4+C5:h | C4+E4+G4:h G4+B4+D5:h | C4+E4+G4:w', {
      labels: 'I|IV|I|V|I',
      above: 'C|F|C|G|C',
      time: '4/4',
      cap: 'Root position every time: the whole hand jumps for F and again for G.',
    })
    + staffFig('treble', 'C4+E4+G4:h C4+F4+A4:h | C4+E4+G4:h B3+D4+G4:h | C4+E4+G4:w', {
      labels: 'I|IV|I|V|I',
      above: 'C|F|C|G|C',
      time: '4/4',
      cap: 'With inversions: for F, C stays while E and G step up to F and A. For G, G stays while C and E step down to B and D.',
    }),

  'l4-u3-i2':
    circleFig({
      highlight: ['C', 'G', 'D', 'A', 'F', 'B♭', 'E♭'],
      cap: 'Clockwise from C each key adds a sharp, anticlockwise each adds a flat; the highlighted keys have up to three. F♯ at the bottom uses the same keys as G♭.',
    })
    + staffFig('treble', 'A4:q B4:q C#5:q D5:q E5:q F#5:q G#5:q A5:q', {
      labels: 'A|B|C♯|D|E|F♯|G♯|A',
      key: 'A',
      cap: 'A major has three sharps, F♯ C♯ G♯, in that order. The last one, G♯, is a half step below A.',
    }),

  'l4-u4-i2':
    staffFig('treble', 'A4:q B4:q C5:q D5:q E5:q F5:q G5:q A5:q', {
      labels: 'A|B|C|D|E|F|G|A',
      cap: 'A natural minor: the white keys from A to A, the same notes as C major.',
    })
    + staffFig('treble', 'A4:q B4:q C5:q D5:q E5:q F5:q G#5:q A5:q', {
      labels: 'A|B|C|D|E|F|G♯|A',
      cap: 'A harmonic minor: G♯ is the raised 7th, a half step below A. It also makes the V chord E G♯ B major.',
    })
    + staffFig('treble', 'A4:q B4:q C5:q D5:q E5:q F#5:q G#5:q A5:q', {
      labels: 'A|B|C|D|E|F♯|G♯|A',
      cap: 'A melodic minor going up: F♯ and G♯. Coming down, play the natural minor.',
    }),

  'l4-u5-i2':
    staffFig('treble', 'C4+E4+G4:q D4+F4+A4:q E4+G4+B4:q F4+A4+C5:q G4+B4+D5:q A4+C5+E5:q B4+D5+F5:q', {
      labels: 'I|ii|iii|IV|V|vi|vii°',
      above: 'C|Dm|Em|F|G|Am|B°',
      cap: 'A triad on every degree of C major, using only the notes of the scale. Upper case is major, lower case minor, ° diminished.',
    })
    + gridFig([
      ['C', 'C', 'Am', 'F', 'G'],
      ['G', 'G', 'Em', 'C', 'D'],
    ], { head: ['Key', 'I', 'vi', 'IV', 'V'], cap: 'I–vi–IV–V in the two keys of this unit. The numbers stay the same; only the chord names change.' }),

  'l4-u5-i4':
    staffFig('treble', 'E4:h G4:h | E4:h C4:h | F4:h A4:h | G4:w', {
      above: 'C||Am||F||G',
      time: '4/4',
      cap: 'A lead sheet: melody and chord symbols only. Change chord where each symbol sits.',
    })
    + staffFig('bass', 'C3:q A2:q F2:q G2:q | C3+G3:q A2+E3:q F2+C3:q G2+D3:q | E3+G3+C4:q E3+A3+C4:q F3+A3+C4:q D3+G3+B3:q', {
      labels: 'C|Am|F|G|C|Am|F|G|C|Am|F|G',
      above: 'Roots||||Root + 5th||||Triads|||',
      time: '4/4',
      cap: 'The three left-hand stages over C Am F G, one chord per beat to save space: roots, then root and fifth, then triads near middle C. In the triads C stays put for three chords.',
    }),

  'l4-u6-i2':
    staffFig('treble', 'C4:q D4:q E4:q F4:q G4:q A4:q B4:q C5:q', {
      bass: 'C3:q B2:q A2:q G2:q F2:q E2:q D2:q C2:q',
      labels: '1|2|3|1|2|3|4|5',
      bassLabels: '1|2|3|1|2|3|4|5',
      cap: 'C major in contrary motion: the fingerings mirror, so both thumbs cross on the fourth note together.',
    })
    + staffFig('treble', 'C4:q D4:q E4:q F4:q G4:q A4:q B4:q C5:q', {
      bass: 'C3:q D3:q E3:q F3:q G3:q A3:q B3:q C4:q',
      labels: '1|2|3|1|2|3|4|5',
      bassLabels: '5|4|3|2|1|3|2|1',
      cap: 'Parallel motion: the hands cross at different moments. Both use finger 3 on E and on A; aim for those meeting points.',
    }),

  'l4-u6-i7':
    staffFig('treble', 'C4:16 E4:16 F4:16 G4:16 A4:16 G4:16 F4:16 E4:16', {
      labels: '1|2|3|4|5|4|3|2',
      time: '2/4',
      cap: 'The first bar of Hanon No. 1, right hand; each later bar repeats the shape one step higher. Listen for eight notes of equal loudness and equal spacing.',
    }),
};
