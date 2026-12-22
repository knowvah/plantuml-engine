/**
 * What a class diagram's three shape leaves are measured and drawn with (csq T13): the interface lollipop, the diamond of
 * an association (`<> X`, and `diamond X`, a branch) and the point of an association class. Each merges one query on the
 * diagram's builder, stored on the leaf before layout, so the sizer, the ink walk and the renderer read one answer. A
 * read that a caller's theme reaches keeps the expression it had before csq (D4).
 *
 * Upstream: `svek/image/EntityImageLollipopInterface.java:69-98`, `svek/image/EntityImageAssociation.java:66-88`,
 * `svek/image/EntityImageAssociationPoint.java:67-81`, `svek/image/EntityImageBranch.java:60-86`.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { AtomImageResolver } from '../../core/creole-atoms.js';
import type { Paint } from '../../core/paint.js';
import type { CucaSkinParam } from '../../core/skin/CucaSkinParam.js';
import { callerFont } from '../../core/style-caller-tier.js';
import { styleFont } from '../../core/style/style-reads.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import { getStyle as getPointStyle } from '../../core/svek/image/EntityImageAssociationPointStyle.js';
import { getStyle as getDiamondStyle } from '../../core/svek/image/EntityImageAssociationStyle.js';
import { getStyle as getBranchStyle } from '../../core/svek/image/EntityImageBranchStyle.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionTextBlock.js';
import { getStyle as getLollipopStyle } from '../../core/svek/image/EntityImageLollipopInterfaceStyle.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { styledPaint, styledShadowing } from './class-image-style.js';
import { LOLLIPOP_SIZE } from './class-lollipop.js';
import { resolveGuillemetOption } from './class-layout-fonts.js';
import { diagramBuilderOf } from './class-style-builders.js';

/** The merged style of one shape leaf. */
export interface ShapeLeafStyle {
  readonly styled: StyledQuery;
  /** Whether the image sets the style's `Shadowing` on its shape. */
  readonly castsShadow: boolean;
}

/** The keyword of a `diamond X` leaf, `LeafType.STATE_CHOICE` (`abel/LeafType.java:76-78`). */
const BRANCH_KEYWORD = 'diamond';

/** Whether the leaf is drawn by `EntityImageBranch`, not `EntityImageAssociation` (`GeneralImageBuilder.java:156,212`). */
export function isBranchLeaf(leaf: Pick<Classifier, 'kind' | 'usymbol'>): boolean {
  return leaf.kind === 'association' && leaf.usymbol === BRANCH_KEYWORD;
}

/** Whether one of the three images of this module draws the leaf. */
export function isShapeLeaf(leaf: Pick<Classifier, 'kind'>): boolean {
  return leaf.kind === 'lollipop' || leaf.kind === 'association' || leaf.kind === 'assoc-circle';
}

/** `getEntity().getLeafType() != LOLLIPOP_HALF && getSkinParam().shadowing(stereotype)`
 *  (`EntityImageLollipopInterface.java:101-107`). */
function lollipopCastsShadow(leaf: Classifier, entity: Entity): boolean {
  if (leaf.lollipopKind === 'half') return false;
  // `ISkinParam` leaves `shadowing` out; a class diagram's skin param is always the cuca one. Revisit this unchecked
  // cast if a lollipop entity can come from a diagram with another `ISkinParam`.
  return (entity.getSkinParam() as CucaSkinParam).shadowing(entity.getStereotype());
}

function shapeStyleOf(leaf: Classifier, entity: Entity, builder: StyleBuilder): ShapeLeafStyle | undefined {
  const styleName = getStyleName(entity.getDiagramType());
  if (leaf.kind === 'lollipop') {
    const styled = getLollipopStyle(builder, styleName, entity.getStereotype());
    return styled && { styled, castsShadow: lollipopCastsShadow(leaf, entity) };
  }
  if (leaf.kind === 'assoc-circle') {
    const styled = getPointStyle(builder, entity.getStereotype());
    return styled && { styled, castsShadow: false };
  }
  const styled = isBranchLeaf(leaf) ? getBranchStyle(builder) : getDiamondStyle(builder, styleName);
  return styled && { styled, castsShadow: true };
}

/** Stores each shape leaf's merged style; a hand-built classifier has no entity and none. */
export function annotateShapeLeafStyles(classifiers: readonly Classifier[]): void {
  for (const leaf of classifiers) {
    const builder = isShapeLeaf(leaf) ? diagramBuilderOf(leaf) : undefined;
    if (builder === undefined || leaf.entity === undefined) continue;
    const style = shapeStyleOf(leaf, leaf.entity, builder);
    if (style !== undefined) leaf.shapeStyle = style;
  }
}

type Styled = Pick<Classifier, 'shapeStyle'>;

/** `style.value(name).asColor(...)`. */
export function shapePaint(leaf: Styled, name: 'BackGroundColor' | 'LineColor', theme: Theme, legacy: Paint): Paint {
  return styledPaint(leaf.shapeStyle?.styled, name, theme, legacy);
}

/** The shape's `setDeltaShadow`, as the geometry's field; the flat path drew none. */
export function shapeShadowing(leaf: Styled, theme: Theme): { shadowing?: number } {
  if (leaf.shapeStyle?.castsShadow !== true) return {};
  const shadowing = styledShadowing(leaf.shapeStyle.styled, theme, 0) ?? 0;
  return shadowing > 0 ? { shadowing } : {};
}

/** `FontConfiguration.create(getSkinParam(), style)` (`EntityImageLollipopInterface.java:80-81`). */
export function lollipopFont(leaf: Styled, theme: Theme, legacyColor: string): FontConfiguration {
  const legacy: FontConfiguration = {
    family: theme.fontFamily,
    size: theme.fontSize,
    color: legacyColor,
    styles: new Set(),
  };
  const styled = leaf.shapeStyle?.styled;
  return styled === undefined ? legacy : callerFont({ theme, ...styled }, legacy, styleFont(styled.style));
}

/** `entity.getDisplay().create(fc, HorizontalAlignment.CENTER, getSkinParam())` (`:83`). */
export function lollipopDesc(
  text: string,
  font: FontConfiguration,
  theme: Theme,
  resolver: AtomImageResolver | undefined,
): TextBlock {
  return buildTextBlock(text, font, HorizontalAlignment.CENTER, resolver, 0, resolveGuillemetOption(theme));
}

/** The label under the circle, centred on it (`:125-131`). */
export function drawLollipopDesc(desc: TextBlock, ug: UGraphic): void {
  const width = desc.calculateDimension(ug.getStringBounder()).getWidth();
  desc.drawU(ug.apply(new UTranslate(LOLLIPOP_SIZE / 2 - width / 2, LOLLIPOP_SIZE)));
}
