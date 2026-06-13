import type { LeaderboardEntry, Grade, Difficulty } from './types/index.js';
import { LEADERBOARD_KEY, LEADERBOARD_MAX_PER_SONG } from './game/constants.js';

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function load(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LeaderboardEntry[];
  } catch {
    return [];
  }
}

function save(entries: LeaderboardEntry[]): void {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
}

export function addEntry(
  playerName: string,
  score: number,
  grade: Grade,
  maxCombo: number,
  perfects: number,
  goods: number,
  misses: number,
  songId: string,
  difficulty: Difficulty,
): LeaderboardEntry {
  const entries = load();
  const entry: LeaderboardEntry = {
    id: genId(),
    playerName: playerName.trim() || 'Player',
    score,
    grade,
    maxCombo,
    perfects,
    goods,
    misses,
    songId,
    difficulty,
    timestamp: Date.now(),
  };
  entries.push(entry);
  save(entries);
  return entry;
}

export function getTopScores(
  songId: string,
  difficulty: Difficulty,
  limit = LEADERBOARD_MAX_PER_SONG,
): LeaderboardEntry[] {
  return load()
    .filter((e) => e.songId === songId && e.difficulty === difficulty)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getAllEntries(): LeaderboardEntry[] {
  return load().sort((a, b) => b.score - a.score);
}

export function clearAll(): void {
  save([]);
}
