/**
 * odd T3a: `isBodyEnhanced` has a `CreoleParser.isTableLine` trigger (`BodierLikeClassOrObject.java:93-100`), and an
 * object takes `BodyFactory.create1` whatever its body holds (`:231-236`), so both reach `BodyEnhanced1#getArea`'s table.
 */
import { describe, expect, it } from 'vitest';
import { jarFixtureDiffs, jarFixtureNames, renderJarFixture } from '../../helpers/jar-fixture-dir.js';
import { tagsOf } from '../../helpers/svg-tags.js';

const DIR = 'tests/fixtures/odd-T3a';
const names = jarFixtureNames(DIR);

describe('a table body against the jar', () => {
  it('collects every fixture with an oracle', () => {
    expect(names.length).toBe(15);
  });

  it.each(names)('%s', (name) => {
    expect(jarFixtureDiffs(DIR, name)).toEqual([]);
  });

  it('draws the grid rules at stroke 1 in the font colour', () => {
    const rules = tagsOf(renderJarFixture(DIR, 'object-table'), 'line').filter((line) => line['stroke'] === '#000');
    expect(rules.map((line) => line['stroke-width'])).toEqual(rules.map(() => '1'));
    expect(rules.length).toBeGreaterThan(0);
  });
});
