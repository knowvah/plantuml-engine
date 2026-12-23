/**
 * Class diagram layout: the page's records measured, the core diagram laid out through the core svek driver
 * (`class-svek-pass.ts`), and the solved pass read back as the geometry class's renderer draws.
 *
 * No DOM, no SVG. Sizing is in `class-layout-helpers.ts`, the geometry types in `class-geo-types.ts`.
 */

import type { ClassDiagramAST, Classifier } from './ast.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { isDisplayPositionedNull } from '../../core/annotations/index.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { EntityImageDegenerated } from '../../core/svek/EntityImageDegenerated.js';
import { EntityImageSimpleEmpty } from '../../core/svek/EntityImageSimpleEmpty.js';
import { portionShown } from './class-visibility.js';
import { collapseEmptyNamespacesFinal } from './class-namespace.js';
import { measureClassifier, type MeasuredClassifier } from './class-layout-helpers.js';
import { measureCircleInterface } from './class-layout-leaf-shapes.js';
import { ClassLeafImages } from './class-leaf-image.js';
import { classDocumentMargin, documentDimsFields, documentMarginField } from './layout-ink-extent.js';
import { shiftLeafGeo, shiftNamespaceGeo } from './class-layout-shift.js';
import { applyTopUrlToClassifiers } from './class-url.js';
import { degeneratePageGeometry, emptyPageGeometry } from './class-geo-builders-degenerate.js';
import type { ClassGeometry } from './class-geo-types.js';
import type { ClassSvekPass } from './class-svek-lines.js';
import { layoutClassPass, type ClassPassInput, type PlacedPass } from './class-svek-pass.js';
import { layoutMultiPage } from './class-layout-multipage.js';

export { formatMemberText, ROW_TEXT_LEFT_MARGIN } from './class-layout-helpers.js';
export {
  isNoteGeo,
  isClassifierGeo,
  classifierLeaves,
  noteLeaves,
  type ClassifierGeo,
  type NamespaceGeo,
  type ClassGeometry,
  type JsonBodyItem,
  type ClassLeafGeo,
} from './class-geo-types.js';

export { layoutMultiPage };
export { classPageAst, classPageCount, sliceClassGeometryPage } from './class-layout-multipage.js';

function measureLeaf(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  suppress: { fields: boolean; methods: boolean },
  sprites: ClassDiagramAST['sprites'],
): MeasuredClassifier {
  if (classifier.kind === 'circle') return measureCircleInterface(classifier, theme, measurer, sprites);
  return measureClassifier(classifier, theme, measurer, suppress, sprites);
}

/**
 * Pre-measure every classifier, each compartment suppressed when core's `showPortion` hides it
 * (`EntityImageClass.java:90-91`, `EntityImageObject.java:109`): every hide/show portion command, in source order,
 * with `hide empty members` already split into its two portions (`CommandHideShowByGender.java:267-279`).
 */
export function preMeasureClassifiers(
  ast: ClassDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): Map<string, MeasuredClassifier> {
  const measuredMap = new Map<string, MeasuredClassifier>();
  for (const classifier of ast.classifiers) {
    const suppress = {
      fields: !portionShown(classifier, EntityPortion.FIELD),
      methods: !portionShown(classifier, EntityPortion.METHOD),
    };
    measuredMap.set(classifier.id, measureLeaf(classifier, theme, measurer, suppress, ast.sprites));
  }
  return measuredMap;
}

/** The page's records as they are drawn: an empty group is a leaf by now, and `skinparam topurl` is known here only. */
export function drawnPage(ast: ClassDiagramAST, theme: Theme): ClassDiagramAST {
  const page = collapseEmptyNamespacesFinal(ast);
  const classifiers = applyTopUrlToClassifiers(page.classifiers, theme.topurl);
  return classifiers === page.classifiers ? page : { ...page, classifiers: [...classifiers] };
}

function linePass(placed: PlacedPass, input: ClassPassInput, shift: ClassSvekPass['shift']): ClassSvekPass {
  const { pass, restore } = placed;
  const { diagram, measurer } = input;
  return {
    ...pass,
    measurer,
    untranslated: { diagramType: diagram.getDiagramType(), skinParam: diagram.getSkinParam() },
    nodeOfUid: new Map([...pass.entityOf].map(([node, entity]) => [entity.getUid(), node])),
    shift,
    pageY: 0,
    restore,
  };
}

function solvedGeometry(placed: PlacedPass, input: ClassPassInput): ClassGeometry {
  const margin = classDocumentMargin(input.theme);
  const { block, leaves, namespaces } = placed;
  // The exporter translates by the style's margin (`TextBlockExporter.java:284`); under a mainframe the chrome does.
  const inside = input.mainframe ? undefined : margin;
  const dx = placed.shift.dx + (inside?.left ?? 0);
  const dy = placed.shift.dy + (inside?.top ?? 0);
  return {
    ...documentDimsFields(block, margin),
    ...documentMarginField(inside),
    leaves: leaves.map((leaf) => shiftLeafGeo(leaf, dx, dy)),
    namespaces: namespaces.map((ns) => shiftNamespaceGeo(ns, dx, dy)),
    passes: [linePass(placed, input, { dx, dy })],
  };
}

/** One page at 1x, with its own `scale ...` directive for the exporter. */
export function layoutSinglePage(ast: ClassDiagramAST, theme: Theme, measurer: StringMeasurer): ClassGeometry {
  return { ...pageGeometry(ast, theme, measurer), ...scaleField(ast) };
}

/** A solved pass, or the image core draws without one. */
function pageGeometry(ast: ClassDiagramAST, theme: Theme, measurer: StringMeasurer): ClassGeometry {
  const page = drawnPage(ast, theme);
  const { diagram } = ast;
  const measured = preMeasureClassifiers(page, theme, measurer);
  const images = new ClassLeafImages({ ast: page, theme, measurer, measured });
  const mainframe = ast.annotations !== undefined && !isDisplayPositionedNull(ast.annotations.mainFrame);
  const input = { ast: page, diagram, images, theme, measurer, mainframe };
  const placed = layoutClassPass(input);
  if (placed instanceof EntityImageSimpleEmpty) return emptyPageGeometry(theme);
  // Core answers this image for a page of exactly one leaf (`GraphvizImageBuilder.java:229-237`).
  if (placed instanceof EntityImageDegenerated) return degeneratePageGeometry(diagram.leafs()[0]!, images, theme);
  return solvedGeometry(placed, input);
}

/** The page's `scale ...` directive, for the exporter to resolve (`UgDiagram#getExporter` hands `getScale()` on). */
export function scaleField(ast: ClassDiagramAST): Pick<ClassGeometry, 'scale'> {
  return ast.scale === undefined ? {} : { scale: ast.scale };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Lay out a class diagram using the dot layout engine (synchronous).
 *
 * When the source contained `newpage` (`ast.pages` set — see ast.ts), each
 * page is laid out independently via `layoutSinglePage` and stacked
 * vertically (`layoutMultiPage`); otherwise laid out directly.
 *
 * The geometry is at 1x, whatever `scale` or `dpi` say: the exporter multiplies the composed document once
 * (`core/TextBlockExporter.java:171-178`), so the directive rides along unresolved ({@link scaleField}).
 *
 * Two style sources: `skinTheme` styles the classifiers, clusters and notes laid out here; the links, and the notes core
 * draws, take their styles from `ast.diagram`'s own skin params. A theme edited after the parse restyles the first only,
 * so a caller's theme goes in as config lines before it.
 *
 * Lays `ast.diagram` out once: the qualifier boxes stay on its entities (`Kal`), so parse again to lay out again.
 *
 * @param ast       - Parsed class diagram AST, not laid out before.
 * @param skinTheme - Visual theme for font metrics and sizing.
 * @param measurer - Text measurement implementation.
 * @param laterPageThemes - The theme of each page after the first; `theme` where one is absent.
 * @returns        Pixel geometry of the leaves and namespaces, and the solved passes core draws the lines from.
 */
export function layoutClass(
  ast: ClassDiagramAST,
  skinTheme: Theme,
  measurer: StringMeasurer,
  laterPageThemes: readonly Theme[] = [],
): ClassGeometry {
  // unwind2-S11: a cluster title reads the diagram's own `sprite` map
  // through its skin param (`StripeSimple.java:229`), `Theme#sprites` here.
  const withSprites = (t: Theme): Theme => (ast.sprites === undefined ? t : { ...t, sprites: ast.sprites });
  const theme = withSprites(skinTheme);
  return ast.pages !== undefined
    ? layoutMultiPage(ast.pages, [theme, ...laterPageThemes.map(withSprites)], measurer)
    : layoutSinglePage(ast, theme, measurer);
}
