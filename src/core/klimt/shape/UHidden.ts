import type { UChange } from '../UChange.js';

/**
 * `UHidden` — the change that marks what is drawn next as hidden, or shown again. A graphic keeps the flag
 * (`AbstractCommonUGraphic.java:119-120`) and `AbstractUGraphic#draw` skips a hidden shape, unless the backend manages
 * hidden shapes itself as the SVG one does (`AbstractUGraphic.java:217`, `UGraphicSvg.java:103-116`).
 *
 * Java's two-constant enum, as two instances.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/UHidden.java:38-42
 */
export class UHidden implements UChange {
  static readonly NORMAL_SHOWN = new UHidden();
  static readonly HIDDEN = new UHidden();

  private constructor() {}
}
