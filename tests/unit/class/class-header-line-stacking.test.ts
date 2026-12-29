/**
 * cdd4-T12 — a multi-line classifier NAME stacks each physical line by its
 * OWN height, not a flat `fontSize` per line index.
 *
 * Upstream: the name is one `Display#create8` TextBlock (EntityImageClass
 * Header.java:107-108) -> `Display.java:699` `new SheetBlock1(...)`, whose
 * `initMap` (SheetBlock1.java:129-148) runs `sea.translateMinYto(y); ...
 * y += height;` per stripe -- each line's top is the running sum of every
 * previous stripe's `Sea` height. An emoji line is `39*factor` tall
 * (AtomEmoji), a sub-10pt text line floors at 10 (AtomText.java:179-181).
 */
import { describe, expect, test } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
/** `39 * (14 / 24)` -- AtomEmoji's box height at a 14pt line. */
const EMOJI_LINE_HEIGHT = 22.75;

describe('lecelo-92-loma110 emoji name lines (jar golden)', () => {
  test('wrench / hammer_and_wrench baselines sit one emoji line (22.75) apart', () => {
    const svg = renderSync(
      [
        '@startuml',
        'hide empty members',
        'hide circle',
        'class "<:label:> label\\n<:wrench:> wrench\\n<:hammer_and_wrench:> hammer_and_wrench"',
        '@enduml',
      ].join('\n'),
      { measurer: new DeterministicMeasurer() },
    );
    const yOf = (word: string): number => {
      const m = new RegExp(`<text[^>]*y="([0-9.]+)"[^>]*>${word}</text>`).exec(svg);
      if (m === null) throw new Error(`no <text> for ${word}`);
      return Number(m[1]);
    };
    // jar lecelo-92-loma110 ent0003: label 143.639, wrench 166.389, hammer 189.139.
    expect(yOf('wrench') - yOf('label')).toBeCloseTo(EMOJI_LINE_HEIGHT, 3);
    expect(yOf('hammer_and_wrench') - yOf('wrench')).toBeCloseTo(EMOJI_LINE_HEIGHT, 3);
  });
});
