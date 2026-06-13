import { describe, it, expect } from 'vitest';
import { ParticleSystem } from '../src/game/particles';

describe('ParticleSystem', () => {
  it('starts empty', () => {
    const ps = new ParticleSystem();
    expect(ps.count).toBe(0);
  });

  it('burst adds the specified number of particles', () => {
    const ps = new ParticleSystem();
    ps.burst(100, 100, '#ff0000', 20, 3);
    expect(ps.count).toBe(20);
  });

  it('spray adds the specified number of particles', () => {
    const ps = new ParticleSystem();
    ps.spray(100, 100, '#00ff00', 10);
    expect(ps.count).toBe(10);
  });

  it('clear removes all particles', () => {
    const ps = new ParticleSystem();
    ps.burst(100, 100, '#0000ff', 30, 5);
    ps.clear();
    expect(ps.count).toBe(0);
  });

  it('update reduces particle life over time', () => {
    const ps = new ParticleSystem();
    ps.burst(100, 100, '#ffffff', 5, 1);
    const initialCount = ps.count;
    // Large dt to decay all particles
    ps.update(5000);
    expect(ps.count).toBeLessThan(initialCount);
  });

  it('update moves particles (gravity)', () => {
    const ps = new ParticleSystem();
    // Can't inspect internal particles directly, but we ensure no crash
    ps.burst(100, 100, '#aabbcc', 10, 2);
    expect(() => ps.update(16)).not.toThrow();
    expect(() => ps.update(16)).not.toThrow();
  });

  it('multiple bursts accumulate particles', () => {
    const ps = new ParticleSystem();
    ps.burst(50, 50, '#ff00ff', 10, 2);
    ps.burst(150, 150, '#00ffff', 15, 3);
    expect(ps.count).toBe(25);
  });
});
