/**
 * cdd2-T19b — `ClusterHeader#getStereoBlock` for a class/object package
 * cluster: the group's displayed stereotype merged with its OWN legend.
 *
 * Every expected number is the pinned oracle's own bytes/DOT, read from
 * `test-results/dot-cache/class/xenere-07-kuji864/` and `sijoba-16-rari847/`
 * (rendered with `-DPLANTUML_DETERMINISTIC_TEXT=true`):
 *
 * - `package pack1 <<st>>` + two-line legend: `svek-1.dot` `WIDTH="229"
 *   HEIGHT="86"`; `in.svg` legend `<rect x="107.31" y="40" width="204.6"
 *   height="38" rx="7.5">`, `«st»` at `x="196.897" y="101.889"` in a box at
 *   `x=83.61 y=6 width=245`.
 * - `rectangle pack2 <<ddd>>` + one-line legend: `WIDTH="229" HEIGHT="72"`.
 * - `package pack2` (no stereotype) + one-line legend: `WIDTH="229"
 *   HEIGHT="58"`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:173-220
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/DecorateEntityImage.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/AbstractClassOrObjectDiagram.java:353-363
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSync } from '../../../src/index.js';
import { parseClass } from './parse-helper.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { ClassDiagramAST, Namespace } from '../../../src/diagrams/class/ast.js';
import { titleTableOf } from '../../helpers/class-solved.js';
import { entityView } from '../../helpers/class-view.js';

const XENERE = [
  'class foo1',
  'package pack1 <<st>> {',
  'legend',
  'This is the legend for the package1',
  'on several lines',
  'end legend',
  'class foo2',
  '}',
  'rectangle pack2 <<ddd>> {',
  'legend',
  'This is the legend for the package2',
  'end legend',
  'class foo3',
  '}',
  'legend',
  'This is the legend for the diagram',
  'on several lines',
  'end legend',
];

function parse(lines: readonly string[]): ClassDiagramAST {
  const block: UmlSource = { lines: [...lines], type: 'class' };
  return parseClass(block);
}

function ns(ast: ClassDiagramAST, id: string): Namespace {
  const found = ast.namespaces.find((n) => n.id === id);
  if (found === undefined) throw new Error(`namespace ${id} missing`);
  return found;
}

/** The lines of the legend on the group's entity, where `setLegend` puts it (`Entity.java:551-557`). */
function legendOf(ast: ClassDiagramAST, id: string): string[] | undefined {
  return ns(ast, id).entity?.getLegend()?.getDisplay().asList().map(String);
}

const measurer = new DeterministicMeasurer();

describe('per-group legend routing (AbstractClassOrObjectDiagram.java:353-363)', () => {
  it('stores a legend written inside a group on that group, not the diagram', () => {
    const ast = parse(XENERE);
    expect(legendOf(ast, 'pack1')).toEqual(['This is the legend for the package1', 'on several lines']);
    expect(legendOf(ast, 'pack2')).toEqual(['This is the legend for the package2']);
    expect(ast.annotations?.legend.display).toEqual(['This is the legend for the diagram', 'on several lines']);
  });

  it('leaves the root legend unset when the only legend is inside a group', () => {
    const ast = parse(['package p {', 'legend', 'inner', 'end legend', 'class a', '}']);
    expect(legendOf(ast, 'p')).toEqual(['inner']);
    expect(ast.annotations?.legend.display).toBeNull();
  });

  it('keeps a top-level legend on the diagram (TitledDiagram#setLegend)', () => {
    const ast = parse(['class a', 'legend', 'root', 'end legend']);
    expect(ast.annotations?.legend.display).toEqual(['root']);
  });
});

describe('displayed stereotype of a direct-keyword container (CommandPackageWithUSymbol.java:204-206)', () => {
  it('stores rectangle pack2 <<ddd>> as a displayed stereotype', () => {
    expect(entityView(ns(parse(XENERE), 'pack2')).stereotype).toBe('ddd');
  });
});

describe('ClusterHeader title table (ClusterHeader.java:78-94) -> svek-1.dot', () => {
  const LEGEND_OF_2 = ['legend', 'This is the legend for the package2', 'end legend', 'class foo3', '}'];

  it('pack1: WIDTH 252, HEIGHT 86', () => {
    expect(titleTableOf(XENERE, defaultTheme, measurer)).toEqual({ width: 252, height: 86 });
  });

  it('pack2 (rectangle <<ddd>>): WIDTH 252, HEIGHT 72', () => {
    const lines = ['allowmixing', 'rectangle pack2 <<ddd>> {', ...LEGEND_OF_2];
    expect(titleTableOf(lines, defaultTheme, measurer)).toEqual({ width: 252, height: 72 });
  });

  it('sijoba pack2 (no stereotype): WIDTH 252, HEIGHT 58', () => {
    expect(titleTableOf(['package pack2 {', ...LEGEND_OF_2], defaultTheme, measurer)).toEqual({
      width: 252,
      height: 58,
    });
  });
});

/**
 * ugs T1c (#149): the header is a `TextBlock` drawn through the cluster's scaled `UGraphic`
 * (`ClusterHeader.java:173-220`), so its numbers are multiplied and then formatted once (`SvgGraphics.java:467-474`).
 * Each source and expectation is a jar oracle under `tests/fixtures/usymbol-group-scale/`.
 */
describe('cluster header stereo under scale (ugs T1c, #149)', () => {
  const fixtures = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/usymbol-group-scale');
  const stereoText = (fixture: string, label: string): string => {
    const svg = renderSync(readFileSync(join(fixtures, `${fixture}.puml`), 'utf8'), {
      measurer: new DeterministicMeasurer(),
    });
    return new RegExp(`<text [^>]*>«${label}»</text>`).exec(svg)?.[0] ?? '';
  };

  /** The text's attributes; emission order is not the jar's, and the comparer ignores order. */
  const attrsOf = (tag: string): Record<string, string> =>
    Object.fromEntries([...tag.matchAll(/ ([\w-]+)="([^"]*)"/g)].map((m): [string, string] => [m[1]!, m[2]!]));

  it("scales the folder path's header (folder-stereo)", () => {
    expect(attrsOf(stereoText('folder-stereo', 'boxed'))).toEqual({
      x: '40.275',
      y: '77.778',
      fill: '#000',
      'font-size': '28',
      textLength: '107.45',
      'font-style': 'italic',
    });
  });

  it("scales the USymbol path's header (scale-rectangle-stereo)", () => {
    expect(attrsOf(stereoText('scale-rectangle-stereo', 'boxed'))).toEqual({
      x: '34.275',
      y: '39.778',
      fill: '#000',
      'font-size': '28',
      textLength: '107.45',
      'font-style': 'italic',
    });
  });

  it('formats the scaled header once: textLength 157.325, not the double-rounded 157.324 (node-thick-dashed)', () => {
    expect(stereoText('node-thick-dashed', 'Rectangle')).toContain('textLength="157.325"');
  });
});
