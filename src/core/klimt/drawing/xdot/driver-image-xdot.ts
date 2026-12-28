/**
 * xdot drivers for `UImage` and `UImageSvg` (ADR-004 decision 4, #425): an `I` step in the box of the SVG's
 * `<image>`, for the data that element holds. Upstream PlantUML has no xdot output: these draw what
 * `DriverImageSvg` and `DriverImageSvgSvg` draw.
 * @see ../svg/driver-image-svg.ts
 * @see ../svg/driver-image-svg-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import type { UImage } from '../../shape/UImage.js';
import type { UImageSvg } from '../../shape/UImageSvg.js';
import { drawnImageSize } from '../svg/driver-image-svg.js';
import { svgImageHref } from '../svg/driver-image-svg-svg.js';
import { DEFAULT_SVG_DECIMALS } from '../../../svg-format.js';
import type { XdotGraphics } from './xdot-graphics.js';

/** xdot is not scaled (a viewer zooms), so an embedded SVG document is written at the scale of its shape. */
const UNSCALED = { scale: 1, decimal: DEFAULT_SVG_DECIMALS } as const;

/** `UImage`: the size is the drawn one, which the SVG rounds when a raster backs the image. */
export class DriverImageXdot implements UDriver<UImage> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(image: UImage, param: UParam): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    this.xdot.image({ x, y, ...drawnImageSize(image) }, image.getHref());
  }
}

/** `UImageSvg`: the SVG document, base64 encoded as the SVG backend embeds it. */
export class DriverImageSvgXdot implements UDriver<UImageSvg> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(image: UImageSvg, param: UParam): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    const box = { x, y, width: image.getWidth(), height: image.getHeight() };
    this.xdot.image(box, svgImageHref(image, UNSCALED));
  }
}
