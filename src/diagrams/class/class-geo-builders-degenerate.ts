/**
 * The geometry of the page core draws without a layout: an empty one, or one lone leaf
 * (`src/core/svek/GraphvizImageBuilder.ts#getDegeneratedImage`).
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { DocumentMargin } from '../../core/document-margin.js';
import { DEGENERATED_DELTA } from '../../core/svek/EntityImageDegenerated.js';
import { SIMPLE_EMPTY_SIZE } from '../../core/svek/EntityImageSimpleEmpty.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { classifierGeoAt, noteGeoAt } from './class-geo-builders.js';
import type { ClassPageGeometry } from './class-geo-geometry-types.js';
import type { ClassLeafGeo } from './class-leaf-geo.js';
import type { ClassLeafImages } from './class-leaf-image.js';
import { classDocumentMargin, documentDimsFields, documentMarginField } from './layout-ink-extent.js';

/** `EntityImageSimpleEmpty`: a block of its own size that draws nothing. */
export function emptyPageGeometry(theme: Theme): ClassPageGeometry {
  const margin = classDocumentMargin(theme);
  return {
    ...documentDimsFields({ width: SIMPLE_EMPTY_SIZE, height: SIMPLE_EMPTY_SIZE }, margin),
    ...documentMarginField(margin),
    leaves: [],
  };
}

interface Corner {
  readonly x: number;
  readonly y: number;
}

/** The leaf's corner: `EntityImageDegenerated#drawU`'s translate, inside the exporter's (`TextBlockExporter.java:284`). */
function cornerOf(margin: DocumentMargin | undefined): Corner {
  return { x: DEGENERATED_DELTA + (margin?.left ?? 0), y: DEGENERATED_DELTA + (margin?.top ?? 0) };
}

function leafGeometry(leaf: ClassLeafGeo, margin: DocumentMargin | undefined): ClassPageGeometry {
  const block = { width: leaf.width + DEGENERATED_DELTA * 2, height: leaf.height + DEGENERATED_DELTA * 2 };
  return { ...documentDimsFields(block, margin), ...documentMarginField(margin), leaves: [leaf] };
}

/** What a lone leaf's page is built from. */
interface DegeneratePage {
  readonly images: ClassLeafImages;
  readonly theme: Theme;
}

function classifierPage(
  ent: Entity,
  classifier: Classifier,
  orig: TextBlock,
  page0: DegeneratePage,
): ClassPageGeometry {
  const { images, theme } = page0;
  const margin = classDocumentMargin(theme);
  const corner = cornerOf(margin);
  const coreLeaf = images.coreLeafOf(ent, orig);
  const box = { ...corner, width: coreLeaf.width, height: coreLeaf.height };
  // `EntityImageDegenerated` draws the image itself, hidden or not, and never the border around a protected one.
  const placement = { uid: ent.getUid(), hidden: false, protectedLeaf: false, theme, coreLeaf };
  return leafGeometry(classifierGeoAt(classifier, box, placement), margin);
}

/**
 * `EntityImageDegenerated`: `ent`, the page's one leaf, {@link DEGENERATED_DELTA} from every side. `orig` is the image
 * the driver wrapped (`EntityImageDegenerated#getOrig`), which core draws when core built it.
 */
export function degeneratePageGeometry(ent: Entity, orig: TextBlock, page: DegeneratePage): ClassPageGeometry {
  const { images, theme } = page;
  const classifier = images.classifierOf(ent);
  if (classifier !== undefined) return classifierPage(ent, classifier, orig, page);
  const margin = classDocumentMargin(theme);
  const coreLeaf = images.coreLeafOf(ent, orig);
  const box = { ...cornerOf(margin), width: coreLeaf.width, height: coreLeaf.height };
  // A leaf is one of the two: a note, as a lone `TIPS` leaf has a host.
  return leafGeometry(
    noteGeoAt(box, { id: images.noteOf(ent)!.id, kind: 'note', uid: ent.getUid(), hidden: false, coreLeaf }),
    margin,
  );
}
