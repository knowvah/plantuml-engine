/**
 * `Neighborhood#drawU` (`dot/Neighborhood.java:69-108`) over lines that graphviz solved or lost. The jar's drawings are
 * the `inheritance-*` rows of `tests/fixtures/class-svek/`.
 */
import { describe, expect, it } from 'vitest';
import type { Link } from '../../../../src/core/abel/Link.js';
import { type ContactLines, Neighborhood } from '../../../../src/core/dot/Neighborhood.js';
import type { Point2D } from '../../../../src/core/klimt/UTranslate.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { LimitFinder } from '../../../../src/core/klimt/drawing/LimitFinder.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { classDiagramOf } from '../../../helpers/class-core-dot.js';

/** The leaf's box: 40 x 20, its corner at (100, 100), so its centre is (120, 110). */
const BOX = { x: 100, y: 100, dim: new XDimension2D(40, 20) };

/** `A <|-- B` grouped and `A --> C` beside it, with the contact point each line starts from. */
function extentOf(contacts: { readonly grouped?: Point2D; readonly other?: Point2D }): readonly number[] {
  const diagram = classDiagramOf('class A', 'class B', 'class C', 'A <|-- B', 'A --> C');
  const [grouped, other] = diagram.getLinks() as [Link, Link];
  const lines: ContactLines = {
    getLine: (link) => {
      const contact = link === grouped ? contacts.grouped : contacts.other;
      return { getStartContactPoint: () => contact, getEndContactPoint: () => undefined };
    },
  };
  const finder = LimitFinder.create(new MeasurerStringBounder(new DeterministicMeasurer()), false);
  new Neighborhood(other.getEntity1(), contacts.grouped === undefined ? [] : [grouped], [other]).drawU(
    finder,
    BOX.x,
    BOX.y,
    lines,
    BOX.dim,
  );
  const minMax = finder.getMinMax();
  return [minMax.getMinX(), minMax.getMinY(), minMax.getMaxX(), minMax.getMaxY()];
}

describe('Neighborhood#drawU', () => {
  it('draws the stub of a link from the box to its contact point', () => {
    expect(extentOf({ other: { x: 120, y: 150 } })).toEqual([120, 120, 120, 150]);
  });

  it('draws the inheritance triangle of a grouped link, then its stub', () => {
    // 7 each side of the tip, and 10 more that `LimitFinder` gives a polygon (`LimitFinder.java:169-175`).
    expect(extentOf({ grouped: { x: 120, y: 150 }, other: { x: 120, y: 150 } })).toEqual([103, 120, 137, 150]);
  });

  it('draws nothing for a link outside the group that graphviz lost (:97-98)', () => {
    // What a `LimitFinder` that saw no shape answers.
    expect(extentOf({})).toEqual([0, 0, 0, 0]);
  });
});
