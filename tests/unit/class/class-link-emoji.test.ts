/**
 * `<:name:>` on a class link with no emoji store, the default: the platform glyph is drawn, in black unless the atom is
 * tinted. A run with no colour draws nothing, which left a gap on the label, the quantifier and the note.
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const GLYPH = '\u{1F604}';

/** The fill and the size of each glyph drawn for `lines`. */
function glyphsOf(...lines: string[]): (readonly [fill: string, size: string])[] {
  const svg = renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  return [...svg.matchAll(/<text [^>]*fill="([^"]*)" font-size="([^"]*)"[^>]*>([^<]*)</g)]
    .filter(([, , , text]) => text === GLYPH)
    .map(([, fill, size]) => [fill!, size!]);
}

describe('an emoji on a class link, without a store', () => {
  // 13 (the arrow font size) times 1.5, the glyph's own factor.
  it.each([
    ['label', ['A --> B : <:smile:>'], [['#000', '19.5']]],
    ['quantifier', ['A "<:smile:>" --> B'], [['#000', '19.5']]],
    ['note on link', ['A --> B', 'note on link : <:smile:>'], [['#000', '19.5']]],
    ['tinted note on link', ['A --> B', 'note on link : <#red:smile:>'], [['#F00', '19.5']]],
    ['object link label', ['object O', 'A --> O : <:smile:>'], [['#000', '19.5']]],
  ])('%s', (_title, lines, expected) => {
    expect(glyphsOf('class A', ...lines)).toEqual(expected);
  });
});
