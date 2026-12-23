/**
 * What a description link reserves in the graph: the label table (`SvekEdge.java:281-326, 504-507`), a note's box
 * merged with it, and the spacing the labels ask for (`DotStringFactory.java:99-126, 238-256`).
 */
import { describe, it, expect } from 'vitest';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import type { StringMeasurer } from '../../../src/core/measurer.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { graphOf } from '../../helpers/description-layout.js';
import { descriptionAst } from './parse-description-ast.js';

/** 7px per character and 13px per line, so every expectation is arithmetic on the cited formula. */
const CHAR_WIDTH = 7;
const LINE_HEIGHT = 13;
const measurerOf = (height: number): StringMeasurer => ({
  measure: (s: string) => ({ width: s.length * CHAR_WIDTH, height }),
  getDescent: () => 3,
});

function graph(lines: readonly string[], height = LINE_HEIGHT): DotInputGraph {
  const source = { lines: ['component a', 'component b', ...lines], type: 'description' as const };
  return graphOf(descriptionAst(parseDescription(source)), defaultTheme, measurerOf(height))!;
}

/** The label table of the one link `lines` write. */
function labelTable(...lines: string[]): (number | undefined)[] {
  const { attributes } = graph(lines).edges[0]!;
  return [attributes?.labelWidth, attributes?.labelHeight];
}

describe('graph spacing — kermor ranksep variant', () => {
  const KERMOR = '!pragma kermor on';

  it('floors ranksep at 60 (non-kermor) with no links', () => {
    expect(graph([])).toMatchObject({ nodeSep: 35, rankSep: 60 });
  });

  it('floors ranksep at 40 under kermor with no links — DotStringFactory.getMinRankSep():247-249', () => {
    expect(graph([KERMOR])).toMatchObject({ nodeSep: 35, rankSep: 40 });
  });

  it('divides vertical dzeta by 100 (not 10) under kermor — DotStringFactory.getVerticalDzeta():111-114', () => {
    const link = 'a -- b : x';
    const plain = graph([link], 5000).rankSep!;
    expect(plain).toBeGreaterThan(500);
    expect(plain).toBeCloseTo(graph([KERMOR, link], 5000).rankSep! * 10, 5);
  });
});

describe('magic-arrow main label (M4 cause D)', () => {
  it('reserves ONLY the arrow font size for a bare ">" label -- no marginLabel', () => {
    // `Display.isNull` arm (`SvekEdge.java:281-285`): the arrow block is the whole reservation.
    expect(labelTable('a - b : >')).toEqual([13, 13]);
  });

  it('reserves the arrow font size plus the margined stripped text for "read >"', () => {
    // `addVisibilityModifier` runs on "read" BEFORE the arrow is merged on (`SvekEdge.java:302,304`):
    // 4*7 = 28, + 2*marginLabel(1) = 30, + 13 for the arrow = 43; height max(13, 13 + 2).
    expect(labelTable('a - b : read >')).toEqual([43, 15]);
  });

  it('a label with no arrow token keeps the plain measurement', () => {
    expect(labelTable('a - b : demo')).toEqual([30, 15]);
  });
});

/**
 * M2/T3: `note on link` reserves the MERGED box (`SvekEdge.java:307-326`). The note is an `EntityImageNoteLink`
 * (`ComponentRoseNote`), so it is `pure + 31` wide and `pure + 20` tall (`EntityImageNoteLink.ts`).
 */
describe('note on link (merged label box)', () => {
  it('reserves the note box alone when the link has no label', () => {
    // pure 'hi' = 14 x 13, so 45 x 33; `mergeTB` with the empty label is the note itself.
    expect(labelTable('a -- b', 'note bottom on link : hi')).toEqual([45, 33]);
  });

  it('stacks label above note for the BOTTOM position — mergeTB', () => {
    // label 'x' = 9 x 15: width max(9, 45), height 15 + 33.
    expect(labelTable('a -- b : x', 'note bottom on link : hi')).toEqual([45, 48]);
  });

  it('places the note beside the label for the LEFT position — mergeLR', () => {
    expect(labelTable('a -- b : x', 'note left on link : hi')).toEqual([54, 33]);
  });

  it('leaves the label text itself untouched — only the box grows', () => {
    expect(graph(['a -- b : x', 'note bottom on link : hi']).edges[0]!.attributes!.label).toBe('x');
  });
});
