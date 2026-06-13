import type { Song, RawNote, LaneIndex, Difficulty } from '../types/index.js';

const n = (beat: number, lane: LaneIndex): RawNote => ({ beat, lane });

function genChart(
  totalBeats: number,
  pattern: ReadonlyArray<readonly [number, LaneIndex]>,
  repeatEvery: number,
  altPattern?: ReadonlyArray<readonly [number, LaneIndex]>,
): RawNote[] {
  const notes: RawNote[] = [];
  let offset = 0;
  let rep = 0;
  while (offset < totalBeats) {
    const src = altPattern && rep % 4 === 3 ? altPattern : pattern;
    for (const [b, lane] of src) {
      const beat = offset + b;
      if (beat < totalBeats) notes.push(n(beat, lane));
    }
    offset += repeatEvery;
    rep++;
  }
  return notes.sort((a, b) => a.beat - b.beat);
}

// ── Neon Dawn · 120 BPM · 64 beats (~32s) ────────────────────────────────────

const neonDawnEasy: RawNote[] = genChart(
  64,
  [
    [0, 0], [2, 1], [4, 2], [6, 3],
    [8, 2], [10, 1],
  ],
  12,
  [
    [0, 3], [2, 2], [4, 1], [6, 0],
    [8, 1], [10, 2],
  ],
);

const neonDawnMedium: RawNote[] = genChart(
  64,
  [
    [0, 0], [1, 2], [2, 1], [3, 3],
    [4, 0], [4.5, 1], [5, 2], [6, 3],
    [7, 2], [7.5, 0],
  ],
  8,
  [
    [0, 3], [1, 1], [2, 2], [3, 0],
    [4, 3], [4.5, 2], [5, 1], [6, 0],
    [7, 1], [7.5, 3],
  ],
);

const neonDawnHard: RawNote[] = genChart(
  64,
  [
    [0, 0], [0.5, 2], [1, 1], [1.5, 3],
    [2, 0], [2.5, 1], [3, 2], [3.5, 3],
    [4, 2], [4.5, 0], [5, 3], [5.5, 1],
    [6, 2], [7, 0], [7.5, 3],
  ],
  8,
  [
    [0, 3], [0.5, 1], [1, 2], [1.5, 0],
    [2, 3], [2.5, 2], [3, 1], [3.5, 0],
    [4, 1], [4.5, 3], [5, 0], [5.5, 2],
    [6, 1], [7, 3], [7.5, 0],
  ],
);

const neonDawnExpert: RawNote[] = genChart(
  64,
  [
    [0, 0], [0.25, 1], [0.5, 2], [0.75, 3],
    [1, 3], [1.25, 2], [1.5, 1], [1.75, 0],
    [2, 0], [2.5, 2], [3, 1], [3.5, 3],
    [4, 0], [4.25, 2], [4.5, 0], [4.75, 2],
    [5, 1], [5.25, 3], [5.5, 1], [5.75, 3],
    [6, 2], [6.5, 0], [7, 3], [7.5, 1],
  ],
  8,
  [
    [0, 3], [0.25, 2], [0.5, 1], [0.75, 0],
    [1, 0], [1.25, 1], [1.5, 2], [1.75, 3],
    [2, 2], [2.5, 0], [3, 3], [3.5, 1],
    [4, 3], [4.25, 1], [4.5, 3], [4.75, 1],
    [5, 2], [5.25, 0], [5.5, 2], [5.75, 0],
    [6, 1], [6.5, 3], [7, 0], [7.5, 2],
  ],
);

// ── Cyber Rush · 150 BPM · 60 beats (~24s) ───────────────────────────────────

const cyberRushEasy: RawNote[] = genChart(
  60,
  [
    [0, 1], [2, 0], [4, 3], [6, 2],
    [8, 1], [10, 3],
  ],
  12,
  [
    [0, 2], [2, 3], [4, 0], [6, 1],
    [8, 2], [10, 0],
  ],
);

const cyberRushMedium: RawNote[] = genChart(
  60,
  [
    [0, 1], [0.5, 3], [1, 0], [2, 2],
    [2.5, 1], [3, 3], [4, 0], [4.5, 2],
    [5, 1], [6, 3], [6.5, 0], [7, 2],
  ],
  8,
  [
    [0, 2], [0.5, 0], [1, 3], [2, 1],
    [2.5, 2], [3, 0], [4, 3], [4.5, 1],
    [5, 2], [6, 0], [6.5, 3], [7, 1],
  ],
);

const cyberRushHard: RawNote[] = genChart(
  60,
  [
    [0, 0], [0.5, 1], [1, 2], [1.5, 1],
    [2, 0], [2.5, 3], [3, 2], [3.5, 0],
    [4, 1], [4.5, 3], [5, 0], [5.5, 2],
    [6, 1], [6.5, 3], [7, 0], [7.5, 2],
  ],
  8,
  [
    [0, 3], [0.5, 2], [1, 1], [1.5, 2],
    [2, 3], [2.5, 0], [3, 1], [3.5, 3],
    [4, 2], [4.5, 0], [5, 3], [5.5, 1],
    [6, 2], [6.5, 0], [7, 3], [7.5, 1],
  ],
);

const cyberRushExpert: RawNote[] = genChart(
  60,
  [
    [0, 0], [0.25, 2], [0.5, 1], [0.75, 3],
    [1, 0], [1.25, 1], [1.5, 2], [1.75, 3],
    [2, 2], [2.25, 0], [2.5, 3], [2.75, 1],
    [3, 0], [3.25, 3], [3.5, 1], [3.75, 2],
    [4, 0], [4.5, 2], [5, 1], [5.5, 3],
    [6, 0], [6.25, 1], [6.5, 2], [6.75, 3],
    [7, 3], [7.25, 2], [7.5, 1], [7.75, 0],
  ],
  8,
);

// ── Void Breaker · 180 BPM · 72 beats (~24s) ─────────────────────────────────

const voidBreakerEasy: RawNote[] = genChart(
  72,
  [
    [0, 0], [2, 3], [4, 1], [6, 2],
    [8, 3], [10, 0],
  ],
  12,
  [
    [0, 2], [2, 1], [4, 3], [6, 0],
    [8, 1], [10, 2],
  ],
);

const voidBreakerMedium: RawNote[] = genChart(
  72,
  [
    [0, 0], [1, 3], [2, 1], [2.5, 2],
    [3, 0], [4, 2], [4.5, 3], [5, 1],
    [6, 3], [6.5, 0], [7, 2],
  ],
  8,
  [
    [0, 3], [1, 0], [2, 2], [2.5, 1],
    [3, 3], [4, 1], [4.5, 0], [5, 2],
    [6, 0], [6.5, 3], [7, 1],
  ],
);

const voidBreakerHard: RawNote[] = genChart(
  72,
  [
    [0, 0], [0.5, 2], [1, 3], [1.5, 1],
    [2, 0], [2.5, 3], [3, 2], [3.5, 1],
    [4, 0], [4.5, 1], [5, 2], [5.5, 3],
    [6, 2], [6.5, 0], [7, 1], [7.5, 3],
  ],
  8,
  [
    [0, 3], [0.5, 1], [1, 0], [1.5, 2],
    [2, 3], [2.5, 0], [3, 1], [3.5, 2],
    [4, 3], [4.5, 2], [5, 1], [5.5, 0],
    [6, 1], [6.5, 3], [7, 2], [7.5, 0],
  ],
);

const voidBreakerExpert: RawNote[] = genChart(
  72,
  [
    [0, 0], [0.25, 1], [0.5, 3], [0.75, 2],
    [1, 0], [1.25, 2], [1.5, 1], [1.75, 3],
    [2, 3], [2.25, 1], [2.5, 0], [2.75, 2],
    [3, 1], [3.25, 3], [3.5, 2], [3.75, 0],
    [4, 0], [4.25, 3], [4.5, 1], [4.75, 2],
    [5, 2], [5.25, 0], [5.5, 3], [5.75, 1],
    [6, 0], [6.25, 2], [6.5, 3], [6.75, 1],
    [7, 1], [7.25, 0], [7.5, 2], [7.75, 3],
  ],
  8,
);

// ── Song registry ─────────────────────────────────────────────────────────────

export const SONGS: readonly Song[] = [
  {
    id: 'neon-dawn',
    title: 'Neon Dawn',
    artist: 'Synthetix',
    bpm: 120,
    totalBeats: 64,
    previewBeat: 0,
    charts: {
      easy: neonDawnEasy,
      medium: neonDawnMedium,
      hard: neonDawnHard,
      expert: neonDawnExpert,
    } as Record<Difficulty, RawNote[]>,
  },
  {
    id: 'cyber-rush',
    title: 'Cyber Rush',
    artist: 'DataStream',
    bpm: 150,
    totalBeats: 60,
    previewBeat: 0,
    charts: {
      easy: cyberRushEasy,
      medium: cyberRushMedium,
      hard: cyberRushHard,
      expert: cyberRushExpert,
    } as Record<Difficulty, RawNote[]>,
  },
  {
    id: 'void-breaker',
    title: 'Void Breaker',
    artist: 'NullSpace',
    bpm: 180,
    totalBeats: 72,
    previewBeat: 0,
    charts: {
      easy: voidBreakerEasy,
      medium: voidBreakerMedium,
      hard: voidBreakerHard,
      expert: voidBreakerExpert,
    } as Record<Difficulty, RawNote[]>,
  },
];
