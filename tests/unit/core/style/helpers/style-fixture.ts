/**
 * Builds port `Style`s from the jar-dumped index fixtures in `../fixtures/`, and reads them back
 * into the same JSON shape for comparison.
 *
 * The fixtures are dumped by `../fixtures/probe/` from `oracle/dist/plantuml-oracle.jar`
 * (upstream's `StyleIndex` engine, c9d62097ff5+): reflection over `StyleBuilder.index` /
 * `StyleQuery.atoms` / `Style.map` / `ValueImpl.value`, then `Idea.getStyle()` on every parsed
 * idea. Each style is `{ atoms, level, star, values: { PName: [light, dark, specificity] } }`:
 * `atoms` in `AtomArray` order (`StyleAtom#toString`: an SName, or `.stereotype`), `level` -1 for
 * none (LevelConstraint.java:73), `specificity` as `Specificity#toString`.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Style } from '../../../../../src/core/style/Style.js';
import { StyleQuery } from '../../../../../src/core/style/StyleQuery.js';
import { Specificity } from '../../../../../src/core/style/Specificity.js';
import { ValueImpl } from '../../../../../src/core/style/ValueImpl.js';
import { PNAMES, type PName } from '../../../../../src/core/style/PName.js';
import type { SName } from '../../../../../src/core/style/SName.js';
import type { Value } from '../../../../../src/core/style/Value.js';

/** `[light, dark, specificity]` of one `DarkString`. */
export type DumpedValue = readonly [string | null, string | null, string];

export interface DumpedStyle {
  readonly atoms: readonly string[];
  readonly level: number;
  readonly star: boolean;
  readonly values: Readonly<Partial<Record<PName, DumpedValue>>>;
}

export interface DumpedIdea {
  readonly branch: 'regular' | 'reverse';
  readonly label: string;
  readonly level: number;
  readonly style: DumpedStyle;
}

export interface DumpedScenario {
  readonly storage: readonly DumpedStyle[];
  readonly ideas: readonly DumpedIdea[];
}

const FIXTURES = new URL('../fixtures/', import.meta.url);

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(name, FIXTURES)), 'utf8'));
}

/** The jar's storage after loading `plantuml.skin` alone (`* r` source). */
export function skinStorageDump(): readonly DumpedStyle[] {
  return readFixture('plantuml-skin-storage.json') as readonly DumpedStyle[];
}

/** Per scenario: the jar's full storage and every idea's `Idea.getStyle()`. */
export function ideaScenarioDump(name: 'depth' | 'stereo'): DumpedScenario {
  return (readFixture('mindmap-idea-styles.json') as Record<string, DumpedScenario>)[name] as DumpedScenario;
}

const SPECIFICITY = /^(-?\d+)(?:,stereo=(\d+))?(?:,ancestor=(-?\d+))?$/;

/** `Specificity#toString` ("override" | "o" | "o,stereo=c" | "o,stereo=c,ancestor=r") parsed back. */
export function specificityFromDump(text: string): Specificity {
  if (text === 'override') return Specificity.forcedOverride();
  const m = SPECIFICITY.exec(text);
  if (m === null) throw new Error(`not a Specificity: ${text}`);
  let result = Specificity.atOrder(Number(m[1])).withStereotypeCount(Number(m[2] ?? '0'));
  if (m[3] !== undefined) result = result.withAncestorRank(Number(m[3]));
  return result;
}

/** One `ValueImpl` holding exactly the dumped `DarkString`. */
export function valueFromDump([light, dark, specificity]: DumpedValue): Value {
  return ValueImpl.of(light ?? undefined, dark ?? undefined, specificityFromDump(specificity));
}

/** The query a dumped style carries. */
export function queryFromDump(d: Omit<DumpedStyle, 'values'>): StyleQuery {
  let query = StyleQuery.empty();
  for (const atom of d.atoms)
    query = atom.startsWith('.') ? query.withStereotype(atom.substring(1)) : query.add(atom as SName);
  if (d.level !== -1) query = query.addLevel(d.level);
  if (d.star) query = query.addStar();
  return query;
}

export function styleFromDump(d: DumpedStyle): Style {
  const map = new Map<PName, Value>();
  for (const name of PNAMES) {
    const v = d.values[name];
    if (v !== undefined) map.set(name, valueFromDump(v));
  }
  return new Style(queryFromDump(d), map);
}

/** Reads `value.toString()` (`DarkString#toString`, "v1/v2 (specificity)") back into a tuple. */
function dumpValue(v: Value): DumpedValue {
  const m = /^(.*)\/(.*) \(([^()]+)\)$/.exec(v.toString());
  if (m === null) throw new Error(`not a DarkString: ${v.toString()}`);
  const orNull = (s: string | undefined): string | null => (s === 'null' || s === undefined ? null : s);
  return [orNull(m[1]), orNull(m[2]), m[3] as string];
}

/** The inverse of {@link styleFromDump}, for whole-style comparison. */
export function dumpStyle(style: Style): DumpedStyle {
  const query = style.getQuery();
  const values: Partial<Record<PName, DumpedValue>> = {};
  for (const name of PNAMES) if (style.hasValue(name)) values[name] = dumpValue(style.value(name));
  return {
    atoms: [...query.getAtoms()].map((atom) => atom.toString()),
    level: query.getLevelConstraint().getLevel(),
    star: query.getLevelConstraint().isStar(),
    values,
  };
}
