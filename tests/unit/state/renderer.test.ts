/**
 * `renderState`'s document shell on a geometry of no states, and what a state diagram draws for each leaf kind. A leaf
 * is drawn by its core image (`GeneralImageBuilder#createEntityImageBlock`), which only layout builds, so the leaf
 * cases render a source; each expected run is the jar's for that source (`scripts/oracle-render.sh`).
 */
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { describe, it, expect } from 'vitest';
import { renderState } from '../../../src/diagrams/state/renderer.js';
import { assembleSvg } from '../../../src/index.js';
import type { StateGeometry } from '../../../src/diagrams/state/layout.js';
import { defaultTheme } from '../../../src/core/theme.js';

function makeGeo(overrides: Partial<StateGeometry> = {}): StateGeometry {
  return { totalWidth: 300, totalHeight: 200, states: [], ...overrides };
}

/** The drawn SVG of a state source. */
function render(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
}

/** The markup after `</defs>`: the arrowhead markers hold shapes of their own. */
function contentAfterDefs(svg: string): string {
  const idx = svg.indexOf('</defs>');
  return idx === -1 ? svg : svg.slice(idx + '</defs>'.length);
}

// ---------------------------------------------------------------------------
// Minimal geometry (AC #7)
// ---------------------------------------------------------------------------

describe('renderState — minimal geometry', () => {
  it('result starts with <svg (AC #7)', () => {
    const geo = makeGeo();
    const result = assembleSvg(renderState(geo, defaultTheme));
    expect(result.startsWith('<svg')).toBe(true);
  });

  it('embeds width and height from geometry in svg root (mission G4 S1: px-suffixed, CucaDiagram shell)', () => {
    const geo = makeGeo({ totalWidth: 400, totalHeight: 250 });
    const result = assembleSvg(renderState(geo, defaultTheme));
    expect(result).toContain('width="400px"');
    expect(result).toContain('height="250px"');
  });

  it('embeds background via the root style attribute, not a full-canvas <rect> (mission G4 S1 mechanism 1: jar draws no background rect for state)', () => {
    const geo = makeGeo({ totalWidth: 300, totalHeight: 200 });
    const result = assembleSvg(renderState(geo, defaultTheme));
    expect(result).toContain(`background:${defaultTheme.colors.background};`);
    expect(result).not.toContain('<rect width="300" height="200"');
  });

  it('carries the CucaDiagram-family root shell (mission G4 S1 mechanism 1)', () => {
    const geo = makeGeo({ totalWidth: 300, totalHeight: 200 });
    const result = assembleSvg(renderState(geo, defaultTheme));
    expect(result).toContain('data-diagram-type="STATE"');
    expect(result).toContain('zoomAndPan="magnify"');
  });
});

// ---------------------------------------------------------------------------
// Pseudo-states: `CircleStart`, `CircleEnd`, `EntityImageSynchroBar`, `EntityImageBranch`, `EntityImagePseudoState`
// ---------------------------------------------------------------------------

describe('a start circle', () => {
  // `CircleStart.java:52`: a 20 px circle in its own #222222, whatever the border colour.
  it('is one <ellipse> centred on its node, in a start_entity group', () => {
    const content = contentAfterDefs(render('state s <<start>>'));
    expect(content).toContain(
      '<g class="start_entity" data-qualified-name="s" id="ent0001" data-source-line="1">' +
        '<ellipse cx="16" cy="16" rx="10" ry="10" fill="#222" style="stroke:#222;stroke-width:1;"/></g>',
    );
    expect(content.match(/<ellipse/g)).toHaveLength(1);
  });
});

describe('an end circle', () => {
  // `CircleEnd.java`: a ring and a dot, both stroked #222222 (bajelo-54-dixe684).
  it('is a ring and a dot in an end_entity group', () => {
    const content = contentAfterDefs(render('state e <<end>>'));
    expect(content).toContain(
      '<g class="end_entity" data-qualified-name="e" id="ent0001" data-source-line="1">' +
        '<ellipse cx="17" cy="17" rx="11" ry="11" fill="none" style="stroke:#222;stroke-width:1;"/>' +
        '<ellipse cx="17" cy="17" rx="6" ry="6" fill="#222" style="stroke:#222;stroke-width:1;"/></g>',
    );
    expect(content.match(/<ellipse/g)).toHaveLength(2);
  });
});

describe('a fork and a join', () => {
  // `EntityImageSynchroBar`: an 80x8 bar in its own #555555, in no group (cekolo-21-gini183).
  it('are bars of the same shape, outside any entity group', () => {
    const content = contentAfterDefs(render('state f <<fork>>', 'state j <<join>>'));
    expect(content).toContain('<rect x="7" y="7" width="80" height="8" fill="#555" style="stroke:none;"/>');
    expect(content).toContain('<rect x="122" y="7" width="80" height="8" fill="#555" style="stroke:none;"/>');
    expect(content).not.toContain('<g class="entity"');
  });
});

// mission G4 S16: <style> activityBar { .fork {...} .join {...} } } -- jar-verified koguvo-74-kubo455: fork bar
// fill="#008000", join bar fill="#FFA500".
describe('fork/join activityBar style (mission G4 S16, ssq T6)', () => {
  // ssq T6: `EntityImageSynchroBar.java:77-87` merges `ACTIVITYDIAG_ACTIVITYBAR` with the entity's stereotype, so the
  // `.fork`/`.join` selectors reach the bar through the parse (koguvo-74-kubo455's source).
  const style =
    '<style>\nactivityBar {\n.fork { BackGroundColor: green; }\n.join { BackGroundColor: orange; }\n}\n</style>';

  it('applies the .fork style to a fork bar', () => {
    expect(render(style, 'state f <<fork>>')).toContain('fill="#008000"');
  });

  it('applies the .join style to a join bar', () => {
    expect(render(style, 'state j <<join>>')).toContain('fill="#FFA500"');
  });
});

describe('a choice', () => {
  // mission G4 S8 (kilato-12-laso661): `EntityImageBranch` closes the diamond by repeating its first point last.
  it('is a closed diamond of five points', () => {
    const m = /<polygon points="([^"]*)" fill="#F1F1F1"/.exec(contentAfterDefs(render('state c <<choice>>')));
    expect(m?.[1]).toBe('28,6,40,18,28,30,16,18,28,6');
  });
});

describe('history and deep history', () => {
  // mission G4 S2: the circle takes a plain state's fill and border (cekolo-21-gini183).
  const content = contentAfterDefs(render('state P {', '  state C', '  [H] --> C', '  C --> [H*]', '}'));

  it('draws H in a circle of the state colours', () => {
    expect(content).toContain(
      '<ellipse cx="44" cy="53" rx="11" ry="11" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<text x="38.925" y="56.889" fill="#000" font-size="14">H</text>',
    );
  });

  it('draws H* the same way', () => {
    expect(content).toContain(
      '<ellipse cx="44" cy="197" rx="11" ry="11" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<text x="36.213" y="200.889" fill="#000" font-size="14" textLength="15.575">H*</text>',
    );
  });

  it('a diagram of no history draws neither', () => {
    const plain = contentAfterDefs(render('state Active'));
    expect(plain).not.toContain('>H<');
    expect(plain).not.toContain('>H*<');
    expect(plain).not.toContain('<ellipse');
  });
});

// ---------------------------------------------------------------------------
// A plain state: `EntityImageState`
// ---------------------------------------------------------------------------

describe('a plain state', () => {
  // mission G4 S2: the box corner is 12.5 (`EntityImageState.java`, jocela-05-niba392/votoki-67-gufa610).
  it('is a rounded box, its divider and its name', () => {
    expect(render('state Active')).toContain(
      '<g class="entity" data-qualified-name="Active" id="ent0001" data-source-line="1">' +
        '<rect x="7" y="7" width="58.15" height="50" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="12.5" ry="12.5"/>' +
        '<line x1="7" y1="31" x2="65.15" y2="31" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<text x="17" y="22.889" fill="#000" font-size="14" textLength="38.15">Active</text></g>',
    );
  });
});

// ---------------------------------------------------------------------------
// EntityImageStateEmptyDescription (mission G4 S5): `hide empty description` + a leaf state of no body
// (gopumi-11-pise779's `S1`): no divider, a name centred both ways, and no group around it.
// ---------------------------------------------------------------------------

describe('EntityImageStateEmptyDescription (hide empty description, no body)', () => {
  const content = contentAfterDefs(render('hide empty description', 'state S1', 'state S2', 'S1 --> S2', 'S2 : body'));

  it('draws the box and its centred name as bare siblings, with no divider and no group', () => {
    expect(content).toContain(
      '<rect x="7.18" y="7" width="50" height="40" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="12.5" ry="12.5"/>' +
        '<text x="23.605" y="30.889" fill="#000" font-size="14" textLength="17.15">S1</text>',
    );
    expect(content).not.toContain('data-qualified-name="S1"');
  });

  it('leaves a state with a body its group and its divider', () => {
    expect(content).toContain('<g class="entity" data-qualified-name="S2" id="ent0002" data-source-line="3">');
    expect(content).toContain('<line x1="7" y1="131" x2="57.362" y2="131" style="stroke:#181818;stroke-width:0.5;"/>');
  });
});

// ---------------------------------------------------------------------------
// Composite state
// ---------------------------------------------------------------------------

describe('a composite state', () => {
  // G6 T3: a composite no link crosses is an autonom (`InnerStateAutonom`): its own `class="entity"` group, and its
  // inner result drawn inside it.
  it('wraps its box and its inner result in class="entity"', () => {
    const result = render('state Parent {', '  state Child', '}');
    const parent = result.indexOf('<g class="entity" data-qualified-name="Parent" id="ent0001">');
    const child = result.indexOf('<g class="entity" data-qualified-name="Parent.Child" id="ent0002"');
    expect(parent).toBeGreaterThanOrEqual(0);
    expect(child).toBeGreaterThan(parent);
    expect(result).toContain('<rect x="7" y="7" width="88.025" height="99" fill="none" ');
    expect(result).toContain('textLength="32.025">Child</text>');
    expect(result).not.toContain('class="cluster"');
  });

  // #302: a composite a link crosses is a `Cluster` of its pass, drawn by core `Cluster#drawU` inside the
  // `class="cluster"` group `SvekResult#drawAll` opens for it (`SvekResult.java:71-79`, `Cluster.java:327-329`).
  // The pass draws every cluster before any node (`SvekResult.java:71-90`), so the members follow it as siblings.
  describe('a composite its pass draws as a cluster', () => {
    const result = render('state E {', '  state F', '  [*] --> F', '}', 'G --> F');

    it('wraps the composite\'s own shape in class="cluster", not "entity"', () => {
      expect(result).toContain('<g class="cluster" data-qualified-name="E" id="');
      expect(result).not.toContain('<g class="entity" data-qualified-name="E" ');
    });

    it("draws the cluster's members after it as siblings, each in its own group", () => {
      const clusterOpen = result.indexOf('<g class="cluster" data-qualified-name="E"');
      const clusterClose = result.indexOf('</g>', clusterOpen);
      // The jar names a member by its path: `E.F`, and the composite's start circle `E..start.E`.
      const childFOpen = result.indexOf('<g class="entity" data-qualified-name="E.F"');
      const childInitOpen = result.indexOf('<g class="start_entity" data-qualified-name="E..start.E"');
      expect(clusterOpen).toBeGreaterThanOrEqual(0);
      expect(clusterClose).toBeGreaterThan(clusterOpen);
      expect(childFOpen).toBeGreaterThan(clusterClose);
      expect(childInitOpen).toBeGreaterThan(clusterClose);
    });
  });
});

// ---------------------------------------------------------------------------
// Shadow filter def (mission skin-file-loading Batch 2)
// ---------------------------------------------------------------------------

describe('the shadow filter', () => {
  it('is defined once and named by the box when shadowing is on', () => {
    const result = render('skinparam shadowing true', 'state A');
    const id = /<filter id="([^"]+)"/.exec(result)?.[1];
    expect(id).toBeDefined();
    expect(result.match(/<filter /g)).toHaveLength(1);
    expect(result).toContain(`style="stroke:#181818;stroke-width:0.5;" filter="url(#${id})" rx="12.5" ry="12.5"/>`);
    expect(result).toContain('<feOffset result="blurOut3" in="blurOut2" dx="4" dy="4"/>');
  });

  it.each([[[]], [['skinparam shadowing false']]])('is absent without shadowing (%j)', (skin) => {
    const result = render(...skin, 'state A');
    expect(result).not.toContain('<filter');
    expect(result).not.toContain('filter=');
  });
});

// ---------------------------------------------------------------------------
// dbp-T2b: the document gradient reaches the fragment, as sequence/activity do
// (`sequence/renderer-document.ts#documentChromeOf`); the jar paints it in
// `SvgGraphics`' constructor (`SvgGraphics.java:178-183`).
// ---------------------------------------------------------------------------

describe('renderState — document gradient (dbp-T2b)', () => {
  const GRADIENT = { color1: 'red', color2: 'blue', policy: '/' } as const;

  it('carries theme.colors.backgroundGradient on the fragment', () => {
    const theme = { ...defaultTheme, colors: { ...defaultTheme.colors, backgroundGradient: GRADIENT } };
    expect(renderState(makeGeo(), theme).backgroundGradient).toEqual(GRADIENT);
  });

  it('leaves a solid background without the field (omitted, not undefined)', () => {
    const fragment = renderState(makeGeo(), defaultTheme);
    expect('backgroundGradient' in fragment).toBe(false);
    expect(fragment.background).toBe('#FFFFFF');
  });
});
