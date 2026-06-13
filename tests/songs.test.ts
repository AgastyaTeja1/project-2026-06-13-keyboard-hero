import { describe, it, expect } from 'vitest';
import { SONGS } from '../src/game/songs';
import type { Difficulty } from '../src/types/index';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

describe('SONGS', () => {
  it('has at least 3 songs', () => {
    expect(SONGS.length).toBeGreaterThanOrEqual(3);
  });

  for (const song of SONGS) {
    describe(`Song: ${song.title}`, () => {
      it('has valid metadata', () => {
        expect(song.id).toBeTruthy();
        expect(song.title).toBeTruthy();
        expect(song.artist).toBeTruthy();
        expect(song.bpm).toBeGreaterThan(0);
        expect(song.totalBeats).toBeGreaterThan(0);
      });

      for (const diff of DIFFICULTIES) {
        it(`chart [${diff}] has notes`, () => {
          expect(song.charts[diff].length).toBeGreaterThan(0);
        });

        it(`chart [${diff}] note beats are within song length`, () => {
          for (const note of song.charts[diff]) {
            expect(note.beat).toBeGreaterThanOrEqual(0);
            expect(note.beat).toBeLessThan(song.totalBeats);
          }
        });

        it(`chart [${diff}] lanes are 0–3`, () => {
          for (const note of song.charts[diff]) {
            expect(note.lane).toBeGreaterThanOrEqual(0);
            expect(note.lane).toBeLessThanOrEqual(3);
          }
        });

        it(`chart [${diff}] is sorted by beat`, () => {
          const notes = song.charts[diff];
          for (let i = 1; i < notes.length; i++) {
            expect(notes[i].beat).toBeGreaterThanOrEqual(notes[i - 1].beat);
          }
        });

        it(`chart [${diff}] has no duplicate note on same beat+lane`, () => {
          const seen = new Set<string>();
          for (const note of song.charts[diff]) {
            const key = `${note.beat}_${note.lane}`;
            expect(seen.has(key)).toBe(false);
            seen.add(key);
          }
        });

        it(`chart [${diff}] harder difficulties have more notes than easier`, () => {
          const easyCount = song.charts['easy'].length;
          const expertCount = song.charts['expert'].length;
          expect(expertCount).toBeGreaterThan(easyCount);
        });
      }
    });
  }
});
