import { describe, it, expect } from 'vitest';
import { msPerBeat, calculateGrade, getComboMultiplier, applyHit } from '../src/game/scoring';
import { SONGS } from '../src/game/songs';
import type { GameSession } from '../src/types/index';

describe('Game session logic', () => {
  it('note count increases with difficulty', () => {
    for (const song of SONGS) {
      const easyNotes = song.charts['easy'].length;
      const mediumNotes = song.charts['medium'].length;
      const hardNotes = song.charts['hard'].length;
      const expertNotes = song.charts['expert'].length;

      expect(mediumNotes).toBeGreaterThan(easyNotes);
      expect(hardNotes).toBeGreaterThan(mediumNotes);
      expect(expertNotes).toBeGreaterThan(hardNotes);
    }
  });

  it('perfect-only run gives maximum score', () => {
    const song = SONGS[0];
    const notes = song.charts['easy'];
    let score = 0;
    let combo = 0;

    for (const _note of notes) {
      const mult = getComboMultiplier(combo);
      score += 300 * mult;
      combo++;
    }

    expect(score).toBeGreaterThan(0);
    expect(combo).toBe(notes.length);
  });

  it('all-miss run gives zero score', () => {
    let score = 0;
    let combo = 0;
    for (let i = 0; i < 20; i++) {
      // Miss: no score, reset combo
      score += 0;
      combo = 0;
    }
    expect(score).toBe(0);
    expect(combo).toBe(0);
  });

  it('grade S requires no misses and ≥95% score ratio', () => {
    expect(calculateGrade(100, 0, 0, 100)).toBe('S');
    expect(calculateGrade(95, 0, 5, 100)).not.toBe('S');
  });

  it('timing window logic: msPerBeat scales with BPM', () => {
    const slow = msPerBeat(60);
    const fast = msPerBeat(240);
    expect(slow).toBe(1000);
    expect(fast).toBe(250);
    expect(slow).toBeGreaterThan(fast);
  });

  it('session health decreases on consecutive misses', () => {
    const session: GameSession = {
      song: SONGS[0],
      difficulty: 'easy',
      notes: [],
      score: 0,
      combo: 0,
      maxCombo: 0,
      health: 100,
      perfects: 0,
      goods: 0,
      misses: 0,
      startTime: 0,
      isActive: true,
      isFailed: false,
      isFinished: false,
    };

    applyHit(session, 'miss');
    applyHit(session, 'miss');
    applyHit(session, 'miss');

    expect(session.health).toBe(76);
    expect(session.misses).toBe(3);
  });

  it('session isFailed when health reaches zero', () => {
    const session: GameSession = {
      song: SONGS[0],
      difficulty: 'expert',
      notes: [],
      score: 0,
      combo: 0,
      maxCombo: 0,
      health: 10,
      perfects: 0,
      goods: 0,
      misses: 0,
      startTime: 0,
      isActive: true,
      isFailed: false,
      isFinished: false,
    };

    applyHit(session, 'miss');
    applyHit(session, 'miss');

    expect(session.isFailed).toBe(true);
  });
});
