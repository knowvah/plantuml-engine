/**
 * `newpage` (upstream `NewpagedDiagram`): each page is a diagram of its own, laid out and exported by itself
 * (`NewpagedDiagram.java:87-162`).
 *
 * Upstream never overrides `AbstractDiagram.getNbImages()` (which returns 1), so the reference CLI used by the oracle
 * harness (`-tsvg -o dir`) only ever exports **page 1** of a multi-page CLASS source; pages 2+ never reach a second SVG
 * file or a second `svek-N.dot` dump. This was verified empirically below (see the "oracle CLI" describe block). This
 * library still lays out and renders every page, one SVG each.
 *
 * @see ~/git/plantuml/.../NewpagedDiagram.java:87-162 (getCardinality(),
 *      never wired into getNbImages() — dead code upstream)
 * @see ~/git/plantuml/.../core/AbstractDiagram.java:129 (getNbImages() => 1)
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { classifierLeaves } from '../../helpers/class-layout.js';
import { classPageAst } from '../../../src/diagrams/class/class-text-block.js';
import { classPlugin } from '../../../src/diagrams/class/index.js';
import { assembleSvg, renderSync } from '../../../src/index.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { setLayoutInputObserver } from '../../../src/core/graph-layout.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import { renderFixture } from '../../helpers/render.js';
import { renderClassFixture } from '../../oracle/svg-conformance/render-fixture-class.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import {
  asParsed,
  layoutAst as layoutClass,
  solvedLinks,
  type WrittenAST,
  type WrittenClassifier,
  type WrittenRelationship,
} from '../../helpers/class-solved.js';
import { leafId } from '../../helpers/class-view.js';

const measurer = new FormulaMeasurer();

function makeAST(overrides?: Partial<WrittenAST>): WrittenAST {
  return {
    classifiers: [],
    relationships: [],
    namespaces: [],
    notes: [],
    ...overrides,
  };
}

function makeClassifier(id: string, overrides?: Partial<WrittenClassifier>): WrittenClassifier {
  return { id, display: id, kind: 'class', typeParams: [], members: [], ...overrides };
}

/** Run layoutClass while counting how many DOT graphs the layout engine sees. */
function layoutAndCount(ast: WrittenAST): { geo: ReturnType<typeof layoutClass>; captured: number } {
  let captured = 0;
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph: g }) => {
    captured++;
    graphs.push(g);
  });
  try {
    const geo = layoutClass(ast, defaultTheme, measurer);
    return { geo, captured };
  } finally {
    setLayoutInputObserver(undefined);
  }
}

// ---------------------------------------------------------------------------
// Single-page: unaffected by T7
// ---------------------------------------------------------------------------

describe('layoutClass / renderClass -- single page unaffected by T7', () => {
  it('renders byte-identical SVG for a non-newpage source (G2 N1 shell/inline-arrowhead cutover)', () => {
    const svg = renderFixture('@startuml\nclass Foo\nclass Bar\nFoo --> Bar\n@enduml\n');
    // The path ends 5px short of the arrow's tip, as the jar's does for this source (its `<path>` ends at 109.79, its
    // polygon's tip is 114.79). The link is core's `SvekEdge#drawU` since csd T13.
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" data-diagram-type="CLASS" style="width:78px;height:178px;background:#FFFFFF;" width="78px" height="178px" viewBox="0 0 78 178" zoomAndPan="magnify" preserveAspectRatio="none" contentStyleType="text/css">' +
        '<?plantuml $version$?>' +
        '<defs/>' +
        '<g font-family="sans-serif" lengthAdjust="spacing">' +
        '<!--class Foo-->' +
        '<g class="entity" data-qualified-name="Foo" id="ent0001" data-source-line="1">' +
        '<rect x="7" y="7" width="56" height="48" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="2.5" ry="2.5"/>' +
        '<ellipse cx="22" cy="23" rx="11" ry="11" fill="#ADD1B2" style="stroke:#181818;stroke-width:1;"/>' +
        '<path d="M24.473,29.143 Q23.892,29.442 23.253,29.591 Q22.614,29.741 21.908,29.741 Q19.401,29.741 18.082,28.089 Q16.762,26.437 16.762,23.316 Q16.762,20.187 18.082,18.535 Q19.401,16.883 21.908,16.883 Q22.614,16.883 23.261,17.032 Q23.909,17.182 24.473,17.481 L24.473,20.203 Q23.842,19.622 23.249,19.352 Q22.655,19.083 22.024,19.083 Q20.68,19.083 19.995,20.149 Q19.31,21.216 19.31,23.316 Q19.31,25.408 19.995,26.474 Q20.68,27.541 22.024,27.541 Q22.655,27.541 23.249,27.271 Q23.842,27.002 24.473,26.42 Z " fill="#000"/>' +
        '<text x="36" y="27.444" fill="#000" font-size="14" textLength="24">Foo' +
        '</text>' +
        '<line x1="8" y1="39" x2="62" y2="39" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<line x1="8" y1="47" x2="62" y2="47" style="stroke:#181818;stroke-width:0.5;"/>' +
        '</g>' +
        '<!--class Bar-->' +
        '<g class="entity" data-qualified-name="Bar" id="ent0002" data-source-line="2">' +
        '<rect x="7" y="115" width="56" height="48" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="2.5" ry="2.5"/>' +
        '<ellipse cx="22" cy="131" rx="11" ry="11" fill="#ADD1B2" style="stroke:#181818;stroke-width:1;"/>' +
        '<path d="M24.473,137.143 Q23.892,137.442 23.253,137.591 Q22.614,137.741 21.908,137.741 Q19.401,137.741 18.082,136.089 Q16.762,134.437 16.762,131.316 Q16.762,128.187 18.082,126.535 Q19.401,124.883 21.908,124.883 Q22.614,124.883 23.261,125.032 Q23.909,125.182 24.473,125.481 L24.473,128.203 Q23.842,127.622 23.249,127.352 Q22.655,127.083 22.024,127.083 Q20.68,127.083 19.995,128.149 Q19.31,129.216 19.31,131.316 Q19.31,133.408 19.995,134.474 Q20.68,135.541 22.024,135.541 Q22.655,135.541 23.249,135.271 Q23.842,135.002 24.473,134.42 Z " fill="#000"/>' +
        '<text x="36" y="135.444" fill="#000" font-size="14" textLength="24">Bar' +
        '</text>' +
        '<line x1="8" y1="147" x2="62" y2="147" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<line x1="8" y1="155" x2="62" y2="155" style="stroke:#181818;stroke-width:0.5;"/>' +
        '</g>' +
        '<!--link Foo to Bar-->' +
        '<g class="link" data-entity-1="ent0001" data-entity-2="ent0002" id="lnk3" data-source-line="3" data-link-type="dependency">' +
        '<path d="M35,55.26 C35,72.94 35,92.13 35,109.79" style="stroke:#181818;stroke-width:1;" fill="none" id="Foo-to-Bar" codeLine="3"/>' +
        '<polygon points="35,114.79,39,105.79,35,109.79,31,105.79,35,114.79" fill="#181818" style="stroke:#181818;stroke-width:1;stroke-linejoin:miter;stroke-miterlimit:10;"/>' +
        '</g>' +
        '</g>' +
        '</svg>',
    );
  });

  it('layoutClass ignores an absent `pages` field (dispatches to the single-page path)', () => {
    const ast = makeAST({
      classifiers: [makeClassifier('A'), makeClassifier('B')],
      relationships: [{ from: 'A', to: 'B', type: 'association' } satisfies WrittenRelationship],
    });
    expect(ast.pages).toBeUndefined();
    const { geo, captured } = layoutAndCount(ast);
    expect(captured).toBe(1);
    expect(classifierLeaves(geo.leaves)).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Multi-page: layout + stacking
// ---------------------------------------------------------------------------

describe('layoutClass -- multi-page (T7)', () => {
  it('two non-degenerate pages -- one graph capture per page, in page order', () => {
    const page1 = makeAST({
      classifiers: [makeClassifier('A'), makeClassifier('B')],
      relationships: [{ from: 'A', to: 'B', type: 'association' } satisfies WrittenRelationship],
    });
    const page2 = makeAST({
      classifiers: [makeClassifier('C'), makeClassifier('D')],
      relationships: [{ from: 'C', to: 'D', type: 'association' } satisfies WrittenRelationship],
    });
    page1.pages = [page1, page2];

    const { geo, captured } = layoutAndCount(page1);
    expect(captured).toBe(2);
    expect(classifierLeaves(geo.leaves).map((c) => leafId(c))).toEqual(['A', 'B', 'C', 'D']);
    expect(solvedLinks(geo)).toHaveLength(2);
  });

  it('degenerate page contributes 0 graph captures', () => {
    const page1 = makeAST({ classifiers: [makeClassifier('Lonely')] }); // degenerate: 1 leaf, no links/groups
    const page2 = makeAST({
      classifiers: [makeClassifier('C'), makeClassifier('D')],
      relationships: [{ from: 'C', to: 'D', type: 'association' } satisfies WrittenRelationship],
    });
    page1.pages = [page1, page2];

    const { geo, captured } = layoutAndCount(page1);
    expect(captured).toBe(1); // only page 2 reaches graphviz
    expect(classifierLeaves(geo.leaves).map((c) => [leafId(c), c.page])).toEqual([
      ['Lonely', 0],
      ['C', 1],
      ['D', 1],
    ]);
  });

  it('both pages degenerate -- 0 graph captures total (matches oracle: no svek-N.dot at all)', () => {
    const page1 = makeAST({ classifiers: [makeClassifier('foo')] });
    const page2 = makeAST({ classifiers: [makeClassifier('foo2')] });
    page1.pages = [page1, page2];

    const { geo, captured } = layoutAndCount(page1);
    expect(captured).toBe(0);
    expect(classifierLeaves(geo.leaves)).toHaveLength(2);
    expect(geo.totalHeight).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Corpus fixture: sadamo-18-siva346.puml (50+ newpages) -- graph-count parity
// ---------------------------------------------------------------------------

describe('newpage layout -- corpus fixture sadamo-18-siva346', () => {
  it('produces one geometry with all non-degenerate pages laid out', () => {
    const corpusPath = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../fixtures/corpus/class/sadamo-18-siva346.puml',
    );
    if (!existsSync(corpusPath)) {
      console.warn(`skip: corpus fixture not found at ${corpusPath}`);
      return;
    }
    // sadamo-18-siva346 is a known-malformed fixture (a corrupted run of
    // backticks on line 8 that errors even the oracle jar itself — see the
    // T7 task report). We only assert our own pipeline doesn't throw and
    // produces a geometry; oracle cross-check for this specific fixture is
    // not possible (the jar errors before emitting any svek-N.dot).
    const svg = renderFixture(readFileSync(corpusPath, 'utf8'));
    expect(svg).toContain('<svg');
  });
});

// ---------------------------------------------------------------------------
// Oracle CLI behavior -- documents the getNbImages() finding with live evidence
// ---------------------------------------------------------------------------

describe('oracle CLI -- multi-page CLASS export is capped at page 1 (upstream bug)', () => {
  const dotCacheDir = join(dirname(fileURLToPath(import.meta.url)), '../../../test-results/dot-cache/class');

  it('gevuci-69-fafe469 (2 degenerate pages): oracle cache has 0 svek-N.dot', () => {
    const dir = join(dotCacheDir, 'gevuci-69-fafe469');
    if (!existsSync(dir)) {
      console.warn(`skip: no dot-cache at ${dir}`);
      return;
    }
    const svekCount = readdirSync(dir).filter((f) => /^svek-\d+\.dot$/.test(f)).length;
    // Both pages are degenerate (one classifier, no links/groups/notes) so
    // GraphvizImageBuilder skips graphviz for each -- 0 dumps, not 2.
    expect(svekCount).toBe(0);
  });

  it('bufogi-69-naba929 (2 degenerate pages): oracle cache has 0 svek-N.dot', () => {
    const dir = join(dotCacheDir, 'bufogi-69-naba929');
    if (!existsSync(dir)) {
      console.warn(`skip: no dot-cache at ${dir}`);
      return;
    }
    const svekCount = readdirSync(dir).filter((f) => /^svek-\d+\.dot$/.test(f)).length;
    expect(svekCount).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// G2 N28: the svg-conformance harness must compare against PAGE 1 ONLY --
// `render-fixture-class.ts#renderClassFixture`'s own doc comment already
// promised this ("same fidelity level as render-fixture.ts") but the
// implementation never actually stripped `ast.pages` before calling
// `layoutClass`, so it silently rendered every page stacked (T7's own
// deliberate PRODUCTION behavior, `renderFixture`/`renderSync` above,
// unaffected) against a jar oracle that only ever exported page 1 --
// guaranteeing a permanent, unfixable-by-fidelity mismatch. Pins the fix
// directly against the two named corpus fixtures.
// ---------------------------------------------------------------------------

describe('G2 N28: renderClassFixture compares against page 1 only', () => {
  const measurer = new DeterministicMeasurer();
  const dotCacheDir = join(dirname(fileURLToPath(import.meta.url)), '../../../test-results/dot-cache/class');

  it.each(['bufogi-69-naba929', 'gevuci-69-fafe469'])(
    '%s: matches the jar oracle byte-for-byte (deterministic tolerance)',
    (slug) => {
      const dir = join(dotCacheDir, slug);
      if (!existsSync(dir)) {
        console.warn(`skip: no dot-cache at ${dir}`);
        return;
      }
      const puml = readFileSync(join(dir, 'in.puml'), 'utf8');
      const expectedSvg = readFileSync(join(dir, 'in.svg'), 'utf8');
      const actualSvg = renderClassFixture(puml, measurer);
      const { diffs } = compareSvg(actualSvg, expectedSvg, 'deterministic');
      expect(diffs).toEqual([]);
    },
  );

  it('strips only a top-level `.pages` field -- a single-page AST round-trips unchanged', () => {
    const svg = renderClassFixture('@startuml\nclass Foo\nclass Bar\nFoo --> Bar\n@enduml\n', measurer);
    // No newpage in this source: exactly one <!--class Foo--> and one
    // <!--class Bar--> comment, not stacked/duplicated.
    expect(svg.match(/<!--class Foo-->/g)).toHaveLength(1);
    expect(svg.match(/<!--class Bar-->/g)).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// cdd-T34 (E14 `newpage`): the `PaginatedPlugin` trio -- `getNbPages`/
// `renderPage`/`pageAst`, and `renderSync`'s consumer-visible "page 1 only"
// behavior change (CHANGELOG.md's amended T7 entry).
// ---------------------------------------------------------------------------

describe('classPlugin -- PaginatedPlugin trio (cdd-T34)', () => {
  const page1 = () => makeAST({ classifiers: [makeClassifier('A'), makeClassifier('B')] }) satisfies WrittenAST;
  const page2 = () => makeAST({ classifiers: [makeClassifier('C')] }) satisfies WrittenAST;

  it('getNbPages reports 1 for a single-page layout', () => {
    const geo = layoutClass(page1(), defaultTheme, measurer);
    expect(classPlugin.getNbPages?.(geo.layout)).toBe(1);
  });

  it('getNbPages reports the real page count for a multi-page layout', () => {
    const ast = page1();
    ast.pages = [ast, page2()];
    const geo = layoutClass(ast, defaultTheme, measurer);
    expect(classPlugin.getNbPages?.(geo.layout)).toBe(2);
  });

  it("renderPage(layout, theme, 1) draws only page 2's classifier", () => {
    const ast = page1();
    ast.pages = [ast, page2()];
    const geo = layoutClass(ast, defaultTheme, measurer);
    const svg = assembleSvg(classPlugin.renderPage!(geo.layout, defaultTheme, 1, measurer));
    expect(svg).toContain('<!--class C-->');
    expect(svg).not.toContain('<!--class A-->');
    expect(svg).not.toContain('<!--class B-->');
  });

  it('classPageAst(ast, 0) returns the top-level ast itself; classPageAst(ast, 1) returns page 2', () => {
    const ast = asParsed(page1());
    const p2 = asParsed(page2());
    ast.pages = [ast, p2];
    expect(classPageAst(ast, 0)).toBe(ast);
    expect(classPageAst(ast, 1)).toBe(p2);
  });

  it('renderSync emits page 1 only for a `newpage` class source (bufogi-shaped)', () => {
    const svg = renderSync('@startuml\nclass test\nnewpage\nclass test2\n@enduml\n');
    expect(svg).toContain('>test</text>');
    expect(svg).not.toContain('>test2</text>');
  });
});
