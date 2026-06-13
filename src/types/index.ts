export type LaneIndex = 0 | 1 | 2 | 3;
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type HitResult = 'perfect' | 'good' | 'miss';
export type GamePhase = 'menu' | 'countdown' | 'playing' | 'paused' | 'results' | 'failed';
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface RawNote {
  beat: number;
  lane: LaneIndex;
  duration?: number;
}

export interface Note {
  id: number;
  lane: LaneIndex;
  beatTime: number;
  duration: number;
  hitResult: HitResult | null;
  hitTime: number | null;
  autoMissed: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  totalBeats: number;
  previewBeat: number;
  charts: Record<Difficulty, RawNote[]>;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface GameSession {
  song: Song;
  difficulty: Difficulty;
  notes: Note[];
  score: number;
  combo: number;
  maxCombo: number;
  health: number;
  perfects: number;
  goods: number;
  misses: number;
  startTime: number;
  isActive: boolean;
  isFailed: boolean;
  isFinished: boolean;
}

export interface HitEvent {
  lane: LaneIndex;
  result: HitResult;
  time: number;
  noteId: number;
  x: number;
  y: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  grade: Grade;
  maxCombo: number;
  perfects: number;
  goods: number;
  misses: number;
  songId: string;
  difficulty: Difficulty;
  timestamp: number;
}

export interface InputState {
  lanes: [boolean, boolean, boolean, boolean];
  justPressed: [boolean, boolean, boolean, boolean];
  justReleased: [boolean, boolean, boolean, boolean];
}

export interface MenuState {
  selectedSongIndex: number;
  selectedDifficulty: Difficulty;
  cursorOn: 'song' | 'difficulty' | 'start';
}

export interface AnimationState {
  laneGlow: [number, number, number, number];
  hitFlash: [number, number, number, number];
  comboScale: number;
  screenFlash: number;
  beatPulse: number;
  recentHits: HitEvent[];
}
