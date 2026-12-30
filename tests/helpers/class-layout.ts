/**
 * What production lays a class document out as, for tests that assert on a leaf, a line or the document's size: the
 * maker's text block of each page (`class/class-text-block.ts`), and what its core svek pass holds once
 * `SvekResult#calculateDimension` has moved it. Class keeps no geometry of its own: core draws the block.
 *
 * A parsed page is laid out once (the driver consumes its diagram), and drawn once here: the first page's export is
 * kept, so reading the document's size and rendering it are the same drawing.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import { assembleSvg } from '../../src/core/assemble-svg.js';
import type { RenderFragment } from '../../src/core/dispatcher.js';
import type { TextBlock } from '../../src/core/klimt/shape/TextBlock.js';
import { MeasurerStringBounder } from '../../src/core/measurer-bounder.js';
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { Bibliotekon } from '../../src/core/svek/Bibliotekon.js';
import { DEGENERATED_DELTA, EntityImageDegenerated } from '../../src/core/svek/EntityImageDegenerated.js';
import type { SvekEdgeInput } from '../../src/core/svek/svek-edge-drawing-input.js';
import type { SvekEdgeLine } from '../../src/core/svek/svek-edge-line.js';
import { SvekResult } from '../../src/core/svek/SvekResult.js';
import type { Theme } from '../../src/core/theme.js';
import { exportTitledTextBlock } from '../../src/core/titled-text-block-export.js';
import type { ClassDiagramAST, ClassifierKind } from '../../src/diagrams/class/ast.js';
import {
  CLASS_ROUTE,
  layoutClassDocument,
  type ClassLayout,
  type ClassPageLayout,
} from '../../src/diagrams/class/class-text-block.js';

/** A leaf where core holds it: its node's box in the page's block, and the image core draws there. */
export interface ClassLeafGeo {
  readonly kind: ClassifierKind | 'note' | 'tips';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Core hides the leaf's image (`SvekResult.java:84`). */
  readonly hidden: boolean;
  /** The entity's uid (`ent0002`). */
  readonly uid: string;
  /** The page the leaf is drawn on. */
  readonly page: number;
  /** The leaf, as core holds it: a group core muted to a leaf included (`GraphvizImageBuilder.java:460-475`). */
  readonly entity: Entity;
  readonly coreLeaf: { readonly image: TextBlock; readonly width: number; readonly height: number };
}

export type NoteGeo = ClassLeafGeo & { readonly kind: 'note' | 'tips' };
export type ClassifierGeo = ClassLeafGeo & { readonly kind: ClassifierKind };

/** The svek pass of one page: its registry, and each line's input as `SvekResult` built it. */
export interface ClassPagePass {
  readonly bibliotekon: Bibliotekon;
  readonly inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>;
}

/** A laid-out class document. */
export interface ClassGeometry {
  readonly layout: ClassLayout;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  /** Every page's leaves, in `Bibliotekon#allNodes` order. */
  readonly leaves: ClassLeafGeo[];
  /** Each page's pass; none for a page core draws without a layout (an empty one, or one lone leaf). */
  readonly passes: readonly (ClassPagePass | undefined)[];
  /** The first page's block: `getTextBlock(...).calculateDimension` (`TextBlockExporter.java:171-178`). */
  readonly rawWidth: number;
  readonly rawHeight: number;
  /** The first page's document, as exported. */
  readonly totalWidth: number;
  readonly totalHeight: number;
  /** The first page's export, drawn once. */
  fragment(): RenderFragment;
}

export function isNoteGeo(leaf: ClassLeafGeo): leaf is NoteGeo {
  return leaf.kind === 'note' || leaf.kind === 'tips';
}

export function isClassifierGeo(leaf: ClassLeafGeo): leaf is ClassifierGeo {
  return !isNoteGeo(leaf);
}

export function classifierLeaves(leaves: readonly ClassLeafGeo[]): ClassifierGeo[] {
  return leaves.filter(isClassifierGeo);
}

export function noteLeaves(leaves: readonly ClassLeafGeo[]): NoteGeo[] {
  return leaves.filter(isNoteGeo);
}

/** The kind of each entity a classifier record of the document stands for. */
function kindsOf(ast: ClassDiagramAST): Map<Entity, ClassifierKind> {
  const kinds = new Map<Entity, ClassifierKind>();
  for (const page of ast.pages ?? [ast])
    for (const c of page.classifiers) if (c.entity !== undefined) kinds.set(c.entity, c.kind);
  return kinds;
}

interface LeafBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly hidden: boolean;
}

interface PageRead {
  readonly page: number;
  readonly kinds: ReadonlyMap<Entity, ClassifierKind>;
  readonly measurer: StringMeasurer;
}

const NOTE_KINDS: Partial<Record<LeafType, 'note' | 'tips'>> = { [LeafType.NOTE]: 'note', [LeafType.TIPS]: 'tips' };

/** The kind of a leaf no classifier record stands for: a note, a tips leaf, or a group core muted to a leaf. */
function recordlessKind(entity: Entity): ClassLeafGeo['kind'] {
  const leafType = entity.getLeafType();
  return (leafType === undefined ? undefined : NOTE_KINDS[leafType]) ?? 'descriptive';
}

function leafOf(entity: Entity, image: TextBlock, box: LeafBox, read: PageRead): ClassLeafGeo {
  const dim = image.calculateDimension(new MeasurerStringBounder(read.measurer));
  return {
    kind: read.kinds.get(entity) ?? recordlessKind(entity),
    ...box,
    uid: entity.getUid(),
    page: read.page,
    entity,
    coreLeaf: { image, width: dim.getWidth(), height: dim.getHeight() },
  };
}

/** `SvekResult` keeps its line inputs to itself; the tests read the ones it drew with. */
function inputsOf(result: SvekResult): ReadonlyMap<SvekEdgeLine, SvekEdgeInput> {
  return (result as unknown as { inputs?: Map<SvekEdgeLine, SvekEdgeInput> }).inputs ?? new Map();
}

function solvedLeaves(result: SvekResult, read: PageRead): ClassLeafGeo[] {
  const bibliotekon = result.getDotStringFactory().getBibliotekon();
  return bibliotekon.allNodes().map((node) => {
    const box = {
      x: node.getMinX(),
      y: node.getMinY(),
      width: node.getWidth(),
      height: node.getHeight(),
      hidden: node.isHidden(),
    };
    return leafOf(bibliotekon.getLeaf(node), node.getImage(), box, read);
  });
}

/** The page's one leaf, `DEGENERATED_DELTA` from every side (`EntityImageDegenerated#drawU`). */
function loneLeaf(page: ClassPageLayout, image: EntityImageDegenerated, read: PageRead): ClassLeafGeo[] {
  const orig = image.getOrig();
  const dim = orig.calculateDimension(new MeasurerStringBounder(read.measurer));
  const box = {
    x: DEGENERATED_DELTA,
    y: DEGENERATED_DELTA,
    width: dim.getWidth(),
    height: dim.getHeight(),
    hidden: false,
  };
  return [leafOf(page.diagram.leafs()[0]!, orig, box, read)];
}

interface PageGeometry {
  readonly leaves: ClassLeafGeo[];
  readonly pass: ClassPagePass | undefined;
}

function pageGeometry(page: ClassPageLayout, read: PageRead): PageGeometry {
  const { textBlock } = page;
  if (textBlock instanceof SvekResult) {
    const leaves = solvedLeaves(textBlock, read);
    const bibliotekon = textBlock.getDotStringFactory().getBibliotekon();
    return { leaves, pass: { bibliotekon, inputs: inputsOf(textBlock) } };
  }
  const leaves = textBlock instanceof EntityImageDegenerated ? loneLeaf(page, textBlock, read) : [];
  return { leaves, pass: undefined };
}

const SIZE = /<svg[^>]* width="([\d.]+)px" height="([\d.]+)px"/;

/**
 * Lays `ast` out as the class plugin does and reads each page's pass. `ast` is laid out once: parse again to lay out
 * again.
 */
export function layoutClass(ast: ClassDiagramAST, theme: Theme, measurer: StringMeasurer): ClassGeometry {
  const layout = layoutClassDocument(ast, theme, measurer, undefined);
  const [first] = layout.pages;
  if (first === undefined) throw new Error('a class document without a page');
  const raw = first.textBlock.calculateDimension(new MeasurerStringBounder(measurer));
  let exported: RenderFragment | undefined;
  const fragment = (): RenderFragment => (exported ??= exportTitledTextBlock(first, CLASS_ROUTE, theme));
  const size = (): readonly [number, number] => {
    const found = SIZE.exec(assembleSvg(fragment()));
    if (found === null) throw new Error('the class document has no size');
    return [Number(found[1]), Number(found[2])];
  };
  const kinds = kindsOf(ast);
  // The export draws the page, which is when `SvekResult` builds its line inputs.
  fragment();
  const pages = layout.pages.map((page, index) => {
    if (index > 0) page.textBlock.calculateDimension(new MeasurerStringBounder(measurer));
    return pageGeometry(page, { page: index, kinds, measurer });
  });
  return {
    layout,
    theme,
    measurer,
    leaves: pages.flatMap((page) => page.leaves),
    passes: pages.map((page) => page.pass),
    rawWidth: raw.getWidth(),
    rawHeight: raw.getHeight(),
    get totalWidth() {
      return size()[0];
    },
    get totalHeight() {
      return size()[1];
    },
    fragment,
  };
}

/** The first page of `geo` as the plugin renders it, with the theme it was laid out with. */
export function renderClass(geo: ClassGeometry, _theme?: Theme): RenderFragment {
  return geo.fragment();
}
