import type {
  GameSession,
  GamePhase,
  MenuState,
  AnimationState,
  InputState,
  Note,
  LaneIndex,
  Difficulty,
  Song,
} from '../types/index.js';
import { SONGS } from './songs.js';
import { InputManager } from './input.js';
import { AudioEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { Renderer } from './renderer.js';
import { applyHit, calculateGrade, msPerBeat } from './scoring.js';
import { addEntry, getTopScores } from '../leaderboard.js';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  LANE_COLORS,
  HIT_ZONE_Y,
  NOTE_HEIGHT,
  TIMING_PERFECT_MS,
  TIMING_GOOD_MS,
  HEALTH_START,
  COUNTDOWN_BEATS,
  SONG_END_DELAY_MS,
  LANES_START_X,
  LANE_WIDTH,
  LANE_GAP,
} from './constants.js';

function laneCenterX(lane: number): number {
  return LANES_START_X + lane * (LANE_WIDTH + LANE_GAP) + LANE_WIDTH / 2;
}

function makeAnimState(): AnimationState {
  return {
    laneGlow: [0, 0, 0, 0],
    hitFlash: [0, 0, 0, 0],
    comboScale: 1,
    screenFlash: 0,
    beatPulse: 0,
    recentHits: [],
  };
}

function buildNotes(song: Song, difficulty: Difficulty): Note[] {
  const chart = song.charts[difficulty];
  return chart.map((raw, idx) => ({
    id: idx,
    lane: raw.lane,
    beatTime: raw.beat,
    duration: raw.duration ?? 0,
    hitResult: null,
    hitTime: null,
    autoMissed: false,
  }));
}

export class Engine {
  private canvas: HTMLCanvasElement;
  private renderer: Renderer;
  private input: InputManager;
  private audio: AudioEngine;
  private particles: ParticleSystem;

  private phase: GamePhase = 'menu';
  private menuState: MenuState;
  private session: GameSession | null = null;
  private animState: AnimationState = makeAnimState();

  private lastTimestamp = 0;
  private lastBeat = -1;
  private songEndTimer = 0;
  private currentInput: InputState = {
    lanes: [false, false, false, false],
    justPressed: [false, false, false, false],
    justReleased: [false, false, false, false],
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D context');
    this.renderer = new Renderer(ctx);
    this.input = new InputManager();
    this.audio = new AudioEngine();
    this.particles = new ParticleSystem();
    this.menuState = {
      selectedSongIndex: 0,
      selectedDifficulty: 'medium',
      cursorOn: 'song',
    };
    this.setupResize();
  }

  private setupResize(): void {
    const resize = (): void => {
      const aspect = CANVAS_WIDTH / CANVAS_HEIGHT;
      const wAspect = window.innerWidth / window.innerHeight;
      let w: number, h: number;
      if (wAspect > aspect) {
        h = window.innerHeight;
        w = h * aspect;
      } else {
        w = window.innerWidth;
        h = w / aspect;
      }
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.canvas.style.marginLeft = `${(window.innerWidth - w) / 2}px`;
      this.canvas.style.marginTop = `${(window.innerHeight - h) / 2}px`;
      this.canvas.width = CANVAS_WIDTH;
      this.canvas.height = CANVAS_HEIGHT;
    };
    window.addEventListener('resize', resize);
    resize();
  }

  start(): void {
    this.audio.init();
    requestAnimationFrame(this.loop.bind(this));
    window.addEventListener('keydown', this.onGlobalKey.bind(this));
  }

  private onGlobalKey(e: KeyboardEvent): void {
    this.audio.resume();

    if (this.phase === 'menu') {
      this.handleMenuKey(e.key);
    } else if (this.phase === 'playing' || this.phase === 'countdown') {
      if (e.key === 'Escape') this.togglePause();
    } else if (this.phase === 'paused') {
      if (e.key === 'Escape') this.togglePause();
      if (e.key === 'Backspace') this.returnToMenu();
    } else if (this.phase === 'results' || this.phase === 'failed') {
      if (e.key === 'Enter') this.replayCurrentSong();
      if (e.key === 'Backspace') this.returnToMenu();
    }
  }

  private handleMenuKey(key: string): void {
    const songs = SONGS;
    const diffs: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
    const curDiffIdx = diffs.indexOf(this.menuState.selectedDifficulty);

    switch (key) {
      case 'ArrowUp':
        this.menuState.selectedSongIndex =
          (this.menuState.selectedSongIndex - 1 + songs.length) % songs.length;
        break;
      case 'ArrowDown':
        this.menuState.selectedSongIndex =
          (this.menuState.selectedSongIndex + 1) % songs.length;
        break;
      case 'ArrowLeft':
        this.menuState.selectedDifficulty =
          diffs[Math.max(0, curDiffIdx - 1)];
        break;
      case 'ArrowRight':
        this.menuState.selectedDifficulty =
          diffs[Math.min(diffs.length - 1, curDiffIdx + 1)];
        break;
      case 'Enter':
        this.startSong(
          songs[this.menuState.selectedSongIndex],
          this.menuState.selectedDifficulty,
        );
        break;
    }
  }

  private startSong(song: Song, difficulty: Difficulty): void {
    const msPB = msPerBeat(song.bpm);
    const countdownMs = COUNTDOWN_BEATS * msPB;
    const startTime = performance.now() + countdownMs;

    this.session = {
      song,
      difficulty,
      notes: buildNotes(song, difficulty),
      score: 0,
      combo: 0,
      maxCombo: 0,
      health: HEALTH_START,
      perfects: 0,
      goods: 0,
      misses: 0,
      startTime,
      isActive: true,
      isFailed: false,
      isFinished: false,
    };

    this.animState = makeAnimState();
    this.lastBeat = -1;
    this.songEndTimer = 0;
    this.particles.clear();
    this.phase = 'countdown';
  }

  private togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
    }
  }

  private returnToMenu(): void {
    this.phase = 'menu';
    this.session = null;
    this.particles.clear();
  }

  private replayCurrentSong(): void {
    if (!this.session) return;
    this.startSong(this.session.song, this.session.difficulty);
  }

  private loop(timestamp: number): void {
    const dt = Math.min(timestamp - this.lastTimestamp, 50);
    this.lastTimestamp = timestamp;

    this.update(dt, timestamp);
    this.render(timestamp);

    requestAnimationFrame(this.loop.bind(this));
  }

  private update(dt: number, now: number): void {
    this.currentInput = this.input.flush();
    const input = this.currentInput;
    this.particles.update(dt);

    // Decay animation state
    for (let i = 0; i < 4; i++) {
      this.animState.laneGlow[i] = Math.max(0, this.animState.laneGlow[i] - dt * 0.005);
      this.animState.hitFlash[i] = Math.max(0, this.animState.hitFlash[i] - dt * 0.004);
    }
    this.animState.comboScale = 1 + Math.max(0, this.animState.comboScale - 1 - dt * 0.006);
    this.animState.screenFlash = Math.max(0, this.animState.screenFlash - dt * 0.004);
    this.animState.beatPulse = Math.max(0, this.animState.beatPulse - dt * 0.003);

    // Clean up old hit events
    const cutoff = now - 700;
    this.animState.recentHits = this.animState.recentHits.filter((h) => h.time > cutoff);

    // Lane glow on key hold
    for (let i = 0; i < 4; i++) {
      if (input.lanes[i]) {
        this.animState.laneGlow[i] = Math.min(1, this.animState.laneGlow[i] + dt * 0.01);
      }
    }

    if (this.phase === 'countdown') {
      this.updateCountdown(now, input);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt, now, input);
    }
  }

  private updateCountdown(now: number, input: InputState): void {
    const session = this.session;
    if (!session) return;

    const msPB = msPerBeat(session.song.bpm);
    const timeUntilStart = session.startTime - now;

    // Beat tick for countdown
    const beatsUntilStart = timeUntilStart / msPB;
    const currentCountBeat = Math.ceil(beatsUntilStart);

    if (currentCountBeat !== this.lastBeat && currentCountBeat >= 0 && currentCountBeat <= COUNTDOWN_BEATS) {
      this.lastBeat = currentCountBeat;
      const num = currentCountBeat === 0 ? 0 : currentCountBeat;
      this.audio.playCountdown(num);
    }

    if (timeUntilStart <= 0) {
      this.phase = 'playing';
    }

    // Still handle lane key press during countdown for anim
    for (let i = 0; i < 4; i++) {
      if (input.justPressed[i]) {
        this.animState.hitFlash[i] = 0.5;
      }
    }
  }

  private updatePlaying(
    _dt: number,
    now: number,
    input: InputState,
  ): void {
    const session = this.session;
    if (!session || !session.isActive) return;

    const msPB = msPerBeat(session.song.bpm);
    const gameTime = now - session.startTime;
    const currentBeat = gameTime / msPB;

    // Background beat pulse
    const beatFraction = currentBeat % 1;
    if (beatFraction < 0.1) {
      this.animState.beatPulse = 1;
    }

    // Metronome audio
    const beatInt = Math.floor(currentBeat);
    if (beatInt !== this.lastBeat && beatInt >= 0) {
      this.lastBeat = beatInt;
      this.audio.playBeat(beatInt % 4 === 0);
    }

    // Handle key presses → hit detection
    for (let i = 0; i < 4; i++) {
      if (input.justPressed[i]) {
        this.animState.hitFlash[i] = 1;
        this.processHit(i as LaneIndex, now, session, msPB);
      }
    }

    // Auto-miss notes that passed the window
    this.checkAutoMisses(now, session, msPB);

    // Check song completion
    if (!session.isFinished && !session.isFailed) {
      const allDone = session.notes.every((n) => n.hitResult !== null || n.autoMissed);
      const lastBeatMs = session.song.totalBeats * msPB;
      if (allDone && gameTime > lastBeatMs) {
        session.isFinished = true;
      }
    }

    if (session.isFailed) {
      this.phase = 'failed';
      this.saveResult(session);
      return;
    }

    if (session.isFinished) {
      if (this.songEndTimer === 0) {
        this.songEndTimer = now;
        this.saveResult(session);
      }
      if (now - this.songEndTimer > SONG_END_DELAY_MS) {
        this.phase = 'results';
      }
    }
  }

  private processHit(lane: LaneIndex, now: number, session: GameSession, msPB: number): void {
    const gameTime = now - session.startTime;

    let bestNote: Note | null = null;
    let bestDiff = Infinity;

    for (const note of session.notes) {
      if (note.lane !== lane) continue;
      if (note.hitResult !== null || note.autoMissed) continue;

      const noteMsFromStart = note.beatTime * msPB;
      const diff = Math.abs(gameTime - noteMsFromStart);

      if (diff <= TIMING_GOOD_MS && diff < bestDiff) {
        bestDiff = diff;
        bestNote = note;
      }
    }

    if (!bestNote) return;

    const result = bestDiff <= TIMING_PERFECT_MS ? 'perfect' : 'good';
    bestNote.hitResult = result;
    bestNote.hitTime = now;

    const prevCombo = session.combo;
    applyHit(session, result);

    // Animate
    this.animState.hitFlash[lane] = 1;
    if (session.combo > prevCombo && session.combo > 1) {
      this.animState.comboScale = 1.4;
    }
    if (result === 'perfect') {
      this.animState.screenFlash = Math.min(1, this.animState.screenFlash + 0.3);
    }

    // Particles
    const cx = laneCenterX(lane);
    const cy = HIT_ZONE_Y + NOTE_HEIGHT / 2;
    const color = LANE_COLORS[lane];
    const count = result === 'perfect' ? 28 : 14;
    this.particles.burst(cx, cy, color, count, result === 'perfect' ? 5 : 3);

    // Milestone flash
    if ([10, 25, 50, 100].includes(session.combo)) {
      this.animState.screenFlash = 0.8;
      this.particles.burst(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, color, 60, 8);
    }

    this.audio.playHit(lane, result === 'perfect');

    this.animState.recentHits.push({
      lane,
      result,
      time: now,
      noteId: bestNote.id,
      x: cx,
      y: HIT_ZONE_Y - 20,
    });
  }

  private checkAutoMisses(now: number, session: GameSession, msPB: number): void {
    const gameTime = now - session.startTime;

    for (const note of session.notes) {
      if (note.hitResult !== null || note.autoMissed) continue;

      const noteMsFromStart = note.beatTime * msPB;
      const overdue = gameTime - noteMsFromStart;

      if (overdue > TIMING_GOOD_MS + 20) {
        note.autoMissed = true;
        applyHit(session, 'miss');
        this.audio.playMiss();

        const cx = laneCenterX(note.lane);
        this.animState.recentHits.push({
          lane: note.lane,
          result: 'miss',
          time: now,
          noteId: note.id,
          x: cx,
          y: HIT_ZONE_Y - 20,
        });
      }
    }
  }

  private saveResult(session: GameSession): void {
    const grade = calculateGrade(
      session.perfects,
      session.goods,
      session.misses,
      session.notes.length,
    );
    addEntry(
      'Player',
      session.score,
      grade,
      session.maxCombo,
      session.perfects,
      session.goods,
      session.misses,
      session.song.id,
      session.difficulty,
    );
  }

  private render(now: number): void {
    if (this.phase === 'menu') {
      this.renderer.drawMenu(SONGS, this.menuState);
      return;
    }

    if (this.phase === 'results' || this.phase === 'failed') {
      if (this.session) {
        this.renderer.drawResults(this.session);
        this.renderer.drawParticles(this.particles);
      }
      return;
    }

    const session = this.session;
    if (!session) return;

    const input = this.currentInput;

    // Background
    this.renderer.drawBackground(this.animState.beatPulse);

    // Game elements
    this.renderer.drawLanes(input, this.animState);
    this.renderer.drawNotes(session.notes, session, now);
    this.renderer.drawHitZone(input, this.animState);
    this.renderer.drawParticles(this.particles);
    this.renderer.drawHUD(session, this.animState);

    // Countdown overlay
    if (this.phase === 'countdown') {
      const msPB = msPerBeat(session.song.bpm);
      const timeUntilStart = session.startTime - now;
      const beatsRemaining = timeUntilStart / msPB;
      const countNum = Math.ceil(beatsRemaining);
      const beatFraction = 1 - (beatsRemaining % 1);
      this.renderer.drawCountdown(beatFraction, countNum);
    }

    if (this.phase === 'paused') {
      this.renderer.drawPause();
    }
  }

  getLeaderboard(songId: string, difficulty: Difficulty): ReturnType<typeof getTopScores> {
    return getTopScores(songId, difficulty);
  }
}
