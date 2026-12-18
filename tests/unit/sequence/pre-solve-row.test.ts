/**
 * The participant row as a tile reads it while registering, before `xorigin.compileNow()`
 * (`SequenceDiagramFileMakerTeoz.java:115-116`): every `posD.addAtLeast(0)` (`:90-97`) creates its variable at
 * `currentValue + delta` (`real/RealImpl.java:56-60`), so the heads sit end to end. `NoteTile#getUsedWidth`
 * (`teoz/NoteTile.java:176-188`) reads `ls2.posD - ls1.posB` off that row.
 */
import { describe, expect, it } from 'vitest';
import { overSeveralUsedWidth, preSolvePosB } from '../../../src/diagrams/sequence/sequence-layout-shared.js';

describe('preSolvePosB: the heads laid end to end', () => {
  it.each([
    [[], []],
    [[5], [0]],
    [
      [10, 20, 30],
      [0, 10, 30],
    ],
  ])('%j gives posB %j', (widths, posB) => {
    expect(preSolvePosB(widths)).toEqual(posB);
  });
});

describe('overSeveralUsedWidth: NoteTile#getUsedWidth at OVER_SEVERAL (NoteTile.java:176-188)', () => {
  const widths = [10, 20, 30];
  const row = { widths, posB: preSolvePosB(widths) };

  it('is the heads` span, posD(ls2) - posB(ls1), when the note is narrower (`:183-185`)', () => {
    // posB(0) = 0, posD(2) = 30 + 30 = 60.
    expect(overSeveralUsedWidth(25, row, 0, 2)).toBe(60);
  });

  it('is the preferred width when the note is wider than the span (`:188`)', () => {
    // posD(1) - posB(0) = 30.
    expect(overSeveralUsedWidth(45, row, 0, 1)).toBe(45);
  });

  it('reads ls1/ls2 in written order: `note over C, A` spans posD(A) - posB(C) < 0, so the preferred width', () => {
    // posD(0) - posB(2) = 10 - 30 = -20.
    expect(overSeveralUsedWidth(7, row, 2, 0)).toBe(7);
  });

  it('`note over B, B` spans its own head (`posD - posB` of one participant)', () => {
    expect(overSeveralUsedWidth(5, row, 1, 1)).toBe(20);
  });
});
