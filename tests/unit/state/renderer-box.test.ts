/**
 * Unit tests for renderer-box.ts's `renderNormal` -- mission G4 S16's
 * `stateFontSize<<X>>` render-time threading (the font-size attribute,
 * ascent, and header/body line-step formula all switch to the
 * stereotype-resolved size, not the theme default).
 *
 * Jar-verified `laferu-31-tice836` (`skinparam stateBackgroundColor<<Foo>>
 * red` + `stateFontColor<<Foo>> yellow` + `stateFontSize<<Foo>> 30`, `state
 * state1 <<Foo>>`, no body): `rect width="101.5625" height="50"`, `line
 * x1="7" y1="47" x2="108.5625" y2="47"`, `text x="17" y="35.3333"
 * fill="#FFFF00" font-size="30" textLength="81.5625"`.
 *
 * @see plans/g4-state-svg/ledger.md (S16)
 */
import { describe, it, expect } from 'vitest';
import { renderNormal } from '../../../src/diagrams/state/renderer-box.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { defaultTheme } from '../../../src/core/theme.js';

function makeNode(overrides: Partial<StateNodeGeo> = {}): StateNodeGeo {
  return {
    id: 'state1',
    display: 'state1',
    kind: 'normal',
    x: 7,
    y: 7,
    width: 101.5625,
    height: 50,
    children: [],
    transitions: [],
    headerLines: [{ text: 'state1', width: 81.5625 }],
    ...overrides,
  };
}

/** The state source's SVG through the real pipeline (parse, entity styles, layout, render). */
function render(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
}

describe('renderNormal — stateFontSize<<X>> (mission G4 S16, ssq T7: the name zone style)', () => {
  const OVERRIDE = 'skinparam stateFontSize<<Foo>> 30';

  it('renders the header text at the theme default font-size with no override', () => {
    expect(render('state state1')).toContain(`font-size="${defaultTheme.fontSize}"`);
  });

  it('renders the header text at the stereotype-scoped font-size override', () => {
    expect(render(OVERRIDE, 'state state1 <<Foo>>')).toContain('font-size="30"');
  });

  it('positions the divider line using the OVERRIDDEN font size (jar-verified laferu-31-tice836: y="47")', () => {
    expect(render(OVERRIDE, 'state state1 <<Foo>>')).toMatch(/<line x1="7" y1="47" /);
  });

  it('positions the header baseline using the OVERRIDDEN font size (laferu-31-tice836: y=35.3333)', () => {
    const match = /<text [^>]*y="([\d.]+)"[^>]*font-size="30"/.exec(render(OVERRIDE, 'state state1 <<Foo>>'));
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBeCloseTo(35.3333, 3);
  });

  it('does not apply the override to a state with a DIFFERENT stereotype', () => {
    const svg = render(OVERRIDE, 'state state1 <<bar>>');
    expect(svg).toContain(`font-size="${defaultTheme.fontSize}"`);
    expect(svg).not.toContain('font-size="30"');
  });
});

describe('renderNormal — shadow (mission skin-file-loading Batch 2)', () => {
  it('emits filter="url(#stateShadow)" on the box rect when node.shadowing > 0', () => {
    const svg = renderNormal(makeNode({ shadowing: 4 }), defaultTheme);
    expect(svg).toContain('filter="url(#stateShadow)"');
  });

  it('emits NO filter attribute when node.shadowing is absent', () => {
    const svg = renderNormal(makeNode(), defaultTheme);
    expect(svg).not.toContain('filter=');
  });

  it('emits NO filter attribute when node.shadowing is explicitly 0', () => {
    const svg = renderNormal(makeNode({ shadowing: 0 }), defaultTheme);
    expect(svg).not.toContain('filter=');
  });
});

/**
 * dss T3c: `EntityImageState.java:131-153` -- a leaf whose `name` and `description` zones
 * differ is drawn by `RoundedContainer` (`RoundedContainer.java:76-95`): a north path, a south
 * path, the transparent outline rect and the zone divider, followed by `drawU`'s own divider.
 * Oracle: the jar rendering of `tests/fixtures/diagram-style-scope/state__probe-zones.puml`,
 * leaf `A`: two paths (`#AAA`, `#BBB`), `rect fill="none"`, two identical `<line>`s, name text
 * `#111`, description text `#222`.
 */
describe('renderNormal -- name/description zones (dss T3c, ssq T7)', () => {
  const zoneStyle = (name: string, description: string): string[] => [
    '<style>',
    'stateDiagram {',
    `  name { BackGroundColor ${name}`,
    '    FontColor #111111 }',
    `  description { BackGroundColor ${description}`,
    '    FontColor #222222 }',
    '}',
    '</style>',
  ];
  const zoned = (...extra: string[]): string => render(...zoneStyle('#AAAAAA', '#BBBBBB'), ...extra, 'A : d1');
  const count = (svg: string, needle: string): number => svg.split(needle).length - 1;

  it('draws the north and south zone paths with their own fills, an unfilled outline, and both dividers', () => {
    const svg = zoned('state A');
    expect(count(svg, '<path ')).toBe(2);
    expect(svg).toMatch(/<path d="[^"]*" fill="#AAA"\/>/);
    expect(svg).toMatch(/<path d="[^"]*" fill="#BBB"\/>/);
    expect(svg).toContain('fill="none"');
    expect(count(svg, '<line ')).toBe(2);
  });

  it('colours the name and description text from their own zones', () => {
    const svg = zoned('state A');
    expect(svg).toMatch(/<text [^>]*fill="#111"[^>]*>A<\/text>/);
    expect(svg).toMatch(/<text [^>]*fill="#222"[^>]*>d1<\/text>/);
  });

  it('keeps one filled rect when both zones resolve to the same colour', () => {
    const svg = render(...zoneStyle('#AAAAAA', '#AAAAAA'), 'state A', 'A : d1');
    // `applyColor` fills the one shape with the `state` style (EntityImageState.java:134-135), not the zone's.
    expect(svg).toContain('fill="#F1F1F1"');
    expect(count(svg, '<path ')).toBe(0);
    expect(count(svg, '<line ')).toBe(1);
  });

  it('ignores an inline colour for the zones when they differ (EntityImageState.java:131-133)', () => {
    const svg = zoned('state A #Red');
    expect(svg).toContain('fill="#AAA"');
    expect(svg).not.toContain('#F00');
  });
});
