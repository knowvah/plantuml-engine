/**
 * `GeneralImageBuilder#createEntityImageBlockInternal`'s last chain: the Problem Frames image of a `DOMAIN` or
 * `REQUIREMENT` leaf, with the reads each image's constructor makes off its `Entity` and skin param.
 *
 * The border and background colours and the border thickness are each image's own defaults: the legacy
 * `skinparam domainBorderColor` family (`ColorParam`, `LineParam`) is not read.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:242-262
 */
import { ColorType } from '../abel/ColorType.js';
import type { Entity } from '../abel/Entity.js';
import { FontParam } from '../abel/ISkinParam.js';
import { LeafType } from '../abel/LeafType.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { toSvgHex } from '../klimt/color/HColorSet.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { UStroke } from '../klimt/UStroke.js';
import { UnsupportedOperationException } from '../real/AbstractReal.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import type { LeafImageSkinParam } from '../svek/image/AbstractEntityImage.js';
import { asPaintColor, fontParamConfigurationOf, mergedStyleOf } from '../svek/image/leaf-image-support.js';
import type { DescdiagramBoxParams } from './descdiagram-common.js';
import { EntityImageDesignedDomain } from './EntityImageDesignedDomain.js';
import { EntityImageDomain } from './EntityImageDomain.js';
import { EntityImageMachine } from './EntityImageMachine.js';
import { EntityImageRequirement, REQUIREMENT_STYLE_SIGNATURE } from './EntityImageRequirement.js';

/** `ColorParam.<image>Background(HColors.WHITE)` / `<image>Border(HColors.BLACK)`. @see ColorParam.java:73-76 */
const PROBLEM_FRAMES_BACKGROUND = '#FFFFFF';
const PROBLEM_FRAMES_BORDER = '#000000';
/** `UStroke.withThickness(1.5)`, every box image's default `getStroke()` (e.g. `EntityImageDomain.java:90-97`). */
const PROBLEM_FRAMES_STROKE = 1.5;

/** The images a domain or requirement leaf draws. */
export type ProblemFramesImage =
  EntityImageDomain | EntityImageMachine | EntityImageDesignedDomain | EntityImageRequirement;

/** `getEntity().getColors().getColor(type)`, else the image's default. */
function ownColorOr(leaf: Entity, type: ColorType, fallback: string): HColorOrPaint {
  const color = leaf.getColors().getColor(type);
  return color === undefined ? fallback : asPaintColor(color);
}

/** `stereo` is null for no stereotype and for one with no label (e.g. `EntityImageDomain.java:76-81`). */
function stereoLabelsOf(stereotype: Stereotype | undefined, skinParam: LeafImageSkinParam) {
  if (stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === undefined) return undefined;
  return stereotype.getLabels(skinParam.guillemet());
}

/** A box image's constructor reads, with its two `FontParam`s. @see EntityImageMachine.java:70-83 */
function boxParams(
  leaf: Entity,
  skinParam: LeafImageSkinParam,
  nameFont: FontParam,
  stereoFont: FontParam,
): DescdiagramBoxParams {
  const stereotype = leaf.getStereotype();
  return {
    display: leaf.getDisplay().asList().join('\n'),
    stereoLabels: stereoLabelsOf(stereotype, skinParam),
    nameFont: bridgeFontConfiguration(fontParamConfigurationOf(skinParam, nameFont, stereotype)),
    stereoFont: bridgeFontConfiguration(fontParamConfigurationOf(skinParam, stereoFont, stereotype)),
    borderColor: PROBLEM_FRAMES_BORDER,
    backColor: ownColorOr(leaf, ColorType.BACK, PROBLEM_FRAMES_BACKGROUND),
    stroke: UStroke.withThickness(PROBLEM_FRAMES_STROKE),
    guillemet: skinParam.guillemet(),
    isHidden: () => leaf.isHidden(),
  };
}

/** `new EntityImageDomain(leaf, letter)`: both fonts are the designed domain's (`EntityImageDomain.java:74, 81`). */
function domainImage(leaf: Entity, skinParam: LeafImageSkinParam, letter: string): EntityImageDomain {
  const stereotype = leaf.getStereotype();
  // `stereotype.getHtmlColor()` on a null stereotype (`EntityImageDomain.java:83`): the jar crashes here.
  if (stereotype === undefined)
    throw new Error('NullPointerException: Cannot invoke "Stereotype.getHtmlColor()" because "stereotype" is null');
  const color = stereotype.getHtmlColor();
  return new EntityImageDomain({
    ...boxParams(leaf, skinParam, FontParam.DESIGNED_DOMAIN, FontParam.DESIGNED_DOMAIN_STEREOTYPE),
    letter,
    tagBackColor: color === undefined ? undefined : toSvgHex(color),
  });
}

/** `new EntityImageRequirement(leaf)`. @see EntityImageRequirement.java:77-95, 126-135 */
function requirementImage(leaf: Entity, skinParam: LeafImageSkinParam): EntityImageRequirement {
  const stereotype = leaf.getStereotype();
  const hasLabel = stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) !== undefined;
  return new EntityImageRequirement({
    display: leaf.getDisplay().asList().join('\n'),
    stereoLabel: hasLabel ? stereotype.getLabel(skinParam.guillemet()) : undefined,
    style: mergedStyleOf(REQUIREMENT_STYLE_SIGNATURE.withStereotype(stereotype), skinParam.getCurrentStyleBuilder()),
    stereoFont: bridgeFontConfiguration(
      fontParamConfigurationOf(skinParam, FontParam.REQUIREMENT_STEREOTYPE, stereotype),
    ),
    lineColor: ownColorOr(leaf, ColorType.LINE, PROBLEM_FRAMES_BORDER),
    backColor: ownColorOr(leaf, ColorType.BACK, PROBLEM_FRAMES_BACKGROUND),
    guillemet: skinParam.guillemet(),
    isHidden: () => leaf.isHidden(),
  });
}

/** The letter of a plain domain's tag, in upstream's order. @see GeneralImageBuilder.java:249-260 */
function typeLetterOf(stereotype: Stereotype | undefined): string {
  if (stereotype?.isLexicalOrGiven() === true) return 'X';
  if (stereotype?.isCausal() === true) return 'C';
  if (stereotype?.isBiddableOrUncertain() === true) return 'B';
  return 'P';
}

/** The `DOMAIN` arms: machine or specification, designed or solved, then a plain domain with its letter. */
function domainImageOf(leaf: Entity, skinParam: LeafImageSkinParam): ProblemFramesImage {
  const stereotype = leaf.getStereotype();
  if (stereotype?.isMachineOrSpecification() === true)
    return new EntityImageMachine(boxParams(leaf, skinParam, FontParam.MACHINE, FontParam.MACHINE_STEREOTYPE));
  if (stereotype?.isDesignedOrSolved() === true)
    return new EntityImageDesignedDomain(
      boxParams(leaf, skinParam, FontParam.DESIGNED_DOMAIN, FontParam.DESIGNED_DOMAIN_STEREOTYPE),
    );
  return domainImage(leaf, skinParam, typeLetterOf(stereotype));
}

/**
 * Upstream's one `else if` chain tests the leaf type in every arm: machine or specification, designed or solved, any
 * requirement, lexical or given (`X`), causal (`C`), biddable or uncertain (`B`), any domain (`P`), else
 * `UnsupportedOperationException`. A leaf has one type, so the domain arms are {@link domainImageOf} (split for the
 * complexity cap) and a requirement is asked first.
 * @see GeneralImageBuilder.java:242-262
 */
export function problemFramesImageOf(leaf: Entity, skinParam: LeafImageSkinParam): ProblemFramesImage {
  const leafType = leaf.getLeafType();
  if (leafType === LeafType.REQUIREMENT) return requirementImage(leaf, skinParam);
  if (leafType === LeafType.DOMAIN) return domainImageOf(leaf, skinParam);
  throw new UnsupportedOperationException(String(leafType));
}
