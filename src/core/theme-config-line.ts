/**
 * How one field of a caller's `Partial<Theme>` becomes a config line (#312). A table maps each field to a skinparam
 * key, a `<style>` declaration, or `unmapped`; {@link writeFields} walks a value over its table.
 *
 * Upstream merges by declaration order, a later one winning (`Style.java:121-134`), so every line has a {@link Phase}
 * and `theme-config-partial.ts#partialThemeLines` writes them generic first.
 */
import type { PName } from './style/PName.js';
import { joinOf, printOf, type JoinName, type PrinterName, type PrinterValues } from './theme-config-printers.js';
import {
  entryOf,
  fieldsOf,
  ignored,
  isColorName,
  lineTextOf,
  safeDeclaration,
  safeGuillemet,
  safeValue,
  STYLE_NAME,
  warnUnknownColor,
  warnUnknownFields,
  type Warn,
} from './theme-config-value.js';

/** SNames from the outside in; a stereotype is `.tag`. */
export type Selector = readonly string[];

/**
 * When a line is written. `override`: `styleOverrides`, under every field. `generic`: the line reaches `root` or every
 * element, so anything after it wins. `everyElement`: the same reach, but from a bucket of `colors.elements`, which
 * names it. `stereotype`: a skinparam with a `<<name>>`.
 */
export const PHASES = ['override', 'generic', 'everyElement', 'skinparam', 'style', 'element', 'stereotype'] as const;
type Phase = (typeof PHASES)[number];

interface SkinparamLine {
  readonly skinparam: string;
  /** The value is a map: one `skinparam <key><<name>>` line for each name. */
  readonly each?: 'stereotype';
  /** What prints the value; a text when absent. */
  readonly as?: PrinterName;
  readonly generic?: true;
}

export interface StyleLine {
  readonly style: Selector;
  readonly property: PName;
  /** The value is a map: one declaration for each key, under `.key` or `key`. */
  readonly each?: 'tag' | 'name';
  /** What prints the value; a text when absent. */
  readonly as?: PrinterName;
  readonly generic?: true;
}

/** `!option <key> <value>`. */
interface OptionLine {
  readonly option: string;
  readonly as?: PrinterName;
}

/** Two fields that are one line. It is listed under both, and written once. */
export interface PairLine<A extends string = string, B extends string = string, J extends JoinName = JoinName> {
  readonly pair: readonly [first: A, second: B];
  readonly join: J;
  readonly line: SkinparamLine | StyleLine;
}

/** An object whose own fields are lines, under `style` when they are declarations. */
interface GroupLine {
  readonly fields: FieldTable;
  readonly style?: Selector;
  /** The value maps a stereotype to such an object. */
  readonly each?: 'tag';
}

/** The types an unmapped field's value is checked against. */
interface UnmappedValues {
  readonly number: number;
  readonly string: string;
  readonly boolean: boolean;
  readonly object: object;
}

/**
 * A field no declaration expresses, with the type of its value: `deepMergeTheme` still applies it (ctc D4). `dropped`: a
 * caller cannot set it.
 */
export interface UnmappedLine {
  readonly unmapped: keyof UnmappedValues | 'dropped';
}

export type FieldLine = SkinparamLine | StyleLine | OptionLine | PairLine | GroupLine | UnmappedLine;
export type FieldTable = Readonly<Record<string, FieldLine>>;

/** The keys of `Values` whose type holds every `V`. */
type KindOf<Values, V> = { [K in keyof Values]: [V] extends [Values[K]] ? K : never }[keyof Values];
type PrinterOf<V> = KindOf<PrinterValues, V>;
/** A `V` that is no text names its printer. */
type Printed<V> = 'text' extends PrinterOf<V> ? { readonly as?: PrinterOf<V> } : { readonly as: PrinterOf<V> };

type OneLine<V> = { readonly each?: never } & Printed<V> &
  (Omit<SkinparamLine, 'as' | 'each'> | Omit<StyleLine, 'as' | 'each'> | Omit<OptionLine, 'as'>);
type LinePerEntry<V> = Printed<V> &
  (
    | (Omit<SkinparamLine, 'as'> & { readonly each: 'stereotype' })
    | (Omit<StyleLine, 'as'> & { readonly each: 'tag' | 'name' })
  );
type GroupOf<V> = { readonly fields: TableOf<V>; readonly style?: Selector };

/** The line of a value: a map has one for each entry, and what no printer takes is a group. */
type ValueLine<V> =
  V extends Readonly<Record<string, infer Entry>>
    ? string extends keyof V
      ? [PrinterOf<Entry>] extends [never]
        ? GroupOf<Entry> & { readonly each: 'tag' }
        : LinePerEntry<Entry>
      : never
    : never;
type LineOfValue<V> = string extends keyof V
  ? ValueLine<V>
  : [PrinterOf<V>] extends [never]
    ? GroupOf<V> & { readonly each?: never }
    : OneLine<V>;

/** A pair that holds the field `K` it is listed under. */
type PairOf<V, K extends string, Other extends string> = [V] extends [boolean]
  ? PairLine<K, Other, 'face'> | PairLine<Other, K, 'face'>
  : [V] extends [string]
    ? PairLine<K, Other, 'guillemets'> | PairLine<Other, K, 'guillemets'>
    : never;

type LineOf<T, K extends keyof T & string, V = NonNullable<T[K]>> =
  LineOfValue<V> | PairOf<V, K, keyof T & string> | { readonly unmapped: KindOf<UnmappedValues, V> | 'dropped' };

/** A table with an entry for every field of `T`, of the field's type: a new field without one does not compile. */
export type TableOf<T> = { readonly [K in keyof Required<T> & string]: LineOf<Required<T>, K> };

/** One line, or one declaration of a `<style>` block. */
export type ConfigLine =
  | { readonly phase: Phase; readonly text: string }
  | { readonly phase: Phase; readonly selector: Selector; readonly declaration: string };

/** Where {@link writeFields} is. */
interface Place {
  /** The fields above, for warnings: `colors.graph.`. */
  readonly path: string;
  readonly selector: Selector;
  /** The phase of a declaration that is not generic. */
  readonly phase: 'everyElement' | 'style' | 'element';
}

export interface Output {
  readonly lines: ConfigLine[];
  readonly warn: Warn;
}

type Fields = Readonly<Record<string, unknown>>;

/** Where a declaration goes that names no SName: no `<style>` line stands outside a block. */
const EVERY_ELEMENT: Selector = ['element'];

/** What a stereotype in a `<style>` selector may not hold: `RawStyleParser#isDelimiter`, a space aside. */
const SELECTOR_DELIMITER = /[\t,:*"]/u;

/** A key of a map as a stereotype, or with `each: 'name'` as the SName that starts its line, when it can be one. */
// Code review: a stereotype key is echoed into warnings uncapped and may hold ESC or U+2028. Revisit if a host logs
// onWarning messages for a theme object built from untrusted input.
function nameTextOf(name: string, each: 'stereotype' | 'tag' | 'name'): string | undefined {
  const text = lineTextOf(name);
  const written = text !== undefined && (each === 'name' ? STYLE_NAME.test(text) : !SELECTOR_DELIMITER.test(text));
  return written ? text : undefined;
}

/** The entries of the map `field`, by the name on their lines; one whose name cannot be written is reported. */
function namedEntries(
  field: string,
  map: Fields,
  each: 'stereotype' | 'tag' | 'name',
  warn: Warn,
): readonly (readonly [name: string, value: unknown])[] {
  return Object.entries(map).flatMap(([key, value], index) => {
    const name = nameTextOf(key, each);
    if (name !== undefined) return [[name, value] as const];
    ignored(warn, entryOf(field, index), 'its name cannot be written in a config line');
    return [];
  });
}

function writeSkinparam(line: SkinparamLine, value: string, key: string, out: Output): void {
  const phase = line.each === undefined ? (line.generic === true ? 'generic' : 'skinparam') : 'stereotype';
  out.lines.push({ phase, text: `skinparam ${key} ${value}` });
}

/** One printed value on its line; `name` is the key of a map's entry. */
function writeSingle(line: SkinparamLine | StyleLine, value: string, name: string | undefined, at: Place, out: Output) {
  if ('skinparam' in line) {
    writeSkinparam(line, value, name === undefined ? line.skinparam : `${line.skinparam}<<${name}>>`, out);
    return;
  }
  const under = name === undefined ? [] : [line.each === 'tag' ? `.${name}` : name];
  const selector = [...at.selector, ...line.style, ...under];
  out.lines.push({
    phase: line.generic === true ? 'generic' : at.phase,
    selector: selector.length === 0 ? EVERY_ELEMENT : selector,
    declaration: `${line.property} ${value}`,
  });
}

/** `text`, reported when `name`, a skinparam key or a property, holds a colour and `text` is none. */
function checkedColor(name: string, field: string, text: string | undefined, warn: Warn): string | undefined {
  if (text !== undefined && isColorName(name)) warnUnknownColor(field, text, warn);
  return text;
}

/** `raw` as the value of a declaration of `property`; `undefined` when it was refused (D6). */
export function declaredText(property: string, field: string, raw: string, warn: Warn): string | undefined {
  return checkedColor(property, field, safeDeclaration(field, raw, warn), warn);
}

/** `value` as the text of its line. `undefined`: it is absent, says nothing a line can say, or was refused (D6). */
function printed(line: SkinparamLine | StyleLine, value: unknown, field: string, warn: Warn): string | undefined {
  if (value === undefined || value === null) return undefined;
  const raw = printOf(value, line.as);
  if (raw === undefined) return undefined;
  if ('style' in line) return declaredText(line.property, field, raw, warn);
  return checkedColor(line.skinparam, field, safeValue(field, raw, warn), warn);
}

function writeValue(line: SkinparamLine | StyleLine, value: unknown, field: string, at: Place, out: Output): void {
  if (line.each === undefined) {
    const text = printed(line, value, field, out.warn);
    if (text !== undefined) writeSingle(line, text, undefined, at, out);
    return;
  }
  for (const [name, entry] of namedEntries(field, fieldsOf(field, value, out.warn) ?? {}, line.each, out.warn)) {
    const text = printed(line, entry, `${field}.${name}`, out.warn);
    if (text !== undefined) writeSingle(line, text, name, at, out);
  }
}

function writePair(key: string, entry: PairLine, source: Fields, at: Place, out: Output): void {
  const [first, second] = entry.pair;
  // `null` is absent, as `undefined` is.
  const values = [source[first] ?? undefined, source[second] ?? undefined] as const;
  // The pair is written at its first field that is set.
  if (key === second && values[0] !== undefined) return;
  const field = `${at.path}${first}/${second}`;
  const text = joinOf(entry.join, ...values);
  const safe = (entry.join === 'guillemets' ? safeGuillemet : safeValue)(field, text, out.warn);
  if (safe !== undefined) writeSingle(entry.line, safe, undefined, at, out);
}

function writeGroup(key: string, entry: GroupLine, value: unknown, at: Place, out: Output): void {
  const field = at.path + key;
  const group = fieldsOf(field, value, out.warn) ?? {};
  const selector = [...at.selector, ...(entry.style ?? [])];
  if (entry.each === undefined) {
    writeFields(entry.fields, group, { ...at, path: `${field}.`, selector }, out);
    return;
  }
  for (const [tag, inner] of namedEntries(field, group, entry.each, out.warn)) {
    const fields = fieldsOf(`${field}.${tag}`, inner, out.warn);
    if (fields !== undefined)
      writeFields(entry.fields, fields, { ...at, path: `${field}.${tag}.`, selector: [...selector, `.${tag}`] }, out);
  }
}

/**
 * The lines of every field `source` sets, in the order of `table`; a field that is neither there nor in `also` is
 * reported.
 */
export function writeFields(
  table: FieldTable,
  source: object,
  at: Place,
  out: Output,
  also: readonly string[] = [],
): void {
  const fields = source as Fields;
  for (const [key, entry] of Object.entries(table)) {
    const value = fields[key];
    if (value === undefined || value === null) continue;
    if ('pair' in entry) writePair(key, entry, fields, at, out);
    else if ('fields' in entry) writeGroup(key, entry, value, at, out);
    else if ('unmapped' in entry) reportUnmapped(at.path + key, entry, value, out.warn);
    else if ('option' in entry) writeOption(at.path + key, entry, value, out);
    else writeValue(entry, value, at.path + key, at, out);
  }
  warnUnknownFields(at.path, fields, (key) => Object.hasOwn(table, key) || also.includes(key), out.warn);
}

function writeOption(field: string, entry: OptionLine, value: unknown, out: Output): void {
  const text = safeValue(field, printOf(value, entry.as) ?? '', out.warn);
  if (text !== undefined) out.lines.push({ phase: 'generic', text: `!option ${entry.option} ${text}` });
}

/** Whether `value` is what the unmapped field of `line` holds: only then is it applied. */
export function isUnmappedValue(line: UnmappedLine, value: unknown): boolean {
  if (line.unmapped === 'number') return Number.isFinite(value);
  return value !== null && typeof value === line.unmapped;
}

/** An unmapped field has no line; what is not applied is reported. */
function reportUnmapped(field: string, line: UnmappedLine, value: unknown, warn: Warn): void {
  if (line.unmapped === 'dropped') ignored(warn, `'${field}'`, 'a theme cannot set it');
  else if (!isUnmappedValue(line, value)) ignored(warn, `'${field}'`, `its value is no ${line.unmapped}`);
}
