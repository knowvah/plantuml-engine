/**
 * What a reader can ask an element or a link of the xdot output (ADR-004, decision 5; #422): its text, its
 * kind, the author's own name for it and where it stands in the source. A viewer shows and searches these;
 * the drawing already holds the formatted text.
 *
 * A name that Graphviz has is written with Graphviz's meaning (`label`, `URL`, `tooltip`, `dir`, `headlabel`,
 * `taillabel`, `color`, `fillcolor`, `fontcolor`). A name of our own is the author's term in lower case, and
 * never one that Graphviz reads ({@link OWN_ATTRIBUTES}). What is empty is left out.
 *
 * Upstream PlantUML has no such output.
 */
import type { Entity } from '../abel/Entity.js';
import { ColorType } from '../abel/ColorType.js';
import type { HColor } from '../abel/Colors.js';
import type { Link } from '../abel/Link.js';
import { LinkDecor } from '../decoration/LinkDecor.js';
import type { LinkType } from '../decoration/LinkType.js';
import type { ColorMapper } from '../klimt/color/ColorMapper.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import { CreoleMode } from '../klimt/creole/CreoleMode.js';
import { Display } from '../klimt/creole/Display.js';
import type { StripeAtom } from '../klimt/creole/Stripe.js';
import { driverBounderFor } from '../klimt/drawing/ink-walk.js';
import { UGraphicRecorder } from '../klimt/drawing/xdot/u-graphic-recorder.js';
import { xdotColor } from '../klimt/drawing/xdot/xdot-paint.js';
import { escString } from '../xdot/xdot-text.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { UText, type FontConfiguration } from '../klimt/shape/UText.js';
import type { StringMeasurer } from '../measurer.js';
import type { ISkinSimple } from '../style/ISkinSimple.js';
import type { Url } from '../url/Url.js';

/** The names that are not Graphviz's. A test holds them against Graphviz's attribute table. */
export const OWN_ATTRIBUTES = [
  'description',
  'fields',
  'methods',
  'generic',
  'type',
  'alias',
  'stereotype',
  'package',
  'line',
] as const;

export type XdotAttributes = Readonly<Record<string, string>>;

/** The attributes in the order given, without the empty ones, each as an {@link escString}: our own names take the form of Graphviz's. */
export function withoutEmpty(attributes: Readonly<Record<string, string | undefined>>): XdotAttributes {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(attributes))
    if (value !== undefined && value !== '') kept[name] = escString(value);
  return kept;
}

/** What reads creole: the diagram's skin param. */
export type TextSkin = Pick<ISkinSimple, 'sheet' | 'getPragma'>;

/** What the attributes of one diagram are read with. */
export interface AttributeContext {
  readonly skin: TextSkin;
  /** The colour mapper of the drawing, so that a colour is the one that is drawn. */
  readonly mapper: ColorMapper;
  /** Measures the text of a table, a tree or a code block, which is read from its drawing. */
  readonly measurer: StringMeasurer;
}

/** Any font: the text of a creole line does not depend on it. */
const TEXT_FONT: FontConfiguration = { family: 'SansSerif', size: 14, color: null, styles: new Set() };

const LINE_BREAK = '\n';
/** Between two cells of a row, and between two texts on one line of a block. */
const CELL_BREAK = ' ';

/** One text of a drawing, and where it stands. */
interface PlacedText {
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

/** The texts on one baseline are one line, from left to right. */
function linesOf(texts: readonly PlacedText[]): string[] {
  const rows = new Map<number, PlacedText[]>();
  for (const text of texts) rows.set(text.y, [...(rows.get(text.y) ?? []), text]);
  const ordered = [...rows.entries()].sort(([a], [b]) => a - b);
  return ordered.map(([, row]) =>
    row
      .sort((a, b) => a.x - b.x)
      .map(({ text }) => text.trim())
      .join(CELL_BREAK),
  );
}

/**
 * The text of a table, a tree or a code block. Such an atom keeps its cells to itself, so its text is read
 * from what it draws: the texts, row by row.
 */
function drawnText(atom: TextBlock, measurer: StringMeasurer): string {
  const recorder = UGraphicRecorder.build({ backcolor: undefined }, driverBounderFor(measurer), measurer);
  atom.drawU(recorder);
  const texts = recorder.getDisplayList().flatMap((entry) => {
    if (entry.op !== 'draw' || !(entry.shape instanceof UText)) return [];
    return [{ text: entry.shape.getText(), x: entry.dx, y: entry.dy }];
  });
  return linesOf(texts).join(LINE_BREAK);
}

/**
 * Texts that an engine placed itself, as plain text: line by line from the top, each from the left. For an engine
 * that keeps its texts as placed runs and not as a `Display` (sequence, #444).
 */
export function placedText(texts: readonly PlacedText[]): string {
  return textOfLines(placedLines(texts));
}

/** The lines of {@link placedText}, from the top. */
export function placedLines(texts: readonly PlacedText[]): string[] {
  return linesOf(texts);
}

/** Lines as the one text of an attribute. */
export function textOfLines(lines: readonly string[]): string {
  return lines.join(LINE_BREAK).trim();
}

/** The text of an atom. An image, a sprite and a formula have none. */
function textOf(atom: StripeAtom, measurer: StringMeasurer): string {
  if (!('kind' in atom)) return drawnText(atom, measurer);
  return atom.kind === 'text' ? atom.text : '';
}

/**
 * A display as plain text: what the creole engine would draw as text, line by line, with the markup gone.
 * `skin` builds the sheet as it does for the drawing (`Display.java:692-701`), so every creole command the
 * drawing knows is read the same way.
 */
export function plainText(display: Display, ctx: Pick<AttributeContext, 'skin' | 'measurer'>): string {
  if (display.isNull) return '';
  const sheet = ctx.skin.sheet(TEXT_FONT, HorizontalAlignment.LEFT, CreoleMode.FULL).createSheet(display);
  const lines = [...sheet].map((stripe) =>
    stripe
      .getAtoms()
      .map((atom) => textOf(atom, ctx.measurer))
      .join('')
      .trim(),
  );
  return lines.join(LINE_BREAK).trim();
}

/** A colour as `#rrggbb` or `#rrggbbaa`, never by name: a viewer reads a name as Graphviz's (#422). */
function hexOf(color: HColor | undefined, mapper: ColorMapper): string | undefined {
  return color instanceof HColorSimple ? xdotColor(color.toSvg(mapper)) : undefined;
}

/** `[[url{tooltip}]]` under Graphviz's names. */
function urlAttributes(url: Url | undefined): Record<string, string | undefined> {
  return { URL: url?.getUrl(), tooltip: url?.getTooltip() };
}

/** A position in the document counts from 0 (`LineLocation#getPosition`); a reader's line from 1. */
export function lineOf(position: number | undefined): string | undefined {
  return position === undefined ? undefined : String(position + 1);
}

/**
 * One line of a compartment (#428): a field, a method, an entry of a map, a value of a JSON entity. `prefix` is
 * what stands before the text and is no creole: the visibility character, `{static}`, `{abstract}`, the place of a
 * JSON value.
 */
export interface MemberLine {
  readonly prefix: string;
  /** The text as creole, on one line. */
  readonly text: string;
}

/** The lines of a compartment as plain text, one member a line; a line that says nothing is left out. */
function membersText(members: readonly MemberLine[] | undefined, ctx: AttributeContext): string | undefined {
  if (members === undefined) return undefined;
  const pragma = ctx.skin.getPragma();
  const lines = members.map(({ prefix, text }) =>
    `${prefix}${plainText(Display.getWithNewlines(pragma, text), ctx)}`.trimEnd(),
  );
  return lines.filter((line) => line !== '').join(LINE_BREAK);
}

/** What the engine knows of an element and the model does not hold. */
export interface ElementFacts {
  /** The display as it is drawn. An engine may draw another than `Entity#getDisplay` holds. */
  readonly display: Display;
  /** The author's keyword: `component`, `database`, `package`. */
  readonly type: string;
  /** The position in the document of the line that made the element, from 0. */
  readonly position: number | undefined;
  /** What the element shows under its name: the lines of a state's description. */
  readonly description?: Display;
  /** The fields a class or an object shows, the constants of an enum, the entries of a map. */
  readonly fields?: readonly MemberLine[];
  /** The methods a class shows. */
  readonly methods?: readonly MemberLine[];
  /** `class Box<T>`: the parameter, which is drawn in a box of its own beside the name. */
  readonly generic?: string | undefined;
}

/** The attributes of an element. The colours are those the author gave this element, as they are drawn. */
export function elementAttributes(entity: Entity, facts: ElementFacts, ctx: AttributeContext): XdotAttributes {
  const { mapper } = ctx;
  const colors = entity.getColors();
  return withoutEmpty({
    label: plainText(facts.display, ctx),
    description: facts.description && plainText(facts.description, ctx),
    fields: membersText(facts.fields, ctx),
    methods: membersText(facts.methods, ctx),
    generic: facts.generic,
    type: facts.type,
    alias: entity.getName(),
    stereotype: entity.getStereotype()?.getMultipleLabels().join(' '),
    package: entity.getQuark().getParent()?.toStringPoint(),
    ...urlAttributes(entity.getUrl99()),
    line: lineOf(facts.position),
    fillcolor: hexOf(colors.getColor(ColorType.BACK), mapper),
    color: hexOf(colors.getColor(ColorType.LINE), mapper),
    fontcolor: hexOf(colors.getColor(ColorType.TEXT), mapper),
  });
}

/**
 * Graphviz's `dir`, left out for its default of an arrowhead at the head only. The first decoration of a
 * link type is at the second entity, which is the head of the edge (`LinkType.java:60-67`).
 */
function dirOf(type: LinkType): string | undefined {
  const atHead = type.getDecor1() !== LinkDecor.NONE;
  const atTail = type.getDecor2() !== LinkDecor.NONE;
  if (atHead) return atTail ? 'both' : undefined;
  return atTail ? 'back' : 'none';
}

/** The texts at one end of a link, as they are drawn there: the quantifier, then the role. */
function endLabel(texts: readonly (string | undefined)[], ctx: AttributeContext): string {
  const pragma = ctx.skin.getPragma();
  const lines = texts.map((text) => (text === undefined ? '' : plainText(Display.getWithNewlines(pragma, text), ctx)));
  return lines.filter((line) => line !== '').join(LINE_BREAK);
}

/** The attributes of a link. `position` is the document position of its line, from 0. */
export function linkAttributes(link: Link, position: number | undefined, ctx: AttributeContext): XdotAttributes {
  const { mapper } = ctx;
  const type = link.getType();
  const arg = link.getLinkArg();
  return withoutEmpty({
    label: plainText(link.getLabel(), ctx),
    // The qualifier of a qualified association (`A [key] --> B`) is drawn in a box at the element
    // (`svek/SvekEdge.java:242-246`, `svek/Kal.java:87-126`): it is the first thing the end says.
    taillabel: endLabel([arg.getKal1(), link.getQuantifier1(), link.getRole1()], ctx),
    headlabel: endLabel([arg.getKal2(), link.getQuantifier2(), link.getRole2()], ctx),
    type: type.getLinkTypeName() ?? undefined,
    dir: dirOf(type),
    ...urlAttributes(link.getUrl()),
    line: lineOf(position),
    color: hexOf(link.getColors().getColor(ColorType.LINE), mapper),
  });
}
