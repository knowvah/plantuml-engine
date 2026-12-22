/** A theme value as the text a skinparam or a `<style>` declaration reads back (#312). */
import type { Gradient } from './paint.js';
import type { LineStyleDash } from './style-line-style.js';
import { GUILLEMET_DEFAULT } from './text/Guillemet.js';
import type { Theme } from './theme.js';

/** `ISkinParam.SWIMLANE_WIDTH_SAME` (`style/ISkinParam.java:71`). */
const SWIMLANE_WIDTH_SAME = -1;

/** A value of another shape than its field's, which an untyped caller can pass: no line holds an empty text. */
const NO_TEXT = '';

/** `value`'s fields named `keys`, all `undefined` when it is no object. */
function pick<K extends string>(value: unknown, keys: readonly K[]): readonly unknown[] {
  const fields = (typeof value === 'object' ? value : null) as Partial<Record<K, unknown>> | null;
  return keys.map((key) => fields?.[key]);
}

const isFlag = (value: unknown): boolean => value === undefined || typeof value === 'boolean';

/** A `FontStyle`: `plain` when neither flag is on. */
function faceText(bold: unknown, italic: unknown): string {
  if (!isFlag(bold) || !isFlag(italic)) return NO_TEXT;
  return [bold === true ? 'bold' : '', italic === true ? 'italic' : ''].filter(Boolean).join(' ') || 'plain';
}

/** The flags of a font. */
interface Face {
  readonly bold: boolean;
  readonly italic: boolean;
}

/**
 * The field values each printer takes. `theme-config-line.ts#TableOf` checks a table against it, so a number's line
 * cannot be printed as a text, which any string would pass for.
 */
export interface PrinterValues {
  readonly text: string | Gradient;
  readonly number: number;
  readonly flag: boolean;
  readonly face: Face;
  readonly bold: boolean;
  readonly dash: LineStyleDash;
  readonly dashArray: string;
  readonly margin: NonNullable<Theme['diagramMargin']>;
  readonly swimlaneWidth: number;
  readonly strictUml: boolean;
  readonly genericDisplay: boolean;
}

type Printer = (value: unknown) => string | undefined;

/** Finite numbers joined by `separator`. */
function numbersText(values: readonly unknown[], separator: string): string {
  return values.every((value) => Number.isFinite(value)) ? values.join(separator) : NO_TEXT;
}

/** `text` for `true`, no line for `false`: no value of the key says so, and it is the default. */
function onlyWhenOn(value: unknown, text: string): string | undefined {
  if (value === false) return undefined;
  return value === true ? text : NO_TEXT;
}

const PRINTERS = {
  text: (value: unknown) => (typeof value === 'string' ? value : gradientText(value)),
  number: numberText,
  flag: (value: unknown) => (typeof value === 'boolean' ? String(value) : NO_TEXT),
  /** A value of `styleOverrides`, whose properties have no type. */
  scalar: (value: unknown) =>
    typeof value === 'string' || typeof value === 'boolean' ? String(value) : numberText(value),
  face: (value: unknown) =>
    typeof value === 'object' ? faceText(...(pick(value, ['bold', 'italic']) as [unknown, unknown])) : NO_TEXT,
  bold: (value: unknown) => faceText(value, undefined),
  /** `Style#getStroke` splits on `-;,` (`Style.java:303-320`); `;` would end a declaration. */
  dash: (value: unknown) =>
    numbersText(pick(value, ['dashVisible', 'dashSpace'] satisfies (keyof LineStyleDash)[]), '-'),
  /** An SVG `stroke-dasharray`. */
  dashArray: (value: unknown) =>
    typeof value === 'string' || typeof value === 'number'
      ? String(value)
          .trim()
          .split(/[\s,]+/u)
          .join('-')
      : NO_TEXT,
  /** `ClockwiseTopRightBottomLeft#read`. */
  margin: (value: unknown) =>
    numbersText(pick(value, ['top', 'right', 'bottom', 'left'] satisfies (keyof PrinterValues['margin'])[]), ' '),
  /** `SkinParam.java:1121-1130`. */
  swimlaneWidth: (value: unknown) => (value === SWIMLANE_WIDTH_SAME ? 'same' : numberText(value)),
  /** `skinparam style strictuml`. */
  strictUml: (value: unknown) => onlyWhenOn(value, 'strictuml'),
  /** `skinparam genericDisplay old`. */
  genericDisplay: (value: unknown) => onlyWhenOn(value, 'old'),
} satisfies Record<keyof PrinterValues | 'scalar', Printer>;

export type PrinterName = keyof typeof PRINTERS;

function numberText(value: unknown): string {
  return Number.isFinite(value) ? String(value) : NO_TEXT;
}

const POLICIES: readonly unknown[] = ['-', '\\', '|', '/'] satisfies Gradient['policy'][];

/**
 * A gradient as `<color1><policy><color2>`; the empty text, which no line may hold, for anything else.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:107-116
 */
function gradientText(value: unknown): string {
  const [color1, policy, color2] = pick(value, ['color1', 'policy', 'color2'] satisfies (keyof Gradient)[]);
  const isGradient = typeof color1 === 'string' && typeof color2 === 'string' && POLICIES.includes(policy);
  return isGradient ? `${color1}${String(policy)}${color2}` : NO_TEXT;
}

/**
 * `value` printed; `undefined` when it says nothing a line can say, and the empty text, which no line may hold, when it
 * is not what the printer takes.
 */
export function printOf(value: unknown, as: PrinterName = 'text'): string | undefined {
  return PRINTERS[as](value);
}

const JOINS = {
  face: faceText,
  /**
   * `Guillemet#fromDescription`: `none` is the empty pair, `false` is `<<` and `>>`, else two words. Any other number
   * of words reads as the default pair (`Guillemet.java:51-68`), so an empty side or one with a space has no line.
   */
  guillemets: (start: unknown = GUILLEMET_DEFAULT.start, end: unknown = GUILLEMET_DEFAULT.end) => {
    if (start === '' && end === '') return 'none';
    if (![start, end].every((side) => typeof side === 'string' && /^\S+$/u.test(side))) return NO_TEXT;
    return start === '<<' && end === '>>' ? 'false' : `${String(start)} ${String(end)}`;
  },
} as const;

export type JoinName = keyof typeof JOINS;

/** Two fields as the text of their one line. */
export function joinOf(join: JoinName, first: unknown, second: unknown): string {
  return JOINS[join](first, second);
}
