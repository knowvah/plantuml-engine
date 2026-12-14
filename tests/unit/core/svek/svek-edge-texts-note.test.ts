/**
 * ssd T6 (D6): a `note on link` reaches the DOT as upstream's merged block, `mergeLR`/`mergeTB` of the
 * `EntityImageNoteLink` and `labelOnly` (`SvekEdge.java:307-326`). For every `note on link` in the state goldens, the
 * core label size truncates to the box state's DOT reserves (the pinned golden's). Where the operands land is the
 * goldens' (core `SvekEdge` draws every state line, ssd T10).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:307-326
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Link } from '../../../../src/core/abel/Link.js';
import { Position } from '../../../../src/core/abel/Position.js';
import { CucaNote } from '../../../../src/core/abel/CucaNote.js';
import { NoteLinkStrategy } from '../../../../src/core/abel/NoteLinkStrategy.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import { EntityImageNoteLink } from '../../../../src/core/svek/image/EntityImageNoteLink.js';
import {
  buildEdgeTexts,
  mergedLabelText,
  styleBuilderOf,
  type EdgeTextContext,
} from '../../../../src/core/svek/svek-edge-texts.js';
import { record } from '../../../helpers/recording-ugraphic.js';
import { NO_GUIDE } from '../../../helpers/guide-line.js';
import { captureStateLayout, type StateLayoutCapture } from '../../../helpers/state-layout-capture.js';

const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/state');
/** The state goldens with a `note on link`. */
const NOTED = [
  'fotigo-12-gufu949',
  'jaxuxe-73-sije305',
  'kupexa-94-dude266',
  'tumaba-64-tosu281',
  'vateco-92-pece508',
  'xupefu-98-roni234',
];

/** The graphs the render lays out, and the diagram as parsed (the layout's simplifier rewrites the rendered one). */
function captured(slug: string): { cap: StateLayoutCapture; graphs: DotInputGraph[] } {
  const source = readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8');
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    captureStateLayout(source, true);
  } finally {
    setLayoutInputObserver(undefined);
  }
  return { cap: captureStateLayout(source)!, graphs };
}

function contextOf(cap: StateLayoutCapture): EdgeTextContext {
  return {
    diagramType: 'STATE',
    skinParam: cap.ast.diagram!.getSkinParam(),
    stringBounder: new MeasurerStringBounder(cap.measurer),
  };
}

const notedLinks = (cap: StateLayoutCapture): Link[] =>
  cap.ast.diagram!.getLinks().filter((l) => l.getNote() !== undefined);

describe('the note on link merge over the state goldens', () => {
  for (const slug of NOTED) {
    it(`${slug}: each noted label is the box state reserves`, () => {
      const { cap, graphs } = captured(slug);
      const reserved = graphs
        .flatMap((g) => g.edges)
        .map((e) => e.attributes as { labelWidth?: number; labelHeight?: number })
        .filter((a) => a.labelWidth !== undefined)
        .map((a) => `${String(a.labelWidth)}x${String(a.labelHeight)}`);
      const links = notedLinks(cap);
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        const dim = buildEdgeTexts(link, contextOf(cap), NO_GUIDE).labelDim!;
        expect(reserved, `${slug}`).toContain(`${String(Math.trunc(dim.width))}x${String(Math.trunc(dim.height))}`);
      }
    });
  }
});

describe('divideLabelWidthByTwo', () => {
  it('is set for the HALF_* strategies and not for NORMAL (SvekEdge.java:314-317)', () => {
    const { cap } = captured('vateco-92-pece508');
    const link = notedLinks(cap)[0]!;
    const note = link.getNote()!;
    const strategies = [NoteLinkStrategy.NORMAL, NoteLinkStrategy.HALF_NOT_PRINTED, NoteLinkStrategy.HALF_PRINTED_FULL];
    const halves = strategies.map((strategy) => {
      (note as unknown as { strategy: string }).strategy = strategy;
      return buildEdgeTexts(link, contextOf(cap), NO_GUIDE).divideLabelWidthByTwo;
    });
    expect(note.getStrategy()).toBe(NoteLinkStrategy.HALF_PRINTED_FULL);
    expect(halves).toEqual([false, true, true]);
  });
});

/** `mergeLR`/`mergeTB` of the note and the label by the note's position: the sizes and offsets of the base commit. */
describe('mergedLabelText by note position (SvekEdge.java:318-325)', () => {
  const LABEL = { width: 30, height: 10 };
  const labelBlock: TextBlock = {
    calculateDimension: () => new XDimension2D(LABEL.width, LABEL.height),
    drawU: (ug) => ug.draw(URectangle.build(LABEL.width, LABEL.height)),
  };

  function mergedAt(position: Position) {
    const { cap } = captured('vateco-92-pece508');
    const link = notedLinks(cap)[0]!;
    const note = link.getNote()!;
    const ctx = contextOf(cap);
    const noteDim = new EntityImageNoteLink(
      note.getDisplay(),
      note.getColors(),
      ctx.skinParam,
      styleBuilderOf(link),
    ).calculateDimension(ctx.stringBounder);
    vi.spyOn(link, 'getNote').mockReturnValue(CucaNote.build(note.getDisplay(), position, note.getColors()));
    const { text } = mergedLabelText(link, labelBlock, ctx);
    const size = text.calculateDimension(ctx.stringBounder);
    const label = `URectangle(${String(LABEL.width)},${String(LABEL.height)})`;
    const drawn = record(cap.measurer, (ug) => text.drawU(ug)).flatMap((e) =>
      'draw' in e && e.draw === label ? [e] : [],
    );
    const at = drawn[0]!.chain.filter((c) => c.startsWith('translate')).at(-1) ?? 'translate(0,0)';
    return { note: noteDim, size: [size.getWidth(), size.getHeight()], at };
  }

  it('left: the note, then the label, side by side and vertically centred', () => {
    const { note, size, at } = mergedAt(Position.LEFT);
    const high = Math.max(note.getHeight(), LABEL.height);
    expect(size).toEqual([note.getWidth() + LABEL.width, high]);
    expect(at).toBe(`translate(${String(note.getWidth())},${String((high - LABEL.height) / 2)})`);
  });

  it('right: the label, then the note, side by side and vertically centred', () => {
    const { note, size, at } = mergedAt(Position.RIGHT);
    const high = Math.max(note.getHeight(), LABEL.height);
    expect(size).toEqual([LABEL.width + note.getWidth(), high]);
    expect(at).toBe(`translate(0,${String((high - LABEL.height) / 2)})`);
  });

  it('top: the note above the label, stacked and horizontally centred', () => {
    const { note, size, at } = mergedAt(Position.TOP);
    const wide = Math.max(note.getWidth(), LABEL.width);
    expect(size).toEqual([wide, note.getHeight() + LABEL.height]);
    expect(at).toBe(`translate(${String((wide - LABEL.width) / 2)},${String(note.getHeight())})`);
  });

  it('bottom: the label above the note, stacked and horizontally centred', () => {
    const { note, size, at } = mergedAt(Position.BOTTOM);
    const wide = Math.max(note.getWidth(), LABEL.width);
    expect(size).toEqual([wide, LABEL.height + note.getHeight()]);
    expect(at).toBe(`translate(${String((wide - LABEL.width) / 2)},0)`);
  });
});
