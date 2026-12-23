/**
 * The `Untranslated` arm of `SvekResult#drawU`: what a node draws around itself once its image is drawn, in the arrow
 * style's line colour and never hidden with the node.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:75-91, 111-115
 */
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { HColorGradient } from '../klimt/color/HColorGradient.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import { Back } from '../klimt/Back.js';
import { Fore } from '../klimt/Fore.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { noGradient } from '../paint.js';
import { NullPointerException } from '../real/AbstractReal.js';
import { StyleQueries } from '../style/StyleQueries.js';
import { getStyleName } from './diagram-type-style-name.js';
import { EntityImageProtected } from './EntityImageProtected.js';
import { paintOf } from './svek-edge-input.js';
import type { SvekNode } from './SvekNode.js';
import type { SvekSkinParam } from './svek-skin-param.js';

export interface UntranslatedContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
}

/** `HColors.noGradient(style2.value(PName.LineColor).asColor(...))`. @see SvekResult.java:75-79 */
function borderColorOf({ diagramType, skinParam }: UntranslatedContext): HColorOrPaint {
  const signature = StyleQueries.ARROW.add(getStyleName(diagramType)).withStereotype(undefined);
  const style = skinParam.getCurrentStyleBuilder().getMergedStyle(signature);
  if (style === undefined) throw new NullPointerException('NullPointerException: no arrow style merged');
  const paint = paintOf(style.value('LineColor').asColor(skinParam.getIHtmlColorSet()));
  if (paint instanceof HColorSimple) return paint;
  return noGradient(paint instanceof HColorGradient ? paint.asPaint() : paint);
}

/** Draws nothing for a node whose image is no `Untranslated`. @see SvekResult.java:87-88 */
export function drawUntranslated(ug: UGraphic, node: SvekNode, ctx: UntranslatedContext): void {
  const image = node.getImage();
  if (!(image instanceof EntityImageProtected)) return;

  const bordered = ug
    .apply(new Fore(borderColorOf(ctx)))
    .apply(new Back('none'))
    .apply(UStroke.simple());
  image.drawUntranslated(bordered, node.getMinX(), node.getMinY());
}
