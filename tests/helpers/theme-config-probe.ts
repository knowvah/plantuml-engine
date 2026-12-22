/**
 * Sample values for the `Theme` field tables of `src/core/theme-config-*.ts`, and what each one's config lines do
 * (#312).
 */
import { buildTheme } from '../../src/core/build-theme.js';
import { partialThemeLines } from '../../src/core/theme-config-partial.js';
import type { FieldLine, FieldTable, UnmappedLine } from '../../src/core/theme-config-line.js';
import { resolveSkinparam } from '../../src/core/skinparam.js';
import { defaultTheme, type Theme, type ThemeOverride } from '../../src/core/theme.js';
import { preprocess } from '../../src/core/preprocessor.js';

export const SAMPLE_COLOR = '#123456';
export const SAMPLE_TAG = 'foo';
const SAMPLE_NUMBER = 17;
const SAMPLE_FAMILY = 'Courier';
/** The engines `buildTheme` scopes `<style>` declarations for. */
const ENGINES = ['class', 'state', 'description', 'activity'] as const;

/** Fields whose value is neither a colour, a number, a flag nor a family. */
const SAMPLES: Readonly<Record<string, unknown>> = {
  cardinalityFontStyle: 'bold',
  diagramMargin: { top: 1, right: 2, bottom: 3, left: 4 },
  linetype: 'ortho',
  fixCircleLabelOverlapping: true,
  componentStyle: 'uml1',
  conditionEndStyle: 'hline',
  conditionStyle: 'insideDiamond',
  actorStyle: 'AWESOME',
  monochrome: 'reverse',
  reverseColor: 'dark',
  stereotypeAlignment: 'left',
  svgDimensionStyle: false,
  strictUml: true,
  genericDisplayOld: true,
  footbox: 'hide',
  handwritten: true,
  packageStyle: 'rect',
  topurl: 'http://x/',
  lengthAdjust: 'none',
  sameClassWidth: true,
  hyperlinkUnderline: false,
  svgLinkTarget: '_blank',
  preserveAspectRatio: 'xMid',
  swimlaneWidth: -1,
  swimlaneWrapTitleWidth: '20',
  guillemetStart: '<',
  guillemetEnd: '>',
  stateMessageAlignment: 'CENTER',
  arrowFontStyle: 'bold',
};

const AS_SAMPLES: Readonly<Record<string, unknown>> = {
  face: { bold: true, italic: false },
  dash: { dashVisible: 3, dashSpace: 4 },
  dashArray: '3 4',
};

const PROPERTY_SAMPLES: Readonly<Record<string, unknown>> = {
  ShowStereotype: false,
  HorizontalAlignment: 'right',
};

function scalarOf(key: string, line: { readonly as?: string; readonly property?: string }): unknown {
  if (Object.hasOwn(SAMPLES, key)) return SAMPLES[key];
  if (line.as !== undefined && Object.hasOwn(AS_SAMPLES, line.as)) return AS_SAMPLES[line.as];
  if (line.property !== undefined && Object.hasOwn(PROPERTY_SAMPLES, line.property))
    return PROPERTY_SAMPLES[line.property];
  if (/(?:bold|italic)$/iu.test(key)) return true;
  if (/family|fontname$/iu.test(key)) return SAMPLE_FAMILY;
  return /size|thickness|width|corner|radius|sep$|dpi|shadowing|inheritance|padding/iu.test(key)
    ? SAMPLE_NUMBER
    : SAMPLE_COLOR;
}

export interface Probe {
  readonly path: readonly string[];
  readonly name: string;
  readonly value: unknown;
  readonly option: ThemeOverride;
}

function probeOf(path: readonly string[], line: Exclude<FieldLine, UnmappedLine>): Probe {
  const key = path.at(-1)!;
  const scalar = scalarOf(key, line as { as?: string; property?: string });
  const each = 'each' in line ? line.each : undefined;
  const value = each === undefined ? scalar : { [each === 'name' ? 'public' : SAMPLE_TAG]: scalar };
  const option = path.reduceRight<unknown>((inner, name) => ({ [name]: inner }), value) as ThemeOverride;
  return { path, name: path.join('.'), value, option };
}

/** One probe for every mapped field of `table`, groups opened. */
export function probesOf(table: FieldTable, above: readonly string[] = []): readonly Probe[] {
  return Object.entries(table).flatMap(([key, line]) => {
    if ('unmapped' in line) return [];
    const path = [...above, key];
    if ('fields' in line) return probesOf(line.fields, line.each === undefined ? path : [...path, SAMPLE_TAG]);
    return [probeOf(path, line)];
  });
}

/** The config lines of `option`; a warning is a test error. */
export function linesOf(option: ThemeOverride): readonly string[] {
  return partialThemeLines(option, (message) => {
    throw new Error(message);
  });
}

/** The skinparam keys of `probes`' lines that `resolveSkinparam` knows no reader for. */
export function unreadKeysOf(probes: readonly Probe[]): readonly string[] {
  const lines = probes.flatMap((probe) => linesOf(probe.option)).filter((line) => line.startsWith('skinparam '));
  const { skinparam } = preprocess(['@startuml', ...lines, '@enduml'].join('\n'));
  return resolveSkinparam(skinparam, defaultTheme).unknown;
}

/** The themes a document of nothing but `lines` builds, one for each engine. */
export function themesOf(lines: readonly string[]): readonly Theme[] {
  const block = preprocess(['@startuml', ...lines, '@enduml'].join('\n'));
  return ENGINES.map((engine) => buildTheme(block, undefined, engine).theme);
}

/** Colours are held in upper case, `none` and named ones as they are. */
function comparable(value: unknown): string {
  return JSON.stringify(value ?? null).toLowerCase();
}

/** The engines, by index, whose theme for `lines` has `probe`'s value. */
function holders(probe: Probe, lines: readonly string[]): readonly number[] {
  return themesOf(lines).flatMap((theme, index) => {
    const held = probe.path.reduce<unknown>((at, name) => (at as Record<string, unknown> | undefined)?.[name], theme);
    return comparable(held) === comparable(probe.value) ? [index] : [];
  });
}

/** True when a document of `probe`'s lines builds a theme with its value, in an engine that has another one without them. */
export function isHeld(probe: Probe): boolean {
  const without = holders(probe, []);
  return holders(probe, linesOf(probe.option)).some((index) => !without.includes(index));
}

/** The names of the `probes` a built theme holds and whose lines pass no `changes`: held is all that is proven. */
export function heldOnlyOf(
  probes: readonly Probe[],
  changes: (lines: readonly string[]) => boolean,
): readonly string[] {
  return probes.filter((probe) => isHeld(probe) && !changes(linesOf(probe.option))).map((probe) => probe.name);
}

/** The fields of `probes` no built theme holds, and whose sample is no colour: their exact lines have to be pinned. */
export function unprovenOf(
  probes: readonly Probe[],
  drawn: (lines: readonly string[]) => string,
): Readonly<Record<string, string>> {
  const rest = probes.filter((probe) => !isHeld(probe) && !drawn(linesOf(probe.option)).includes(SAMPLE_COLOR));
  return Object.fromEntries(rest.map((probe) => [probe.name, linesOf(probe.option).join(' ')]));
}
