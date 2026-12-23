import { describe, it, expect } from 'vitest';
import {
  GK_QUESTIONS,
  SPOTLIGHT_PROMPTS,
  SPOTLIGHT_FALLBACKS,
  ROOM_CODE_ALPHABET
} from '../worker/questions';
import type { ToneTag } from '../worker/types';

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

describe('question banks', () => {
  it('provides an unambiguous 32-char room code alphabet without I, O, 0, 1', () => {
    expect(ROOM_CODE_ALPHABET).toHaveLength(32);
    for (const forbidden of ['I', 'O', '0', '1']) {
      expect(ROOM_CODE_ALPHABET).not.toContain(forbidden);
    }
    expect(new Set(ROOM_CODE_ALPHABET.split('')).size).toBe(32);
  });

  it('contains at least 60 valid, unique General Knowledge trivia questions', () => {
    expect(GK_QUESTIONS.length).toBeGreaterThanOrEqual(60);
    const ids = new Set<string>();
    for (const q of GK_QUESTIONS) {
      expect(q.id.trim().length).toBeGreaterThan(0);
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);

      expect(q.prompt.trim().length).toBeGreaterThan(10);
      expect(q.correctAnswer.trim().length).toBeGreaterThan(1);
      expect(q.decoys).toHaveLength(2);
      expect(q.fallbackDecoy.trim().length).toBeGreaterThan(1);

      const allNorm = [q.correctAnswer, q.decoys[0], q.decoys[1], q.fallbackDecoy].map(norm);
      expect(new Set(allNorm).size).toBe(4);
    }
  });

  it('contains at least 80 Spotlight prompts across all 4 tones with {PLAYER} token', () => {
    expect(SPOTLIGHT_PROMPTS.length).toBeGreaterThanOrEqual(80);
    const ids = new Set<string>();
    const byTone: Record<ToneTag, number> = {
      general: 0,
      funny: 0,
      personal: 0,
      naughty: 0
    };

    for (const p of SPOTLIGHT_PROMPTS) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(p.template).toContain('{PLAYER}');
      expect(p.template.trim().length).toBeGreaterThan(12);
      byTone[p.tone] += 1;
    }

    expect(byTone.general).toBeGreaterThanOrEqual(20);
    expect(byTone.funny).toBeGreaterThanOrEqual(20);
    expect(byTone.personal).toBeGreaterThanOrEqual(20);
    expect(byTone.naughty).toBeGreaterThanOrEqual(20);
    expect(SPOTLIGHT_FALLBACKS.length).toBeGreaterThanOrEqual(6);
  });
});
