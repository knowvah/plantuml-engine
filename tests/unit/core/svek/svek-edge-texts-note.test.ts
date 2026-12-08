/**
 * ssd T6 (D6): a `note on link` reaches the DOT as upstream's merged block, `mergeLR`/`mergeTB` of the
 * `EntityImageNoteLink` and `labelOnly` (`SvekEdge.java:307-326`). For every `note on link` in the state goldens, the
 * core label size truncates to the box state's DOT reserves (the pinned golden's). Where the operands land is the
 * goldens' (core `SvekEdge` draws every state line, ssd T10).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:307-326
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Link } from '../../../../src/core/abel/Link.js';
import { NoteLinkStrategy } from '../../../../src/core/abel/NoteLinkStrategy.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { buildEdgeTexts, type EdgeTextContext } from '../../../../src/core/svek/svek-edge-texts.js';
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
        const dim = buildEdgeTexts(link, contextOf(cap)).labelDim!;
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
      return buildEdgeTexts(link, contextOf(cap)).divideLabelWidthByTwo;
    });
    expect(note.getStrategy()).toBe(NoteLinkStrategy.HALF_PRINTED_FULL);
    expect(halves).toEqual([false, true, true]);
  });
});
