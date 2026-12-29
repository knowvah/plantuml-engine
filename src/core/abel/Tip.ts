/**
 * `Tip`: one `note right/left of Class::member` tip, attached to a single member.
 *
 * Several tips on the same side of the same class share one `TIPS` entity (`Entity#putTip`), so the colours and the
 * stereotype of each travel with its own display (upstream issue #2814).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Tip.java:51-75
 */
import type { Display } from '../klimt/creole/Display.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { Colors } from './Colors.js';

/** @see Tip.java:51 */
export class Tip {
  /** @see Tip.java:57-61 */
  constructor(
    private readonly display: Display,
    private readonly colors: Colors,
    private readonly stereotype: Stereotype | undefined,
  ) {}

  /** @see Tip.java:63-65 */
  getDisplay(): Display {
    return this.display;
  }

  /** @see Tip.java:67-69 */
  getColors(): Colors {
    return this.colors;
  }

  /** @see Tip.java:71-73 */
  getStereotype(): Stereotype | undefined {
    return this.stereotype;
  }
}
