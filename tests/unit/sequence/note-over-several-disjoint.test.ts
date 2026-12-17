/**
 * tosp T1 (issue #268): a lone note over several participants takes part in the `&` disjoint push.
 * `PlayingSpace#ensureDisjoint` (`teoz/PlayingSpace.java:238-286`) registers `bMin.ensureBiggerThan(aMax)` with, for
 * `OVER_SEVERAL`, `NoteTile#getMinX = min(getX, ls1.posB)` and `#getMaxX = max(getX + used, ls2.posD)`
 * (`NoteTile.java:315-332`), `getX = middle(ls1.posC, ls2.posC) - used / 2` (`:191-209`) and `used = max(preferred,
 * ls2.posD - ls1.posB)` read before the row is solved (`:176-188`).
 *
 * Expected lifelines are the jar's, read off `tests/fixtures/teoz-over-several-push/issue-over-left-of.svg`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import type { NoteEvent } from '../../../src/diagrams/sequence/ast.js';
import { parseSequence } from '../../../src/diagrams/sequence/parser.js';
import {
  scanMessageLabels,
  type DisjointConstraint,
  type RowConstraint,
} from '../../../src/diagrams/sequence/sequence-layout-participant-constraints.js';
import { noteComponentWidth } from '../../../src/diagrams/sequence/sequence-note-width.js';
import { astOrThrow } from '../../helpers/parse-ast.js';
import { headWidthsOf } from '../../helpers/sequence-scan.js';
import { sequenceSource } from '../../helpers/sequence-source.js';

const measurer = new DeterministicMeasurer();
const FIXTURES = new URL('../../fixtures/teoz-over-several-push/', import.meta.url);

/** A head `participant A`'s preferred width, the jar's `width="23.363"` head rect. */
const HEAD = 23.3625;
/** `note over A, B : y`'s preferred width: under the heads' span, so `used` is the span. */
const SHORT_NOTE = 37.5;

const REPRO = ['participant A', 'participant B', 'participant C', 'note over A, B : y'];
const LEFT_OF_C = '& note left of C : a rather long note text here';

function scanOf(lines: readonly string[]) {
  const ast = astOrThrow(parseSequence(sequenceSource(['!pragma teoz true', ...lines])), 'sequence');
  const sorted = [...ast.participants].sort((a, b) => a.order - b.order);
  const widths = headWidthsOf(ast, sorted, measurer);
  const out: RowConstraint[] = [];
  scanMessageLabels(ast.events, sorted, widths, { measurer, levels: undefined, sprites: ast.sprites }, out);
  const notes = ast.events.filter((e): e is NoteEvent => e.kind === 'note');
  const noteWidths = notes.map((n) => noteComponentWidth(n, { measurer, sprites: ast.sprites }));
  return { widths, noteWidths, disjoint: out.filter((c): c is DisjointConstraint => 'disjoint' in c) };
}

/** Lifeline rect x of every participant, and the canvas width, of a fixture row. */
function drawn(row: string): { lifelines: string[]; width: string | undefined } {
  const svg = renderSync(
    readFileSync(new URL(`${row}.puml`, FIXTURES), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
  const lifelines = [...svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="8" [^>]*fill-opacity="0"/g)].map(
    (m) => m[1]!,
  );
  return { lifelines, width: /width:(\d+)px/.exec(svg)?.[1] };
}

describe('NoteTile OVER_SEVERAL footprint in ensureDisjoint (NoteTile.java:315-332)', () => {
  it('the issue repro: the note`s getMaxX is the midpoint plus used / 2 and posD(B), used the heads` span', () => {
    const { widths, noteWidths, disjoint } = scanOf([...REPRO, LEFT_OF_C]);
    expect(widths.slice(0, 2)).toEqual([expect.closeTo(HEAD, 4), expect.closeTo(HEAD, 4)]);
    expect(noteWidths[0]).toBe(SHORT_NOTE);
    // `used = max(37.5, posD(B) - posB(A))` with `posB(A) = 0`, `posD(B) = wA + wB` (`NoteTile.java:179-186`).
    const used = widths[0]! + widths[1]!;
    expect(used).toBeGreaterThan(SHORT_NOTE);
    expect(disjoint).toEqual([
      {
        disjoint: true,
        // `note left of C`'s `getMinX` is its `getX`, `posC(C) - width` (`NoteTile.java:194-195`).
        lows: [{ index: 2, offset: -noteWidths[1]!, at: 'C' }],
        // `max(middle(posC(A), posC(B)) - used / 2 + used, posD(B))`.
        highs: [
          { index: 0, index2: 1, offset: used / 2, at: 'M' },
          { index: 1, offset: 0, at: 'D' },
        ],
      },
    ]);
  });

  it('`note over B, A`: posD(A) - posB(B) is 0, so used falls back to the preferred width', () => {
    const { disjoint } = scanOf(['participant A', 'participant B', 'participant C', 'note over B, A : y', LEFT_OF_C]);
    // `ls1` is B and `ls2` is A, in written order: `getMaxX = max(middle - 18.75 + 37.5, posD(A))`.
    expect(disjoint[0]!.highs).toEqual([
      { index: 1, index2: 0, offset: SHORT_NOTE / 2, at: 'M' },
      { index: 0, offset: 0, at: 'D' },
    ]);
  });

  it('as the right tile, its getMinX binds both the midpoint less used / 2 and posB(ls1) (RealMin.java:77-81)', () => {
    const { widths, noteWidths, disjoint } = scanOf([
      'participant A',
      'participant B',
      'participant C',
      'note right of A : a rather long note text here',
      '& note over B, C : y',
    ]);
    const used = Math.max(noteWidths[1]!, widths[1]! + widths[2]!);
    expect(disjoint).toEqual([
      {
        disjoint: true,
        lows: [
          { index: 1, index2: 2, offset: -used / 2, at: 'M' },
          { index: 1, offset: 0, at: 'B' },
        ],
        highs: [{ index: 0, offset: noteWidths[0]!, at: 'C' }],
      },
    ]);
  });

  it.each([[['A', 'Ghost']], [['Ghost', 'B']]])(
    'a hand-built note over %j, one participant the row never placed, registers no push',
    (participants) => {
      // The parser declares every participant it meets, so only a hand-built AST reaches `placeMembers`' bail-out:
      // `noteTileFootprint` is `undefined`, `tileFootprint` is UNREACHABLE and `disjoint` registers nothing, though
      // `cannotPushApart` is false (`C` starts right of the note's one placed participant).
      const ast = astOrThrow(parseSequence(sequenceSource(['!pragma teoz true', ...REPRO, LEFT_OF_C])), 'sequence');
      ast.events = ast.events.map((e) => (e.kind === 'note' && e.position === 'over' ? { ...e, participants } : e));
      const sorted = [...ast.participants].sort((a, b) => a.order - b.order);
      const out: RowConstraint[] = [];
      const ctx = { measurer, levels: undefined, sprites: ast.sprites };
      scanMessageLabels(ast.events, sorted, headWidthsOf(ast, sorted, measurer), ctx, out);
      expect(sorted.map((p) => p.id)).toEqual(['A', 'B', 'C']);
      expect(out.filter((c) => 'disjoint' in c)).toEqual([]);
    },
  );

  it('draws the issue repro`s lifelines where the jar does: A 18.181, B 51.544, C 249.981, width 276', () => {
    expect(drawn('issue-over-left-of')).toEqual({ lifelines: ['18.181', '51.544', '249.981'], width: '276' });
  });
});

describe('NotesTile footprint with an OVER_SEVERAL member (NotesTile.java:228-246)', () => {
  const HEADS = ['participant A', 'participant B', 'participant C', 'participant D'];
  const OVER_AB = 'note over A, B : a rather long note text here';
  const LEFT_OF_D = '& note left of D : another long note text';

  it('the group`s getMaxX is each member`s getX2: the midpoint plus width / 2, no posD candidate', () => {
    const { noteWidths, disjoint } = scanOf([...HEADS, OVER_AB, '/ note over C : z', LEFT_OF_D]);
    const [w1, w2, w3] = noteWidths as [number, number, number];
    // `getX2 = getX + getUsedWidth` (`:236-238`), `getUsedWidth` the preferred width only (`:140-145`), and
    // `getX = middle(posC1, posC2) - width / 2` over several (`:165-169`): no pre-solve read, no posB/posD.
    expect(disjoint).toEqual([
      {
        disjoint: true,
        lows: [{ index: 3, offset: -w3, at: 'C' }],
        highs: [
          { index: 0, index2: 1, offset: w1 / 2, at: 'M' },
          { index: 2, offset: w2 / 2, at: 'C' },
        ],
      },
    ]);
  });

  it('the over-several member second: the group is still anchored on its first member`s participant', () => {
    const { noteWidths, disjoint } = scanOf([...HEADS, 'note over C : z', '/ ' + OVER_AB, LEFT_OF_D]);
    const [w1, w2] = noteWidths as [number, number, number];
    expect(disjoint[0]!.highs).toEqual([
      { index: 2, offset: w1 / 2, at: 'C' },
      { index: 0, index2: 1, offset: w2 / 2, at: 'M' },
    ]);
  });

  it.each([
    ['notes-group-then-right', '455'],
    ['notes-group-several-second', '413'],
  ])('%s: D`s lifeline where the jar draws it, x=387.288, %s wide', (row, width) => {
    expect(drawn(row)).toEqual({ lifelines: ['83.197', '116.559', '212.006', '387.288'], width });
  });
});
