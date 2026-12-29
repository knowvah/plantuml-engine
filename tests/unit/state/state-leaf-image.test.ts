/**
 * ssd T3, T8, #303, #304: core builds every leaf image of a state diagram, a note's included (`GeneralImageBuilder
 * .java:104-242`). Over each flat state golden, every node's image is the node the core pass writes into the DOT
 * (width, height, shape), keyed by entity uid; the jar's sizes are the state DOT-parity gate's (`tests/oracle/state-dot-parity.test.ts`).
 * A note is a core `EntityImageNote` (the opale fold's class); a port leaf is core's `RECTANGLE_PORT`, whose label width
 * gives `SvekNode`'s pad.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { EntityImageNote } from '../../../src/core/svek/image/EntityImageNote.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../src/core/graph-layout.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';
import { EntityImageStateBorder } from '../../../src/core/svek/image/EntityImageStateBorder.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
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

describe('core leaf images over the flat state goldens', () => {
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
      const geo = layoutState(cap.ast, cap.theme, MEASURER);
      // A removed leaf is not laid out (`GraphvizImageBuilder` skips it), so it has no node here.
      for (const svekNode of geo.flatLines!.bibliotekon.allNodes()) {
        const image = svekNode.getImage();
        const node = nodes.get(svekNode.getUid())!;
        const dim = image.calculateDimension(SB);
        expect([dim.getWidth(), dim.getHeight(), SHAPE[image.getShapeType()]], `${slug} ${svekNode.getUid()}`).toEqual([
          node.width,
          node.height,
          node.shape ?? 'rect',
        ]);
      }
    });
  }
});

describe('core leaf image classes', () => {
  it('builds a note as core`s `EntityImageNote`, the class the opale fold asks for', () => {
    const cap = captureStateLayout('@startuml\n[*] --> A\nnote left of A : hi\n@enduml')!;
    const geo = layoutState(cap.ast, cap.theme, MEASURER);
    const images = geo.flatLines!.bibliotekon.allNodes().map((node) => node.getImage());
    expect(images.filter((image) => image instanceof EntityImageNote)).toHaveLength(1);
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
