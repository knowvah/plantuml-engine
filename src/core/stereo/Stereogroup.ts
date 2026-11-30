/**
 * Stereogroup — a command's trailing `<<a>> <<b>>` group: its labels, the stereotype built from the whole group, the
 * activity box style and the state leaf type its first labels name, and the colours its labels carry (`#back`,
 * `##line`, `###text`, and an inner `Prop:value;Prop:value;` list read through the style parser).
 *
 * Translation notes: `NONE` is the empty group (`definition` null); `NoSuchColorException` is the `Error`
 * `Colors.parse` throws for an unknown colour. `getBoxStyle` answers the `BoxStyle`'s stereotype name (`'plain'` for
 * `BoxStyle.PLAIN`): `BoxStyle` lives in the activity engine (`activitydiagram3/ftile/BoxStyle.java`), which core
 * cannot import; {@link BOX_STYLE_STEREOTYPES} is its stereotype column.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java
 */
import { ColorType } from '../abel/ColorType.js';
import { Colors, type HColor } from '../abel/Colors.js';
import { LeafType } from '../abel/LeafType.js';
import type { HColorSet } from '../klimt/color/HColorSet.js';
import type { IRegex } from '../regex/IRegex.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import { RegexOptional } from '../regex/RegexOptional.js';
import type { RegexResult } from '../regex/RegexResult.js';
import { AutomaticCounterBasic } from '../style/AutomaticCounterBasic.js';
import { StyleParsingException } from '../style/parser/StyleParsingException.js';
import type { PName } from '../style/PName.js';
import type { Style } from '../style/Style.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { parseStyleText } from '../style/StyleLoader.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import { BlocLines } from '../utils/BlocLines.js';
import { Stereotype } from './Stereotype.js';

/** @see Stereogroup.java:68 */
const KEY = 'STEREOGROUP';

/** `<<([^<>]+)>>`. @see Stereogroup.java:74 */
const PATTERN = /<<([^<>]+)>>/g;

/** The throwaway selector an inner property list is wrapped in. @see Stereogroup.java:200-202 */
const INLINE_SELECTOR = 'inlineStereogroupColors';

/** `BoxStyle`'s `stereotype` column, `BoxStyle.PLAIN` excluded. @see activitydiagram3/ftile/BoxStyle.java:58-97 */
export const BOX_STYLE_STEREOTYPES: readonly string[] = [
  'input',
  'output',
  'procedure',
  'load',
  'save',
  'continuous',
  'task',
  'object',
  'objectSignal',
  'trigger',
  'sendSignal',
  'acceptEvent',
  'timeEvent',
];

/** `BoxStyle.PLAIN`'s name. */
export const BOX_STYLE_PLAIN = 'plain';

/** `BoxStyle.fromString(style)`: `-` removed, case ignored. @see BoxStyle.java:126-133 */
function boxStyleFromString(style: string): string {
  const key = style.replaceAll('-', '').toLowerCase();
  return BOX_STYLE_STEREOTYPES.find((s) => s.toLowerCase() === key) ?? BOX_STYLE_PLAIN;
}

/** `getLeafType`'s table on the first label, lower-cased. @see Stereogroup.java:114-136 */
const LEAF_TYPE_OF_FIRST_LABEL: Readonly<Record<string, LeafType>> = {
  choice: LeafType.STATE_CHOICE,
  fork: LeafType.STATE_FORK_JOIN,
  join: LeafType.STATE_FORK_JOIN,
  start: LeafType.CIRCLE_START,
  junction: LeafType.JUNCTION,
  end: LeafType.CIRCLE_END,
  history: LeafType.PSEUDO_STATE,
  'history*': LeafType.DEEP_HISTORY,
};

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java:66 */
export class Stereogroup {
  /** @see Stereogroup.java:70 */
  static readonly NONE = new Stereogroup(undefined);

  /** @see Stereogroup.java:89-91 */
  private constructor(private readonly definition: string | undefined) {}

  /** `(<<[^<>]+>>(?:[%s]*<<[^<>]+>>)*)`, optional. @see Stereogroup.java:76-79 */
  static optionalStereogroup(): IRegex {
    return new RegexOptional(new RegexLeaf(1, KEY, '(<<[^<>]+>>(?:[%s]*<<[^<>]+>>)*)'));
  }

  /** `build(RegexResult)` (java:81-84) reads the group; `build(String)` (java:86-88) takes it as is. */
  static build(arg: RegexResult | string | undefined): Stereogroup {
    if (arg === undefined || typeof arg === 'string') return new Stereogroup(arg);
    return new Stereogroup(arg.get(KEY, 0) ?? undefined);
  }

  /** @see Stereogroup.java:93-95 */
  isEmpty(): boolean {
    return this.definition === undefined;
  }

  /** The whole group as one stereotype; `undefined` for none. @see Stereogroup.java:97-101 */
  buildStereotype(): Stereotype | undefined {
    if (this.definition === undefined) return undefined;
    return Stereotype.build(this.definition);
  }

  /** The first label naming a non-plain box style. @see Stereogroup.java:103-111 */
  getBoxStyle(): string {
    for (const label of this.getLabels()) {
      const tmp = boxStyleFromString(label);
      if (tmp !== BOX_STYLE_PLAIN) return tmp;
    }
    return BOX_STYLE_PLAIN;
  }

  /** The state leaf type the first label names, else `undefined`. @see Stereogroup.java:113-138 */
  getLeafType(): LeafType | undefined {
    const first = this.getLabels()[0];
    if (first === undefined) return undefined;
    const key = first.toLowerCase();
    return Object.hasOwn(LEAF_TYPE_OF_FIRST_LABEL, key) ? LEAF_TYPE_OF_FIRST_LABEL[key] : undefined;
  }

  /** Every `<<label>>`, trimmed, in order. @see Stereogroup.java:140-150 */
  getLabels(): readonly string[] {
    if (this.definition === undefined) return [];
    return [...this.definition.matchAll(PATTERN)].map((m) => (m[1] as string).trim());
  }

  /** `style` with the inner colours over it. @see Stereogroup.java:152-154 */
  mute(style: Style, colorSet: HColorSet): Style {
    return style.eventuallyOverride(this.getInnerColors(colorSet));
  }

  /** `pname` of `styleQuery` with this group's stereotype, the inner colours first. @see Stereogroup.java:156-161 */
  getHColor(styleQuery: StyleQuery, pname: PName, styleBuilder: StyleBuilder, colorSet: HColorSet): HColor {
    const style = styleBuilder.getMergedStyle(styleQuery.withStereotype(this.buildStereotype()));
    if (style === undefined) throw new Error('NullPointerException: no merged style for the stereogroup');
    return this.getInnerColors(colorSet).getColor(style, pname, colorSet);
  }

  /**
   * `###c` text, `##[style]c` line (with a legacy stroke), `#…` a `Colors` spec over BACK, and a bare
   * `Prop:value;…` list parsed as a style (its BackGroundColor, LineColor and FontColor through
   * `Colors#applyStyle`; a list the parser rejects is ignored).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java:163-213
   */
  getInnerColors(colorSet: HColorSet): Colors {
    let colors = Colors.empty();
    for (const label of this.getLabels()) colors = innerColorsOf(colors, label, colorSet);
    return colors;
  }
}

/** One label's contribution to {@link Stereogroup.getInnerColors}. */
function innerColorsOf(colors: Colors, label: string, colorSet: HColorSet): Colors {
  if (label.startsWith('###')) return colors.add(ColorType.TEXT, colorSet.getColorOrNull(label.substring(3)));
  if (label.startsWith('##')) return lineColorsOf(colors, label.substring(2), colorSet);
  if (label.startsWith('#')) return colors.mergeWith(Colors.parse(label, colorSet, ColorType.BACK));
  if (label.includes(':') && label.includes(';')) return styleColorsOf(colors, label, colorSet);
  return colors;
}

/** `##[style]color`. @see Stereogroup.java:172-186 */
function lineColorsOf(colors: Colors, label: string, colorSet: HColorSet): Colors {
  let result = colors;
  let rest = label;
  // `label.charAt(0)` on an empty label (`<<##>>`) is a StringIndexOutOfBoundsException upstream (java:175).
  if (rest.length === 0) throw new Error('StringIndexOutOfBoundsException: index 0, length 0');
  if (rest.startsWith('[')) {
    const x = rest.indexOf(']');
    if (x !== -1) {
      result = result.addLegacyStroke(rest.substring(1, x));
      rest = rest.substring(x + 1);
    } else rest = '';
  }
  return rest.length > 0 ? result.add(ColorType.LINE, colorSet.getColorOrNull(rest)) : result;
}

/** `parseStyleText(inlineStereogroupColors {label})` → `Colors#applyStyle`. @see Stereogroup.java:189-210 */
function styleColorsOf(colors: Colors, label: string, colorSet: HColorSet): Colors {
  try {
    const styles = parseStyleText(BlocLines.singleString(`${INLINE_SELECTOR} {${label}}`), new AutomaticCounterBasic());
    const first = styles[0];
    return first === undefined ? colors : colors.applyStyle(first, colorSet);
  } catch (e) {
    if (e instanceof StyleParsingException) return colors; // "Ignore for now..." (java:207-209)
    throw e;
  }
}
