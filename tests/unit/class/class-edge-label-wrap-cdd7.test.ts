/**
 * cdd7 T2b (xuloxo-85-vibu502, journal row 19): a multi-line class edge
 * label under `skinparam maxMessageSize N` wraps per `Display#create0` ->
 * `Fission#getSplitted` (`SvekEdge.java:288-299`: `wrapWidth` =
 * `arrowStyle.wrapWidth()` else `skinParam.maxMessageSize()`). Every
 * physical line is rebuilt from neutrons, so each word and each space is its
 * OWN atom -- the jar draws `[Optional`, ` `, `Technology]` as three
 * `<text>`s even when nothing breaks -- and a line wider than N breaks at
 * its last space. The DOT box reservation measures the same physical lines.
 *
 * Expected values: oracle probes (`scripts/oracle-render.sh`,
 * 1.2026.8beta1) of
 *   class A / class B / skinparam maxMessageSize {60|150} /
 *   A --> B : **Label**\n//[Optional Technology]//
 * -- `svek-1.dot` label TABLE 72x41 (60) and 124x28 (150), i.e. the
 * content box plus `marginLabel` 1 per side.
 */
import { describe, expect, it } from 'vitest';

import { classGraphOf } from '../../helpers/class-solved.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { diffsAgainstJar } from '../../helpers/isw-t2-cls-fixture.js';

const LABEL = '**Label**\\n//[Optional Technology]//';

/** The label table the DOT reserves for `LABEL` under `maxMessageSize`. */
function reservedAt(maxMessageSize: number): readonly (number | undefined)[] {
  const commands = ['class A', 'class B', `skinparam maxMessageSize ${maxMessageSize}`, `A --> B : ${LABEL}`];
  const { labelWidth, labelHeight } = classGraphOf(parseClassLines(...commands)).edges[0]!.attributes!;
  return [labelWidth, labelHeight];
}

describe('the DOT reserves the wrapped lines', () => {
  it('three rows at the widest physical line (maxMessageSize 60)', () => {
    expect(reservedAt(60)).toEqual([72, 41]);
  });

  it('the unwrapped box when every line fits (maxMessageSize 150)', () => {
    // wrap150.dot: WIDTH="128" = trunc(126.425 + 2), a space being 3.575 wide under oracle seam #4 v2.
    expect(reservedAt(150)).toEqual([128, 28]);
  });
});

describe('end to end -- maxMessageSize wraps a class edge label into Fission atoms', () => {
  it.each(['wrap150', 'wrapalpha'])('%s draws word/space atoms per physical row at the jar coordinates', (name) => {
    expect(diffsAgainstJar(name)).toEqual([]);
  });
});
