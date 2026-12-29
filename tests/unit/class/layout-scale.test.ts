/**
 * The class engine's `scale ...` wiring: `class-command-directives.ts` parses it, the layout hands it on unresolved with
 * a 1x geometry, and the exporter resolves it over the composed document and applies it once
 * (`core/TextBlockExporter.java:171-178, 310-320`). The jar's own numbers are in
 * `tests/oracle/svg-conformance/class-scale-export.authored.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import { assembleSvg } from '../../../src/core/assemble-svg.js';
import type { ClassGeometry } from '../../../src/diagrams/class/class-geo-types.js';
import { renderClass } from '../../../src/diagrams/class/renderer.js';
import type { ScaleSpec } from '../../../src/core/scale-command.js';
import { fmt } from '../../../src/core/svg-format.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import {
  CUCA_DOCUMENT_MARGIN_TOP,
  CUCA_DOCUMENT_MARGIN_RIGHT,
  CUCA_DOCUMENT_MARGIN_BOTTOM,
  CUCA_DOCUMENT_MARGIN_LEFT,
} from '../../../src/core/atmp/CucaDiagram.js';
import { layoutAst as layoutClass, type WrittenAST } from '../../helpers/class-solved.js';
import { leafId } from '../../helpers/class-view.js';

const measurer = new FormulaMeasurer();

function makeAST(overrides?: Partial<WrittenAST>): WrittenAST {
  return {
    classifiers: [{ id: 'Foo1', display: 'Foo1', kind: 'class', typeParams: [], members: [] }],
    relationships: [],
    namespaces: [],
    notes: [],
    ...overrides,
  };
}

/** The dimension `Scale#getScale` reads: the block plus the margin, before `SvgGraphics#ensureVisible` truncates it. */
function preDims(geo: ClassGeometry): { width: number; height: number } {
  return {
    width: geo.rawWidth! + CUCA_DOCUMENT_MARGIN_LEFT + CUCA_DOCUMENT_MARGIN_RIGHT,
    height: geo.rawHeight! + CUCA_DOCUMENT_MARGIN_TOP + CUCA_DOCUMENT_MARGIN_BOTTOM,
  };
}

const unscaled = layoutClass(makeAST(), defaultTheme, measurer);

interface Drawn {
  readonly geo: ClassGeometry;
  readonly fragment: ReturnType<typeof renderClass>;
  readonly svg: string;
}

function drawnAt(scale: ScaleSpec): Drawn {
  const geo = layoutClass(makeAST({ scale }), defaultTheme, measurer);
  const fragment = renderClass(geo, defaultTheme);
  return { geo, fragment, svg: assembleSvg(fragment) };
}

/** The root's `width` and `height`, which are `format(maxX)` and `format(maxY)` (`SvgGraphics.java:855-856`). */
function rootSize(svg: string): (string | undefined)[] {
  const root = svg.slice(0, svg.indexOf('>'));
  return ['width', 'height'].map((name) => new RegExp(` ${name}="([^"]*)px"`).exec(root)?.[1]);
}

function sizeAt(factor: number): string[] {
  return [fmt(unscaled.totalWidth * factor), fmt(unscaled.totalHeight * factor)];
}

describe('class scale: no directive', () => {
  it('hands the exporter no factor, and the numbers are formatted as they are drawn', () => {
    const fragment = renderClass(unscaled, defaultTheme);
    expect([fragment.scaleSpec, fragment.numbersDeferred]).toEqual([undefined, undefined]);
    expect(rootSize(assembleSvg(fragment))).toEqual(sizeAt(1));
  });
});

describe('class scale: simple factor', () => {
  it('lays out and draws at 1x, and hands the directive on', () => {
    const { geo, fragment } = drawnAt({ kind: 'simple', factor: 0.5 });
    expect([geo.totalWidth, geo.totalHeight]).toEqual([unscaled.totalWidth, unscaled.totalHeight]);
    // A leaf also holds core's image, which is built anew by each layout.
    const placed = (leaves: ClassGeometry['leaves']): unknown[] =>
      leaves.map((leaf) => ({ id: leafId(leaf), x: leaf.x, y: leaf.y, width: leaf.width, height: leaf.height }));
    expect(placed(geo.leaves)).toEqual(placed(unscaled.leaves));
    expect([fragment.scaleSpec, fragment.numbersDeferred]).toEqual([{ kind: 'simple', factor: 0.5 }, true]);
  });

  it('multiplies the canvas and the classifier by the factor, once', () => {
    const { svg } = drawnAt({ kind: 'simple', factor: 2 });
    expect(rootSize(svg)).toEqual(sizeAt(2));
    const [leaf] = unscaled.leaves;
    expect(svg).toContain(
      `<rect x="${fmt(leaf!.x * 2)}" y="${fmt(leaf!.y * 2)}" width="${fmt(leaf!.width * 2)}" height="${fmt(leaf!.height * 2)}"`,
    );
    expect(svg).toContain('font-size="28"');
  });

  it('clamps a factor above 4 to 4 (ScaleProtected#getScale)', () => {
    expect(rootSize(drawnAt({ kind: 'simple', factor: 10 }).svg)).toEqual(sizeAt(4));
  });
});

/** Read over the truncated canvas instead, each of these factors would be off by up to 1px in the dimension (C-10). */
describe('class scale: the forms that read a dimension read the untruncated one', () => {
  const { width, height } = preDims(unscaled);

  it.each<[string, ScaleSpec, number]>([
    ['scale max N width', { kind: 'maxWidth', target: width / 2 }, 0.5],
    ['scale max N height', { kind: 'maxHeight', target: height / 2 }, 0.5],
    ['scale N width', { kind: 'width', target: width * 3 }, 3],
    ['a max target past the document', { kind: 'maxWidth', target: width * 10 }, 1],
  ])('%s', (_name, spec, factor) => {
    expect(rootSize(drawnAt(spec).svg)).toEqual(sizeAt(factor));
  });
});
