/**
 * codd-T7b T6-C: a description cluster title is aligned from the composite title style, which
 * `plantuml.skin:93-99` sets to CENTER -- not a hard-coded LEFT. Core reads it (`ClusterHeader#getStyle`) and draws
 * the title by it (`Cluster.java:401`, #302); the drawn x values are the jar's for these sources
 * (`scripts/oracle-render.sh`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:121-128,151-169
 * @see ~/git/plantuml/src/main/resources/skin/plantuml.skin:93-99
 */
import { describe, it, expect } from 'vitest';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { HorizontalAlignment } from '../../../src/core/klimt/geom/HorizontalAlignment.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { getStyle } from '../../../src/core/svek/ClusterHeader.js';
import { getStyleName } from '../../../src/core/svek/diagram-type-style-name.js';
import { diagramOf } from '../../../src/diagrams/description/layout.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { renderSync } from '../../../src/index.js';
import { descriptionAst } from './parse-description-ast.js';

/** The title style's alignment of the one group `source` declares. */
function titleAlignment(source: string): HorizontalAlignment | undefined {
  const block: UmlSource = { lines: source.split('\n'), type: 'description' };
  const diagram = diagramOf(descriptionAst(parseDescription(block)));
  const [group] = diagram.groups();
  return getStyle(getStyleName(diagram.getDiagramType()), group!, diagram.getSkinParam()).getHorizontalAlignment();
}

const GROUP = 'rectangle "T" as r {\n  component "a long component name" as c\n}';

/** The x of the title `T` of {@link GROUP}, drawn under `prelude`. */
function titleX(prelude: string): number {
  const svg = renderSync(`@startuml\n${prelude}${GROUP}\n@enduml`, { measurer: new DeterministicMeasurer() });
  return Number(/<text x="([\d.]+)"[^>]*>T<\/text>/.exec(svg)![1]);
}

describe('a group title style`s HorizontalAlignment (T6-C)', () => {
  it.each(['rectangle', 'frame', 'node', 'package', 'folder', 'card'] as const)(
    '%s title is CENTER by default',
    (symbol) => {
      expect(titleAlignment(`${symbol} g {\n component c\n}`)).toBe(HorizontalAlignment.CENTER);
    },
  );

  it('is drawn centred in the group by default', () => {
    expect(titleX('')).toBe(113.713);
  });

  it("the element's own HorizontalAlignment style wins", () => {
    expect(titleX('<style>\nrectangle {\n  HorizontalAlignment left\n}\n</style>\n')).toBe(10);
  });

  it('a skinparam defaultTextAlignment (root) beats the skin CENTER', () => {
    expect(titleX('skinparam defaultTextAlignment right\n')).toBe(217.425);
  });
});

describe('rendered multi-line cluster title', () => {
  it('centres the shorter line over the longer one', () => {
    const svg = renderSync('@startuml\nrectangle "ab\\ncdefghij" as r {\n  component c\n}\n@enduml');
    const xOf = (text: string): number => {
      const m = new RegExp(`<text [^>]*x="([\\d.]+)"[^>]*>${text}</text>`).exec(svg);
      if (m?.[1] === undefined) throw new Error(`no <text> for ${text}`);
      return Number(m[1]);
    };
    expect(xOf('ab')).toBeGreaterThan(xOf('cdefghij'));
  });
});
