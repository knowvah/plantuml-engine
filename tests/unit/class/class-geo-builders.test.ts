/**
 * `class-geo-builders.ts#namespaceGeoAt`: a class cluster's drawn record. Its box is the solved cluster's, verbatim
 * (`DotStringFactory.java:425-433`, `Cluster.java:511-512`), and its ink shape follows the drawn symbol (G2 N60).
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme, type Theme } from '../../../src/core/theme.js';
import { namespaceGeoAt } from '../../../src/diagrams/class/class-geo-builders.js';
import { newClassState } from '../../helpers/class-model.js';
import type { NamespaceGeo } from '../../../src/diagrams/class/layout.js';

const BOX = { x: 12, y: 34, width: 56, height: 78 };

function geoOf(skin: Partial<Theme> = {}, hidden = false): NamespaceGeo {
  const ns = { id: 'p', display: 'p', classifiers: ['c'] };
  const ast = { ...newClassState().ast, namespaces: [ns] };
  const ctx = { ast, theme: { ...defaultTheme, ...skin }, measurer: new DeterministicMeasurer() };
  return namespaceGeoAt(ns, BOX, ctx, { uid: 'ent0007', hidden });
}

describe('namespaceGeoAt', () => {
  it('takes the cluster box with no padding, the uid and the title', () => {
    expect(geoOf()).toMatchObject({ id: 'p', uid: 'ent0007', label: 'p', ...BOX });
  });

  it('is hidden only when its group is', () => {
    expect([geoOf().hidden, geoOf({}, true).hidden]).toEqual([undefined, true]);
  });

  it.each<[string, Partial<Theme>, NamespaceGeo['inkShape']]>([
    ['a folder path by default', {}, undefined],
    ['a polygon under style strictuml', { strictUml: true }, 'polygon'],
    ['a rect for packageStyle rect', { packageStyle: 'rect' }, 'rect'],
    ['a rect for packageStyle rect under strictuml too', { strictUml: true, packageStyle: 'rect' }, 'rect'],
  ])('its ink is %s', (_title, skin, inkShape) => {
    expect(geoOf(skin).inkShape).toBe(inkShape);
  });
});
