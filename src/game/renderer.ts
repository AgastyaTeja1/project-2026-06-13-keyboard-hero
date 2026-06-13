import type {
  GameSession,
  InputState,
  AnimationState,
  MenuState,
  HitEvent,
  Note,
} from '../types/index.js';
import type { Song } from '../types/index.js';
import type { ParticleSystem } from './particles.js';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  LANE_COUNT,
  LANE_WIDTH,
  LANE_GAP,
  LANES_START_X,
  LANE_COLORS,
  LANE_COLORS_DIM,
  LANE_COLORS_MID,
  LANE_KEY_LABELS,
  HIT_ZONE_Y,
  NOTE_HEIGHT,
  NOTE_RADIUS,
  APPROACH_TIME_MS,
  TIMING_PERFECT_MS,
} from './constants.js';
import { calculateGrade, getAccuracy, msPerBeat } from './scoring.js';

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#00ff88',
  medium: '#ffe600',
  hard: '#ff8800',
  expert: '#ff2266',
};

const GRADE_COLORS: Record<string, string> = {
  S: '#ffd700',
  A: '#00e5ff',
  B: '#00ff88',
  C: '#ffe600',
  D: '#ff8800',
  F: '#ff2266',
};

function laneX(lane: number): number {
  return LANES_START_X + lane * (LANE_WIDTH + LANE_GAP);
}

function laneCenterX(lane: number): number {
  return laneX(lane) + LANE_WIDTH / 2;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  private clear(): void {
    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  drawBackground(beatPulse: number): void {
    const ctx = this.ctx;

    // Deep dark background
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bg.addColorStop(0, '#08000f');
    bg.addColorStop(1, '#030008');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle grid lines
    ctx.strokeStyle = `rgba(100, 60, 180, ${0.06 + beatPulse * 0.03})`;
    ctx.lineWidth = 1;
    const gridSize = 60;
    for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  drawLanes(inputState: InputState, animState: AnimationState): void {
    const ctx = this.ctx;

    for (let i = 0; i < LANE_COUNT; i++) {
      const x = laneX(i);
      const glow = animState.laneGlow[i];
      const pressed = inputState.lanes[i];
      const color = LANE_COLORS[i];

      // Lane background
      const laneGrad = ctx.createLinearGradient(x, 0, x + LANE_WIDTH, 0);
      if (pressed || glow > 0) {
        const alpha = Math.max(pressed ? 0.18 : 0, glow * 0.15);
        laneGrad.addColorStop(0, `${LANE_COLORS_DIM[i]}00`);
        laneGrad.addColorStop(0.5, `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
        laneGrad.addColorStop(1, `${LANE_COLORS_DIM[i]}00`);
      } else {
        laneGrad.addColorStop(0, '#00000000');
        laneGrad.addColorStop(0.5, LANE_COLORS_DIM[i] + '44');
        laneGrad.addColorStop(1, '#00000000');
      }
      ctx.fillStyle = laneGrad;
      ctx.fillRect(x, 0, LANE_WIDTH, CANVAS_HEIGHT);

      // Lane edge lines
      const lineAlpha = pressed ? 0.8 : 0.2 + glow * 0.3;
      ctx.strokeStyle = `${color}${Math.round(lineAlpha * 255).toString(16).padStart(2, '0')}`;
      ctx.lineWidth = pressed ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + LANE_WIDTH, 0);
      ctx.lineTo(x + LANE_WIDTH, CANVAS_HEIGHT);
      ctx.stroke();
    }
  }

  drawHitZone(inputState: InputState, animState: AnimationState): void {
    const ctx = this.ctx;

    // Hit zone baseline
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2;
    const totalW = LANE_COUNT * LANE_WIDTH + (LANE_COUNT - 1) * LANE_GAP;
    ctx.beginPath();
    ctx.moveTo(LANES_START_X - 10, HIT_ZONE_Y + NOTE_HEIGHT / 2);
    ctx.lineTo(LANES_START_X + totalW + 10, HIT_ZONE_Y + NOTE_HEIGHT / 2);
    ctx.stroke();

    for (let i = 0; i < LANE_COUNT; i++) {
      const cx = laneCenterX(i);
      const cy = HIT_ZONE_Y + NOTE_HEIGHT / 2;
      const pressed = inputState.lanes[i];
      const color = LANE_COLORS[i];
      const flash = animState.hitFlash[i];

      // Target circle
      const r = 28;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = pressed
        ? color
        : LANE_COLORS_MID[i];
      ctx.lineWidth = pressed ? 3 : 2;

      if (pressed || flash > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 20 + flash * 15;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner fill on press
      if (pressed) {
        ctx.fillStyle = `${color}30`;
        ctx.fill();
      }

      // Flash overlay
      if (flash > 0) {
        ctx.fillStyle = `${color}${Math.round(flash * 0.5 * 255).toString(16).padStart(2, '0')}`;
        ctx.fill();
      }

      // Key label
      ctx.fillStyle = pressed ? color : 'rgba(255,255,255,0.5)';
      ctx.font = `bold 18px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LANE_KEY_LABELS[i], cx, cy);
    }
  }

  drawNotes(notes: Note[], session: GameSession, now: number): void {
    const ctx = this.ctx;
    const msPB = msPerBeat(session.song.bpm);
    const gameTime = now - session.startTime;

    for (const note of notes) {
      if (note.hitResult !== null || note.autoMissed) continue;

      const noteMsFromStart = note.beatTime * msPB;
      const msUntilHit = noteMsFromStart - gameTime;

      // Only render notes in visible range
      const noteY = HIT_ZONE_Y - (msUntilHit / APPROACH_TIME_MS) * HIT_ZONE_Y;
      if (noteY < -NOTE_HEIGHT * 2 || noteY > CANVAS_HEIGHT + NOTE_HEIGHT) continue;

      const x = laneX(note.lane);
      const color = LANE_COLORS[note.lane];
      const inWindow = Math.abs(msUntilHit) <= TIMING_PERFECT_MS * 3;

      // Glow when approaching hit zone
      const glowIntensity = inWindow ? 1 : Math.max(0, 1 - Math.abs(noteY - HIT_ZONE_Y) / 200);

      ctx.save();
      if (glowIntensity > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8 + glowIntensity * 16;
      }

      // Note body
      roundRect(ctx, x + 4, noteY, LANE_WIDTH - 8, NOTE_HEIGHT, NOTE_RADIUS);
      const noteGrad = ctx.createLinearGradient(x, noteY, x, noteY + NOTE_HEIGHT);
      noteGrad.addColorStop(0, color + 'ff');
      noteGrad.addColorStop(1, color + '99');
      ctx.fillStyle = noteGrad;
      ctx.fill();

      // Highlight stripe
      roundRect(ctx, x + 4, noteY, LANE_WIDTH - 8, 8, NOTE_RADIUS);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fill();

      ctx.restore();
    }
  }

  drawHUD(session: GameSession, animState: AnimationState): void {
    const ctx = this.ctx;

    // Score (top-left)
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.fillText(session.score.toString().padStart(7, '0'), 30, 24);
    ctx.shadowBlur = 0;

    ctx.font = '16px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('SCORE', 30, 66);

    // Combo (center)
    if (session.combo >= 2) {
      const scale = animState.comboScale;
      const cx = CANVAS_WIDTH / 2;
      ctx.save();
      ctx.translate(cx, 80);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const comboColor = session.combo >= 50 ? '#ffd700' : session.combo >= 25 ? '#ff00c8' : session.combo >= 10 ? '#00e5ff' : '#ffffff';
      ctx.font = `bold 48px monospace`;
      ctx.fillStyle = comboColor;
      ctx.shadowColor = comboColor;
      ctx.shadowBlur = 20;
      ctx.fillText(`${session.combo}x`, 0, 0);
      ctx.shadowBlur = 0;

      ctx.font = '14px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText('COMBO', 0, 34);
      ctx.restore();
    }

    // Multiplier (top-right)
    const mults = [1, 2, 4, 8];
    const thresholds = [0, 10, 25, 50];
    let curMult = 1;
    for (let i = thresholds.length - 1; i >= 0; i--) {
      if (session.combo >= thresholds[i]) { curMult = mults[i]; break; }
    }
    if (curMult > 1) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.font = 'bold 28px monospace';
      ctx.fillStyle = '#ffe600';
      ctx.shadowColor = '#ffe600';
      ctx.shadowBlur = 12;
      ctx.fillText(`×${curMult}`, CANVAS_WIDTH - 30, 24);
      ctx.shadowBlur = 0;
    }

    // Health bar
    this.drawHealthBar(session);

    // Recent hit events
    this.drawHitFeedback(animState.recentHits);

    // Screen flash
    if (animState.screenFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${animState.screenFlash * 0.12})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  private drawHealthBar(session: GameSession): void {
    const ctx = this.ctx;
    const barW = 300;
    const barH = 12;
    const barX = (CANVAS_WIDTH - barW) / 2;
    const barY = CANVAS_HEIGHT - 36;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, barX - 2, barY - 2, barW + 4, barH + 4, 8);
    ctx.fill();

    // Bar fill
    const ratio = session.health / 100;
    const color = ratio > 0.5 ? '#00ff88' : ratio > 0.25 ? '#ffe600' : '#ff2266';
    const grad = ctx.createLinearGradient(barX, barY, barX + barW * ratio, barY);
    grad.addColorStop(0, color + '88');
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    ctx.shadowColor = color;
    ctx.shadowBlur = ratio < 0.3 ? 12 : 4;
    roundRect(ctx, barX, barY, barW * ratio, barH, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('HEALTH', CANVAS_WIDTH / 2, barY - 4);
  }

  drawHitFeedback(recentHits: HitEvent[]): void {
    const ctx = this.ctx;
    const now = performance.now();

    for (const hit of recentHits) {
      const age = now - hit.time;
      if (age > 600) continue;

      const alpha = 1 - age / 600;
      const y = hit.y - age * 0.08;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (hit.result === 'perfect') {
        ctx.font = 'bold 22px monospace';
        ctx.fillStyle = '#ffd700';
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 15;
        ctx.fillText('PERFECT!', hit.x, y);
      } else if (hit.result === 'good') {
        ctx.font = 'bold 18px monospace';
        ctx.fillStyle = '#00e5ff';
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 10;
        ctx.fillText('GOOD', hit.x, y);
      } else {
        ctx.font = 'bold 18px monospace';
        ctx.fillStyle = '#ff2266';
        ctx.shadowColor = '#ff2266';
        ctx.shadowBlur = 10;
        ctx.fillText('MISS', hit.x, y);
      }
      ctx.restore();
    }
  }

  drawMenu(songs: readonly Song[], menuState: MenuState): void {
    const ctx = this.ctx;
    this.clear();
    this.drawBackground(0);

    // Title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const titleGrad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
    titleGrad.addColorStop(0, '#00e5ff');
    titleGrad.addColorStop(0.5, '#ff00c8');
    titleGrad.addColorStop(1, '#ffe600');
    ctx.fillStyle = titleGrad;
    ctx.font = 'bold 72px monospace';
    ctx.shadowColor = '#ff00c8';
    ctx.shadowBlur = 30;
    ctx.fillText('KEYBOARD HERO', CANVAS_WIDTH / 2, 40);
    ctx.shadowBlur = 0;

    ctx.font = '20px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('Use D F J K keys to hit notes in time', CANVAS_WIDTH / 2, 130);

    // Song list
    const songListY = 200;
    const songItemH = 90;

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('SELECT SONG   ↑↓', CANVAS_WIDTH / 2, songListY - 30);

    for (let i = 0; i < songs.length; i++) {
      const song = songs[i];
      const y = songListY + i * songItemH;
      const selected = menuState.selectedSongIndex === i;

      // Card background
      ctx.save();
      roundRect(ctx, CANVAS_WIDTH / 2 - 300, y, 600, 75, 12);
      if (selected) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeStyle = '#ff00c8';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff00c8';
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Song title
      ctx.textAlign = 'left';
      ctx.font = selected ? 'bold 28px monospace' : '26px monospace';
      ctx.fillStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.6)';
      if (selected) { ctx.shadowColor = '#ff00c8'; ctx.shadowBlur = 8; }
      ctx.fillText(song.title, CANVAS_WIDTH / 2 - 270, y + 22);
      ctx.shadowBlur = 0;

      ctx.font = '16px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText(song.artist, CANVAS_WIDTH / 2 - 270, y + 50);

      ctx.textAlign = 'right';
      ctx.font = '16px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText(`${song.bpm} BPM`, CANVAS_WIDTH / 2 + 270, y + 50);
    }

    // Difficulty selector
    const diffY = songListY + songs.length * songItemH + 30;
    const difficulties = ['easy', 'medium', 'hard', 'expert'] as const;

    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('DIFFICULTY   ←→', CANVAS_WIDTH / 2, diffY);

    const diffW = 130;
    const diffTotalW = difficulties.length * diffW + (difficulties.length - 1) * 10;
    const diffStartX = CANVAS_WIDTH / 2 - diffTotalW / 2;

    for (let i = 0; i < difficulties.length; i++) {
      const d = difficulties[i];
      const x = diffStartX + i * (diffW + 10);
      const selected = menuState.selectedDifficulty === d;
      const color = DIFFICULTY_COLORS[d] ?? '#ffffff';

      ctx.save();
      roundRect(ctx, x, diffY + 20, diffW, 44, 10);
      if (selected) {
        ctx.fillStyle = `${color}22`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = selected ? 'bold 17px monospace' : '16px monospace';
      ctx.fillStyle = selected ? color : 'rgba(255,255,255,0.4)';
      if (selected) { ctx.shadowColor = color; ctx.shadowBlur = 8; }
      ctx.fillText(d.toUpperCase(), x + diffW / 2, diffY + 42);
      ctx.shadowBlur = 0;
    }

    // Start prompt
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const pulse = 0.7 + Math.sin(Date.now() * 0.004) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#ffe600';
    ctx.shadowColor = '#ffe600';
    ctx.shadowBlur = 12;
    ctx.fillText('Press ENTER to Start', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 40);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Controls hint
    ctx.font = '14px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillText('↑↓ Song  ←→ Difficulty  ENTER Start  ESC Quit', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 16);
  }

  drawCountdown(beatFraction: number, countNum: number): void {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const scale = 1 + (1 - beatFraction) * 0.8;
    const alpha = beatFraction;
    const label = countNum <= 0 ? 'GO!' : `${countNum}`;
    const color = countNum <= 0 ? '#ffe600' : '#ffffff';

    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 120px monospace';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 40;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  drawPause(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 72px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 20;
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
    ctx.shadowBlur = 0;

    ctx.font = '22px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('Press ESC to Resume  •  BACKSPACE to Quit', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
  }

  drawResults(session: GameSession): void {
    const ctx = this.ctx;
    this.clear();
    this.drawBackground(0);

    const grade = calculateGrade(session.perfects, session.goods, session.misses, session.notes.length);
    const accuracy = getAccuracy(session.perfects, session.goods, session.misses);
    const gradeColor = GRADE_COLORS[grade] ?? '#ffffff';
    const cx = CANVAS_WIDTH / 2;

    // Title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 42px monospace';
    ctx.fillStyle = session.isFailed ? '#ff2266' : '#ffffff';
    ctx.fillText(session.isFailed ? 'SONG FAILED' : 'RESULTS', cx, 30);

    // Song info
    ctx.font = '22px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(
      `${session.song.title} — ${session.difficulty.toUpperCase()}`,
      cx,
      88,
    );

    // Grade (giant letter)
    ctx.font = 'bold 160px monospace';
    ctx.fillStyle = gradeColor;
    ctx.shadowColor = gradeColor;
    ctx.shadowBlur = 50;
    ctx.textBaseline = 'top';
    ctx.fillText(grade, cx, 110);
    ctx.shadowBlur = 0;

    // Stats panel
    const panelX = cx - 320;
    const panelY = 310;
    const panelW = 640;
    const panelH = 200;

    ctx.save();
    roundRect(ctx, panelX, panelY, panelW, panelH, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const stats = [
      { label: 'SCORE', value: session.score.toLocaleString() },
      { label: 'MAX COMBO', value: `${session.maxCombo}×` },
      { label: 'ACCURACY', value: `${accuracy.toFixed(1)}%` },
      { label: 'PERFECT', value: session.perfects.toString(), color: '#ffd700' },
      { label: 'GOOD', value: session.goods.toString(), color: '#00e5ff' },
      { label: 'MISS', value: session.misses.toString(), color: '#ff2266' },
    ];

    const colW = panelW / 3;
    const rowH = panelH / 2;
    stats.forEach((s, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = panelX + col * colW + colW / 2;
      const y = panelY + row * rowH + rowH / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 28px monospace';
      ctx.fillStyle = s.color ?? '#ffffff';
      ctx.fillText(s.value, x, y - 10);
      ctx.font = '13px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText(s.label, x, y + 18);
    });

    // Action hints
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const pulse = 0.7 + Math.sin(Date.now() * 0.004) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#ffe600';
    ctx.shadowColor = '#ffe600';
    ctx.shadowBlur = 12;
    ctx.fillText('Press ENTER to Play Again  •  BACKSPACE for Menu', cx, CANVAS_HEIGHT - 30);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  drawParticles(ps: ParticleSystem): void {
    ps.render(this.ctx);
  }

  frame(callback: (ctx: CanvasRenderingContext2D) => void): void {
    this.clear();
    callback(this.ctx);
  }
}
