/**
 * The font a state box is measured with: the merged style of its own query (`EntityImageStateCommon.java:75-82`),
 * `skinparam stateFontSize<<X>>` included.
 *
 * The numbers are the jar's for this document (`scripts/oracle-render.sh`); `laferu-31-tice836` is the corpus row.
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const SIZED = [
  '@startuml',
  'skinparam stateFontSize<<Foo>> 30',
  'state state1 <<Foo>>',
  'state state2 <<Bar>>',
  '@enduml',
].join('\n');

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
