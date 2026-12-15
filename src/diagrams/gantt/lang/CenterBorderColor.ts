import { HColorScheme } from '../../../core/klimt/color/HColorScheme.js';
import { Back } from '../../../core/klimt/Back.js';
import { Fore } from '../../../core/klimt/Fore.js';
import type { UGraphic } from '../../../core/klimt/UGraphic.js';
import { HColorAutomagic } from '../../../core/klimt/color/HColorAutomagic.js';
import { asDrawable } from '../../../core/klimt/color/background-relative-color.js';
import { HColors } from '../../../core/klimt/color/HColors.js';
import type { HColorOrPaint } from '../../../core/klimt/color/ColorMapper.js';

/** Any upstream `HColor` (`CenterBorderColor.java:42-48`). */
export type GanttColor = HColorOrPaint | HColorAutomagic | HColorScheme;

/**
 * `HColors.unlinear` over {@link GanttColor}: the klimt port takes no
 * `HColorAutomagic`, which is not an `HColorSimple`, so it can only take the
 * `0` / `100` / fallback-to-`color1` branches.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColors.java:156-167
 */
function isToColorless(color: GanttColor | undefined): color is HColorAutomagic | HColorScheme {
  return color instanceof HColorAutomagic || color instanceof HColorScheme;
}

function unlinear(
  color1: GanttColor | undefined,
  color2: GanttColor | undefined,
  completion: number,
): GanttColor | undefined {
  if (isToColorless(color1) || isToColorless(color2)) {
    if (completion === 100) return color2;
    return color1;
  }
  return HColors.unlinear(color1, color2, completion);
}

/**
 * CenterBorderColor — a fill ("center") and optional line ("border") colour pair.
 *
 * `unlinearTo` (java:83-88) shades both colours toward `other` by task
 * completion through `HColors.unlinear`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:42-89
 */
export class CenterBorderColor {
  private readonly center: GanttColor | undefined;
  private readonly border: GanttColor | undefined;
  private readonly style: string | undefined;

  /** The two Java constructors (:42-48), `style` defaulting to `null`. */
  constructor(center: GanttColor | undefined, border: GanttColor | undefined, style?: string) {
    this.center = center;
    this.border = border;
    this.style = style;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:58-69 */
  apply(ug: UGraphic): UGraphic {
    if (this.center === undefined) throw new Error('IllegalStateException');

    const center = asDrawable(this.center);
    // center.bg() is new Back(center); an HColor used as a UChange is the foreground.
    let result = ug.apply(new Back(center));
    if (this.border === undefined) result = result.apply(new Fore(center));
    else result = result.apply(new Fore(asDrawable(this.border)));

    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:71-73 */
  isOk(): boolean {
    return this.center !== undefined;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:75-77 */
  getCenter(): GanttColor | undefined {
    return this.center;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:79-81 */
  getStyle(): string | undefined {
    return this.style;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/CenterBorderColor.java:83-88 */
  unlinearTo(other: CenterBorderColor, completion: number): CenterBorderColor {
    const newCenter = unlinear(this.center, other.center, completion);
    const newBorder = unlinear(this.border, other.border, completion);

    return new CenterBorderColor(newCenter, newBorder, this.style);
  }
}
