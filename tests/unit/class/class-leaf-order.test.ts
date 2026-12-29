/**
 * The order class draws its leaves in: `GraphvizImageBuilder#buildImage` runs `printGroups(root)` (each group's own
 * leaves by creation rank, then its subgroups) and then `printEntities(getUnpackagedEntities())`, and the nodes are
 * drawn in that order. A muted empty package is still a group for that walk. The orders named "jar" were read off
 * `scripts/oracle-render.sh`.
 *
 * @see net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:226-227, 399-435
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutClass } from '../../../src/diagrams/class/layout.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { leafId } from '../../helpers/class-view.js';

/** The leaf ids of the page `source` writes, as drawn. */
function drawOrder(source: string): string[] {
  const { leaves } = layoutClass(parseClassLines(...source.split('\n')), defaultTheme, new DeterministicMeasurer());
  return leaves.map((leaf) => leafId(leaf));
}

describe('the leaf draw order of a class page', () => {
  it.each([
    [
      'a group draws before unpackaged siblings (jar: P.A, P.N, X, Y, GMN6)',
      'class X\npackage P {\nclass A\nnote "n" as N\n}\nclass Y\nnote left of X : hello',
      ['P.A', 'P.N', 'X', 'Y', '__note_1'],
    ],
    [
      "a group's own leaves precede its subgroups",
      'package P {\npackage Q {\nclass B\n}\nclass A\n}',
      ['P.A', 'P.Q.B'],
    ],
    [
      'a member tip ranks where its group of tips was created',
      'class U {\n+m()\n}\nclass V\nnote right of U::m\ntip\nend note\nclass W',
      ['U', 'V', '__note_0', 'W'],
    ],
    [
      // One `TIPS` leaf holds every tip of a side (`CommandFactoryTipOnEntity.java:224-232`, `Entity#putTip`).
      'a second tip on the same side joins the first',
      'class U {\n+m()\n+n()\n}\nclass V\nnote right of U::m\ntip1\nend note\nnote right of U::n\ntip2\nend note\nclass W',
      ['U', 'V', '__note_0', 'W'],
    ],
    [
      'a root empty package keeps its place among the root groups (jar: E, P.A, X, Y)',
      'class X\npackage E {\n}\npackage P {\nclass A\n}\nclass Y',
      ['E', 'P.A', 'X', 'Y'],
    ],
    [
      "a nested empty package draws after its parent's own leaves (jar: P.A, P.B, P.Inner, Z)",
      'package P {\nclass A\npackage Inner {\n}\nclass B\n}\nclass Z',
      ['P.A', 'P.B', 'P.Inner', 'Z'],
    ],
    [
      'an empty package with a USymbol stereotype is a group too (daxeno-00-kasu166)',
      'package "E" <<Database>> {\n}\npackage P {\nclass A\n}',
      ['E', 'P.A'],
    ],
  ])('%s', (_title, source, expected) => {
    expect(drawOrder(source)).toEqual(expected);
  });
});
