/**
 * The document a set of class leaves, clusters and notes makes without a line: class's own ink (`class-ink-box.ts`)
 * through core's frame (`SvekResult.java:128-133`, `delta(15, 15)` and a move to 6) and the cuca margin. The lines' ink
 * is core's walk, which a solved page tests.
 */
import { MinMax } from '../../src/core/klimt/geom/MinMax.js';
import { svekDimension, type InkExtent } from '../../src/core/svek/SvekResult.js';
import { buildInkBox } from '../../src/diagrams/class/class-ink-box.js';
import type { ClassifierGeo, NamespaceGeo } from '../../src/diagrams/class/layout.js';
import { applyClassDocumentMargin, type ClassDocumentDims } from '../../src/diagrams/class/layout-ink-extent.js';
import type { NoteGeo } from '../../src/diagrams/class/note-layout-types.js';

/** Where `SvekResult#calculateDimension` moves the ink's minimum corner to. */
const INK_MARGIN = 6;

type Leaves = readonly [
  classifiers: readonly ClassifierGeo[],
  namespaces?: readonly NamespaceGeo[],
  notes?: readonly NoteGeo[],
];

function inkOf([classifiers, namespaces = [], notes = []]: Leaves): InkExtent {
  const box = buildInkBox(classifiers, namespaces, notes);
  if (Number.isFinite(box.minX)) return box;
  const empty = MinMax.getEmpty(true);
  return { minX: empty.getMinX(), minY: empty.getMinY(), maxX: empty.getMaxX(), maxY: empty.getMaxY() };
}

/** The block before the document margin. */
export function classBlockDims(...leaves: Leaves): ClassDocumentDims {
  return svekDimension(inkOf(leaves));
}

/** The `width` and `height` of the drawn document. */
export function classDocumentDims(...leaves: Leaves): ClassDocumentDims {
  return applyClassDocumentMargin(classBlockDims(...leaves));
}

/** How far the frame moves the ink; `dx` and `dy` are 0 for no ink at all. */
export function classInkShift(...leaves: Leaves): { dx: number; dy: number } {
  if (leaves.every((list) => list === undefined || list.length === 0)) return { dx: 0, dy: 0 };
  const { minX, minY } = inkOf(leaves);
  return { dx: INK_MARGIN - minX, dy: INK_MARGIN - minY };
}
