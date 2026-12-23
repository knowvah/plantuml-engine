/**
 * cdd3-T16, jar-verified with `scripts/oracle-render.sh`: magic-arrow glyph direction. `SvekEdge#getArrowDirectionInRadian`
 *    (`svek/SvekEdge.java:201-217`) measures `dotPath`, which runs
 *    `getEntity1()` -> `getEntity2()` (the DOT edge's tail -> head), and
 *    `Link#getLinkArrow` (`abel/Link.java:423-428`) reverses the token for an
 *    inverted (`-up-`/`-left-`) link.
 */
import { describe, it, expect } from 'vitest';

import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const measurer = new DeterministicMeasurer();

/** The magic-arrow glyph: the label-arrow `<polygon>` with 4 point pairs. */
function glyphTipAndBase(svg: string): { tipY: number; baseY: number } {
  const all = [...svg.matchAll(/<polygon points="([^"]+)"/g)].map((m) => m[1]!.split(',').map(Number));
  const glyph = all.find((p) => p.length === 8)!;
  return { tipY: glyph[1]!, baseY: glyph[3]! };
}

describe('magic arrow direction (SvekEdge.java:201-217, Link.java:423-428)', () => {
  it('`A <-- B : go >` points down, A to B: jar tip y=97.5, base y=88.455', () => {
    const svg = renderSync('@startuml\nclass A\nclass B\nA <-- B : go >\n@enduml\n', { measurer });
    expect(glyphTipAndBase(svg)).toEqual({ tipY: 97.5, baseY: 88.455 });
  });

  it('`A -up- B : go >` (inverted) points up, A to B: jar tip y=87.5, base y=96.545', () => {
    const svg = renderSync('@startuml\nclass A\nclass B\nA -up- B : go >\n@enduml\n', { measurer });
    expect(glyphTipAndBase(svg)).toEqual({ tipY: 87.5, baseY: 96.545 });
  });
});
