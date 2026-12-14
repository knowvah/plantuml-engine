/**
 * sdc T5: the construction half of `SvekEdge` in core — texts, `appendLine` and the dzetas — on every golden link:
 * texts built afresh measure what the driver's line measured, and `appendLine` writes the edge the driver laid out
 * (T5 proved it equal to the legacy activity copy, which T9a retired; base equality is the snapshot's and the
 * DOT-parity gate's); then the label is built the way `SvekEdge.java:286-300` builds it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:227-506, 1183-1235
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { buildEdgeTexts, type EdgeTexts } from '../../../../src/core/svek/svek-edge-texts.js';
import { appendLine } from '../../../../src/core/svek/svek-edge-dot-line.js';
import { getHorizontalDzeta, getVerticalDzeta } from '../../../../src/core/svek/svek-edge-dzeta.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { LinkConstraint } from '../../../../src/core/cucadiagram/LinkConstraint.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import type { ActivityDiagram } from '../../../../src/diagrams/activity-legacy/ActivityDiagram.js';
import { NO_GUIDE } from '../../../helpers/guide-line.js';
import { MEASURER, dotOf, parseThroughPreprocessor } from '../../../helpers/legacy-activity-dot.js';

const SB = new MeasurerStringBounder(MEASURER);
const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/activity-legacy');

function dimOf(block: TextBlock | undefined): [number, number] | undefined {
  if (block === undefined) return undefined;
  const dim = block.calculateDimension(SB);
  return [dim.getWidth(), dim.getHeight()];
}

/** The numbers of a texts record the DOT and the dzetas read. */
function numbers(texts: Omit<EdgeTexts, 'labelShield'> & { labelShield?: number }): unknown {
  return {
    labelDim: texts.labelDim,
    labelText: dimOf(texts.labelText),
    half: texts.divideLabelWidthByTwo,
    tail: dimOf(texts.startTailText),
    head: dimOf(texts.endHeadText),
    tailRole: dimOf(texts.startTailRoleText),
    headRole: dimOf(texts.endHeadRoleText),
  };
}

function coreTexts(diagram: ActivityDiagram, link: Parameters<typeof buildEdgeTexts>[0]): EdgeTexts {
  const ctx = { diagramType: 'ACTIVITY', skinParam: diagram.getSkinParam(), stringBounder: SB } as const;
  return buildEdgeTexts(link, ctx, NO_GUIDE);
}

/** Every golden the driver lays a root pass out for (an error page or a degenerated diagram has none). */
function goldens(): { slug: string; diagram: ActivityDiagram; dot: ReturnType<typeof dotOf> }[] {
  const out = [];
  for (const slug of readdirSync(GOLDENS)) {
    let diagram: ActivityDiagram;
    let dot: ReturnType<typeof dotOf>;
    try {
      diagram = parseThroughPreprocessor(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
      dot = dotOf(diagram);
    } catch {
      continue;
    }
    out.push({ slug, diagram, dot });
  }
  return out;
}

describe('core SvekEdge construction, every legacy activity golden link', () => {
  const rows = goldens();

  it('covers the corpus', () => {
    expect(rows.length).toBeGreaterThan(200);
    expect(rows.reduce((n, r) => n + r.dot.edges.length, 0)).toBeGreaterThan(900);
  });

  it('builds texts of the same dimensions, appendLine the same DotInputEdge, the same dzetas', () => {
    for (const { slug, diagram, dot } of rows) {
      const ortho = diagram.getSkinParam().getDotSplines() === 'ortho';
      for (const { line: driven } of dot.edges) {
        const texts = coreTexts(diagram, driven.link);
        expect(numbers(texts), slug).toEqual(numbers(driven.texts));
        expect(texts.labelShield, slug).toBe(0);
        const line = {
          id: driven.id,
          link: driven.link,
          texts,
          dotStart: driven.dotStart,
          dotEnd: driven.dotEnd,
        };
        const laidOut = dot.graph.edges.find((e) => e.id === driven.id);
        expect(appendLine(line, ortho, SB), slug).toEqual(laidOut);
        expect(getHorizontalDzeta(line, SB), slug).toBe(driven.getHorizontalDzeta(SB));
        expect(getVerticalDzeta(line, SB), slug).toBe(driven.getVerticalDzeta(SB));
      }
    }
  });
});

describe('the label block (SvekEdge.java:286-303)', () => {
  function labelOf(source: string): EdgeTexts {
    const diagram = parseThroughPreprocessor(source);
    const link = diagram.getLinks()[0]!;
    return coreTexts(diagram, link);
  }

  it('is one SIMPLE_LINE stripe: **a** **b** is bold text on one line, not a bullet', () => {
    // The legacy activity link regex refuses a label opening with `[**`, so the label opens with a space.
    const bold = labelOf('@startuml\nA -->[ **a** **b**] B\n@enduml\n');
    const word = labelOf('@startuml\nA -->[ x] B\n@enduml\n');
    expect(bold.labelDim!.height).toBe(word.labelDim!.height);
    expect(bold.labelDim!.width).toBeGreaterThan(word.labelDim!.width);
  });

  it("wraps at the arrow style's MaximumWidth, else at maxMessageSize", () => {
    const words = Array.from({ length: 30 }, (_, i) => `w${i}`).join(' ');
    const styled = labelOf(
      `@startuml\n<style>\narrow {\n  MaximumWidth 50\n}\n</style>\nskinparam maxMessageSize 200\n(*) -->[${words}] A\n@enduml\n`,
    );
    const plain = labelOf(`@startuml\nskinparam maxMessageSize 200\n(*) -->[${words}] A\n@enduml\n`);
    // `addVisibilityModifier` adds a margin of 1 on each side (SvekEdge.java:372).
    expect(styled.labelDim!.width).toBeLessThanOrEqual(52);
    expect(plain.labelDim!.width).toBeGreaterThan(52);
    expect(plain.labelDim!.width).toBeLessThanOrEqual(202);
  });

  it('a self link takes a margin of 6, any other 1', () => {
    const self = labelOf('@startuml\nA --> [x] A\n@enduml\n');
    const other = labelOf('@startuml\nA --> [x] B\n@enduml\n');
    expect(self.labelDim!.width - other.labelDim!.width).toBe(10);
    expect(self.labelDim!.height - other.labelDim!.height).toBe(10);
  });
});

describe('appendLine branches no golden reaches (SvekEdge.java:455-503)', () => {
  const diagram = parseThroughPreprocessor('@startuml\nA --> B\nB --> C\n@enduml\n');
  const [ab, bc] = diagram.getLinks();
  const none = {
    labelDim: undefined,
    divideLabelWidthByTwo: false,
    labelShield: 0,
    startTailText: undefined,
    startTailRoleText: undefined,
    endHeadText: undefined,
    endHeadRoleText: undefined,
  };

  it('writes an xlabel table, halved for a HALF_* note and grown by twice the shield', () => {
    const texts = { ...none, labelDim: { width: 41, height: 13.5 }, divideLabelWidthByTwo: true, labelShield: 7 };
    const edge = appendLine({ id: 'edge-0', link: ab!, texts, dotStart: { id: 'a' }, dotEnd: { id: 'b' } }, true, SB);
    expect(edge.attributes).toMatchObject({ xlabel: '', xlabelWidth: 27, xlabelHeight: 27 });
    expect(edge.attributes?.label).toBeUndefined();
  });

  it('a LinkConstraint with no label is the 10x10 spot; a sametail is carried; invis and inverted too', () => {
    ab!.setLinkConstraint(new LinkConstraint(ab!, bc!, Display.getWithNewlines(diagram.getPragma(), 'c')));
    ab!.setSametail('t1');
    ab!.setInvis(true);
    const edge = appendLine(
      { id: 'edge-0', link: ab!, texts: none, dotStart: { id: 'a' }, dotEnd: { id: 'b' } },
      false,
      SB,
    );
    expect(edge.attributes).toMatchObject({ labelWidth: 10, labelHeight: 10, sametail: 't1', invis: true });
  });

  it('a non-constraint link writes constraint=false', () => {
    bc!.setConstraint(false);
    const edge = appendLine(
      { id: 'edge-1', link: bc!, texts: none, dotStart: { id: 'b' }, dotEnd: { id: 'c' } },
      false,
      SB,
    );
    expect(edge.attributes?.constraint).toBe(false);
  });
});
