/** The bands of a `Ports`, as the DOT's port table states them. */
import type { DotInputNode } from '../../src/core/graph-layout.js';
import type { Ports } from '../../src/core/svek/Ports.js';

export function portRowsOf(ports: Ports): NonNullable<DotInputNode['portRows']> {
  return ports.getAllPortGeometry().map((g) => ({ id: g.getId(), position: g.getPosition(), height: g.getHeight() }));
}
