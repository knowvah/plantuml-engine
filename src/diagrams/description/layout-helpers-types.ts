/**
 * The geometry description's layout hands its renderer: types and constants only.
 */

import type { Warning } from '../../core/warning/Warning.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import type { EntitySizing } from '../../core/svek/image/LeafSizingSubject.js';
import type { DescriptionEntityStyle } from './description-entity-style.js';
import type { DescriptionLeafType, StereotypeSpriteRef } from './ast.js';
import type { JsonNode } from '../../core/command/JsonNode.js';
import type { BodierMap } from '../../core/cucadiagram/BodierMap.js';
import type { USymbol } from '../../core/descriptive-keywords.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { ScaleSpec } from '../../core/scale-command.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { InkBox } from '../../core/annotations/body-ink.js';
import type { OpaleDirection, OpalePoint } from '../../core/svek/image/Opale.js';
import type { SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import type { MyElkDrawing } from '../../core/elk/MyElkDrawing.js';

/** The ELK maker's drawing (`MyElkDrawing.java:88-352`), see `DescriptionGeometry.elk`. */
export type DescriptionElkDrawing = MyElkDrawing;

// ---------------------------------------------------------------------------
// Public output node type
// ---------------------------------------------------------------------------

export interface DescriptionNodeGeo {
  /** The written id, or the qualified name where two entities share it (`description-node-geo.ts#geoIdOf`). */
  id: string;
  /** `Entity#getUid()`: the `id` of the entity's or the cluster's `<g>`. */
  uid: string;
  /** `Entity#getName()`: the quark's own name. */
  name: string;
  /** `Entity#getQuark().getQualifiedName()`: `data-qualified-name`. */
  qualifiedName: string;
  /** `Entity#getQuark().toStringPoint()`: the path in the namespace tree, which names the element in xdot (ADR-004). */
  path: string;
  /** Upstream USymbol shape — drives render dispatch in T6. */
  symbol: USymbol;
  display: string;
  x: number;
  y: number;
  width: number;
  height: number;
  children: DescriptionNodeGeo[];
  /** `DescriptiveNode.entityStyle`, for the renderer. */
  entityStyle?: DescriptionEntityStyle;
  /** `DescriptiveNode.leafType`: the renderer draws this leaf's own image (`description-entity-image.ts`). */
  leafType?: DescriptionLeafType;
  /** The core image that draws this leaf whole (a node-style link's label). */
  image?: TextBlock;
  /** `DescriptiveNode.jsonValue`, for the json image. */
  jsonValue?: JsonNode;
  /** `DescriptiveNode.groupType`: the cluster has no `USymbol` (`renderer-cluster.ts#buildCluster`). */
  groupType?: 'domain' | 'requirement';
  /** `DescriptiveNode.mapBodier`, for the map image. */
  mapBodier?: BodierMap;
  /** `DescriptiveNode.naturalAlignment`. */
  naturalAlignment?: 'left' | 'right';
  /** `DescriptiveNode.entitySizing`, so the renderer draws the wrap and floor the sizer measured. */
  entitySizing?: EntitySizing;
  /** G1 I5b: ALL stereotype tags, in source order (see
   *  `DescriptiveNode.stereotype`'s doc comment). */
  stereotype?: readonly string[];
  /** The FULL stereotype list, set only when `hide stereotype` filtered {@link stereotype} down. Upstream
   *  styles an element from the whole `entity.getStereotype()` (`EntityImageDescription.java:151-159`:
   *  `getStyleQuery().withStereotype(stereotype)`) and filters only the PRINTED labels through
   *  `portionShower.getVisibleStereotypeLabels(entity)` (`:193`). Renderers resolve style keys from
   *  `styleStereotype ?? stereotype`; `stereotype` stays the printed list. */
  styleStereotype?: readonly string[];
  /** The `<<$name>>` sprite half of that same run, copied straight through
   *  from `DescriptiveNode.stereotypeSprite` so the renderer can resolve the
   *  SAME sprite the sizer measured (`planning/sizer-renderer-parity.md`). */
  stereotypeSprite?: StereotypeSpriteRef;
  /** Resolved inline `[[url{tooltip}]]` (`Entity#getUrl99`), built once at the layout seam from
   *  `DescriptiveNode.url` with `UrlBuilder(topurl, STRICT)`; a plain object because `Url` keeps private fields.
   *  Set on leaves AND containers (`EntityImageDescription.java:139`; cluster headers consume it later). */
  url?: { readonly url: string; readonly tooltip: string };
  /** Raw inline color/style override string (`#orange;line:blue`,
   *  `#line.dashed`), verbatim from `DescriptiveNode.color` — parsed at
   *  render time by `renderer-entity.ts#parseColorOverride` (mirrors
   *  upstream `Colors`, klimt/color/Colors.java — see that parser's own
   *  doc comment for the token grammar and what is/isn't ported). */
  color?: string;
  /** `DescriptiveNode.declaredAsGroup`: a braced container, which an empty one stays (`GraphvizImageBuilder.java:425-427`
   *  mutes it to an `EMPTY_PACKAGE` leaf). */
  declaredAsGroup?: true;
  /** `EntityImagePort#upPosition()` (`EntityImagePort.java:76-82`), on a port only: its label is drawn above. */
  portLabelAbove?: boolean;
  /** `Entity#isHidden()`: laid out and measured, not drawn (`SvekResult.java:82-91`, `Cluster.java:300-302`). */
  hidden?: true;
  /** A note's connector, when core folded its one link into it (`core/svek/solved-opales.ts#opalesOf`).
   *  @see ~/git/plantuml/.../svek/image/EntityImageNote.java:207-243 */
  opale?: { direction: OpaleDirection; pp1: OpalePoint; pp2: OpalePoint };
}

// ---------------------------------------------------------------------------
// Axis-aligned bounding box (internal utility)
// ---------------------------------------------------------------------------

export interface Bbox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ---------------------------------------------------------------------------
// Top-level layout result
// ---------------------------------------------------------------------------

// Code review: the renderer takes the sizes as given and does not measure again. Revisit if a geometry is ever drawn
// with another measurer than the one that laid it out.
export interface DescriptionGeometry {
  totalWidth: number;
  totalHeight: number;
  /**
   * codd-T4: `true` iff the layout took the `EntityImageDegenerated` path
   * (`GraphvizImageBuilder.java:211-222`, `DotData#isDegeneratedWithFewEntities`,
   * `dot/DotData.java:69-71`), whose predicate counts the entities, groups and
   * links a `remove` hides. The renderer cannot recover it from the surviving
   * geometry (a lone surviving leaf beside removed ones is NOT degenerate).
   */
  degenerate?: true;
  nodes: DescriptionNodeGeo[];
  /**
   * The parsed diagram the layout ran on, carried as `seed` is: the xdot output reads what a reader can ask of
   * an element from it (`description-xdot.ts`, #422). No layout math and no SVG drawing reads it. Absent only
   * on a geometry that is built by hand.
   */
  diagram?: DescriptionDiagram;
  /** The solved svek pass, whose lines core draws. Absent for a degenerate leaf and for the ELK maker. */
  lines?: SolvedSvekPass;
  /**
   * cdd8 T3b: present iff `!pragma layout elk` took the ELK maker
   * (`CucaDiagram.java:478-479`). The laid-out `MyElkDrawing` (`MyElkDrawing
   * .java:88-352`) stands in for `SvekResult`; `nodes` is
   * empty then. `renderDescription` draws it and sizes the document from
   * `MyElkDrawing#calculateDimension`.
   */
  elk?: DescriptionElkDrawing;
  /**
   * lgm-T1c: the margin-less block `DiagramChromeFactory.create` is handed
   * (`SvekResult#calculateDimension`, `svek/SvekResult.java:130-135`: ink +
   * 15), and -- under a `mainframe` only -- the `LimitFinder` ink of the
   * UN-normalized svek body (`decorateWithFrame` never reaches
   * `calculateDimension`, `DiagramChromeFactory.java:278-337`). Absent for a
   * degenerate single-leaf geometry. Mirrors `state-geo-types.ts`.
   */
  preChromeWidth?: number;
  preChromeHeight?: number;
  frameInk?: InkBox;
  /** T17 seed thread — see `DescriptionDiagramAST.seed`'s doc comment.
   *  Copied straight through from the AST by `layout.ts`; no layout math
   *  reads it. Consumed by `renderDescription`'s `UGraphicSvg.build` call. */
  seed?: bigint;
  /**
   * SI5b+E2r T7 write-set expansion (journaled, additive-only, same
   * pattern as `seed` above): the diagram's `sprite $name {...}` registry
   * (T4, `ast.sprites`), copied straight through by `layout.ts` — no
   * layout math reads it (D9 measurement already resolved sprite DIMS via
   * `leaf-sizing.ts`'s `SpriteDimsLookup` param, seam (b)). Consumed only
   * at render time (`renderer.ts` -> `renderer-entity.ts#drawEntity` ->
   * `render-atoms.ts`) to resolve `<$name>` atoms to actual tinted PNGs.
   * `SyncPlugin#render(geo, theme)`'s two-arg contract has no `ast`
   * param — this mirrors `seed`'s own established precedent for getting
   * AST-only data to the render phase through `geo` instead.
   */
  sprites?: SpriteRegistry;
  /**
   * Mission G1 I-scale write-set expansion (journaled, additive-only,
   * same pattern as `seed`/`sprites` above): the diagram's `scale ...`
   * directive (`DescriptiveNode`'s sibling field, `ast.ts`'s `scale` doc
   * comment), copied straight through by `layout.ts` -- no layout math
   * reads it (scale is an SVG-emission-time concern only). Consumed only
   * by `renderer.ts#renderDescription`, which resolves it to a clamped
   * numeric factor (`scale-command.ts#resolveScaleFactor`) against the
   * diagram's own unscaled document dimension.
   */
  scale?: ScaleSpec;
  /**
   * cdd3-T28 (E3-9): the measurer that sized this layout, stashed by
   * `descriptionPlugin.layoutSync` so `render(geo, theme)` draws text with
   * the SAME one -- upstream builds and draws every image through a single
   * `StringBounder` (`svek/GeneralImageBuilder.java`, `SvekResult#drawU`).
   * Same seam as `class/index.ts#layoutSync`'s `measurer` field. Absent on
   * hand-built geometries, where `renderDescription` keeps its default.
   */
  measurer?: StringMeasurer;
  /**
   * lgm-T1c: the diagram carries title/legend/caption/header/footer/
   * mainframe chrome. `descriptionPlugin.render` then hands `src/index.ts` a
   * `RenderFragment` (the klimt document unwrapped, with
   * {@link preChromeWidth}/{@link frameInk}) instead of a `CompleteSvg`, so chrome
   * is composed around the margin-less block as `UgDiagram#getExporter`
   * does (`UgDiagram.java:124-128`); an unchromed diagram stays a complete
   * document, byte for byte.
   */
  chromed?: true;
  /** `DescriptionDiagramAST.smetanaDrawOrder`. */
  smetanaDrawOrder?: boolean;
  /** `!pragma svginteractive true` on the page. */
  svgInteractive?: boolean;
  /** `TitledDiagram#getWarnings()`, drawn as the banner above the block. */
  warnings?: readonly Warning[];
}
