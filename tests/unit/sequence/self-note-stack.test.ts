/**
 * tsn-T1 (issue #240): two notes on one side of a self message stack outward. Each
 * `CommunicationTileSelfNote*` wrapper reads the tile it wraps, which is the earlier note's wrapper once there are two
 * notes (`TileBuilder.java:102-121`).
 *
 * Expected values are the jar's own SVGs (`tests/fixtures/teoz-self-note-stack/`), never this port's output. A note
 * geo's `minX`/`maxX` is its tile's, `getPaddingX()` (5) left of the drawn path.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/sequencediagram/teoz/CommunicationTileSelfNoteRight.java:111-113,160-164,176-180
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/sequencediagram/teoz/CommunicationTileSelfNoteLeft.java:111-116,163-165,176-180
 */
import { describe, expect, it } from 'vitest';

import { parseSequence } from '../../../src/diagrams/sequence/parser.js';
import { layoutSequence } from '../../../src/diagrams/sequence/layout.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { FrameGeo, NoteGeo, ParticipantGeo } from '../../../src/diagrams/sequence/ast.js';
import { NOTE_COMPONENT_PADDING_X as NOTE_PADDING_X } from '../../../src/diagrams/sequence/sequence-note-tile.js';
import { FRAME_MARGIN_X as GROUP_MARGIN_X } from '../../../src/diagrams/sequence/sequence-frame-metrics.js';
import { wrapExtent, wrapLayoutExtent, type TileExtent } from '../../../src/diagrams/sequence/sequence-note-anchor.js';
import { sequenceSource } from '../../helpers/sequence-source.js';

/** The jar's SVGs carry 3 decimals. */
const DIGITS = 3;

interface LaidOut {
  readonly notes: NoteGeo[];
  readonly frame: FrameGeo | undefined;
  readonly participants: readonly ParticipantGeo[];
}

function laidOut(lines: readonly string[]): LaidOut {
  const ast = parseSequence(sequenceSource(['!pragma teoz true', ...lines]));
  if ('refused' in ast) throw new Error(`parse refused at line ${String(ast.line)}`);
  const geo = layoutSequence(ast, defaultTheme, new DeterministicMeasurer());
  return {
    notes: geo.events.filter((e): e is NoteGeo => e.kind === 'note'),
    frame: geo.events.find((e): e is FrameGeo => e.kind === 'frame'),
    participants: geo.participants,
  };
}

/** `notes` and `frame`, asserted present before a test reads them. */
function stacked(lines: readonly string[], count: number): { notes: NoteGeo[]; frame: FrameGeo | undefined } {
  const { notes, frame } = laidOut(lines);
  expect(notes).toHaveLength(count);
  return { notes, frame };
}

function framed(lines: readonly string[], count: number): { notes: NoteGeo[]; frame: FrameGeo } {
  const { notes, frame } = stacked(lines, count);
  if (frame === undefined) throw new Error('expected a group frame');
  return { notes, frame };
}

const PARTICIPANTS = ['participant A', 'participant B'];
const RIGHT_TWICE_MESSAGE = ['A -> A : self', 'note right : first', 'note right : second'];
const RIGHT_TWICE = [...PARTICIPANTS, ...RIGHT_TWICE_MESSAGE];
const LEFT_TWICE = [...PARTICIPANTS, 'B -> B : self', 'note left : first', 'note left : second'];

describe('two right notes on a self message (CommunicationTileSelfNoteRight#getNotePosition)', () => {
  it('the first starts at the loop max, the second at the first wrapper max (issue-right-twice.svg)', () => {
    const { notes } = stacked(RIGHT_TWICE, 2);
    // jar: first path `M76.681,52`, second `M128.563,52`.
    expect(notes[0]!.minX + NOTE_PADDING_X).toBeCloseTo(76.681, DIGITS);
    expect(notes[1]!.minX + NOTE_PADDING_X).toBeCloseTo(128.563, DIGITS);
    // `getNotePosition` is `tile.getMaxX()` (`:111-113`): the inner wrapper's `position + width` (`:160-164`).
    expect(notes[1]!.minX).toBeCloseTo(notes[0]!.maxX, 6);
  });
});

describe('two left notes on a self message (CommunicationTileSelfNoteLeft#getNotePosition)', () => {
  it('the first ends at the loop min, the second at the first wrapper min (issue-left-twice.svg)', () => {
    const { notes } = stacked(LEFT_TWICE, 2);
    // jar: first path `M87.925,52`, second `M15,52`; B's loop starts at its posC 134.806.
    expect(notes[0]!.maxX).toBeCloseTo(134.806, DIGITS);
    expect(notes[0]!.minX + NOTE_PADDING_X).toBeCloseTo(87.925, DIGITS);
    expect(notes[1]!.minX + NOTE_PADDING_X).toBeCloseTo(15, DIGITS);
    // `tile.getMinX() - width` (`:111-116`), the inner wrapper's `getMinX` its own position (`:163-165`).
    expect(notes[1]!.maxX).toBeCloseTo(notes[0]!.minX, 6);
  });
});

describe('a group clears the outer self wrapper through a bottom/top one (GroupingTile#stableMaxX, :554-571)', () => {
  const ROW = ['participant A', 'participant B', 'group g', 'A -> A : self', 'note right : first'];
  const after = (wrapper: string): string[] => [...ROW, wrapper, 'note right : second', 'end'];

  it('note bottom: B posC = bottom getMaxX + w2 + MARGINX + EXTERNAL_MARGINX2 (group-right-bottom-right.svg)', () => {
    const { participants } = laidOut(after('note bottom : a wide note under the message'));
    // jar: B's lifeline at x=339.112 (`CommunicationTileNoteBottomTopAbstract.java:147-154`, `Tile.java:89-91`).
    expect(participants[1]?.centerX).toBeCloseTo(339.112, DIGITS);
  });

  it('note top: the same chain through the top wrapper (group-right-top-right.svg)', () => {
    const { participants } = laidOut(after('note top : a wide note above the message'));
    // jar: B's lifeline at x=341.306.
    expect(participants[1]?.centerX).toBeCloseTo(341.306, DIGITS);
  });

  it('note bottom between two lefts on a reverse loop: frame min = outer left drawn min - MARGINX (group-left-bottom-left-reverse.svg)', () => {
    const { notes, frame } = framed(
      [
        ...PARTICIPANTS,
        'group g',
        'B <- B : back',
        'note left : first',
        'note bottom : a wide note under the message',
        'note left : second',
        'end',
      ],
      3,
    );
    // jar: frame rect x=30.681 width=317.112; the outer left note's path `M51.681,81`.
    expect(frame.x).toBeCloseTo(30.681, DIGITS);
    expect(frame.width).toBeCloseTo(317.112, DIGITS);
    expect(notes[2]?.minX).toBeCloseTo(51.681 - NOTE_PADDING_X, DIGITS);
    // The bottom wrapper hands the outer left one its layout getMinX, so the outer note's drawn min is its own min.
    expect(notes[2]?.drawnMinX).toBeCloseTo(frame.x + GROUP_MARGIN_X, DIGITS);
  });
});

describe('wrapExtent: one note wrapper around the tile it wraps (TileBuilder.java:102-121)', () => {
  const LOOP: TileExtent = { minX: 0, maxX: 50, drawnMinX: 0, drawnMaxX: 42 };

  it('right: getMaxX and getDrawnMaxX grow by the width (CommunicationTileSelfNoteRight.java:160-164,176-180)', () => {
    expect(wrapExtent(LOOP, 'right', 10)).toEqual({ minX: 0, maxX: 60, drawnMinX: 0, drawnMaxX: 52 });
  });

  it('left: getMinX and getDrawnMinX move out by the width (CommunicationTileSelfNoteLeft.java:163-165,176-180)', () => {
    expect(wrapExtent(LOOP, 'left', 10)).toEqual({ minX: -10, maxX: 50, drawnMinX: -10, drawnMaxX: 42 });
  });

  it('bottom/top: getMaxX = max(tile max, tile min + width), drawn = layout (Tile.java:85-91)', () => {
    expect(wrapExtent(LOOP, 'bottom', 80)).toEqual({ minX: 0, maxX: 80, drawnMinX: 0, drawnMaxX: 80 });
    expect(wrapExtent(LOOP, 'top', 20)).toEqual({ minX: 0, maxX: 50, drawnMinX: 0, drawnMaxX: 50 });
  });

  it('bottom/top reset a moved drawn extent to the layout one (Tile.java:85-91)', () => {
    const REVERSE: TileExtent = { minX: -60, maxX: 0, drawnMinX: -48, drawnMaxX: 0 };
    expect(wrapExtent(REVERSE, 'bottom', 30)).toEqual({ minX: -60, maxX: 0, drawnMinX: -60, drawnMaxX: 0 });
    expect(wrapExtent(REVERSE, 'top', 90)).toEqual({ minX: -60, maxX: 30, drawnMinX: -60, drawnMaxX: 30 });
  });

  it('wrapLayoutExtent is the layout half of each wrapper', () => {
    expect(wrapLayoutExtent(LOOP, 'right', 10)).toEqual({ minX: 0, maxX: 60 });
    expect(wrapLayoutExtent(LOOP, 'left', 10)).toEqual({ minX: -10, maxX: 50 });
    expect(wrapLayoutExtent(LOOP, 'bottom', 80)).toEqual({ minX: 0, maxX: 80 });
    expect(wrapLayoutExtent(LOOP, 'top', 20)).toEqual({ minX: 0, maxX: 50 });
  });
});

describe('a group frame folds the outer wrapper drawn extent (getDrawnMaxX/getDrawnMinX, :176-180)', () => {
  it('two rights: frame max = loop drawn max + w1 + w2 + MARGINX (right-twice-group.svg)', () => {
    const { notes, frame } = framed([...PARTICIPANTS, 'group g', ...RIGHT_TWICE_MESSAGE, 'end'], 2);
    const [inner, outer] = notes as [NoteGeo, NoteGeo];
    // jar: frame rect x=13 width=198.806.
    expect(frame.x).toBeCloseTo(13, DIGITS);
    expect(frame.x + frame.width).toBeCloseTo(13 + 198.806, DIGITS);
    // The outer wrapper's drawn max is the inner one's plus its own width.
    const w2 = outer.maxX - outer.minX;
    expect((outer.drawnMaxX ?? Number.NaN) - w2).toBeCloseTo(inner.drawnMaxX ?? Number.NaN, 6);
    expect((outer.drawnMaxX ?? Number.NaN) + GROUP_MARGIN_X).toBeCloseTo(13 + 198.806, DIGITS);
  });

  it('two lefts on a reverse loop: frame min = loop drawn min - w1 - w2 - MARGINX (group-left-twice-reverse.svg)', () => {
    const { notes, frame } = framed(
      [...PARTICIPANTS, 'group g', 'B <- B : back', 'note left : first', 'note left : second', 'end'],
      2,
    );
    const [inner, outer] = notes as [NoteGeo, NoteGeo];
    // jar: frame rect x=30.681 width=198.806.
    expect(frame.x).toBeCloseTo(30.681, DIGITS);
    expect(frame.width).toBeCloseTo(198.806, DIGITS);
    const w2 = outer.maxX - outer.minX;
    expect((outer.drawnMinX ?? Number.NaN) + w2).toBeCloseTo(inner.drawnMinX ?? Number.NaN, 6);
    expect(frame.x).toBeCloseTo((outer.drawnMinX ?? Number.NaN) - GROUP_MARGIN_X, 6);
  });
});
