/**
 * dispatch-stereogroup -- the single `stereotype` an activity keeps from its
 * trailing stereogroup (`<<a>> <<b>>`), split out of `dispatch-support.ts`
 * (500-line cap).
 *
 * `Stereogroup#getLabels` (`stereo/Stereogroup.java:140-150`) is every
 * `<<([^<>]+)>>` match, trimmed; `getBoxStyle` (`:103-111`) is the FIRST
 * label `BoxStyle.fromString` maps to a non-PLAIN style. The AST keeps one
 * field, so it carries that label when there is one, else the first label
 * (the pre-existing single-stereotype behaviour), lowercased. The colours are
 * the core {@link Stereogroup}'s `getInnerColors` (`Stereogroup.java:163-213`), as strings.
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Colors, HColor } from '../../core/abel/Colors.js';
import { COLOR_REGEXP } from '../../core/klimt/color/ColorParser.js';
import { HColorAutomagic } from '../../core/klimt/color/HColorAutomagic.js';
import { HColorGradient } from '../../core/klimt/color/HColorGradient.js';
import { HColorScheme } from '../../core/klimt/color/HColorScheme.js';
import { HColorSimple } from '../../core/klimt/color/HColorSimple.js';
import { HColorSet, UNKNOWN_COLOR_NEUTRAL, toSvgHex, type ParsedColor } from '../../core/klimt/color/HColorSet.js';
import { Stereogroup } from '../../core/stereo/Stereogroup.js';
import { boxStyleName } from './tiles/gtile-action.js';
import { Warning } from '../../core/warning/Warning.js';

/** The deprecation warning a multi-line activity's leading `#color` earns (the colour itself is ignored),
 *  word for word. @see net/sourceforge/plantuml/activitydiagram3/command/CommandActivityLong3.java:130-132 */
export function deprecatedColorWarning(color: string): Warning {
  return new Warning(`This syntax is deprecated, you must add <<${color}>> at the end of the line, after the ';'`);
}

/** `CommandRepeat3`'s warning for its leading `#color:`, naming the head as it should be written (`repeat` or
 *  `repeat :LABEL;`, the raw label). @see net/sourceforge/plantuml/activitydiagram3/command/CommandRepeat3.java:126-131 */
export function deprecatedRepeatColorWarning(color: string, rawLabel: string | undefined): Warning {
  const repeat = rawLabel === undefined ? 'repeat' : `repeat :${rawLabel};`;
  return new Warning(
    `This syntax is deprecated and the color is ignored: write '${repeat} <<${color}>>' instead of '${color}:${repeat}'`,
  );
}

/** `ColorParser.exp4()`: `(?:(COLOR_REGEXP):)?` at the start of the line. @see ColorParser.java:101-103 */
const RE_EXP4 = new RegExp(`^(?:(${COLOR_REGEXP}):)?`);

/** A line split at its `ColorParser.exp4()` prefix: the `COLOR` group (absent when there is none) and the rest. */
export function splitExp4(line: string): { readonly color: string | undefined; readonly rest: string } {
  const m = RE_EXP4.exec(line)!;
  return { color: m[1], rest: line.slice(m[0].length) };
}

/** The warning `CommandIf2`/`CommandIf4`/`CommandElseIf2`/`CommandElseIf3`/`CommandSwitch`/`CommandWhile3` add for
 *  the exp4 colour they parse and no longer apply.
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandIf2.java:136-138
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwitch.java:112-114 */
export function ignoredLeadingColorWarning(color: string): Warning {
  return new Warning(`This syntax is deprecated, you must add <<${color}>> at the end of the line`);
}

/** See module doc. `undefined` when there is no stereogroup. */
export function stereogroupStereotype(group: string | undefined): string | undefined {
  if (group === undefined) return undefined;
  const labels = stereogroupLabels(group).map((l) => l.toLowerCase());
  return labels.find((l) => boxStyleName(l) !== undefined) ?? labels[0];
}

/** `Stereogroup#getLabels` (`Stereogroup.java:140-150`): every label, trimmed, in group order. */
export function stereogroupLabels(group: string | undefined): readonly string[] {
  return Stereogroup.build(group).getLabels();
}

/** The `stereotypes` an action or backward node carries: every label of `group`, absent when there is none. */
export function stereotypesSpread(group: string | undefined): { stereotypes?: readonly string[] } {
  const labels = stereogroupLabels(group);
  return labels.length === 0 ? {} : { stereotypes: labels };
}

/**
 * The colour set `Stereogroup#getInnerColors` reads. Its `Colors.parse` calls `HColorSet#getColor` on a bare `#colour`
 * label (`Colors.java:103`), which throws `NoSuchColorException` on an unknown one; `SingleLineCommand2.java:178-180`
 * turns that into `CommandExecutionResult.badColor()`, an error page. We draw instead, the unknown colour neutral
 * grey (`colorOrNeutral`, maintainer ruling 2026-11-04, DIVERGENCES.md "We draw where the jar errors"). Every other
 * read (`getColorOrNull`, `getColorOrWhite`) is the core set's own.
 */
const NEUTRAL_COLOR_SET: HColorSet = Object.create(HColorSet.instance(), {
  getColor: {
    value: (s: string): ParsedColor => HColorSet.instance().getColorOrNull(s) ?? neutralColor(),
  },
}) as HColorSet;

/** {@link UNKNOWN_COLOR_NEUTRAL} as the colour `HColorSet#getColor` would have answered. */
function neutralColor(): ParsedColor {
  return HColorSet.instance().getColor(UNKNOWN_COLOR_NEUTRAL);
}

/** `Stereogroup#getInnerColors` (`Stereogroup.java:163-213`) of `group`, read through {@link NEUTRAL_COLOR_SET}. */
function innerColors(group: string | undefined): Colors {
  return Stereogroup.build(group).getInnerColors(NEUTRAL_COLOR_SET);
}

/** `#RRGGBB` (`#00000000` transparent) of one `HColorSimple`, the form `parseColor` and `isTransparentColor` read. */
function simpleToken(c: HColorSimple): string {
  return toSvgHex(c.getAwtColor());
}

/** `HColorAutomagic`'s spelling. */
const AUTOMATIC_TOKEN = '#automatic';

/**
 * The string form the AST carries for an inner colour: `HColorSimple` as its hex, `HColorGradient` as
 * `#RRGGBB<policy>RRGGBB` (the token `HColorSet#parseColor` splits, `HColorSet.java:109-116`), `HColorAutomagic` and
 * `HColorScheme` as written, for `background-relative-color.ts` to resolve where they are drawn.
 */
function colorToken(color: HColor | undefined): string | undefined {
  if (color instanceof HColorSimple) return simpleToken(color);
  if (color instanceof HColorGradient)
    return `${simpleToken(color.getColor1())}${color.getPolicy()}${simpleToken(color.getColor2()).slice(1)}`;
  if (color instanceof HColorAutomagic) return AUTOMATIC_TOKEN;
  return color instanceof HColorScheme ? color.asPaint() : undefined;
}

/** One slot of `Stereogroup#getInnerColors`: BACK a `<<#c>>` / `BackGroundColor`, LINE a `<<##c>>` / `LineColor`, TEXT
 *  a `<<###c>>` / `FontColor`. The LAST label of a slot wins, `Colors#mergeWith`'s `putAll` (`Colors.java:80-89`). */
function innerColor(group: string | undefined, type: ColorType): string | undefined {
  return colorToken(innerColors(group).getColor(type));
}

/** The BACK colour of the stereogroup (`colors.getColor(ColorType.BACK)`, `CommandIf2.java:158`). */
export function stereogroupBackColor(group: string | undefined): string | undefined {
  return innerColor(group, ColorType.BACK);
}

/** The LINE colour: a terminal circle's stroke, an action box's border. */
export function stereogroupLineColor(group: string | undefined): string | undefined {
  return innerColor(group, ColorType.LINE);
}

/** The TEXT colour: an action box's `FontColor` (`Style#eventuallyOverride(Colors)`, `Style.java:206-208`, called by
 *  `FtileBox.java:155`). */
export function stereogroupTextColor(group: string | undefined): string | undefined {
  return innerColor(group, ColorType.TEXT);
}

/** The LINE and TEXT colours a box node carries, absent when there are none. */
export function innerColorsSpread(group: string | undefined): { lineColor?: string; textColor?: string } {
  const lineColor = stereogroupLineColor(group);
  const textColor = stereogroupTextColor(group);
  return { ...(lineColor === undefined ? {} : { lineColor }), ...(textColor === undefined ? {} : { textColor }) };
}

/** The `colour` a command's node carries: the BACK of its stereogroup, absent when there is none. */
export function backColorSpread(group: string | undefined): { color?: string } {
  const color = stereogroupBackColor(group);
  return color === undefined ? {} : { color };
}

/** `start`/`stop`/`end` and an optional trailing stereogroup (`;?` is stripped before dispatch).
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandStart3.java:58-65
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandStop3.java:58-65
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandEnd3.java:58-65 */
export const RE_TERMINAL = /^(start|stop|end)\s*(<<[^<>]+>>(?:\s*<<[^<>]+>>)*)?$/i;

/** The `repeat` head's `<<stereogroup>>` alone: `repeat` with no `:label;`
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandRepeat3.java:64-77 */
export const RE_REPEAT_STEREOGROUP = /^(<<[^<>]+>>(?:\s*<<[^<>]+>>)*)$/;
