import type { LaneIndex } from '../types/index.js';
import { LANE_PITCHES } from './constants.js';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  init(): void {
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.6;
    this.masterGain.connect(this.ctx.destination);
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private get context(): AudioContext {
    if (!this.ctx) throw new Error('AudioEngine not initialized');
    return this.ctx;
  }

  private get gain(): GainNode {
    if (!this.masterGain) throw new Error('AudioEngine not initialized');
    return this.masterGain;
  }

  playHit(lane: LaneIndex, isPerfect: boolean): void {
    if (!this.ctx) return;
    const now = this.context.currentTime;
    const freq = LANE_PITCHES[lane];
    const duration = isPerfect ? 0.18 : 0.12;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + duration);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.gain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playMiss(): void {
    if (!this.ctx) return;
    const now = this.context.currentTime;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.gain);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  playBeat(isDownbeat: boolean): void {
    if (!this.ctx) return;
    const now = this.context.currentTime;
    const freq = isDownbeat ? 120 : 80;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.gain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playCountdown(num: number): void {
    if (!this.ctx) return;
    const now = this.context.currentTime;
    const freq = num === 0 ? 880 : 440;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.gain);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}
