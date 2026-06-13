export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const LANE_COUNT = 4;
export const LANE_WIDTH = 120;
export const LANE_GAP = 6;
export const TOTAL_LANE_WIDTH = LANE_COUNT * LANE_WIDTH + (LANE_COUNT - 1) * LANE_GAP;
export const LANES_START_X = (CANVAS_WIDTH - TOTAL_LANE_WIDTH) / 2;

export const LANE_KEYS = ['d', 'f', 'j', 'k'] as const;
export const LANE_KEY_LABELS = ['D', 'F', 'J', 'K'] as const;
export const LANE_COLORS: readonly [string, string, string, string] = [
  '#00e5ff',
  '#ff00c8',
  '#ffe600',
  '#00ff88',
];
export const LANE_COLORS_DIM: readonly [string, string, string, string] = [
  '#00293d',
  '#3d0030',
  '#3d3a00',
  '#003d22',
];
export const LANE_COLORS_MID: readonly [string, string, string, string] = [
  '#005577',
  '#770055',
  '#777400',
  '#007744',
];
export const LANE_PITCHES: readonly [number, number, number, number] = [261.63, 329.63, 392.0, 523.25];

export const HIT_ZONE_Y = CANVAS_HEIGHT - 110;
export const NOTE_HEIGHT = 32;
export const NOTE_RADIUS = 8;
export const APPROACH_TIME_MS = 1600;

export const TIMING_PERFECT_MS = 55;
export const TIMING_GOOD_MS = 130;

export const SCORE_PERFECT = 300;
export const SCORE_GOOD = 100;

export const COMBO_MULT_THRESHOLDS = [0, 10, 25, 50] as const;
export const COMBO_MULTIPLIERS = [1, 2, 4, 8] as const;

export const HEALTH_MAX = 100;
export const HEALTH_START = 70;
export const HEALTH_MISS_PENALTY = 8;
export const HEALTH_GOOD_PENALTY = 1;
export const HEALTH_PERFECT_BONUS = 0.5;

export const COUNTDOWN_BEATS = 4;
export const SONG_END_DELAY_MS = 2000;

export const LEADERBOARD_KEY = 'keyboard_hero_lb_v1';
export const LEADERBOARD_MAX_PER_SONG = 10;
