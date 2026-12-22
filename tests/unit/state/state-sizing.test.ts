/**
 * The font a state box is measured with (`state-sizing.ts`): the merged style of its own query where the state has an
 * entity, `skinparam stateFontSize<<X>>` included, else the theme's one name font.
 *
 * The numbers are the jar's for this document (`scripts/oracle-render.sh`); `laferu-31-tice836` is the corpus row.
 */
import { describe, it, expect } from 'vitest';
import { measureState, buildStateGeoTextFields } from '../../../src/diagrams/state/state-sizing.js';
import type { State } from '../../../src/diagrams/state/ast.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const SIZED = [
  '@startuml',
  'skinparam stateFontSize<<Foo>> 30',
  'state state1 <<Foo>>',
  'state state2 <<Bar>>',
  '@enduml',
].join('\n');

const measurer = new FormulaMeasurer();

function makeState(overrides: Partial<State> = {}): State {
  return {
    id: 'state1',
    display: 'state1',
    kind: 'normal',
    children: [],
    concurrentRegions: [],
    transitions: [],
    ...overrides,
  };
}

/** The attributes of the drawn `<text>` holding `content`. */
function textTag(svg: string, content: string): string | undefined {
  return new RegExp(`<text [^>]*>${content}</text>`).exec(svg)?.[0];
}

describe('skinparam stateFontSize<<X>> sizes the state of that stereotype', () => {
  const svg = renderSync(SIZED, { measurer: new DeterministicMeasurer() });

  it('widens the box and the name of the matching state', () => {
    expect(svg).toContain('<rect x="7" y="7" width="101.563" height="50"');
    expect(textTag(svg, 'state1')).toMatch(/ font-size="30".* textLength="81.563"/);
  });

  it('leaves a state of another stereotype at the skin size', () => {
    expect(svg).toContain('<rect x="143.75" y="7" width="58.063" height="50"');
    expect(textTag(svg, 'state2')).toMatch(/ font-size="14".* textLength="38.063"/);
  });
});

describe('a hand-built state, with no entity', () => {
  it('is measured with the theme font, whatever its stereotype', () => {
    const plain = measureState(makeState(), false, defaultTheme, measurer, 'TB');
    expect(measureState(makeState({ stereotype: 'Foo' }), false, defaultTheme, measurer, 'TB')).toEqual(plain);
    const large = { ...defaultTheme, fontSize: 30 };
    const { width } = buildStateGeoTextFields(makeState(), defaultTheme, measurer).headerLines![0]!;
    expect(
      buildStateGeoTextFields(makeState({ stereotype: 'Foo' }), large, measurer).headerLines![0]!.width,
    ).toBeCloseTo((width * large.fontSize) / defaultTheme.fontSize);
  });
});
