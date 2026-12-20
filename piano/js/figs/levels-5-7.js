import { kbFig, staffFig, tlFig, gridFig, circleFig } from '../figkit.js';

export default {
  /* ---------- Level 5 ---------- */
  'l5-u1-i2':
    staffFig('treble', 'C4:h C4:h | C4:h C4:h', { labels: 'p|mp|mf|f', dyn: true, time: '4/4', cap: 'The same middle C at four levels, from soft to loud. Each step up comes from a faster key drop, not from pressing harder.' })
    + staffFig('treble', 'C4:q D4:q E4:q F4:q | G4:q F4:q E4:q D4:q | C4:w', { labels: 'p|cresc.|||f|dim.|||p', dyn: true, time: '4/4', cap: '<em>Cresc.</em> asks for a gradual rise to <em>f</em>, <em>dim.</em> for a gradual fall back to <em>p</em>. Make every note a little louder or softer than the last.' }),

  'l5-u1-i5':
    staffFig('treble', 'r:h A4:q | C5:h D5:q | E5:qd F5:8 E5:q', { bass: 'r:hd | A2+E3:hd | C3+G3:hd', labels: '|mf', bassLabels: '|p', dyn: true, time: '3/4', cap: 'The opening of Greensleeves. The tune is marked <em>mf</em> and the open fifths below it <em>p</em>: two levels at the same moment, one in each hand.' }),

  'l5-u2-i2':
    staffFig('treble', 'D4:q E4:q F#4:q G4:q | A4:q.st F#4:q.st G4:q.st D4:q.st | G4:h.ac r:h', { key: 'G', time: '4/4', slurs: '0-3', labels: 'slur||||staccato||||accent', cap: 'Bar 1 is slurred: join the notes and lift after the G. Bar 2 is staccato: each dot means a short, bounced note. The accent in bar 3 makes that G stronger than its neighbours.' }),

  'l5-u2-i4':
    tlFig([
      { label: 'Phrases', segs: [['Bars 1–4', 4, 'a'], ['5–8', 4, 'b'], ['9–12', 4, 'a'], ['13–16', 4, 'b']] },
      { label: 'Shape', segs: [['grow', 3, 'd'], ['G', 1, 'e'], ['relax to A', 4, 'c'], ['grow', 3, 'd'], ['G', 1, 'e'], ['relax to G', 4, 'c']] },
    ], { scale: 'Minuet in G, bars 1–16', cap: 'The Minuet in G in 4-bar units. Each half climbs to its high point, high G in bars 4 and 12, then relaxes: to A in bar 8, a question, and home to G in bar 16, the answer.' }),

  'l5-u3-i2':
    tlFig([
      { label: 'Chords', segs: [['C', 16, 'a'], ['F', 16, 'b'], ['G', 16, 'a'], ['C', 16, 'b']] },
      { label: 'Pedal', segs: [['', 2], ['down', 15, 'd'], ['', 1], ['down', 15, 'd'], ['', 1], ['down', 15, 'd'], ['', 1], ['down', 14, 'd']] },
    ], { cap: 'Legato pedalling through C, F, G, C. Each new chord sounds first; just after it the pedal comes up and goes straight back down, so the old chord is cleared while the new one is already held.' }),

  'l5-u4-i2':
    staffFig('treble', 'D4+G4+B4:h E4+G4+C5:h | G4+C5+E5:h G4+B4+D5:h | A4+C5+F5:h G4+C5+E5:h | D4+G4+B4:h C4+E4+C5:h', {
      bass: 'G2:h C3:h | C3:h G2:h | F2:h C3:h | G2:h A2:h',
      above: 'V|I|I|V|IV|I|V|vi',
      labels: 'Perfect||Imperfect||Plagal||Interrupted|',
      bassLabels: 'G|C|C|G|F|C|G|Am',
      time: '4/4',
      cap: 'The four cadences in C, one per bar. In the perfect and interrupted cadences B, the leading note, rises to C. Both start on V; only the second chord tells them apart.',
    }),

  'l5-u5-i2':
    gridFig([
      ['I<br>C', 'I<br>C', 'I<br>C', 'I<br>C'],
      ['IV<br>F', 'IV<br>F', 'I<br>C', 'I<br>C'],
      ['V<br>G', 'IV<br>F', 'I<br>C', 'V<br>G'],
    ], { cap: 'One chorus of the 12-bar blues in C, read like text: bars 1–4 on the top row, 5–8 in the middle, 9–12 at the bottom. The G in bar 12 leads back to bar 1.' }),

  'l5-u5-i4':
    kbFig('C4-C5', { mark: 'C4 F4 G4 C5', mark2: 'Eb4 F#4 Bb4', text: 'C4=1;Eb4=♭3;F4=4;F#4=♯4;G4=5;Bb4=♭7;C5=1', cap: 'The C blues scale, numbered by scale degree. F♯ (♯4) is the blue note added to the minor pentatonic; E♭ (♭3) sits a half step below the E of the C chord, which is where the rub comes from.' })
    + staffFig('treble', 'C4:q Eb4:q F4:q F#4:q G4:q Bb4:q C5:q', { labels: 'C|E♭|F|F♯|G|B♭|C', cap: 'The same scale on the staff, spelled as in the lesson.' }),

  /* ---------- Level 6 ---------- */
  'l6-u1-i2':
    staffFig('treble', 'C4+E4+G4+B4:w G4+B4+D5+F5:w D4+F4+A4+C5:w', { labels: 'Cmaj7|G7|Dm7', cap: 'The three main seventh chords, each a stack of thirds. Cmaj7 has a major 7th (C up to B); G7 and Dm7 have a minor 7th (G up to F, D up to C).' })
    + staffFig('treble', 'C4+E4+G4+B4:w D4+F4+A4+C5:w E4+G4+B4+D5:w F4+A4+C5+E5:w G4+B4+D5+F5:w A4+C5+E5+G5:w B4+D5+F5+A5:w', { labels: 'Imaj7|ii7|iii7|IVmaj7|V7|vi7|viiø7', cap: 'The seventh chords of C major, using only white keys. Only one of them, V7, is a dominant 7th.' }),

  'l6-u1-i5':
    staffFig('treble', 'F4+B4:h E4+C5:h', { bass: 'G2:h C3:h', above: 'G7|C', cap: 'G7 to C with just the guide tones in the right hand. B rises a half step to C and F falls a half step to E.' })
    + staffFig('treble', 'F4+C5:w | F4+B4:w | E4+B4:w', { bass: 'D3:w | G2:w | C3:w', above: 'Dm7|G7|Cmaj7', labels: '3, 7|7, 3|3, 7', time: '4/4', cap: 'ii–V–I in C, as in the next exercise. The numbers name each right-hand note, lower note first: only one note moves at each change, C down to B, then F down to E.' }),

  'l6-u2-i2':
    tlFig([
      { label: 'Sections', segs: [['Opening 1–4', 4, 'a'], ['Middle 5–12', 8, 'b'], ['Return 13–20', 8, 'c']] },
      { label: 'To learn', segs: [['new', 4, 'a'], ['new', 8, 'a'], ['repeats 5–12', 8, 'c']] },
    ], { scale: 'Schumann, Melody: bars 1–20', cap: 'The map of Schumann’s Melody. Bars 13–20 repeat bars 5–12, so only the first 12 bars are new music.' }),

  'l6-u2-i5':
    staffFig('treble', 'A5:q G5:q B4+F5:q C5+E5:q | D5:8 F5:8 B4:8 D5:8 C5:q r:q', { labels: 'A|G|F|E', time: '4/4', cap: 'Bars 11–12 of the Melody, right hand. The tune runs A–G–F–E along the top; the lower B and C under F and E are the notes to keep soft.' }),

  'l6-u3-i2':
    staffFig('bass', 'G2:q B3+D4+F#4:h | D2:q A3+C#4+F#4:h', { key: 'D', time: '3/4', labels: 'G|Gmaj7|D|Dmaj7', cap: 'The left hand of Gymnopédie No. 1: a low bass note on beat 1, then a chord on beat 2, every bar. With its bass, B–D–F♯ makes Gmaj7 and A–C♯–F♯ makes Dmaj7.' })
    + kbFig('G2-G4', { mark: 'G2', mark2: 'B3 D4 F#4', text: 'G2=5', cap: 'The first leap on the keys: from G2 up more than an octave to the chord B–D–F♯. Leave the bass as soon as it sounds and hover over the chord.' }),

  'l6-u4-i2':
    kbFig('C4-E5', { mark: 'D4 E4 G4 A4 B4 D5', mark2: 'F#4 C#5', text: 'D4=1;E4=2;F#4=3;G4=1;A4=2;B4=3;C#5=4;D5=5', cap: 'D major, right hand. Finger 4 falls on C♯, the 7th degree; the thumb takes D and G, both white keys.' })
    + kbFig('E4-G5', { mark: 'F4 G4 A4 C5 D5 E5 F5', mark2: 'Bb4', text: 'F4=1;G4=2;A4=3;Bb4=4;C5=1;D5=2;E5=3;F5=4', cap: 'F major, right hand. Finger 4 falls on B♭, so the thumb passes under to C and stays off the black key. The 4 on the top F only ends the scale.' }),

  'l6-u4-i6':
    kbFig('C4-C6', { mark: 'C4 E4 G4 E5 G5 C6', mark2: 'C5', text: 'C4=1;E4=2;G4=3;C5=1;E5=2;G5=3;C6=5', cap: 'C major arpeggio, right hand, two octaves. The thumb passes under to the shaded C and the run ends on 5.' })
    + kbFig('C2-C4', { mark: 'C2 E2 G2 C3 G3 C4', mark2: 'E3', text: 'C2=5;E2=4;G2=2;C3=1;E3=4;G3=2;C4=1', cap: 'Left hand, two octaves. After the thumb plays C, finger 4 crosses over to the shaded E.' }),

  'l6-u5-i2':
    staffFig('treble', 'C4:8 D4:8 E4:8 F4:8 G4:h | E4+G4+B4:h F4+A4+C5:h', { labels: 'C||||G|Em|F', time: '4/4', cap: 'Bar 1 is a run of steps: read C and G and let the fingers fill the gap. In bar 2, three adjacent lines make E minor and three adjacent spaces make F major.' }),

  'l6-u6-i2':
    staffFig('bass', 'C3+B3:q A2+G3:q D3+C4:q G2+F3:q | C3+E3+G3:q C3+E3+A3:q D3+F3+A3:q D3+G3+B3:q', { labels: 'Cmaj7|Am7|Dm7|G7|C|Am|Dm|G', time: '4/4', cap: 'I–vi–ii–V in C. Bar 1 shows shells, root plus 7th; their bottom notes alone are the first stage. Bar 2 shows triads, inverted where needed to stay between C3 and C4, each moving as little as possible to the next.' }),

  /* ---------- Level 7 ---------- */
  'l7-u1-i2':
    kbFig('B3-C5', { mark: 'B3 E4 B4', mark2: 'C#4 D#4 F#4 G#4 A#4', text: 'B3=1;C#4=2;D#4=3;E4=1;F#4=2;G#4=3;A#4=4;B4=5', cap: 'B major, right hand: the thumbs land on B and E, the only white keys in the scale, and finger 4 on A♯. The left hand starts on 4.' })
    + kbFig('D4-E5', { mark: 'F4 G4 C5 D5', mark2: 'Eb4 Ab4 Bb4 Eb5', text: 'Eb4=3;F4=1;G4=2;Ab4=3;Bb4=4;C5=1;D5=2;Eb5=3', cap: 'E♭ major, right hand: start on 3, thumbs on F and C, finger 4 on B♭.' }),

  'l7-u2-i2':
    staffFig('treble', 'A4:q B4:q C5:q D5:q E5:q F#5:q G#5:q A5:q', { labels: '|||||F♯|G♯|A', cap: 'A melodic minor rising. F♯ and G♯ close the gap at the top, so the line climbs by step into A.' })
    + staffFig('treble', 'A5:q G5:q F5:q E5:q D5:q C5:q B4:q A4:q', { labels: '|G|F|||||A', cap: 'Falling, the 7th and 6th return to G and F, the natural minor.' }),

  'l7-u3-i2':
    staffFig('treble', 'A4:16 A4:16 A4:16 A4:16 A4:8 A4:8 A4:q A4:q', { labels: '1|e|and|a|2|and|3|4', time: '4/4', cap: 'Four sixteenths fill one beat: "1 e and a". Two eighths fill the next.' })
    + staffFig('treble', 'E5:16 D#5:16 E5:16 B4:16 D5:16 C5:16', { labels: '1||2||3|', time: '3/8', cap: 'One bar of Für Elise in 3/8: six sixteenths, two to each eighth-note count. Feel the bar as one pulse.' }),

  'l7-u4-i2':
    staffFig('treble', 'G4+C5+E5:w | A4+D5+F5:w | G4+D5+F5:w | G4+C5+E5:w', { bass: 'C4+E4:w | C4+D4:w | B3+D4:w | C4+E4:w', above: 'C|Dm7/C|G7/B|C', bassLabels: 'I|ii7|V7|I', time: '4/4', cap: 'Bars 1–4 of the Prelude as block chords. The bass holds C, falls to B and returns, while every upper note moves by step or stays.' })
    + gridFig([
      ['<small>1</small> C', '<small>2</small> Dm7/C', '<small>3</small> G7/B', '<small>4</small> C'],
      ['<small>5</small> Am/C', '<small>6</small> D7/C', '<small>7</small> G/B', '<small>8</small> Cmaj7/B'],
      ['<small>9</small> Am7', '<small>10</small> D7', '<small>11</small> G', '<small>12</small> C♯dim7/G'],
      ['<small>13</small> Dm/F', '<small>14</small> Bdim7/F', '<small>15</small> C/E', '<small>16</small> Fmaj7/E'],
      ['<small>17</small> Dm7', '<small>18</small> G7', '<small>19</small> C', ''],
    ], { cap: 'The chord of every bar from 1 to 19; the note after a slash is the bass. Use it to check your own analysis of bars 5–19.' }),

  'l7-u5-i2':
    staffFig('treble', 'D4:q E4:q F4:q G4:q A4:q B4:q C5:q D5:q', { labels: '1|2|♭3|4|5|6|♭7|1', above: '|||||raised 6th', cap: 'D Dorian: the white keys from D to D. The ♭3 makes it minor; B, the raised 6th, is its characteristic note.' })
    + staffFig('treble', 'G4:q A4:q B4:q C5:q D5:q E5:q F5:q G5:q', { labels: '1|2|3|4|5|6|♭7|1', above: '||||||lowered 7th', cap: 'G Mixolydian: the white keys from G to G. A major scale except for F, the lowered 7th, its characteristic note.' }),
};
