/**
 * The link half of class's `ElkDiagramAdapter`: each member is the `Link` read the ELK maker and the ELK edge make
 * (`elk/CucaDiagramFileMakerElk.java:149-278`, `elk/MyElkEdge.java:140-210`), answered from the core diagram.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { fontConfigurationOf, resolveArrowLabelFont } from '../../core/arrow-label-font.js';
import type { LinkType } from '../../core/decoration/LinkType.js';
import type { ElkArrowStyle, ElkColors } from '../../core/elk/ElkDiagramAdapter.js';
import { elkColorsOf } from '../../core/elk/elk-colors.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { NullPointerException } from '../../core/real/AbstractReal.js';
import { create as createRole } from '../../core/svek/RoleLabels.js';
import { lightPaintOf } from '../../core/svek/svek-edge-input.js';
import {
  addVisibilityModifier,
  arrowSignature,
  contextOf,
  createLabelBlock,
  elkLabelFontOf,
  MARGIN_LABEL,
  styleBuilderOf,
} from '../../core/svek/svek-edge-texts.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagram } from './ClassDiagram.js';

/** Link ids: `link<index>` into the diagram's links that are not removed. */
const LINK_ID_PREFIX = 'link';

export class ClassElkLinks {
  private readonly links = new Map<string, Link>();
  /** `FontConfiguration.create(skinParam, FontParam.ARROW, null)` (`CucaDiagramFileMakerElk.java:256, 271`). */
  private readonly arrowFont: FontConfiguration;

  /** A link with a removed end is left out: the jar's maker dereferences an absent ELK node there. */
  constructor(
    protected readonly diagram: ClassDiagram,
    theme: Theme,
  ) {
    const kept = diagram.getLinks().filter((link) => !link.isRemoved());
    kept.forEach((link, index) => this.links.set(`${LINK_ID_PREFIX}${index}`, link));
    this.arrowFont = fontConfigurationOf(resolveArrowLabelFont(theme));
  }

  private link(linkId: string): Link {
    const found = this.links.get(linkId);
    if (found === undefined) throw new Error(`class ELK: unknown link ${linkId}`);
    return found;
  }

  /** An entity's id. */
  protected idOf(entity: Entity): string {
    return entity.getUid();
  }

  getLinks(): readonly string[] {
    return [...this.links.keys()];
  }

  getLinkUid(linkId: string): string {
    return this.link(linkId).getUid();
  }

  getEntity1(linkId: string): string {
    return this.idOf(this.link(linkId).getEntity1());
  }

  getEntity2(linkId: string): string {
    return this.idOf(this.link(linkId).getEntity2());
  }

  getQuantifier1(linkId: string): string | null {
    return this.link(linkId).getQuantifier1() ?? null;
  }

  getQuantifier2(linkId: string): string | null {
    return this.link(linkId).getQuantifier2() ?? null;
  }

  getRole1(linkId: string): string | null {
    return this.link(linkId).getRole1() ?? null;
  }

  getRole2(linkId: string): string | null {
    return this.link(linkId).getRole2() ?? null;
  }

  /**
   * The maker's `getLabel` of a link with no note (`class-elk-adapter.ts#assertSupported`): the label in the arrow
   * style's font, its visibility icon and margin, then a second margin when it is not empty. No label is
   * `empty(0, 0)`. The magic-arrow glyph is commented out upstream (`:206-207`, `:225-226`).
   * (`CucaDiagramFileMakerElk.java:189-233`)
   */
  getLabel(linkId: string, stringBounder: StringBounder): TextBlock {
    const link = this.link(linkId);
    if (link.getLabel().isNull) return TextBlockUtils.empty(0, 0);
    const skinParam = this.diagram.getSkinParam();
    const type = this.diagram.getDiagramType();
    const font = elkLabelFontOf(link, type, skinParam);
    const block = createLabelBlock(link, font, type, skinParam, styleBuilderOf(link));
    const labelOnly = addVisibilityModifier(block, link, skinParam, MARGIN_LABEL);
    if (TextBlockUtils.isEmpty(labelOnly, stringBounder)) return labelOnly;
    return TextBlockUtils.withMargin(labelOnly, MARGIN_LABEL, MARGIN_LABEL);
  }

  /** `getQuantifier`: null for no quantifier and for an empty one. (`CucaDiagramFileMakerElk.java:250-263`) */
  getQuantifier(linkId: string, n: 1 | 2, stringBounder: StringBounder): TextBlock | null {
    const text = n === 1 ? this.getQuantifier1(linkId) : this.getQuantifier2(linkId);
    if (text === null) return null;
    const skinParam = this.diagram.getSkinParam();
    const label = Display.getWithNewlines(this.diagram.getPragma(), text).create(
      contextOf(this.arrowFont, skinParam),
      skinParam.getDefaultTextAlignment(HorizontalAlignment.CENTER),
    );
    return TextBlockUtils.isEmpty(label, stringBounder) ? null : label;
  }

  /** `getRoleLabel`: `RoleLabels.create`, null for no role and for an empty one. (`CucaDiagramFileMakerElk.java:265-278`) */
  getRoleLabel(linkId: string, n: 1 | 2, stringBounder: StringBounder): TextBlock | null {
    const role = n === 1 ? this.getRole1(linkId) : this.getRole2(linkId);
    if (role === null) return null;
    const label = createRole(role, this.arrowFont, this.diagram.getSkinParam());
    return TextBlockUtils.isEmpty(label, stringBounder) ? null : label;
  }

  isInvis(linkId: string): boolean {
    return this.link(linkId).isInvis();
  }

  isHidden(linkId: string): boolean {
    return this.link(linkId).isHidden();
  }

  getType(linkId: string): LinkType {
    return this.link(linkId).getType();
  }

  /** `MyElkEdge#getStyle` merged on the skin's current builder, not the link's. (`MyElkEdge.java:140-144, 158, 169`) */
  getArrowStyle(linkId: string): ElkArrowStyle {
    const skinParam = this.diagram.getSkinParam();
    const signature = arrowSignature(this.link(linkId), this.diagram.getDiagramType());
    const style = skinParam.getCurrentStyleBuilder().getMergedStyle(signature);
    if (style === undefined) throw new NullPointerException('NullPointerException: no arrow style merged for the link');
    const lineColor = style.value('LineColor').asColor(skinParam.getIHtmlColorSet());
    return { lineColor: lightPaintOf(lineColor), stroke: style.getStroke() };
  }

  /** `Link#getColors()`: never null upstream. (`MyElkEdge.java:161-162`) */
  getLinkColors(linkId: string): ElkColors | null {
    return elkColorsOf(this.link(linkId).getColors());
  }

  /** Dead behind {@link getLinkColors}, which is never null (`MyElkEdge.java:164`). */
  getSpecificColor(_linkId: string): Paint | null {
    return null;
  }

  /** `skinParam.getThickness(LineParam.arrow, null)`. (`MyElkEdge.java:170`) */
  getArrowThickness(): UStroke | null {
    return this.diagram.getSkinParam().getThickness('arrow');
  }
}
