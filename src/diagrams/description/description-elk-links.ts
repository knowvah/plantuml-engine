/**
 * The link half of description's `ElkDiagramAdapter`: each member is the `Link` read the ELK maker and `MyElkEdge`
 * make,
 * answered from the core diagram's links (label, quantifiers, colours, note, visibility icon). Only the arrow look a
 * caller theme reaches comes from the record the parse kept beside the link, which holds the styles
 * (`description-entity-style.ts#annotateLinkStyles`).
 * The reads are core `CucaDiagramFileMakerElk`'s (`elk/CucaDiagramFileMakerElk.java:149-278`) and core `MyElkEdge`'s
 * (`elk/MyElkEdge.java:140-210`).
 */
import type { Colors } from '../../core/abel/Colors.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { fontConfigurationOf, resolveArrowLabelFont } from '../../core/arrow-label-font.js';
import type { ColorType } from '../../core/abel/ColorType.js';
import type { LinkType } from '../../core/decoration/LinkType.js';
import type { ElkArrowStyle, ElkColors } from '../../core/elk/ElkDiagramAdapter.js';
import { CreoleMode } from '../../core/klimt/creole/CreoleMode.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { LineBreakStrategy } from '../../core/klimt/LineBreakStrategy.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Paint } from '../../core/paint.js';
import { mergedLabelText, styleBuilderOf } from '../../core/svek/svek-edge-texts.js';
import { lightPaintOf } from '../../core/svek/svek-edge-input.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagramAST, DescriptiveLink } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { callerNoteBuilder } from './description-caller-note.js';
import { addVisibilityModifier, elkDisplayBlock } from './description-elk-label.js';
import { styleFont, stylePaint } from './description-entity-style.js';
import { diagramOf } from './layout.js';

/** Link ids: `link<index>` into the diagram's links that are not removed. */
const LINK_ID_PREFIX = 'link';

/** `Cluster.java`'s default arrow `LineThickness`: `plantuml.skin:316-319` (`arrow { LineThickness 1.0 }`). */
const ARROW_LINE_THICKNESS = 1;

/** `marginLabel`: `CucaDiagramFileMakerElk.java:192`. */
const LABEL_MARGIN = 1;

/** What the adapter reads; the diagram is the AST's own (`diagramOf`). */
export interface DescriptionElkInput {
  readonly ast: DescriptionDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/**
 * `Colors` as the ELK path reads them: `HColor` as the light paint, `undefined` as `null` (`MyElkEdge.java:161-167`).
 */
function elkColorsOf(colors: Colors): ElkColors {
  return {
    getColor(key1: ColorType, key2?: ColorType): Paint | null {
      const color = colors.getColor(key1, key2);
      return color === undefined ? null : lightPaintOf(color);
    },
    getSpecificLineStroke(): UStroke | null {
      return colors.getSpecificLineStroke() ?? null;
    },
  };
}

export class DescriptionElkLinks {
  private readonly links = new Map<string, Link>();
  protected readonly diagram: DescriptionDiagram;

  /**
   * A removed link, or one whose end is removed, is left out: the jar's maker dereferences an absent ELK node there.
   */
  constructor(protected readonly input: DescriptionElkInput) {
    this.diagram = diagramOf(input.ast);
    const kept = this.diagram.getLinks().filter((link) => !link.isRemoved());
    kept.forEach((link, index) => this.links.set(`${LINK_ID_PREFIX}${index}`, link));
  }

  private link(linkId: string): Link {
    const found = this.links.get(linkId);
    if (found === undefined) throw new Error(`DescriptionElkAdapter: unknown link ${linkId}`);
    return found;
  }

  /** The record the parse kept; `applySingleStrategy`'s invisible chaining links have none. */
  private record(linkId: string): DescriptiveLink | undefined {
    return this.diagram.getLinkRecord(this.link(linkId));
  }

  /** An entity's id. */
  protected idOf(entity: Entity): string {
    return entity.getUid();
  }

  getLinks(): readonly string[] {
    return [...this.links.keys()];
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
   * `labelOnly` of the maker's `getLabel`: the label in the arrow style's font, wrapped at the style's `MaximumWidth`
   * else `maxMessageSize`, with the visibility icon. The magic-arrow branches are commented out upstream.
   * (`CucaDiagramFileMakerElk.java:195-228`)
   */
  private labelOnly(link: Link, record: DescriptiveLink | undefined): TextBlock {
    if (link.getLabel().isNull) return TextBlockUtils.EMPTY_TEXT_BLOCK;
    const styleWidth = record?.arrowStyle?.wrapWidth();
    const wrap = styleWidth !== undefined && styleWidth.getMaxWidth() > 0 ? styleWidth : this.maxMessageSize();
    const font = styleFont(record?.arrowStyle) ?? this.arrowFont();
    const block = this.displayBlock(link.getLabel(), CreoleMode.SIMPLE_LINE, wrap, font);
    return addVisibilityModifier(block, link, this.diagram.getSkinParam());
  }

  /**
   * The maker's `getLabel`: `labelOnly`, a second margin when it has no note, else merged with the link's note on
   * the note's side (`EntityImageNoteLink`, `mergeLR`/`mergeTB`). An empty label is `empty(0, 0)`.
   * (`CucaDiagramFileMakerElk.java:190-248`)
   */
  getLabel(linkId: string, stringBounder: StringBounder): TextBlock {
    const link = this.link(linkId);
    const labelOnly = this.labelOnly(link, this.record(linkId));
    if (link.getNote() === undefined) {
      if (labelOnly === TextBlockUtils.EMPTY_TEXT_BLOCK) return TextBlockUtils.empty(0, 0);
      if (TextBlockUtils.isEmpty(labelOnly, stringBounder)) return labelOnly;
      return TextBlockUtils.withMargin(labelOnly, LABEL_MARGIN, LABEL_MARGIN);
    }
    const ctx = { diagramType: this.diagram.getDiagramType(), skinParam: this.diagram.getSkinParam(), stringBounder };
    const noteBuilder = callerNoteBuilder(styleBuilderOf(link), this.input.theme);
    return mergedLabelText(link, labelOnly, ctx, noteBuilder).text;
  }

  getQuantifier(linkId: string, n: 1 | 2, stringBounder: StringBounder): TextBlock | null {
    return this.arrowText(n === 1 ? this.getQuantifier1(linkId) : this.getQuantifier2(linkId), stringBounder);
  }

  getRoleLabel(linkId: string, n: 1 | 2, stringBounder: StringBounder): TextBlock | null {
    return this.arrowText(n === 1 ? this.getRole1(linkId) : this.getRole2(linkId), stringBounder);
  }

  /** `FontParam.ARROW`'s font and colour from the theme, for a link with no stored style. */
  private arrowFont(): FontConfiguration {
    return fontConfigurationOf(resolveArrowLabelFont(this.input.theme));
  }

  /**
   * `display.create0(font, CENTER, skinParam, wrapWidth, mode, null, null)` (`CucaDiagramFileMakerElk.java:222`,
   * `:256-259`).
   */
  private displayBlock(
    display: Display,
    creoleMode: CreoleMode,
    maxMessageSize: LineBreakStrategy,
    font: FontConfiguration,
  ): TextBlock {
    return elkDisplayBlock(display, {
      font,
      alignment: HorizontalAlignment.CENTER,
      creoleMode,
      maxMessageSize,
      sprites: this.input.ast.sprites,
    });
  }

  /** `skinParam.maxMessageSize()` (`SkinParam.java:991-998`): `skinparam maxMessageSize` / `wrapMessageWidth`. */
  private maxMessageSize(): LineBreakStrategy {
    const width = this.input.theme.maxMessageSize;
    return width !== undefined && width > 0 ? new LineBreakStrategy(String(width)) : LineBreakStrategy.NONE;
  }

  /**
   * `getQuantifier` / `getRoleLabel` (`CucaDiagramFileMakerElk.java:251-278`): `FontParam.ARROW` text, null if empty.
   */
  private arrowText(text: string | null, stringBounder: StringBounder): TextBlock | null {
    if (text === null) return null;
    const display = Display.getWithNewlines(this.diagram.getPragma(), text);
    const block = this.displayBlock(display, CreoleMode.FULL, LineBreakStrategy.NONE, this.arrowFont());
    return TextBlockUtils.isEmpty(block, stringBounder) ? null : block;
  }

  isInvis(linkId: string): boolean {
    return this.link(linkId).isInvis();
  }

  /** `Link#isHidden()`: an endpoint hidden by a `hide`/`show` rule (`abel/Link.java:458-459`). */
  isHidden(linkId: string): boolean {
    return this.link(linkId).isHidden();
  }

  getType(linkId: string): LinkType {
    return this.link(linkId).getType();
  }

  /** `plantuml.skin:316-319`: arrow `LineThickness 1.0`; line colour from the theme's arrow colour. */
  getArrowStyle(linkId: string): ElkArrowStyle {
    // `MyElkEdge#getStyle` (`MyElkEdge.java:140-144`) with the link's stereotype, `styleLine.value(LineColor)`,
    // `getStroke()`.
    const style = this.record(linkId)?.arrowStyle;
    return {
      lineColor: stylePaint(style, 'LineColor') ?? this.input.theme.colors.arrow,
      stroke: style?.getStroke() ?? UStroke.withThickness(ARROW_LINE_THICKNESS),
    };
  }

  /** `Link#getColors()`, never null upstream: the trailing `#color`, a bracket's colours and `line.dashed` stroke. */
  getLinkColors(linkId: string): ElkColors | null {
    return elkColorsOf(this.link(linkId).getColors());
  }

  /** Dead behind {@link getLinkColors}, which is never null (`MyElkEdge.java:159-167`). */
  getSpecificColor(_linkId: string): Paint | null {
    return null;
  }
}
