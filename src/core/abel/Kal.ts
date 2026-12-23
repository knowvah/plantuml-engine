import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { UDrawable } from '../klimt/shape/UDrawable.js';
import type { Direction } from './Direction.js';

/**
 * What an `Entity` keeps of `svek/Kal.java`, the box of a qualified association's end: `Entity#addKal` files one by its
 * side, and the readers of `Entity#getKals` (`SvekNode#fixOverlap`, `EntityImageClass#getKalWidth`) take the rest. The
 * class is `svek/Kal.ts`; `abel` does not import `svek`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Kal.java:60-210
 */
export interface Kal extends UDrawable {
  /** @see Kal.java:173 */
  getPosition(): Direction;
  /** @see Kal.java:128 */
  getDimension(): XDimension2D;
  /** @see Kal.java:149 */
  getX1(): number;
  /** @see Kal.java:153 */
  getX2(): number;
  /** @see Kal.java:202 */
  moveX(dx: number): void;
}
