/**
 * Kal: the box of a qualified association's end (`class1 [Qualifier] --> class2`), drawn against its class. The
 * constructor files it on the entity and reserves its margin, so it must run before the DOT is written; the decoration
 * and the line's end then sit on its far side (`getTranslateForDecoration`).
 *
 * Mutable by contract, as upstream: `setTranslate` anchors it on its line at the start of every drawing pass, then
 * `moveX` spreads it from its neighbours and pulls the line's start along.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Kal.java:60-210
 */
import { Direction } from '../abel/Direction.js';
import type { Entity } from '../abel/Entity.js';
import type { Kal as EntityKal } from '../abel/Kal.js';
import type { Link } from '../abel/Link.js';
import { Back } from '../klimt/Back.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { CreoleMode } from '../klimt/creole/CreoleMode.js';
import { Display } from '../klimt/creole/Display.js';
import { Fore } from '../klimt/Fore.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { URectangle } from '../klimt/shape/URectangle.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { IllegalArgumentException, IllegalStateException, NullPointerException } from '../real/AbstractReal.js';
import type { Style } from '../style/Style.js';
import { Margins } from './image/EntityImageDescriptionSupport.js';
import { getStyle } from './KalStyle.js';
import { paintOf } from './svek-edge-input.js';
import type { EdgeTextContext } from './svek-edge-texts.js';

/** `dim` is the text grown by these. @see Kal.java:102 */
const PAD = { width: 4, height: 2 } as const;
/** `UStroke.withThickness(0.5)`. @see Kal.java:140 */
const STROKE_THICKNESS = 0.5;
/** The text inside the box. @see Kal.java:141 */
const TEXT_TRANSLATE = new UTranslate(2, 1);
/** The room `getX1`/`getX2` keep on each side of the box. @see Kal.java:149-155 */
const SPREAD_ROOM = 5;
/** The nudge of the LEFT and UP boxes over the class's border. @see Kal.java:162, 166 */
const BORDER_NUDGE = 0.5;

/** The `SvekEdge` member `moveX` calls. */
export interface KalLine {
  moveStartPoint(dx: number, dy: number): void;
}

/** What the constructor takes besides the text: the qualified end and its link. */
export interface KalEnd {
  readonly entity: Entity;
  readonly link: Link;
}

/** @see Kal.java:60 */
export class Kal implements EntityKal {
  private readonly line: KalLine;
  private readonly entity: Entity;
  private readonly link: Link;
  private readonly style: Style;
  private readonly ctx: EdgeTextContext;
  private readonly textBlock: TextBlock;
  private readonly dim: XDimension2D;
  private readonly position: Direction;
  private translate = UTranslate.none();

  /** @see Kal.java:87-126 */
  constructor(line: KalLine, text: string, end: KalEnd, ctx: EdgeTextContext) {
    const { entity, link } = end;
    const { skinParam, stringBounder } = ctx;
    this.line = line;
    this.entity = entity;
    this.link = link;
    this.ctx = ctx;
    const style = getStyle(skinParam.getCurrentStyleBuilder(), entity.getStereotype(), entity.getStereostyles());
    if (style === undefined) throw new NullPointerException('NullPointerException: no qualified style merged');
    this.style = style;

    const font = bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
    this.textBlock = Display.getWithNewlines(skinParam.getPragma(), text).create7(
      { fontConfiguration: font, spriteContainer: skinParam, atomOps: skinParam.atomOps },
      HorizontalAlignment.LEFT,
      CreoleMode.SIMPLE_LINE,
    );
    this.dim = this.textBlock.calculateDimension(stringBounder).delta(PAD.width, PAD.height);
    this.position = positionOf(end);
    entity.ensureMargins(marginsOf(this.position, this.dim));
    // As upstream (`Entity.java:584-592`), never cleared: a second layout of the same diagram would add its boxes to
    // the first one's, so a diagram is laid out once (class-svek-driver D11) and walked as often as upstream walks it.
    entity.addKal(this);
  }

  /** The far side of the box from the class, where the decoration and the line's end go. @see Kal.java:72-85 */
  getTranslateForDecoration(): UTranslate {
    switch (this.position) {
      case Direction.RIGHT:
        return UTranslate.dx(this.dim.getWidth());
      case Direction.LEFT:
        return UTranslate.dx(-this.dim.getWidth());
      case Direction.DOWN:
        return UTranslate.dy(this.dim.getHeight());
      case Direction.UP:
        return UTranslate.dy(-this.dim.getHeight());
    }
  }

  /** @see Kal.java:128-130 */
  getDimension(): XDimension2D {
    return this.dim;
  }

  /** @see Kal.java:132-142 */
  drawU(ug0: UGraphic): void {
    const rect = URectangle.build(this.dim.getWidth(), this.dim.getHeight());
    const ug = ug0.apply(this.getTranslate());
    ug.apply(new Back(this.colorOf('BackGroundColor')))
      .apply(new Fore(this.colorOf('LineColor')))
      .apply(UStroke.withThickness(STROKE_THICKNESS))
      .draw(rect);
    this.textBlock.drawU(ug.apply(TEXT_TRANSLATE));
  }

  private colorOf(name: 'BackGroundColor' | 'LineColor'): HColorOrPaint {
    return paintOf(this.style.value(name).asColor(this.ctx.skinParam.getIHtmlColorSet()));
  }

  /** @see Kal.java:144-147 */
  private getTranslate(): UTranslate {
    return this.getTextDelta().compose(this.translate);
  }

  /** @see Kal.java:149-151 */
  getX1(): number {
    return this.getTranslate().getDx() - SPREAD_ROOM;
  }

  /** @see Kal.java:153-155 */
  getX2(): number {
    return this.getX1() + this.dim.getWidth() + 2 * SPREAD_ROOM;
  }

  /** @see Kal.java:157-171 */
  private getTextDelta(): UTranslate {
    const width = this.dim.getWidth();
    const height = this.dim.getHeight();
    switch (this.position) {
      case Direction.RIGHT:
        return UTranslate.dy(-height / 2);
      case Direction.LEFT:
        return new UTranslate(-width + BORDER_NUDGE, -height / 2);
      case Direction.DOWN:
        return UTranslate.dx(-width / 2);
      case Direction.UP:
        return new UTranslate(-width / 2, -height + BORDER_NUDGE);
    }
  }

  /** @see Kal.java:173-175 */
  getPosition(): Direction {
    return this.position;
  }

  /** The end of the line it hangs on. Upstream's `decoration` argument is read by a commented-out block only.
   *  @see Kal.java:177-184 */
  setTranslate(translate: UTranslate): void {
    this.translate = translate;
  }

  /** @see Kal.java:186-200 (no caller upstream) */
  overlapx(other: Kal): number {
    if (this.position !== other.position) throw new IllegalArgumentException('IllegalArgumentException: Kal#overlapx');
    const [x1, x2, o1, o2] = [this.getX1(), this.getX2(), other.getX1(), other.getX2()];
    if (o1 >= x1 && o1 <= x2) return x2 - o1;
    if (o2 >= x1 && o2 <= x2) return x1 - o2;
    // Here `other` starts and ends outside this box, so it holds the whole of it and the last test is never reached.
    if (x1 >= o1 && x1 <= o2) return o2 - x1;
    if (x2 >= o1 && x2 <= o2) return o1 - x2;
    return 0;
  }

  /** @see Kal.java:202-209 */
  moveX(dx: number): void {
    if (dx === 0) return;
    this.translate = this.translate.compose(UTranslate.dx(dx));
    if (this.link.getEntity1() === this.entity) this.line.moveStartPoint(dx, 0);
  }
}

/** The side of the class the box sits on. @see Kal.java:104-122 */
function positionOf({ entity, link }: KalEnd): Direction {
  if (link.getEntity1() === entity) return link.getLength() === 1 ? Direction.RIGHT : Direction.DOWN;
  if (link.getEntity2() === entity) return link.getLength() === 1 ? Direction.LEFT : Direction.UP;
  throw new IllegalStateException('IllegalStateException: a qualifier on neither end of its link');
}

/** @see Kal.java:106, 110, 114, 118 */
function marginsOf(position: Direction, dim: XDimension2D): Margins {
  switch (position) {
    case Direction.RIGHT:
      return new Margins(0, dim.getWidth(), 0, 0);
    case Direction.LEFT:
      return new Margins(dim.getWidth(), 0, 0, 0);
    case Direction.DOWN:
      return new Margins(0, 0, 0, dim.getHeight());
    case Direction.UP:
      return new Margins(0, 0, dim.getHeight(), 0);
  }
}
