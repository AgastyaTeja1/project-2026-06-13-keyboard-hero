import type { GameSession, HitResult, Grade } from '../types/index.js';
import {
  SCORE_PERFECT,
  SCORE_GOOD,
  COMBO_MULT_THRESHOLDS,
  COMBO_MULTIPLIERS,
  HEALTH_MAX,
  HEALTH_MISS_PENALTY,
  HEALTH_GOOD_PENALTY,
  HEALTH_PERFECT_BONUS,
} from './constants.js';

export function getComboMultiplier(combo: number): number {
  for (let i = COMBO_MULT_THRESHOLDS.length - 1; i >= 0; i--) {
    if (combo >= COMBO_MULT_THRESHOLDS[i]) {
      return COMBO_MULTIPLIERS[i];
    }
  }
  return 1;
}

export function applyHit(session: GameSession, result: HitResult): void {
  if (result === 'miss') {
    session.misses++;
    session.combo = 0;
    session.health = Math.max(0, session.health - HEALTH_MISS_PENALTY);
    if (session.health <= 0) {
      session.isFailed = true;
    }
    return;
  }

  const multiplier = getComboMultiplier(session.combo);

  if (result === 'perfect') {
    session.score += SCORE_PERFECT * multiplier;
    session.perfects++;
    session.health = Math.min(HEALTH_MAX, session.health + HEALTH_PERFECT_BONUS);
  } else {
    session.score += SCORE_GOOD * multiplier;
    session.goods++;
    session.health = Math.max(0, session.health - HEALTH_GOOD_PENALTY);
  }

  session.combo++;
  if (session.combo > session.maxCombo) {
    session.maxCombo = session.combo;
  }
}

export function calculateGrade(
  perfects: number,
  goods: number,
  misses: number,
  totalNotes: number,
): Grade {
  if (totalNotes === 0) return 'F';
  const maxScore = totalNotes * SCORE_PERFECT;
  const actualScore = perfects * SCORE_PERFECT + goods * SCORE_GOOD;
  const ratio = actualScore / maxScore;

  if (ratio >= 0.95 && misses === 0) return 'S';
  if (ratio >= 0.80) return 'A';
  if (ratio >= 0.65) return 'B';
  if (ratio >= 0.50) return 'C';
  if (ratio >= 0.35) return 'D';
  return 'F';
}

export function getAccuracy(perfects: number, goods: number, misses: number): number {
  const total = perfects + goods + misses;
  if (total === 0) return 100;
  return ((perfects * 100 + goods * 50) / (total * 100)) * 100;
}

export function msPerBeat(bpm: number): number {
  return 60000 / bpm;
}
