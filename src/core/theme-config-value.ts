/**
 * A caller's value as the text of one config line (#312). Config lines run through the preprocessor and the `<style>`
 * parser, neither of which has an escape form, so a value that could end its line, its block or its declaration, or
 * start a directive, a function call or a comment, is left out and reported.
 */
import { HColorSet } from './klimt/color/HColorSet.js';

/**
 * Receives one message per value left out (`RenderOptions.onWarning`). Every message names a field, never its value.
 */
export type Warn = (message: string) => void;

/**
 * What a value may not hold: a line break, one of Jaws' marks (`Jaws.java:47-57`; U+E103 splits a line after the
 * preprocessor, `Jaws.java:65-120`), `{ } < > ; % $ !`, the start of a comment, or a trailing `\`, which joins the next
 * line to this one (`ReadFilterMergeLines.java:70`).
 */
const BREAKS_OUT = /[\n\r\uE100-\uE123{}<>;%$!]|\/['*]|\\$/u;
/** The same for guillemets, which are `<<` and `>>` themselves. */
const BREAKS_OUT_OF_GUILLEMET = /[\n\r\uE100-\uE123{};%$!]|\/['*]|\\$/u;
/**
 * The same for where a `!theme` line loads from, which the preprocessor alone reads (`EaterTheme.java:63-71`): `<lib>`
 * and the characters of a url stay, a function call does not.
 */
const BREAKS_OUT_OF_LOCATION = /[\n\r\uE100-\uE123]|\/'|\\$|[%$]\w+\s*\(/u;
/**
 * What a `<style>` value may not start with: after a property's name `//` is skipped as a comment, and `,` and `*` go
 * on with a selector (`RawStyleParser.java:142-159`).
 */
const LEAVES_DECLARATION = /^(?:\/\/|[,*])/u;

/** An SName or a property, as a line of a `<style>` block may start with it. */
export const STYLE_NAME = /^[a-z][\w-]*$/iu;

/** An unclosed `"` in a `<style>` value reads up to the next one (`RawStyleParser.java:330-337`). */
function hasOpenQuote(value: string): boolean {
  return value.split('"').length % 2 === 0;
}

/** `value` trimmed when it stays inside its line, else `undefined`. */
export function lineTextOf(value: string, pattern: RegExp = BREAKS_OUT): string | undefined {
  const text = value.trim();
  return text !== '' && !pattern.test(text) && !hasOpenQuote(text) ? text : undefined;
}

/** `EaterTheme.java:63`: what stands between a theme's name and where it is loaded from. */
const FROM_MARKER = ' from ';

/** `<name>` or `<name> from <path, url or <lib>>` as a `!theme` line may hold it, else `undefined`. */
export function themeTextOf(option: string): string | undefined {
  const at = option.toLowerCase().indexOf(FROM_MARKER);
  if (at === -1) return lineTextOf(option);
  const name = lineTextOf(option.slice(0, at));
  const location = lineTextOf(option.slice(at + FROM_MARKER.length), BREAKS_OUT_OF_LOCATION);
  return name === undefined || location === undefined ? undefined : `${name}${FROM_MARKER}${location}`;
}

/** Reports that `subject` is left out, and why. */
export function ignored(warn: Warn, subject: string, reason: string): void {
  warn(`theme: ${subject} is ignored, ${reason}`);
}

/** An entry of `field` whose name may not be shown, by its place among the entries. */
export function entryOf(field: string, index: number): string {
  return `entry ${String(index + 1)} of '${field}'`;
}

/** {@link lineTextOf}, reporting `field` when there is no such text. */
function safeBy(pattern: RegExp, field: string, value: string, warn: Warn): string | undefined {
  const text = lineTextOf(value, pattern);
  if (text === undefined) ignored(warn, `'${field}'`, 'its value cannot be written as a skinparam or style value');
  return text;
}

/** `value` when it stays inside its line, else `undefined` after one warning that names `field`. */
export function safeValue(field: string, value: string, warn: Warn): string | undefined {
  return safeBy(BREAKS_OUT, field, value, warn);
}

/** {@link safeValue} for a value that may hold `<` and `>`. */
export function safeGuillemet(field: string, value: string, warn: Warn): string | undefined {
  return safeBy(BREAKS_OUT_OF_GUILLEMET, field, value, warn);
}

/** {@link safeValue} for the value of a `<style>` declaration. */
export function safeDeclaration(field: string, value: string, warn: Warn): string | undefined {
  return safeValue(field, LEAVES_DECLARATION.test(value.trim()) ? '' : value, warn);
}

/** `ValueImpl.java:94-98`'s keyword that `HColorSet` does not know. */
const NO_COLOR = 'none';

/**
 * True for a skinparam key or a property whose value is a colour; `reverseColor` holds a mode
 * (`TitledDiagram.java:303-305`).
 */
export function isColorName(name: string): boolean {
  return /(?<!^reverse)color$/iu.test(name);
}

/** Reports a colour PlantUML does not know. Its line is written all the same: it draws what the document's would. */
export function warnUnknownColor(field: string, text: string, warn: Warn): void {
  if (text.toLowerCase() !== NO_COLOR && HColorSet.instance().getColorOrNull(text) === undefined)
    warn(`theme: '${field}' holds no PlantUML colour, it is drawn as an unknown one`);
}

type Fields = Readonly<Record<string, unknown>>;

/** `Object.prototype.toString` of an object of fields, of any realm; an array, a `Map` or a `Date` has another. */
const PLAIN_OBJECT = '[object Object]';

/** `value` when it is an object of fields. `null` is absent, as `undefined` is; anything else is reported. */
export function fieldsOf(field: string, value: unknown, warn: Warn): Fields | undefined {
  if (value === undefined || value === null) return undefined;
  if (Object.prototype.toString.call(value) === PLAIN_OBJECT) return value as Fields;
  ignored(warn, `'${field}'`, 'it is not a plain object');
  return undefined;
}

/** Reports each key of `source` that `known` refuses. `path` is empty, or ends in a dot. */
export function warnUnknownFields(path: string, source: Fields, known: (key: string) => boolean, warn: Warn): void {
  // Code review: an unknown key whose value is undefined or null is still reported, though a known field treats both as
  // absent. Revisit if callers spread optional values, or removed field names, into a theme object.
  for (const [index, key] of Object.keys(source).entries()) {
    if (known(key)) continue;
    const subject = STYLE_NAME.test(key) ? `'${path}${key}'` : entryOf(path.slice(0, -1) || 'theme', index);
    // Code review: a field deleted by #313 gets this generic warning, with no styleOverrides replacement named. Revisit
    // if callers report they cannot find the replacements in the release notes.
    ignored(warn, subject, 'there is no such field');
  }
}
