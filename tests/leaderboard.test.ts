import { describe, it, expect, beforeEach, vi } from 'vitest';
import { addEntry, getTopScores, getAllEntries, clearAll } from '../src/leaderboard';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    clear: vi.fn(() => { store = {}; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });

describe('Leaderboard', () => {
  beforeEach(() => {
    localStorageMock.clear();
    clearAll();
  });

  it('starts with empty leaderboard', () => {
    expect(getAllEntries()).toHaveLength(0);
  });

  it('adds an entry and retrieves it', () => {
    addEntry('Alice', 5000, 'A', 42, 15, 3, 2, 'neon-dawn', 'medium');
    const entries = getAllEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].playerName).toBe('Alice');
    expect(entries[0].score).toBe(5000);
    expect(entries[0].grade).toBe('A');
  });

  it('filters by songId and difficulty', () => {
    addEntry('Alice', 5000, 'A', 42, 15, 3, 2, 'neon-dawn', 'medium');
    addEntry('Bob', 3000, 'B', 20, 10, 5, 5, 'cyber-rush', 'hard');

    const neonMedium = getTopScores('neon-dawn', 'medium');
    expect(neonMedium).toHaveLength(1);
    expect(neonMedium[0].playerName).toBe('Alice');

    const cyberHard = getTopScores('cyber-rush', 'hard');
    expect(cyberHard).toHaveLength(1);
    expect(cyberHard[0].playerName).toBe('Bob');
  });

  it('sorts by score descending', () => {
    addEntry('Low', 1000, 'C', 10, 3, 2, 5, 'neon-dawn', 'easy');
    addEntry('High', 9000, 'S', 80, 30, 0, 0, 'neon-dawn', 'easy');
    addEntry('Mid', 5000, 'A', 40, 15, 5, 2, 'neon-dawn', 'easy');

    const scores = getTopScores('neon-dawn', 'easy');
    expect(scores[0].playerName).toBe('High');
    expect(scores[1].playerName).toBe('Mid');
    expect(scores[2].playerName).toBe('Low');
  });

  it('returns empty array for unknown song', () => {
    expect(getTopScores('unknown-song', 'easy')).toHaveLength(0);
  });

  it('clears all entries', () => {
    addEntry('Alice', 5000, 'A', 42, 15, 3, 2, 'neon-dawn', 'medium');
    clearAll();
    expect(getAllEntries()).toHaveLength(0);
  });

  it('uses default player name when empty string provided', () => {
    addEntry('', 100, 'F', 0, 0, 0, 5, 'neon-dawn', 'easy');
    const entries = getAllEntries();
    expect(entries[0].playerName).toBe('Player');
  });
});
