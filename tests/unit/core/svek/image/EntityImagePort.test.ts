/**
 * `EntityImagePort`: a 12x12 box, its label above it in the upper half of its parent cluster and below it otherwise.
 * Drawn values against the jar are the `port-*` rows of `description-entity-images.authored.test.ts`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:64-143
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../../src/core/abel/Entity.js';
import type { ClusterLayout } from '../../../../../src/core/svek/cluster-layout.js';
import {
  createEntityImageBlockInternal,
  type ImageBibliotekon,
} from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { EntityImagePort } from '../../../../../src/core/svek/image/EntityImagePort.js';
import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';
import type { DescriptionDiagram } from '../../../../../src/diagrams/description/DescriptionDiagram.js';
import { parseDescriptionLines } from '../../../../helpers/description-parse.js';
import { ALL_PORTIONS, drawnAt, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';

const SOURCE = ['component C {', '  portin "pin" as p1', '  component Inner', '}'];
/** The parent cluster's area: its vertical centre is at 100. */
const AREA = { x: 0, y: 0, width: 200, height: 200 };
const UPPER_HALF = 10;
const LOWER_HALF = 150;

interface Stubs {
  /** The port node's `getMinY()`; `undefined` for a port the registry has no node for. */
  readonly minY?: number | undefined;
  /** `false` for a parent cluster with no area yet; `'none'` for a registry with no cluster. */
  readonly area?: boolean | 'none';
}

/** The node a port reads: its polygon and its top. The tips image's members are never asked of it. */
type PortNode = NonNullable<ReturnType<ImageBibliotekon['getNode']>>;

function portOf(
  { minY = UPPER_HALF, area = true }: Stubs = {},
  hasNode = true,
): { port: EntityImagePort; leaf: Entity } {
  const ast = parseDescriptionLines(...SOURCE);
  const diagram = ast.nodes[0]!.entity!.getDiagram() as DescriptionDiagram;
  const leaf = diagram.leafs().find((e) => e.getName() === 'p1')!;
  const cluster = { getRectangleArea: () => (area === true ? AREA : undefined) } as unknown as ClusterLayout;
  const bibliotekon: ImageBibliotekon = {
    getNode: () => (hasNode ? ({ getPolygon: () => undefined, getMinY: () => minY } as PortNode) : undefined),
    getOnlyOther: () => undefined,
    getCluster: () => (area === 'none' ? undefined : cluster),
    getLine: () => {
      throw new Error('a port asks for no line');
    },
  };
  const port = createEntityImageBlockInternal(leaf, diagram.getSkinParam(), bibliotekon, ALL_PORTIONS);
  return { port: port as EntityImagePort, leaf };
}

/** The `y` of the first `tag` in `body`. */
const yOf = (body: string, tag: string): number => Number(new RegExp(`<${tag}[^>]*\\by="(-?[\\d.]+)"`).exec(body)?.[1]);

describe('EntityImagePort', () => {
  it('is what the dispatch builds for PORTIN and PORTOUT (GeneralImageBuilder.java:123-127)', () => {
    expect(portOf().port).toBeInstanceOf(EntityImagePort);
  });

  it('is a 12x12 RECTANGLE_PORT whose entry/exit width is its label (EntityImagePort.java:83-93, 140-142)', () => {
    const { port } = portOf();
    const sb = testStringBounder();
    const dim = port.calculateDimension(sb);
    expect([port.getShapeType(), dim.getWidth(), dim.getHeight()]).toEqual([ShapeType.RECTANGLE_PORT, 12, 12]);
    expect(port.getMaxWidthFromLabelForEntryExit(sb)).toBeGreaterThan(12);
  });

  it('draws its label above the box in the upper half of its parent (EntityImagePort.java:75-81, 104-107)', () => {
    const body = drawnAt(50, 50, (ug) => portOf({ minY: UPPER_HALF }).port.drawU(ug));
    expect(yOf(body, 'text')).toBeLessThan(50);
    expect(body).toContain('<rect x="50" y="50" width="12" height="12"');
    expect(body).toContain('stroke-width:1.5;');
  });

  it('draws its label below the box in the lower half, and when it has no parent cluster', () => {
    for (const stubs of [{ minY: LOWER_HALF }, { area: 'none' as const }]) {
      const body = drawnAt(50, 50, (ug) => portOf(stubs).port.drawU(ug));
      expect(yOf(body, 'text')).toBeGreaterThan(62);
    }
  });

  it('centres the label on the box and draws it first (EntityImagePort.java:103, 117)', () => {
    const { port } = portOf();
    const width = port.getMaxWidthFromLabelForEntryExit(testStringBounder());
    const body = drawnAt(50, 50, (ug) => port.drawU(ug));
    expect(Number(/<text[^>]*\bx="(-?[\d.]+)"/.exec(body)?.[1])).toBeCloseTo(50 - (width - 12) / 2, 3);
    expect(body.indexOf('<text')).toBeLessThan(body.indexOf('<rect'));
  });

  it('fails as upstream does on a parent with no area or a port with no node (EntityImagePort.java:78-80)', () => {
    expect(() => drawnAt(0, 0, (ug) => portOf({ area: false }).port.drawU(ug))).toThrow(
      'NullPointerException: the parent cluster has no area',
    );
    expect(() => drawnAt(0, 0, (ug) => portOf({}, false).port.drawU(ug))).toThrow(
      'NullPointerException: the port has no node',
    );
  });
});
