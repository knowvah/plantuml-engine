import type { UStroke } from './UStroke.js';
import type { UTranslate } from './UTranslate.js';
import type { HColorOrPaint } from './color/ColorMapper.js';

/**
 * UParam — the drawing state visible to a driver at the moment it draws
 * a shape: the current stroke, foreground ("color") and background
 * ("backcolor") paints, and the composed translate. `UGraphic#draw`
 * dispatches `(shape, param)` to the registered driver; drivers read
 * ALL state through `UParam` — there is no side channel (T2 interface
 * contract).
 *
 * Upstream: klimt/UParam.java — `getColor(): HColor`,
 * `getBackcolor(): HColor`, `getStroke(): UStroke`, `isHidden():
 * boolean`, `getPattern(): UPattern`.
 *
 * `isHidden()` is not on this interface: its two upstream readers are the
 * graphic itself (`AbstractUGraphic.java:217`, `UGraphicSvg.java:110`), so
 * the flag `UHidden` sets is read off `AbstractCommonUGraphic#isHidden`.
 * `getPattern()` is NOT ported (no `UPattern` here).
 *
 * Scope addition (T2 mission brief, explicit): `getTranslate()` is
 * promoted onto `UParam` even though upstream keeps translate on
 * `AbstractCommonUGraphic`/`UGraphic` only. T2's `UGraphic` interface
 * drops `getStringBounder`/`getColorMapper`/etc., so `UParam` is the
 * only channel a driver has into graphic state — translate has to ride
 * along with it.
 *
 * Adaptation seam (pre-decided): `getColor()`/`getBackcolor()` return
 * `Paint` (`src/core/paint.ts`) or the ported `HColor` itself
 * (`HColorOrPaint`), whichever the `Fore`/`Back` change carried
 * (AbstractCommonUGraphic.java:121-126); a driver maps it with the
 * graphic's `ColorMapper` (`color/ColorMapper.ts#toSvgPaint`).
 */
export interface UParam {
  getStroke(): UStroke;
  getColor(): HColorOrPaint;
  getBackcolor(): HColorOrPaint;
  getTranslate(): UTranslate;
}
