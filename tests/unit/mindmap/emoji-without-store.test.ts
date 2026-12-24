/**
 * csp T5 (#350): with no emoji store an engine on core's `SkinParam` draws the platform glyph (`DIVERGENCES.md`, "Emoji
 * shorthand"). The copies of these six engines passed no colour, and `UText` with no colour draws nothing.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** `<:smile:>` as the SVG writes it, raw or as a character reference. */
const SMILE = /\u{1F604}|&#128516;/gu;

function smilesIn(lines: readonly string[]): number {
  const svg = renderSync(`${lines.join('\n')}\n`, { measurer: new DeterministicMeasurer() });
  return [...svg.matchAll(SMILE)].length;
}

describe('an emoji with no emoji store', () => {
  it.each([
    ['mindmap', ['@startmindmap', '* <:smile:>', '@endmindmap'], 1],
    ['wbs', ['@startwbs', '* <:smile:>', '@endwbs'], 1],
    ['timing', ['@startuml', 'robust "<:smile:>" as W', '@0', 'W is Idle', '@enduml'], 1],
    // A board draws every card's text twice, whatever it is.
    ['board', ['@startboard', 'A <:smile:>', '@endboard'], 2],
    ['legacy activity', ['@startuml', '(*) --> [<:smile:> go] "step"', '"step" --> (*)', '@enduml'], 1],
    ['packetdiag', ['@startpacketdiag', 'packetdiag {', '  0-15: <:smile:> a', '}', '@endpacketdiag'], 1],
  ])('%s draws the platform glyph', (_type, lines, count) => {
    expect(smilesIn(lines)).toBe(count);
  });

  it('a table cell, whose atoms its own parser draws, does too', () => {
    expect(smilesIn(['@startmindmap', '*:|= a |= b |', '| <:smile:> | c |;', '@endmindmap'])).toBe(1);
  });
});
