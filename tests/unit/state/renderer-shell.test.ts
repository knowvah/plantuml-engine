/**
 * mission G4 S5 — explicit content background `<rect>` for a non-default
 * diagram background. `document-shell.ts#assembleDocumentShell` (the
 * SHARED class/description/state module) folds background into the root
 * `style="...background:...;"` attribute alone and draws NO separate
 * `<rect>` — correct for the default `#FFFFFF` case (jar-verified,
 * `jocela-05-niba392`/`coteta-47-mare883`), but jar ALSO draws an explicit
 * full-canvas content `<rect>` (the FIRST child of the content `<g>`) when
 * the resolved background is non-default — jar-verified `dapuko-98-zuzo096`
 * (`skinparam BackgroundColor gray`, `<rect x="0" y="0" width="155"
 * height="121" fill="#808080" style="stroke:none;stroke-width:1;"/>`),
 * `niveno-60-tiro789`, `xexika-61-fedu273` (all three the SAME format).
 * Exact upstream source line NOT pinned down this iteration (a targeted
 * search of `TitledDiagram`/`CucaDiagram`/`GeneralImageBuilder`/
 * `TextBlockExporter` found the ROOT-style background assignment but not
 * this content-level rect draw call) — empirically confirmed via jar bytes
 * across all 11 non-default-background STATE fixtures in the corpus
 * (matches this project's own established "jar-verified, source line not
 * found" pattern for hard-to-trace mechanisms, e.g. mechanism 3's own
 * `transitionArrowheadInk` sub-bug, S4 ledger).
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

function render(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, 'state S', '@enduml'].join('\n'), {
    measurer: new DeterministicMeasurer(),
  });
}

describe('renderState — explicit background rect for non-default background', () => {
  it('draws NO explicit background <rect> for the default #FFF background', () => {
    expect(render()).not.toMatch(/<rect x="0" y="0"/);
  });

  it('draws an explicit content <rect> matching jar exactly for a non-default background', () => {
    // jar-verified format (dapuko-98-zuzo096): x=0 y=0, full document width/height, fill = the resolved background,
    // `stroke:none;stroke-width:1;` -- written here as a `stroke` attribute, which the conformance comparator's
    // style-vs-attribute equivalence (`tests/oracle/svg-conformance/normalize.ts`) reads the same.
    expect(render('skinparam BackgroundColor gray')).toContain(
      '<rect x="0" y="0" width="72" height="71" fill="#808080" stroke="none"/>',
    );
  });

  it('positions the background rect as the FIRST child of the content <g>, before any entity markup', () => {
    const svg = render('skinparam BackgroundColor gray');
    const rectIdx = svg.indexOf('<rect x="0" y="0"');
    const entityIdx = svg.indexOf('class="entity"');
    expect(svg.slice(0, rectIdx)).toMatch(/<g font-family="[^"]*" lengthAdjust="spacing">$/);
    expect(entityIdx).toBeGreaterThan(rectIdx);
  });
});
