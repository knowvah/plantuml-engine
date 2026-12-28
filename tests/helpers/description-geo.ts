/** A hand-placed description leaf or group, as the layout would hand it to the renderer. */
import type { DescriptionNodeGeo } from '../../src/diagrams/description/layout.js';

/** `overrides` on a 100x40 component at (0, 0); its entity is named by its id. */
export function descriptionNodeGeo(overrides: Partial<DescriptionNodeGeo> = {}): DescriptionNodeGeo {
  const id = overrides.id ?? 'n';
  return {
    id,
    uid: 'ent0001',
    name: id,
    qualifiedName: id,
    path: id,
    symbol: 'component',
    display: id,
    x: 0,
    y: 0,
    width: 100,
    height: 40,
    children: [],
    ...overrides,
  };
}
