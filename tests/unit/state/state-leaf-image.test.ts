/**
 * ssd T3, T8, #303: state's answer on the core driver's leaf-image seam (D2). Core builds every leaf image but a note's;
 * over each flat state golden, every leaf the seam answers is the node the core pass writes into the DOT (width, height,
 * shape), keyed by entity uid; the jar's sizes are the state DOT-parity gate's (`tests/oracle/state-dot-parity.test.ts`).
 * A note is a core `EntityImageNote` (the opale fold's class); a port leaf is core's `RECTANGLE_PORT`, whose label width
 * gives `SvekNode`'s pad.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { EntityImageNote } from '../../../src/core/svek/image/EntityImageNote.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../src/core/graph-layout.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';
import { EntityImageNoteSized } from '../../../src/core/svek/image/EntityImageNoteSized.js';
import { EntityImageStateBorder } from '../../../src/core/svek/image/EntityImageStateBorder.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { stateLeafImageOf } from '../../../src/diagrams/state/state-leaf-image.js';
import { parseStyledState } from '../../helpers/state-style-source.js';

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);
const GOLDENS = join(import.meta.dirname, '../../../oracle/goldens/state');
const SHAPE: Partial<Record<ShapeType, string>> = {
  [ShapeType.RECTANGLE]: 'rect',
  [ShapeType.ROUND_RECTANGLE]: 'rounded',
  [ShapeType.CIRCLE]: 'circle',
  [ShapeType.DIAMOND]: 'diamond',
};

function adapterOf(ast: StateDiagramAST) {
  return stateLeafImageOf(ast, { theme: defaultTheme, measurer: MEASURER, skinParam: ast.diagram!.getSkinParam() });
}

/** The flat goldens with no skinparam or style (the default theme is theirs). */
function flatGoldens(): string[] {
  return readdirSync(GOLDENS)
    .filter((slug) => existsSync(join(GOLDENS, slug, 'input.puml')) && !existsSync(join(GOLDENS, slug, 'svek-2.dot')))
    .filter(
      (slug) => !/skinparam|<style>|!theme|!include/i.test(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8')),
    )
    .filter((slug) => {
      const ast = parseStyledState(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
      // Leaf-only diagrams: no state has children, concurrent regions or its own transitions (the former `hasAnyComposite` shape).
      return ast.states.every(
        (s) => s.children.length === 0 && s.concurrentRegions.length === 0 && s.transitions.length === 0,
      );
    });
}

describe('stateLeafImageOf over the flat state goldens', () => {
  const slugs = flatGoldens();

  it('has flat goldens to compare', () => {
    expect(slugs.length).toBeGreaterThan(40);
  });

  for (const slug of slugs) {
    it(`${slug}: each answered leaf is the node the core pass lays out`, () => {
      const graphs: DotInputGraph[] = [];
      setLayoutInputObserver(({ graph }) => graphs.push(graph));
      const cap = (() => {
        try {
          return captureStateLayout(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'), true)!;
        } finally {
          setLayoutInputObserver(undefined);
        }
      })();
      const nodes = new Map(graphs.at(-1)!.nodes.map((n) => [n.id, n]));
      const imageOf = adapterOf(cap.ast);
      for (const entity of cap.ast.diagram!.leafs()) {
        const image = imageOf(entity);
        // Core images the pseudostate shapes; a removed leaf is not laid out (`GraphvizImageBuilder` skips it).
        if (image === undefined || entity.isRemoved()) continue;
        const node = nodes.get(entity.getUid())!;
        const dim = image.calculateDimension(SB);
        expect([dim.getWidth(), dim.getHeight(), SHAPE[image.getShapeType()]], `${slug} ${entity.getName()}`).toEqual([
          node.width,
          node.height,
          node.shape ?? 'rect',
        ]);
      }
    });
  }
});

describe('stateLeafImageOf routing', () => {
  it('answers a note, and leaves every other leaf to core', () => {
    const ast = parseStyledState(
      '@startuml\n[*] --> A\nstate c <<choice>>\nstate f <<fork>>\nA --> c\nc --> f\nf --> [*]\nnote left of A : hi\n@enduml',
    );
    const imageOf = adapterOf(ast);
    const byType = new Map(ast.diagram!.leafs().map((e) => [e.getLeafType(), imageOf(e)]));
    const cores = [LeafType.CIRCLE_START, LeafType.CIRCLE_END, LeafType.STATE_CHOICE, LeafType.STATE_FORK_JOIN];
    expect([...cores, LeafType.STATE].map((type) => [byType.has(type), byType.get(type)])).toEqual(
      [...cores, LeafType.STATE].map(() => [true, undefined]),
    );
    const note = byType.get(LeafType.NOTE)!;
    expect(note).toBeInstanceOf(EntityImageNoteSized);
    expect(note).toBeInstanceOf(EntityImageNote);
  });

  // `EntityImageStateBorder.java`, `AbstractEntityImageBorder.java`: the leaf core builds for an entry point.
  it('core answers a wide entry point as a RECTANGLE_PORT whose label width is its name`s', () => {
    const cap = captureStateLayout('@startuml\nstate S {\n  state averyveryverylongname <<entryPoint>>\n}\n@enduml')!;
    const geo = layoutState(cap.ast, cap.theme, MEASURER);
    const images = geo.flatLines!.bibliotekon.allNodes().map((node) => node.getImage());
    const image = images.find((candidate) => candidate instanceof EntityImageStateBorder)!;
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_PORT);
    const label = MEASURER.measure('averyveryverylongname', { family: defaultTheme.fontFamily, size: 14 }).width;
    expect(image.getMaxWidthFromLabelForEntryExit(SB)).toBeCloseTo(label, 9);
    expect([image.calculateDimension(SB).getWidth(), image.calculateDimension(SB).getHeight()]).toEqual([12, 12]);
  });
});
