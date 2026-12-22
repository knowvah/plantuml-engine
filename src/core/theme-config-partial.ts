/**
 * A caller's `Partial<Theme>` as config lines (#312, ruling of 2026-12-01), generic before specific: a later
 * declaration wins (`Style.java:121-134`), and the document's own come after all of them.
 */
import { COLOR_FIELDS, ROOT_FIELDS, SEQUENCE_FIELDS } from './theme-config-fields.js';
import { writeElements } from './theme-config-elements.js';
import { GRAPH_FIELDS } from './theme-config-graph.js';
import {
  declaredText,
  isUnmappedValue,
  PHASES,
  writeFields,
  type ConfigLine,
  type FieldTable,
  type Output,
  type Selector,
} from './theme-config-line.js';
import { printOf } from './theme-config-printers.js';
import { entryOf, fieldsOf, ignored, STYLE_NAME, type Warn } from './theme-config-value.js';
import type { ThemeOverride } from './theme.js';

/** One SName or stereotype of a `styleOverrides` key. */
const SELECTOR_PART = /^\.?[a-z][\w-]*$/iu;

/** `document..tag` -> `document`, `.tag`: a `StyleMap` key, whose stereotypes are dotted twice. */
function selectorOfKey(key: string): Selector | undefined {
  const parts = [...key.matchAll(/(?:^|\.)(\.?[^.]+)/gu)].map((part) => part[1]!);
  return parts.length > 0 && parts.every((part) => SELECTOR_PART.test(part)) ? parts : undefined;
}

const STYLE_OVERRIDES = 'styleOverrides';

/** One property of a `styleOverrides` selector, as the caller spells it. */
function writeOverride(field: string, selector: Selector, property: string, value: unknown, out: Output): void {
  const text = declaredText(property, `${field}.${property}`, printOf(value, 'scalar') ?? '', out.warn);
  if (text !== undefined) out.lines.push({ phase: 'override', selector, declaration: `${property} ${text}` });
}

/** The properties of one `styleOverrides` selector. */
function writeStyleOverride(key: string, selector: Selector, value: unknown, out: Output): void {
  const field = `${STYLE_OVERRIDES}.${key}`;
  for (const [index, [property, entry]] of Object.entries(fieldsOf(field, value, out.warn) ?? {}).entries()) {
    if (entry === undefined || entry === null) continue;
    if (STYLE_NAME.test(property)) writeOverride(field, selector, property, entry, out);
    else ignored(out.warn, entryOf(field, index), 'its name is not a style property');
  }
}

/**
 * `styleOverrides`: its own selectors and properties. They are a phase of their own, before the others (field-map.md),
 * so every field of the theme that declares the same property for an element wins, whatever the depth of the selector.
 * A selector with a stereotype stays above a field without one, as in any style sheet (`Style.java:121-134`).
 */
function writeStyleOverrides(value: unknown, out: Output): void {
  const overrides = Object.entries(fieldsOf(STYLE_OVERRIDES, value, out.warn) ?? {});
  for (const [index, [key, properties]] of overrides.entries()) {
    const selector = selectorOfKey(key);
    if (selector === undefined) ignored(out.warn, entryOf(STYLE_OVERRIDES, index), 'its name is not a style selector');
    else writeStyleOverride(key, selector, properties, out);
  }
}

type Declaration = Extract<ConfigLine, { readonly selector: Selector }>;

function sharedLength(a: Selector, b: Selector): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

// Code review: a theme that emits <style> makes documentStyleBuilder (document-back-color.ts) build a StyleBuilder for
// a document with no style of its own. Revisit if themed render time becomes a bottleneck.
/**
 * One `<style>` block, the least deep selectors first: `rectangle` is part of the signature of `group { rectangle }`.
 */
function styleBlock(declarations: readonly Declaration[]): readonly string[] {
  if (declarations.length === 0) return [];
  const lines: string[] = [];
  let open: Selector = [];
  const moveTo = (selector: Selector): void => {
    const shared = sharedLength(open, selector);
    for (let i = open.length; i > shared; i--) lines.push('}');
    for (const name of selector.slice(shared)) lines.push(`${name} {`);
    open = selector;
  };
  for (const { selector, declaration } of [...declarations].sort((a, b) => a.selector.length - b.selector.length)) {
    moveTo(selector);
    lines.push(declaration);
  }
  moveTo([]);
  return ['<style>', ...lines, '</style>'];
}

function linesOfPhase(lines: readonly ConfigLine[]): readonly string[] {
  return [
    ...styleBlock(lines.filter((line): line is Declaration => 'selector' in line)),
    ...lines.flatMap((line) => ('text' in line ? [line.text] : [])),
  ];
}

const at = (path: string) => ({ path, selector: [], phase: 'style' }) as const;

/** `colors`: its own fields, `colors.graph` and `colors.elements`. */
function writeColors(value: unknown, out: Output): void {
  const colors = fieldsOf('colors', value, out.warn);
  if (colors === undefined) return;
  writeFields(COLOR_FIELDS, colors, at('colors.'), out, ['graph', 'elements']);
  const graph = fieldsOf('colors.graph', colors['graph'], out.warn);
  if (graph !== undefined) writeFields(GRAPH_FIELDS, graph, at('colors.graph.'), out);
  const elements = fieldsOf('colors.elements', colors['elements'], out.warn);
  if (elements !== undefined) writeElements(elements, out);
}

/**
 * The config lines of `theme`'s mapped fields; {@link unmappedFieldsOf} has the others. It never throws: an untyped
 * caller may pass any value, and one that is not what its field holds is left out and reported (D6).
 */
export function partialThemeLines(theme: ThemeOverride, warn: Warn): readonly string[] {
  const out: Output = { lines: [], warn };
  const root = fieldsOf('theme', theme, warn);
  if (root === undefined) return [];
  writeStyleOverrides(root['styleOverrides'], out);
  writeFields(ROOT_FIELDS, root, at(''), out, ['colors', 'sequence', STYLE_OVERRIDES]);
  const sequence = fieldsOf('sequence', root['sequence'], warn);
  if (sequence !== undefined) writeFields(SEQUENCE_FIELDS, sequence, at('sequence.'), out);
  writeColors(root['colors'], out);
  return PHASES.flatMap((phase) => linesOfPhase(out.lines.filter((line) => line.phase === phase)));
}

/**
 * The fields of `source` its table leaves unmapped, group by group; `undefined` when it sets none. A value of another
 * type than its field's is not among them: {@link partialThemeLines} reports it.
 */
function unmappedOf<T extends object>(table: FieldTable, source: T | undefined): T | undefined {
  const picked = Object.entries(source ?? {}).flatMap(([key, value]) => {
    const entry = Object.hasOwn(table, key) ? table[key]! : undefined;
    if (entry === undefined) return [];
    if ('unmapped' in entry) return isUnmappedValue(entry, value) ? [[key, value] as const] : [];
    if (!('fields' in entry) || entry.each !== undefined) return [];
    const inner = unmappedOf(entry.fields, value as object | undefined);
    return inner === undefined ? [] : [[key, inner] as const];
  });
  return picked.length === 0 ? undefined : (Object.fromEntries(picked) as T);
}

/**
 * The part of `theme` no declaration can express (ctc D4), for `deepMergeTheme`; `undefined` when there is none. A
 * mapped field is never in it: merged there, it would win over the document.
 */
export function unmappedFieldsOf(theme: ThemeOverride | null): ThemeOverride | undefined {
  if (theme === null) return undefined;
  const root = unmappedOf(ROOT_FIELDS, theme);
  const sequence = unmappedOf(SEQUENCE_FIELDS, theme.sequence);
  const colors = unmappedOf({ ...COLOR_FIELDS, graph: { fields: GRAPH_FIELDS } }, theme.colors);
  if (root === undefined && sequence === undefined && colors === undefined) return undefined;
  return { ...root, ...(sequence && { sequence }), ...(colors && { colors }) };
}
