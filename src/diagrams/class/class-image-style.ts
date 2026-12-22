/**
 * The merged styles a class-like leaf's image reads (csq D3): `EntityImageClass`'s two on the entity's builder and
 * `EntityImageClassHeader`'s on the diagram's. Stored on the classifier once per render and copied to its geometry, so the
 * sizer and the renderer read one answer.
 *
 * Each read passes the value it had before csq as `legacy`: the answer under a caller theme for a property the document
 * left at the skin's (D4, `style-caller-tier.ts`), and for a hand-built classifier with no core entity.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClass.java:88-104,166-245
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import { asDrawable } from '../../core/klimt/color/background-relative-color.js';
import { HColorAutomagic } from '../../core/klimt/color/HColorAutomagic.js';
import { HColorScheme } from '../../core/klimt/color/HColorScheme.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import type { Paint } from '../../core/paint.js';
import { callerPaint, callerValue } from '../../core/style-caller-tier.js';
import { stylePaint } from '../../core/style/style-reads.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import {
  getStyleGeneric,
  getStyleHeader as getStyleName,
  getStyleSpot,
} from '../../core/svek/image/EntityImageClassHeaderStyle.js';
import { getStyle, getStyleHeader } from '../../core/svek/image/EntityImageClassStyle.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import { diagramBuilderOf, entityBuilderOf } from './class-style-builders.js';
import { scopedPaint } from './renderer-classifier-scoped-colors.js';

/** The styles of one class-like leaf. */
export interface ClassImageStyles {
  /** `EntityImageClass#getStyle` (`EntityImageClass.java:166-170`): the box and the members' font. */
  readonly style: StyledQuery;
  /** `EntityImageClass#getStyleHeader` (`:172-176`): the header's background. */
  readonly styleHeader: StyledQuery;
  /** `EntityImageClassHeader`'s `styleHeader` (`EntityImageClassHeader.java:99-101`): the name's font and wrap width. */
  readonly styleName: StyledQuery;
  /** `styleGeneric` (`EntityImageClassHeader.java:142-144`): the generic box's fill and border. */
  readonly styleGeneric: StyledQuery;
  /** `getCircledCharacter`'s style (`:184-188`): the spot's fill, border and letter colour. */
  readonly styleSpot: StyledQuery;
}

function headerStylesOf(
  entity: Entity,
  diagram: StyleBuilder,
): Pick<ClassImageStyles, 'styleName' | 'styleGeneric' | 'styleSpot'> | undefined {
  const styleName = getStyleName(diagram, entity.getStereotype(), entity.getStereostyles());
  const styleGeneric = getStyleGeneric(diagram, entity.getStereotype(), entity.getStereostyles());
  const leafType = entity.getLeafType();
  const styleSpot = leafType === undefined ? undefined : getStyleSpot(diagram, leafType);
  if (styleName === undefined || styleGeneric === undefined || styleSpot === undefined) return undefined;
  return { styleName, styleGeneric, styleSpot };
}

function stylesOf(classifier: Classifier): ClassImageStyles | undefined {
  const { entity } = classifier;
  const own = entityBuilderOf(classifier);
  const diagram = diagramBuilderOf(classifier);
  if (entity === undefined || own === undefined || diagram === undefined) return undefined;
  const style = getStyle(own, entity.getStereotype(), entity.getStereostyles());
  const styleHeader = getStyleHeader(own, entity.getStereotype(), entity.getStereostyles());
  const parts = headerStylesOf(entity, diagram);
  if (style === undefined || styleHeader === undefined || parts === undefined) return undefined;
  return { style, styleHeader, ...parts };
}

/** Stores each class-like leaf's {@link ClassImageStyles} on the AST. */
export function annotateClassImageStyles(classifiers: readonly Classifier[]): void {
  for (const classifier of classifiers) {
    if (!LIKE_CLASS_KINDS.has(classifier.kind)) continue;
    const styles = stylesOf(classifier);
    if (styles !== undefined) classifier.classStyles = styles;
  }
}

/** The colour `ug.apply` is given; one that depends on what lies behind it is resolved with the document
 *  (`AbstractCommonUGraphic.java:121-140`, `resolveDocumentColors`). */
export function paintOf(style: Style, name: PName): Paint | undefined {
  return stylePaint(style, name) ?? relativePaint(style, name);
}

/** The spelling of a colour that depends on what lies behind it, `undefined` for any other. */
export function relativePaint(style: Style | undefined, name: PName): string | undefined {
  const color = style?.value(name).asColor(HColorSet.instance());
  return color instanceof HColorAutomagic || color instanceof HColorScheme ? (asDrawable(color) as string) : undefined;
}

/** `style.value(name).asColor(...)`, under the caller tier (csq D4). */
export function styledPaint(styled: StyledQuery | undefined, name: PName, theme: Theme, legacy: Paint): Paint {
  if (styled === undefined) return legacy;
  const paint = paintOf(styled.style, name);
  return callerPaint({ theme, ...styled }, name, legacy, paint === undefined ? legacy : scopedPaint(paint));
}

/** `style.value(name).asDouble()`. */
export function styledNumber(styled: StyledQuery | undefined, name: PName, theme: Theme, legacy: number): number {
  if (styled === undefined) return legacy;
  return callerValue({ theme, ...styled }, name, legacy, styled.style.value(name).asDouble());
}

/** `getStyle().getShadowing()` (`EntityImageClass.java:197`). */
export function styledShadowing(
  styled: StyledQuery | undefined,
  theme: Theme,
  legacy: number | undefined,
): number | undefined {
  if (styled === undefined) return legacy;
  return callerValue<number | undefined>({ theme, ...styled }, 'Shadowing', legacy, styled.style.getShadowing());
}

/** `getStyle().getStroke(...)`'s dash (`EntityImageClass.java:215`), `undefined` for a solid line; the flat path had none. */
export function styledDash(styled: StyledQuery | undefined, theme: Theme): ReturnType<UStroke['getDasharraySvg']> {
  if (styled === undefined) return undefined;
  const dash = styled.style.getStroke().getDasharraySvg();
  return callerValue({ theme, ...styled }, 'LineStyle', undefined, dash);
}
