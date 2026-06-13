import { describe, it, expect } from 'vitest';
import {
  getComboMultiplier,
  applyHit,
  calculateGrade,
  getAccuracy,
  msPerBeat,
} from '../src/game/scoring';
import type { GameSession, Song, Difficulty } from '../src/types/index';

const mockSong: Song = {
  id: 'test',
  title: 'Test Song',
  artist: 'Test',
  bpm: 120,
  totalBeats: 16,
  previewBeat: 0,
  charts: { easy: [], medium: [], hard: [], expert: [] },
};

function makeSession(difficulty: Difficulty = 'medium'): GameSession {
  return {
    song: mockSong,
    difficulty,
    notes: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    health: 70,
    perfects: 0,
    goods: 0,
    misses: 0,
    startTime: 0,
    isActive: true,
    isFailed: false,
    isFinished: false,
  };
}

describe('getComboMultiplier', () => {
  it('returns 1x for combo 0–9', () => {
    expect(getComboMultiplier(0)).toBe(1);
    expect(getComboMultiplier(9)).toBe(1);
  });

  it('returns 2x for combo 10–24', () => {
    expect(getComboMultiplier(10)).toBe(2);
    expect(getComboMultiplier(24)).toBe(2);
  });

  it('returns 4x for combo 25–49', () => {
    expect(getComboMultiplier(25)).toBe(4);
    expect(getComboMultiplier(49)).toBe(4);
  });

  it('returns 8x for combo 50+', () => {
    expect(getComboMultiplier(50)).toBe(8);
    expect(getComboMultiplier(999)).toBe(8);
  });
});

describe('applyHit', () => {
  it('increases score on perfect hit', () => {
    const session = makeSession();
    applyHit(session, 'perfect');
    expect(session.score).toBe(300);
    expect(session.perfects).toBe(1);
    expect(session.combo).toBe(1);
  });

  it('increases score on good hit', () => {
    const session = makeSession();
    applyHit(session, 'good');
    expect(session.score).toBe(100);
    expect(session.goods).toBe(1);
    expect(session.combo).toBe(1);
  });

  it('applies multiplier to perfect hits', () => {
    const session = makeSession();
    session.combo = 25;
    applyHit(session, 'perfect');
    expect(session.score).toBe(300 * 4);
  });

  it('resets combo and reduces health on miss', () => {
    const session = makeSession();
    session.combo = 15;
    applyHit(session, 'miss');
    expect(session.combo).toBe(0);
    expect(session.score).toBe(0);
    expect(session.misses).toBe(1);
    expect(session.health).toBe(62);
  });

  it('tracks max combo', () => {
    const session = makeSession();
    applyHit(session, 'perfect');
    applyHit(session, 'perfect');
    applyHit(session, 'perfect');
    expect(session.maxCombo).toBe(3);
    applyHit(session, 'miss');
    expect(session.maxCombo).toBe(3);
    expect(session.combo).toBe(0);
  });

  it('sets isFailed when health drops to zero', () => {
    const session = makeSession();
    session.health = 5;
    applyHit(session, 'miss');
    expect(session.isFailed).toBe(true);
    expect(session.health).toBe(0);
  });

  it('caps health at HEALTH_MAX on perfect', () => {
    const session = makeSession();
    session.health = 100;
    applyHit(session, 'perfect');
    expect(session.health).toBe(100);
  });
});

describe('calculateGrade', () => {
  it('gives S for all perfects with no misses', () => {
    expect(calculateGrade(10, 0, 0, 10)).toBe('S');
  });

  it('gives A for high score with few misses', () => {
    expect(calculateGrade(8, 1, 1, 10)).toBe('A');
  });

  it('gives F when score is very low', () => {
    expect(calculateGrade(0, 0, 10, 10)).toBe('F');
  });

  it('gives F for empty chart', () => {
    expect(calculateGrade(0, 0, 0, 0)).toBe('F');
  });

  it('grades B correctly', () => {
    // 65-79% score range
    const total = 20;
    // 65% of 300*20 = 3900 → 3900 with 13 perfects + 0 goods = 3900/6000 = 65%
    expect(calculateGrade(13, 0, 7, total)).toBe('B');
  });
});

describe('getAccuracy', () => {
  it('returns 100 for all perfects', () => {
    expect(getAccuracy(10, 0, 0)).toBe(100);
  });

  it('returns 100 when no notes played', () => {
    expect(getAccuracy(0, 0, 0)).toBe(100);
  });

  it('returns 0 for all misses', () => {
    expect(getAccuracy(0, 0, 10)).toBe(0);
  });

  it('returns 50 for all goods', () => {
    expect(getAccuracy(0, 10, 0)).toBe(50);
  });
});

describe('msPerBeat', () => {
  it('returns 500ms for 120 BPM', () => {
    expect(msPerBeat(120)).toBe(500);
  });

  it('returns 400ms for 150 BPM', () => {
    expect(msPerBeat(150)).toBeCloseTo(400);
  });

  it('returns correct value for 180 BPM', () => {
    expect(msPerBeat(180)).toBeCloseTo(333.33, 1);
  });
});
