// Public-domain repertoire, encoded as Exercises (see ARCHITECTURE.md).
// Folk tunes carry simple left-hand parts written for this app (see `arrangement`).
// Classical passages were checked note-for-note against the Mutopia Project editions
// (public-domain LilyPond engravings). Pickups are written as rests at the start;
// ties are not supported, so held notes are noted in `arrangement`.

const bars = (...b) => b.join(' ');
const rep = (s, n) => Array(n).fill(s).join(' ');

/* ---------- Level 1: right hand, C position, quarter/half/whole notes ---------- */

const mary = {
  id: 'p-mary',
  title: 'Mary Had a Little Lamb',
  composer: 'Traditional (American)',
  year: 1830,
  level: 1,
  source: 'public domain',
  arrangement: 'Melody only, right hand in C position.',
  ex: {
    id: 'p-mary-ex',
    title: 'Mary Had a Little Lamb',
    key: 'C', time: [4, 4], tempo: 92, startTempo: 60,
    treble: bars(
      'E4:1/3 D4:1/2 C4:1/1 D4:1/2', 'E4:1/3 E4:1/3 E4:2/3', 'D4:1/2 D4:1/2 D4:2/2', 'E4:1/3 G4:1/5 G4:2/5',
      'E4:1/3 D4:1/2 C4:1/1 D4:1/2', 'E4:1/3 E4:1/3 E4:1/3 E4:1/3', 'D4:1/2 D4:1/2 E4:1/3 D4:1/2', 'C4:4/1',
    ),
    notes: 'Thumb on middle C, one finger per key. Say the finger numbers aloud the first time through.',
  },
};

const lightlyRow = {
  id: 'p-lightly-row',
  title: 'Lightly Row',
  composer: 'Traditional (German, "Hänschen klein")',
  level: 1,
  source: 'public domain',
  arrangement: 'Melody only, right hand in C position.',
  sections: [{ name: 'A', fromBar: 1, toBar: 8 }, { name: 'B + A', fromBar: 9, toBar: 16 }],
  ex: {
    id: 'p-lightly-row-ex',
    title: 'Lightly Row',
    key: 'C', time: [4, 4], tempo: 100, startTempo: 60,
    treble: bars(
      'G4:1/5 E4:1/3 E4:2/3', 'F4:1/4 D4:1/2 D4:2/2', 'C4:1/1 D4:1/2 E4:1/3 F4:1/4', 'G4:1/5 G4:1/5 G4:2/5',
      'G4:1/5 E4:1/3 E4:2/3', 'F4:1/4 D4:1/2 D4:2/2', 'C4:1/1 E4:1/3 G4:1/5 G4:1/5', 'C4:4/1',
      'D4:1/2 D4:1/2 D4:1/2 D4:1/2', 'D4:1/2 E4:1/3 F4:2/4', 'E4:1/3 E4:1/3 E4:1/3 E4:1/3', 'E4:1/3 F4:1/4 G4:2/5',
      'G4:1/5 E4:1/3 E4:2/3', 'F4:1/4 D4:1/2 D4:2/2', 'C4:1/1 E4:1/3 G4:1/5 G4:1/5', 'C4:4/1',
    ),
    notes: 'Bars 9-12 repeat one note four times: keep the finger close to the key and the sound even.',
  },
};

const odeEasy = {
  id: 'p-ode-easy',
  title: 'Ode to Joy (theme, easy rhythm)',
  composer: 'Ludwig van Beethoven',
  year: 1824,
  level: 1,
  source: 'public domain',
  arrangement: 'Theme from Symphony No. 9, first 8 bars, right hand. Rhythm simplified: the dotted quarter + eighth at phrase ends is played as two quarters.',
  ex: {
    id: 'p-ode-easy-ex',
    title: 'Ode to Joy (easy rhythm)',
    key: 'C', time: [4, 4], tempo: 100, startTempo: 60,
    treble: bars(
      'E4:1/3 E4:1/3 F4:1/4 G4:1/5', 'G4:1/5 F4:1/4 E4:1/3 D4:1/2', 'C4:1/1 C4:1/1 D4:1/2 E4:1/3', 'E4:1/3 D4:1/2 D4:2/2',
      'E4:1/3 E4:1/3 F4:1/4 G4:1/5', 'G4:1/5 F4:1/4 E4:1/3 D4:1/2', 'C4:1/1 C4:1/1 D4:1/2 E4:1/3', 'D4:1/2 C4:1/1 C4:2/1',
    ),
    notes: 'The melody moves by step almost everywhere. Watch the direction of the notes, not the letter names.',
  },
};

/* ---------- Level 2: wider range, eighth notes, simple shifts ---------- */

const twinkle = {
  id: 'p-twinkle',
  title: 'Twinkle, Twinkle, Little Star',
  composer: 'Traditional (French, "Ah! vous dirai-je, maman")',
  year: 1761,
  level: 2,
  source: 'public domain',
  arrangement: 'Melody only, right hand. Fingering stretches 5 to A, then the hand settles back into C position.',
  sections: [{ name: 'A', fromBar: 1, toBar: 4 }, { name: 'B', fromBar: 5, toBar: 8 }, { name: 'A', fromBar: 9, toBar: 12 }],
  ex: {
    id: 'p-twinkle-ex',
    title: 'Twinkle, Twinkle, Little Star',
    key: 'C', time: [4, 4], tempo: 100, startTempo: 60,
    treble: bars(
      'C4:1/1 C4:1/1 G4:1/4 G4:1/4', 'A4:1/5 A4:1/5 G4:2/4', 'F4:1/4 F4:1/4 E4:1/3 E4:1/3', 'D4:1/2 D4:1/2 C4:2/1',
      'G4:1/5 G4:1/5 F4:1/4 F4:1/4', 'E4:1/3 E4:1/3 D4:2/2', 'G4:1/5 G4:1/5 F4:1/4 F4:1/4', 'E4:1/3 E4:1/3 D4:2/2',
      'C4:1/1 C4:1/1 G4:1/4 G4:1/4', 'A4:1/5 A4:1/5 G4:2/4', 'F4:1/4 F4:1/4 E4:1/3 E4:1/3', 'D4:1/2 D4:1/2 C4:2/1',
    ),
    notes: 'During the half-note G in bar 2, let the hand drift back so finger 4 lands on F.',
  },
};

const frere = {
  id: 'p-frere-jacques',
  title: 'Frère Jacques',
  composer: 'Traditional (French)',
  level: 2,
  source: 'public domain',
  arrangement: 'Melody only, right hand. Hand changes position in bars 5 and 7.',
  sections: [{ name: 'Phrases 1-2', fromBar: 1, toBar: 4 }, { name: 'Phrases 3-4', fromBar: 5, toBar: 8 }],
  ex: {
    id: 'p-frere-jacques-ex',
    title: 'Frère Jacques',
    key: 'C', time: [4, 4], tempo: 100, startTempo: 60,
    treble: bars(
      'C4:1/1 D4:1/2 E4:1/3 C4:1/1', 'C4:1/1 D4:1/2 E4:1/3 C4:1/1', 'E4:1/3 F4:1/4 G4:2/5', 'E4:1/3 F4:1/4 G4:2/5',
      'G4:0.5/4 A4:0.5/5 G4:0.5/4 F4:0.5/3 E4:1/2 C4:1/1', 'G4:0.5/4 A4:0.5/5 G4:0.5/4 F4:0.5/3 E4:1/2 C4:1/1',
      'C4:1/4 G3:1/1 C4:2/4', 'C4:1/4 G3:1/1 C4:2/4',
    ),
    notes: 'Eighth notes: count "1-and 2-and". In bar 7 switch to finger 4 on the repeated C so the thumb can reach low G.',
  },
};

/* ---------- Level 3: hands together ---------- */

const odeFull = {
  id: 'p-ode-full',
  title: 'Ode to Joy (full theme, hands together)',
  composer: 'Ludwig van Beethoven',
  year: 1824,
  level: 3,
  source: 'public domain',
  arrangement: 'Theme from Symphony No. 9 in the familiar folk-song form (16 bars). Left-hand part written for this app: single roots in C position.',
  sections: [{ name: 'A', fromBar: 1, toBar: 8 }, { name: 'B + A', fromBar: 9, toBar: 16 }],
  ex: {
    id: 'p-ode-full-ex',
    title: 'Ode to Joy (hands together)',
    key: 'C', time: [4, 4], tempo: 100, startTempo: 56,
    treble: bars(
      'E4:1/3 E4:1/3 F4:1/4 G4:1/5', 'G4:1/5 F4:1/4 E4:1/3 D4:1/2', 'C4:1/1 C4:1/1 D4:1/2 E4:1/3', 'E4:1.5/3 D4:0.5/2 D4:2/2',
      'E4:1/3 E4:1/3 F4:1/4 G4:1/5', 'G4:1/5 F4:1/4 E4:1/3 D4:1/2', 'C4:1/1 C4:1/1 D4:1/2 E4:1/3', 'D4:1.5/2 C4:0.5/1 C4:2/1',
      'D4:1/2 D4:1/2 E4:1/3 C4:1/1', 'D4:1/2 E4:0.5/3 F4:0.5/4 E4:1/3 C4:1/1', 'D4:1/2 E4:0.5/3 F4:0.5/4 E4:1/3 D4:1/2', 'C4:1/2 D4:1/3 G3:2/1',
      'E4:1/3 E4:1/3 F4:1/4 G4:1/5', 'G4:1/5 F4:1/4 E4:1/3 D4:1/2', 'C4:1/1 C4:1/1 D4:1/2 E4:1/3', 'D4:1.5/2 C4:0.5/1 C4:2/1',
    ),
    bass: bars(
      'C3:4/5', 'G3:4/1', 'C3:4/5', 'G3:4/1',
      'C3:4/5', 'G3:4/1', 'C3:4/5', 'G3:2/1 C3:2/5',
      'G3:2/1 C3:2/5', 'G3:2/1 C3:2/5', 'G3:4/1', 'C3:4/5',
      'C3:4/5', 'G3:4/1', 'C3:4/5', 'G3:2/1 C3:2/5',
    ),
    notes: 'Dotted quarter + eighth: count "1 2-and 3". In bar 12 the right hand slides down so the thumb takes low G.',
  },
};

const auClair = {
  id: 'p-au-clair',
  title: 'Au clair de la lune',
  composer: 'Traditional (French)',
  level: 3,
  source: 'public domain',
  arrangement: 'Melody with a left-hand part written for this app (roots and fifths). Bars 9-12: both hands move down to G position.',
  sections: [{ name: 'A', fromBar: 1, toBar: 8 }, { name: 'B', fromBar: 9, toBar: 12 }, { name: 'A', fromBar: 13, toBar: 16 }],
  ex: {
    id: 'p-au-clair-ex',
    title: 'Au clair de la lune',
    key: 'C', time: [4, 4], tempo: 96, startTempo: 56,
    treble: bars(
      'C4:1/1 C4:1/1 C4:1/1 D4:1/2', 'E4:2/3 D4:2/2', 'C4:1/1 E4:1/3 D4:1/2 D4:1/2', 'C4:4/1',
      'C4:1/1 C4:1/1 C4:1/1 D4:1/2', 'E4:2/3 D4:2/2', 'C4:1/1 E4:1/3 D4:1/2 D4:1/2', 'C4:4/1',
      'D4:1/5 D4:1/5 D4:1/5 D4:1/5', 'A3:2/2 A3:2/2', 'D4:1/5 C4:1/4 B3:1/3 A3:1/2', 'G3:4/1',
      'C4:1/1 C4:1/1 C4:1/1 D4:1/2', 'E4:2/3 D4:2/2', 'C4:1/1 E4:1/3 D4:1/2 D4:1/2', 'C4:4/1',
    ),
    bass: bars(
      'C3:4/5', 'C3:2/5 G3:2/1', 'C3:2/5 G3:2/1', 'C3:4/5',
      'C3:4/5', 'C3:2/5 G3:2/1', 'C3:2/5 G3:2/1', 'C3:4/5',
      'G2:4/5', 'D3:4/1', 'B2:4/3', 'G2:4/5',
      'C3:4/5', 'C3:2/5 G3:2/1', 'C3:2/5 G3:2/1', 'C3:4/5',
    ),
    notes: 'Bars 9-12 sit lower: right thumb on G3, left little finger on G2. Practise that move alone first.',
  },
};

/* ---------- Level 4: G major, 3/4, triads ---------- */

const G = '[G2 B2 D3]:3', C = '[G2 C3 E3]:3', D = '[F#2 A2 D3]:3';
const amazingGrace = {
  id: 'p-amazing-grace',
  title: 'Amazing Grace',
  composer: 'Traditional (tune "New Britain"), words John Newton',
  year: 1835,
  level: 4,
  source: 'public domain',
  arrangement: 'Hymn melody (New Britain) with left-hand triads written for this app (G, C in 2nd inversion, D in 1st inversion). Pickup written as a rest bar; the long note on "me" (bar 8) is held 5 beats in the hymnal, shown here as a dotted half and a rest.',
  sections: [{ name: 'Phrases 1-2', fromBar: 1, toBar: 9 }, { name: 'Phrases 3-4', fromBar: 9, toBar: 16 }],
  ex: {
    id: 'p-amazing-grace-ex',
    title: 'Amazing Grace',
    key: 'G', time: [3, 4], tempo: 84, startTempo: 50,
    treble: bars(
      'r:2 D4:1/1',
      'G4:2/3 B4:0.5/5 G4:0.5/3', 'B4:2/5 A4:1/4', 'G4:2/3 E4:1/2', 'D4:2/1 D4:1/1',
      'G4:2/3 B4:0.5/5 G4:0.5/3', 'B4:2/2 A4:1/1', 'D5:3/4', 'r:2 B4:1/2',
      'D5:2/4 B4:0.5/2 G4:0.5/1', 'B4:2/3 A4:1/2', 'G4:2/1 E4:1/2', 'D4:2/1 D4:1/1',
      'G4:2/3 B4:0.5/5 G4:0.5/3', 'B4:2/5 A4:1/4', 'G4:3/3',
    ),
    bass: bars('r:3', G, G, C, G, G, D, D, D, G, G, C, G, G, D, G),
    notes: 'Let the melody sing over quiet chords. Change chords with no gap: the left hand moves only one or two keys between G, C and D.',
  },
};

/* ---------- Level 5: minor key, phrasing, first Baroque dance ---------- */

const Am = '[A2 E3]:3', Cc = '[C3 G3]:3', Gg = '[G2 D3]:3', Em = '[E2 B2]:3', E = '[E2 B2]:3';
const greensleeves = {
  id: 'p-greensleeves',
  title: 'Greensleeves (verse)',
  composer: 'Traditional (English, 16th century)',
  level: 5,
  source: 'public domain',
  arrangement: 'Verse melody in A minor (16 bars) with open-fifth left hand written for this app. Some editions use F sharp instead of F in bars 3 and 11. The refrain is not included.',
  sections: [{ name: 'Phrase 1', fromBar: 1, toBar: 9 }, { name: 'Phrase 2', fromBar: 9, toBar: 16 }],
  ex: {
    id: 'p-greensleeves-ex',
    title: 'Greensleeves (verse)',
    key: 'Am', time: [3, 4], tempo: 96, startTempo: 56,
    treble: bars(
      'r:2 A4:1/1',
      'C5:2/2 D5:1/3', 'E5:1.5/4 F5:0.5/5 E5:1/4', 'D5:2/3 B4:1/1', 'G4:1.5/1 A4:0.5/2 B4:1/3',
      'C5:2/4 A4:1/2', 'A4:1.5/2 G#4:0.5/1 A4:1/2', 'B4:2/3 G#4:1/1', 'E4:2/1 A4:1/1',
      'C5:2/2 D5:1/3', 'E5:1.5/4 F5:0.5/5 E5:1/4', 'D5:2/3 B4:1/1', 'G4:1.5/1 A4:0.5/2 B4:1/3',
      'C5:1.5/4 B4:0.5/3 A4:1/2', 'G#4:1.5/2 F#4:0.5/1 G#4:1/2', 'A4:3/3',
    ),
    bass: bars('r:3', Am, Cc, Gg, Em, Am, Am, E, E, Am, Cc, Gg, Em, Am, E, Am),
    notes: 'Shape each 4-bar phrase like a sung line: grow towards the middle, relax at the end. G sharp is the leading note of A minor.',
  },
};

const minuetG = {
  id: 'p-minuet-g',
  title: 'Minuet in G major, BWV Anh. 114 (first section)',
  composer: 'Christian Petzold (formerly attributed to J. S. Bach)',
  year: 1725,
  level: 5,
  source: 'public domain',
  arrangement: 'First section (bars 1-16) as in the Anna Magdalena Bach Notebook; ornaments omitted.',
  sections: [{ name: 'Phrase 1', fromBar: 1, toBar: 8 }, { name: 'Phrase 2', fromBar: 9, toBar: 16 }],
  ex: {
    id: 'p-minuet-g-ex',
    title: 'Minuet in G (bars 1-16)',
    key: 'G', time: [3, 4], tempo: 112, startTempo: 60,
    treble: bars(
      'D5:1/5 G4:0.5/1 A4:0.5/2 B4:0.5/3 C5:0.5/4', 'D5:1/5 G4:1/1 G4:1/1', 'E5:1/5 C5:0.5/1 D5:0.5/2 E5:0.5/3 F#5:0.5/4', 'G5:1/5 G4:1/1 G4:1/1',
      'C5:1/4 D5:0.5/5 C5:0.5/4 B4:0.5/3 A4:0.5/2', 'B4:1/3 C5:0.5/4 B4:0.5/3 A4:0.5/2 G4:0.5/1', 'F#4:1/2 G4:0.5/1 A4:0.5/2 B4:0.5/3 G4:0.5/1', 'A4:3/2',
      'D5:1/5 G4:0.5/1 A4:0.5/2 B4:0.5/3 C5:0.5/4', 'D5:1/5 G4:1/1 G4:1/1', 'E5:1/5 C5:0.5/1 D5:0.5/2 E5:0.5/3 F#5:0.5/4', 'G5:1/5 G4:1/1 G4:1/1',
      'C5:1/4 D5:0.5/5 C5:0.5/4 B4:0.5/3 A4:0.5/2', 'B4:1/3 C5:0.5/4 B4:0.5/3 A4:0.5/2 G4:0.5/1', 'A4:1/2 B4:0.5/3 A4:0.5/2 G4:0.5/1 F#4:0.5/2', 'G4:3/1',
    ),
    bass: bars(
      '[G3 B3 D4]:2 A3:1/4', 'B3:3/3', 'C4:3/2', 'B3:3/3',
      'A3:3/4', 'G3:3/5', 'D4:1/1 B3:1/3 G3:1/5', 'D4:1/1 D3:0.5/5 C4:0.5/1 B3:0.5/2 A3:0.5/3',
      'B3:2/2 A3:1/3', 'G3:1/4 B3:1/2 G3:1/4', 'C4:3/1', 'B3:1/2 C4:0.5/1 B3:0.5/2 A3:0.5/3 G3:0.5/4',
      'A3:2/3 F#3:1/5', 'G3:2/4 B3:1/2', 'C4:1/1 D4:1/1 D3:1/5', 'G3:2/1 G2:1/5',
    ),
    notes: 'Detach the quarter notes lightly and play the eighths smoothly, a common Baroque touch. Practise hands separately until each is easy.',
  },
};

/* ---------- Level 6: Romantic character piece, pedal ---------- */

const melodie = {
  id: 'p-schumann-melodie',
  title: 'Melody, Op. 68 No. 1 (Album for the Young)',
  composer: 'Robert Schumann',
  year: 1848,
  level: 6,
  source: 'public domain',
  arrangement: 'Complete, with the repeat of bars 1-4 not written out. Both hands in treble clef, as in the score.',
  sections: [{ name: 'Opening', fromBar: 1, toBar: 4 }, { name: 'Middle', fromBar: 5, toBar: 12 }, { name: 'Return', fromBar: 13, toBar: 20 }],
  ex: {
    id: 'p-schumann-melodie-ex',
    title: 'Schumann: Melody',
    bassClef: 'treble',
    key: 'C', time: [4, 4], tempo: 80, startTempo: 50,
    treble: bars(
      'E5:1/5 D5:1/4 C5:1/3 B4:1/2', 'A4:0.5/1 C5:0.5/3 B4:0.5/2 D5:0.5/4 C5:1/3 G4:1/1', 'G5:1/5 F5:1/4 E5:1/3 C5:1/1', 'B4:1/1 [F#4 A4]:1 G4:1/1 r:1',
      'D5:1/3 C5:1/2 B4:1/1 r:1', 'F5:1/3 E5:1/2 D5:1/1 r:1', 'A5:1/5 G5:1/4 F5:1/3 E5:1/2', 'D5:0.5/1 F5:0.5/3 E5:0.5/2 G5:0.5/4 [A4 F5]:0.5 C5:0.5 B4:0.5 D5:0.5',
      '[C5 E5]:1 D5:1 C5:1 B4:1', 'A4:0.5 C5:0.5 B4:0.5 D5:0.5 C5:1 G4:1', 'A5:1/5 G5:1 [B4 F5]:1 [C5 E5]:1', 'D5:0.5/3 F5:0.5/5 B4:0.5/1 D5:0.5/3 C5:1/2 r:1',
      'D5:1/3 C5:1/2 B4:1/1 r:1', 'F5:1/3 E5:1/2 D5:1/1 r:1', 'A5:1/5 G5:1/4 F5:1/3 E5:1/2', 'D5:0.5/1 F5:0.5/3 E5:0.5/2 G5:0.5/4 [A4 F5]:0.5 C5:0.5 B4:0.5 D5:0.5',
      '[C5 E5]:1 D5:1 C5:1 B4:1', 'A4:0.5 C5:0.5 B4:0.5 D5:0.5 C5:1 G4:1', 'A5:1/5 G5:1 [B4 F5]:1 [C5 E5]:1', 'D5:0.5/3 F5:0.5/5 B4:0.5/1 D5:0.5/3 C5:1/2 r:1',
    ),
    bass: bars(
      'C4:0.5/5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5', 'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 D4:0.5',
      'E4:0.5/3 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5 E4:0.5 G4:0.5', 'D4:0.5 G4:0.5 C4:0.5 D4:0.5 B3:0.5 D4:0.5 G3:1',
      'F4:0.5/2 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 F#4:0.5 G4:0.5', 'D4:0.5/3 G4:0.5 C4:0.5 G4:0.5 B3:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'F4:0.5/2 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5', 'B3:0.5 G4:0.5 C4:0.5 C#4:0.5 D4:1 G4:1',
      'C4:0.5/5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5', 'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 C4:0.5',
      'F4:0.5 C5:0.5 E4:0.5 C5:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5', 'F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 F#4:0.5 G4:0.5', 'D4:0.5 G4:0.5 C4:0.5 G4:0.5 B3:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5', 'B3:0.5 G4:0.5 C4:0.5 C#4:0.5 D4:1 G4:1',
      'C4:0.5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5', 'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 C4:0.5',
      'F4:0.5 C5:0.5 E4:0.5 C5:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5', 'F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 G4:0.5 C4:1',
    ),
    notes: '"Not fast". The melody sings legato on top; the left-hand eighths stay soft and even underneath it.',
  },
};

const gT = '[B3 D4 F#4]:2', dT = '[A3 C#4 F#4]:2';
const gymnopedie = {
  id: 'p-gymnopedie-1',
  title: 'Gymnopédie No. 1 (opening)',
  composer: 'Erik Satie',
  year: 1888,
  level: 6,
  source: 'public domain',
  arrangement: 'Bars 1-18. Left hand plays bass note then chord, as usually played. The melody F sharp in bar 9 is tied through bar 12 in the score; hold it with the pedal (shown as rests).',
  sections: [{ name: 'Introduction', fromBar: 1, toBar: 4 }, { name: 'Phrase 1', fromBar: 5, toBar: 12 }, { name: 'Phrase 2', fromBar: 13, toBar: 18 }],
  ex: {
    id: 'p-gymnopedie-1-ex',
    title: 'Satie: Gymnopédie No. 1 (bars 1-18)',
    key: 'D', time: [3, 4], tempo: 72, startTempo: 50, pedal: true,
    treble: bars(
      rep('r:3', 4),
      'r:1 F#5:1/3 A5:1/5', 'G5:1/4 F#5:1/3 C#5:1/1', 'B4:1/1 C#5:1/2 D5:1/3', 'A4:3/1', 'F#4:3/1', rep('r:3', 3),
      'r:1 F#5:1/3 A5:1/5', 'G5:1/4 F#5:1/3 C#5:1/1', 'B4:1/1 C#5:1/2 D5:1/3', 'A4:3/1', 'C#5:3/2', 'F#5:3/5',
    ),
    bass: bars(
      rep(`G2:1/5 ${gT} D2:1/5 ${dT}`, 8),
      'F#2:1/5 [A3 C#4 F#4]:2', 'B1:1/5 [B3 D4 F#4]:2',
    ),
    notes: 'Slow and calm. Change the pedal on every downbeat, just after the new bass note sounds, so each bar rings without blurring into the next.',
  },
};

/* ---------- Level 7: intermediate classics ---------- */

const ePat = 'E5:0.25/5 D#5:0.25/4 E5:0.25/5 B4:0.25/2 D5:0.25/4 C5:0.25/3';
const ePat2 = 'E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25';
const furEliseA = (first) => bars(
  first ? ePat : ePat2, 'A4:0.5/1 r:0.25 C4:0.25 E4:0.25 A4:0.25', 'B4:0.5 r:0.25 E4:0.25 G#4:0.25 B4:0.25', 'C5:0.5 r:0.25 E4:0.25 E5:0.25 D#5:0.25',
  ePat2, 'A4:0.5 r:0.25 C4:0.25 E4:0.25 A4:0.25', 'B4:0.5 r:0.25 E4:0.25 C5:0.25 B4:0.25',
);
const lhA = 'A2:0.25/5 E3:0.25/2 A3:0.25/1 r:0.75', lhE = 'E2:0.25/5 E3:0.25/1 G#3:0.25/2 r:0.75', lhR = 'r:1.5';
const furElise = {
  id: 'p-fur-elise',
  title: 'Für Elise, WoO 59 (A section)',
  composer: 'Ludwig van Beethoven',
  year: 1810,
  level: 7,
  source: 'public domain',
  arrangement: 'Opening A section with its repeat written out (first ending, then the final A). The two-note pickup is written after a rest in bar 1.',
  sections: [{ name: 'First time', fromBar: 1, toBar: 9 }, { name: 'Repeat', fromBar: 10, toBar: 17 }],
  ex: {
    id: 'p-fur-elise-ex',
    title: 'Für Elise (A section)',
    key: 'Am', time: [3, 8], tempo: 72, startTempo: 40, pedal: true,
    treble: bars(
      'r:1 E5:0.25/5 D#5:0.25/4',
      furEliseA(true), 'A4:1 E5:0.25 D#5:0.25',
      furEliseA(false), 'A4:1 r:0.5',
    ),
    bass: bars(
      lhR,
      lhR, lhA, lhE, lhA, lhR, lhA, lhE, lhA,
      lhR, lhA, lhE, lhA, lhR, lhA, lhE, lhA,
    ),
    notes: 'Pianissimo and unhurried. The hands pass the broken chords between them: aim for one smooth line, with no bump where the hands meet.',
  },
};

// Bach, Prelude in C BWV 846, bars 1-19: [left-hand pair, right-hand triad] per bar.
const PRELUDE = [
  ['C4 E4', 'G4 C5 E5'], ['C4 D4', 'A4 D5 F5'], ['B3 D4', 'G4 D5 F5'], ['C4 E4', 'G4 C5 E5'],
  ['C4 E4', 'A4 E5 A5'], ['C4 D4', 'F#4 A4 D5'], ['B3 D4', 'G4 D5 G5'], ['B3 C4', 'E4 G4 C5'],
  ['A3 C4', 'E4 G4 C5'], ['D3 A3', 'D4 F#4 C5'], ['G3 B3', 'D4 G4 B4'], ['G3 Bb3', 'E4 G4 C#5'],
  ['F3 A3', 'D4 A4 D5'], ['F3 Ab3', 'D4 F4 B4'], ['E3 G3', 'C4 G4 C5'], ['E3 F3', 'A3 C4 F4'],
  ['D3 F3', 'A3 C4 F4'], ['G2 D3', 'G3 B3 F4'], ['C3 E3', 'G3 C4 E4'],
];
const preludeRH = PRELUDE.map(([, t]) => {
  const [a, b, c] = t.split(' ');
  const half = `r:0.5 ${a}:0.25 ${b}:0.25 ${c}:0.25 ${a}:0.25 ${b}:0.25 ${c}:0.25`;
  return `${half} ${half}`;
}).join(' ');
const preludeLH = PRELUDE.map(([l]) => {
  const [a, b] = l.split(' ');
  return `${a}:0.25 ${b}:1.75 ${a}:0.25 ${b}:1.75`;
}).join(' ');
const prelude = {
  id: 'p-bach-prelude-c',
  title: 'Prelude in C major, BWV 846 (bars 1-19)',
  composer: 'Johann Sebastian Bach',
  year: 1722,
  level: 7,
  source: 'public domain',
  arrangement: 'From The Well-Tempered Clavier, Book 1: bars 1-19, ending on the return to C major. In the score the left hand holds its two notes for the half bar; here each is shown with its start only, so keep them held with the fingers.',
  sections: [{ name: 'Bars 1-4', fromBar: 1, toBar: 4 }, { name: 'Bars 5-11', fromBar: 5, toBar: 11 }, { name: 'Bars 12-19', fromBar: 12, toBar: 19 }],
  ex: {
    id: 'p-bach-prelude-c-ex',
    title: 'Bach: Prelude in C (bars 1-19)',
    key: 'C', time: [4, 4], tempo: 66, startTempo: 40,
    treble: preludeRH,
    bass: preludeLH,
    notes: 'Each bar is one chord, played twice. Practise every bar as a block chord first and listen to how each chord leads into the next.',
  },
};

export const PIECES = [
  mary, lightlyRow, odeEasy,
  twinkle, frere,
  odeFull, auClair,
  amazingGrace,
  greensleeves, minuetG,
  melodie, gymnopedie,
  furElise, prelude,
];
