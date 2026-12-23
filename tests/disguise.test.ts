import { describe, it, expect } from 'vitest';
import {
  DISGUISE_STYLES,
  normalizeAnswer,
  normalizeForComparison,
  pickClueIcon,
  disguiseSinglePreview,
  disguiseRoundOptions
} from '../worker/disguise';
import type { ClueIconId } from '../worker/types';

describe('funky disguise engine', () => {
  it('exposes all 5 Saul Bass disguise personas', () => {
    expect(DISGUISE_STYLES).toEqual([
      'spy-rumor',
      'tabloid-leak',
      'deadpan-dossier',
      'noir-whisper',
      'chaos-stamp'
    ]);
  });

  it('normalizes casing, outer quotes, whitespace, trailing punctuation, and preserves player names and I', () => {
    expect(normalizeAnswer('  "Eats cereal with orange juice!!!"  ')).toBe(
      'eats cereal with orange juice'
    );
    expect(normalizeAnswer('   Brushes   teeth in the shower. ')).toBe(
      'brushes teeth in the shower'
    );
    expect(normalizeAnswer('I never read the manual.', ['Maya'])).toBe(
      'I never read the manual'
    );
    expect(normalizeAnswer('Maya secretly hoards hotel soaps!', ['Maya', 'Sam'])).toBe(
      'Maya secretly hoards hotel soaps'
    );
    expect(normalizeAnswer('A'.repeat(120)).length).toBeLessThanOrEqual(90);
  });

  it('normalizes answers consistently for duplicate detection', () => {
    expect(normalizeForComparison('  Eats Pizza Crust First!! ')).toBe(
      normalizeForComparison('"eats pizza crust first."')
    );
    expect(normalizeForComparison('The Eiffel Tower')).toBe('the eiffel tower');
  });

  it('disguises messy ALL-CAPS user input and clean built-in text into matching style cadence with unique icons', () => {
    const items = [
      { id: 'opt-1', rawText: 'It is illegal to own just one guinea pig.' },
      { id: 'opt-2', rawText: '  PARROTS NEED A NEIGHBOR PERMIT!!!  ' },
      { id: 'opt-3', rawText: 'All trampolines must be painted green' },
      { id: 'opt-4', rawText: 'No flushing toilets after 9 PM on Sundays.' }
    ];

    const disguised = disguiseRoundOptions(items, 'spy-rumor', 42, ['Maya']);
    expect(disguised).toHaveLength(4);

    // Every option gets a distinct icon and non-empty funky disguised text
    const icons = new Set(disguised.map((d) => d.iconId));
    expect(icons.size).toBe(4);

    // ALL-CAPS messy input should be normalized (not shouting in all caps)
    const userEntry = disguised.find((d) => d.id === 'opt-2')!;
    expect(userEntry.disguisedText).not.toContain('PARROTS');
    expect(userEntry.disguisedText).not.toContain('!!!');
    expect(userEntry.disguisedText.toLowerCase()).toContain('parrots need a neighbor permit');
  });

  it('assigns distinct icons for up to 10 spotlight options', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({
      id: `p-${i}`,
      rawText: `Strange secret habit number ${i}`
    }));
    const disguised = disguiseRoundOptions(items, 'noir-whisper', 7);
    expect(new Set(disguised.map((d) => d.iconId)).size).toBe(10);
  });

  it('matches live preview phrasing with round option disguise for the same style and slot', () => {
    const preview = disguiseSinglePreview('Eats cereal with orange juice!', 'spy-rumor', 1, ['Maya']);
    const round = disguiseRoundOptions(
      [
        { id: 'a', rawText: 'First dummy item' },
        { id: 'b', rawText: 'Eats cereal with orange juice!' }
      ],
      'spy-rumor',
      0,
      ['Maya']
    );
    expect(preview.disguisedText).toBe(round[1].disguisedText);
  });

  it('matches contextual icons when keywords appear without repeating used icons', () => {
    const used = new Set<ClueIconId>();
    const pizzaIcon = pickClueIcon('Always eats pizza crust first', used, 1);
    expect(pizzaIcon).toBe('pizza');
    used.add(pizzaIcon);
    const secondPizzaIcon = pickClueIcon('Orders pineapple pizza at 3am', used, 2);
    expect(secondPizzaIcon).not.toBe('pizza');
  });
});
