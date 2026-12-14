/**
 * ssd T3, T8: state's leaf images for the core driver (D2). Over each flat state golden, every leaf the adapter answers
 * is the node the core pass writes into the DOT (width, height, shape), keyed by entity uid; the jar's sizes are the
 * state DOT-parity gate's (`tests/oracle/state-dot-parity.test.ts`). The pseudostate shapes core images equal answer
 * `undefined`; a note is a core `EntityImageNote` (the opale fold's class); a port leaf is a `RECTANGLE_PORT` whose
 * label width gives `SvekNode`'s pad; `drawU` is #303's.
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
import { StateLeafImage, stateLeafImageOf } from '../../../src/diagrams/state/state-leaf-image.js';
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
  it('lets core image the pseudostate shapes, and adapts states and notes', () => {
    const ast = parseStyledState(
      '@startuml\n[*] --> A\nstate c <<choice>>\nstate f <<fork>>\nA --> c\nc --> f\nf --> [*]\nnote left of A : hi\n@enduml',
    );
    const imageOf = adapterOf(ast);
    const byType = new Map(ast.diagram!.leafs().map((e) => [e.getLeafType(), imageOf(e)]));
    expect(byType.get(LeafType.CIRCLE_START)).toBeUndefined();
    expect(byType.get(LeafType.CIRCLE_END)).toBeUndefined();
    expect(byType.get(LeafType.STATE_CHOICE)).toBeUndefined();
    expect(byType.get(LeafType.STATE_FORK_JOIN)).toBeUndefined();
    expect(byType.get(LeafType.STATE)).toBeInstanceOf(StateLeafImage);
    const note = byType.get(LeafType.NOTE)!;
    expect(note).toBeInstanceOf(EntityImageNoteSized);
    expect(note).toBeInstanceOf(EntityImageNote);
    expect(() => byType.get(LeafType.STATE)!.drawU(undefined as never)).toThrow(
      'unported: state leaf drawU of A (STATE) (#303)',
    );
  });

  it('answers a wide entry point as a RECTANGLE_PORT whose label width is the pad plus 40', () => {
    const ast = parseStyledState('@startuml\nstate S {\n  state averyveryverylongname <<entryPoint>>\n}\n@enduml');
    const entry = ast.states[0]!.children[0]!;
    const image = adapterOf(ast)(entry.entity!)!;
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_PORT);
    const label = MEASURER.measure('averyveryverylongname', { family: defaultTheme.fontFamily, size: 14 }).width;
    expect(image.getMaxWidthFromLabelForEntryExit!(SB)).toBeCloseTo(label, 9);
    expect([image.calculateDimension(SB).getWidth(), image.calculateDimension(SB).getHeight()]).toEqual([12, 12]);
  });

  it('refuses a state leaf it has no AST record for, rather than let core image it', () => {
    const ast = parseStyledState('@startuml\nA --> B\n@enduml');
    const other = parseStyledState('@startuml\nC --> D\n@enduml');
    expect(() => adapterOf(ast)(other.diagram!.leafs()[0]!)).toThrow('state leaf C has no AST record');
  });
});
