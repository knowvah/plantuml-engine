/**
 * sdd2-T5i: tile-driven box margins (`sequence-tile-margins.ts`, M1d) and the
 * participant `MinimumWidth` floor (M8). Fixture cases assert the jar's own
 * golden `in.svg` numbers; the model cases pin each Java rule alone.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { parseSequence } from '../../../src/diagrams/sequence/parser.js';
import type { SequenceDiagramAST } from '../../../src/diagrams/sequence/ast.js';
import { LivingSpaceMargins } from '../../../src/diagrams/sequence/sequence-dolls.js';
import { addTileMargins } from '../../../src/diagrams/sequence/sequence-tile-margins.js';
import { participantMinWidth } from '../../../src/diagrams/sequence/sequence-layout-participant-sizing.js';
import { renderFixtureSequence } from '../../oracle/svg-conformance/render-fixture-sequence.js';
import { sequenceSource } from '../../helpers/sequence-source.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, '..', '..', '..', 'test-results', 'dot-cache', 'sequence');
const measurer = new DeterministicMeasurer();

function oursFor(slug: string): string {
  return renderFixtureSequence(readFileSync(join(CACHE, slug, 'in.puml'), 'utf8'), measurer);
}

function rects(svg: string): number[][] {
  return [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) =>
    m.slice(1, 5).map(Number),
  );
}

function parse(lines: readonly string[]): SequenceDiagramAST {
  const ast = parseSequence(sequenceSource(lines));
  if ('refused' in ast) throw new Error(ast.message);
  return ast;
}

/** The margins `addTileMargins` grows for `lines`, with uniform 40-wide heads. */
function marginsOf(lines: readonly string[]): LivingSpaceMargins {
  const ast = parse(lines);
  const participants = [...ast.participants].sort((a, b) => a.order - b.order);
  const margins = new LivingSpaceMargins(participants.length);
  addTileMargins(
    ast.events,
    participants,
    participants.map(() => 40),
    margins,
    { measurer, levels: undefined, sprites: ast.sprites, messageSpan: ast.options.sequenceMessageSpan },
  );
  return margins;
}

describe('M1d against the jar goldens', () => {
  it('ropame: `note over A` in a box draws the box 68.737 wide (NoteTile.java:204-218)', () => {
    // golden in.svg: box rect x=30.887 width=68.737 -- the note, not the head, sets it.
    const [box] = rects(oursFor('ropame-50-funo509'));
    expect(box![0]).toBeCloseTo(30.887, 2);
    expect(box![2]).toBeCloseTo(68.737, 2);
  });

  it('taraxa: self-message notes widen the box to 310.275 (CommunicationTileSelfNote*.java)', () => {
    const [box] = rects(oursFor('taraxa-93-reno112'));
    expect(box![0]).toBeCloseTo(16, 2);
    expect(box![2]).toBeCloseTo(310.275, 2);
  });
});

describe('tsn: a box clears every note stacked on one side of a self message (issue #240)', () => {
  const stack = (slug: string): string =>
    renderFixtureSequence(
      readFileSync(join(HERE, '..', '..', 'fixtures', 'teoz-self-note-stack', `${slug}.puml`), 'utf8'),
      measurer,
    );

  it('two rights: the box reads the outer wrapper getMaxX (CommunicationTileSelfNoteRight.java:148-153)', () => {
    // jar right-twice-box.svg: box rect x=16 width=202.019.
    const [box] = rects(stack('right-twice-box'));
    expect(box![0]).toBeCloseTo(16, 2);
    expect(box![2]).toBeCloseTo(202.019, 2);
  });

  it('two lefts: the box reads the outer wrapper getMinX (CommunicationTileSelfNoteLeft.java:155-160)', () => {
    // jar left-twice-box.svg: box rect x=39.363 width=182.806.
    const [box] = rects(stack('left-twice-box'));
    expect(box![0]).toBeCloseTo(39.363, 2);
    expect(box![2]).toBeCloseTo(182.806, 2);
  });

  it('the second right margin grows by both widths (each wrapper adds its own, :160-164)', () => {
    const loop = marginsOf(['participant A', 'A -> A: hi']).marginAfter(0);
    const one = marginsOf(['participant A', 'A -> A: hi', 'note right: n']);
    const two = marginsOf(['participant A', 'A -> A: hi', 'note right: n', 'note right: n']);
    // Same note twice: the second wrapper's overflow is the first's plus one more width.
    const width = one.marginAfter(0) - loop;
    expect(width).toBeGreaterThan(0);
    expect(two.marginAfter(0)).toBeCloseTo(loop + 2 * width, 6);
  });
});

describe('ensureOwnBoxClears* model', () => {
  it('note left of: marginBefore = noteWidth - w/2 (NoteTile.java:204-211, getX = posC - width)', () => {
    const margins = marginsOf(['participant A', 'note left of A: hello']);
    expect(margins.marginBefore(0)).toBeGreaterThan(20);
    expect(margins.marginAfter(0)).toBe(0);
  });

  it('note right of: marginAfter grows, marginBefore does not (NoteTile.java:212-217)', () => {
    const margins = marginsOf(['participant A', 'note right of A: hello']);
    expect(margins.marginAfter(0)).toBeGreaterThan(20);
    expect(margins.marginBefore(0)).toBe(0);
  });

  it('a forward self loop grows marginAfter by maxPosition + compWidth - w/2 (CommunicationTileSelf.java:209-222, 272-277)', () => {
    const margins = marginsOf(['participant A', 'A -> A: hi']);
    // compWidth floor 50 (`ComponentRoseSelfArrow.java:326-328`), half head 20.
    expect(margins.marginAfter(0)).toBe(30);
    expect(margins.marginBefore(0)).toBe(0);
  });

  it('a reverse self loop grows marginBefore only (CommunicationTileSelf.java:212-217)', () => {
    const margins = marginsOf(['participant A', 'A <- A: hi']);
    expect(margins.marginBefore(0)).toBe(30);
    expect(margins.marginAfter(0)).toBe(0);
  });

  it('sequenceMessageSpan skips the loop check (CommunicationTileSelf.java:167-168)', () => {
    const margins = marginsOf(['!pragma sequenceMessageSpan true', 'participant A', 'A -> A: hi']);
    expect(margins.marginAfter(0)).toBe(0);
  });

  it('a note over several wider than its span overflows both ends (NoteTile.java:131-142, 287-306)', () => {
    const margins = marginsOf(['participant A', 'participant B', 'note over A, B: a very long note text indeed']);
    expect(margins.marginBefore(0)).toBeGreaterThan(0);
    expect(margins.marginAfter(1)).toBeGreaterThan(0);
    expect(margins.marginAfter(0)).toBe(0);
  });

  it('a one-participant `note over` overflows (width - w)/2 both ways (NoteTile.java:122-124)', () => {
    const margins = marginsOf(['participant A', 'note over A: a very long note text indeed']);
    expect(margins.marginBefore(0)).toBeGreaterThan(0);
    expect(margins.marginBefore(0)).toBe(margins.marginAfter(0));
  });
});

describe('M8 participant MinimumWidth', () => {
  it('rupasa: minClassWidth 400 makes heads 414 = 400 + 7 + 7 (ComponentRoseParticipant.java:139-142)', () => {
    const svg = oursFor('rupasa-72-neco694');
    expect(rects(svg).filter((r) => r[2] === 414).length).toBeGreaterThanOrEqual(2);
    // The text is centred in the room the minimum width leaves (upstream
    // `54cbdd6e59e`, `drawInternalU:114-121`): 434 + 7 + (400 - 24.938) / 2.
    expect(svg).toContain('x="628.531"');
  });

  it('rujapu: minClassWidth 150 makes the head 164 wide', () => {
    expect(oursFor('rujapu-71-bidi404')).toContain('width="164"');
  });

  it('the unset floor is 0 (ValueNull.java:57-59)', () => {
    const ast = parse(['participant A']);
    expect(participantMinWidth(ast.participants[0]!)).toBe(0);
  });
});
