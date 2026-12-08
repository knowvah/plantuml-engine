/**
 * sdc T8: `CucaDiagramFileMakerSvek#getTextBlock` — the simplifier, the root pass and its `SvekResult`. T8 proved it
 * equal to the legacy activity engine's copies golden by golden; T9a retired those copies, so equality to the base is
 * now the snapshot's (`plans/svek-driver-core/measurements/svek-snapshot.mts`) and the DOT-parity gate's, and this
 * file pins what a maker owns: two makers over the same source share nothing (no `Bibliotekon`, no counter).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:53-114
 */
import { InnerStateAutonom } from '../../../../src/core/svek/InnerStateAutonom.js';
import { captureStateLayout } from '../../../helpers/state-layout-capture.js';
import { stateCoreSeams } from '../../../helpers/state-core-seams.js';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import type { Link } from '../../../../src/core/abel/Link.js';
import type { DotInputGraph } from '../../../../src/core/graph-layout.types.js';
import { setLayoutInputObserver } from '../../../../src/core/graph-layout.js';
import { CucaDiagramFileMakerSvek, addLinkNew } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { driverBounderFor } from '../../../../src/core/klimt/drawing/ink-walk.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import { basicSvgOption } from '../../../../src/core/klimt/drawing/svg/svg-graphics-core.js';
import { UGraphicSvg } from '../../../../src/core/klimt/drawing/svg/u-graphic-svg.js';
import { VERSION_PLACEHOLDER } from '../../../../src/core/klimt/document-shell.js';
import { MEASURER, parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

const SB = new MeasurerStringBounder(MEASURER);
const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/activity-legacy');

/** Every graph `layoutGraph` is handed while `run` runs. */
function layoutsOf<T>(run: () => T): { value: T; graphs: DotInputGraph[] } {
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    return { value: run(), graphs };
  } finally {
    setLayoutInputObserver(undefined);
  }
}

/** The dimension, then the SVG the block draws. */
function drawn(block: TextBlock): { width: number; height: number; svg: string } {
  const dim = block.calculateDimension(SB);
  const ug = UGraphicSvg.build(0, basicSvgOption(), VERSION_PLACEHOLDER, driverBounderFor(MEASURER), MEASURER);
  block.drawU(ug);
  return { width: dim.getWidth(), height: dim.getHeight(), svg: ug.getSvgString() };
}

function coreOf(source: string) {
  const diagram = parseThroughPreprocessor(source);
  const { value: block, graphs } = layoutsOf(() => new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS));
  return { graphs, block, ...drawn(block) };
}

function goldenSources(): { slug: string; source: string }[] {
  return readdirSync(GOLDENS)
    .map((slug) => ({ slug, input: join(GOLDENS, slug, 'input.puml') }))
    .filter(({ input }) => existsSync(input))
    .map(({ slug, input }) => ({ slug, source: readFileSync(input, 'utf8') }));
}

// Lays out every legacy activity golden (~225) twice in one test: 6.9 s on a CI
// shard with coverage on (PR #337), past vitest's 5 s default.
const ALL_GOLDENS_TIMEOUT_MS = 60_000;

describe('CucaDiagramFileMakerSvek over every legacy activity golden', () => {
  it(
    'two makers over one source hand layoutGraph the same graphs and draw the same SVG at the same size',
    { timeout: ALL_GOLDENS_TIMEOUT_MS },
    () => {
      let compared = 0;
      let nested = 0;
      for (const { slug, source } of goldenSources()) {
        let first: ReturnType<typeof coreOf>;
        try {
          if (parseThroughPreprocessor(source).isUseElk()) continue;
          first = coreOf(source);
        } catch {
          continue;
        }
        if (!(first.block instanceof SvekResult)) continue;

        const second = coreOf(source);
        expect(second.graphs, slug).toEqual(first.graphs);
        expect([second.width, second.height], slug).toEqual([first.width, first.height]);
        expect(second.svg, slug).toBe(first.svg);
        compared += 1;
        if (first.graphs.length > 1) nested += 1;
      }
      expect(compared).toBeGreaterThan(200);
      expect(nested).toBeGreaterThan(0);
    },
  );
});

describe('CucaDiagramFileMakerSvek', () => {
  it('getOrderedLinks puts a link after the last one with the same connections (:98-114)', () => {
    const link = (name: string, key: string) =>
      ({ name, sameConnections: (o: { key: string }) => o.key === key, key }) as unknown as Link;
    const [ab1, cd, ab2] = [link('a->b 1', 'ab'), link('c->d', 'cd'), link('a->b 2', 'ab')];
    const result: Link[] = [];
    for (const l of [ab1, cd, ab2]) addLinkNew(result, l);
    expect(result).toEqual([ab1, ab2, cd]);
    const ab3 = link('a->b 3', 'ab');
    addLinkNew(result, ab3);
    expect(result).toEqual([ab1, ab2, ab3, cd]);
  });

  it('a STATE diagram runs CucaDiagramSimplifierState before the root pass (:66-69)', () => {
    const cap = captureStateLayout('@startuml\n[*] --> S\nstate S {\n  [*] --> A\n}\n@enduml\n')!;
    const diagram = cap.ast.diagram!;
    const graphs: string[][] = [];
    setLayoutInputObserver(({ graph }) => graphs.push(graph.nodes.map((n) => n.id)));
    try {
      new CucaDiagramFileMakerSvek(diagram).getTextBlock(stateCoreSeams(cap));
    } finally {
      setLayoutInputObserver(undefined);
    }
    const s = diagram.leafs().find((e) => e.getName() === 'S')!;
    expect(s.getSvekImage()).toBeInstanceOf(InnerStateAutonom);
    // S's own pass first, then the root pass with S as one leaf beside the start.
    expect(graphs).toHaveLength(2);
    expect(graphs[1]).toContain(s.getUid());
  });

  it('a SvekResult shifts once: a second calculateDimension answers the same size and moves nothing', () => {
    const { block } = coreOf('@startuml\n(*) --> A\nA --> (*)\n@enduml\n');
    const result = block as unknown as SvekResult;
    const first = result.calculateDimension(SB);
    const ug = UGraphicSvg.build(0, basicSvgOption(), VERSION_PLACEHOLDER, driverBounderFor(MEASURER), MEASURER);
    result.drawU(ug);
    const svg = ug.getSvgString();
    const second = result.calculateDimension(SB);
    expect([second.getWidth(), second.getHeight()]).toEqual([first.getWidth(), first.getHeight()]);
    const again = UGraphicSvg.build(0, basicSvgOption(), VERSION_PLACEHOLDER, driverBounderFor(MEASURER), MEASURER);
    result.drawU(again);
    expect(again.getSvgString()).toBe(svg);
    expect([result.getShapeType(), result.isHidden(), result.getOverscanX(SB)]).toEqual(['RECTANGLE', false, 0]);
    expect(result.getShield(SB).isZero()).toBe(true);
    expect(result.getBackcolor()).not.toBeNull();
  });
});
