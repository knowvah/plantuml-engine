/**
 * `EntityImageStateEmptyDescription` — a state with no body under `hide empty description`: one rounded box with its
 * name centred both ways, no separator line. It opens no group, and paints from the `name` zone's style.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateEmptyDescription.java:45-86
 */
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import type { Url } from '../../url/Url.js';
import { ENTITY_IMAGE_MARGIN } from '../IEntityImage.js';
import { EntityImageStateCommon } from './EntityImageStateCommon.js';

/** @see EntityImageStateEmptyDescription.java:47-48 */
const MIN_WIDTH = 50;
const MIN_HEIGHT = 40;

/** @see EntityImageStateEmptyDescription.java:45 */
export class EntityImageStateEmptyDescription extends EntityImageStateCommon {
  /** @see EntityImageStateEmptyDescription.java:55-60 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    const dim = this.name.calculateDimension(stringBounder);
    return dim.delta(ENTITY_IMAGE_MARGIN * 2).atLeast(MIN_WIDTH, MIN_HEIGHT);
  }

  /** @see EntityImageStateEmptyDescription.java:62-84 */
  drawU(ug0: UGraphic): void {
    const withUrl = ug0 as UGraphicWithUrl<Url>;
    if (this.url !== undefined) withUrl.startUrl?.(this.url);

    const stringBounder = ug0.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);
    const dimHeader = this.name.calculateDimension(stringBounder);

    const stroke = this.getStyleState().getStroke(this.lineConfig.getColors());
    const ug = this.applyColor(ug0, this.getStyleStateDescription()).apply(stroke);
    ug.draw(this.getShape(dimTotal));

    const xDesc = (dimTotal.getWidth() - dimHeader.getWidth()) / 2;
    const yDesc = (dimTotal.getHeight() - dimHeader.getHeight()) / 2;
    this.name.drawU(ug.apply(new UTranslate(xDesc, yDesc)));

    if (this.url !== undefined) withUrl.closeUrl?.();
  }
}
