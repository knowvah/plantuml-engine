/**
 * Reads the rows of the v1.0 final check (#136) from the committed measurements: the survey of each corpus bucket, and
 * the baselines of the fixtures written here. No renderer and no jar.
 *
 * Not read, because their differences are numbers inside a test file: the fixtures of `*.authored.test.ts`. Each of
 * those tests holds its own rows.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { registeredEngineTypes } from '../parity-dashboard-inputs.js';
import type { FixtureRow } from '../svg-parity-survey.js';
import { ledgerIds, type CheckRow, type CheckSummary, type Evidence, type Ruling } from './v1-final-check.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SURVEY_DIR = join(REPO, 'tests', 'oracle', 'svg-conformance');
const GOLDENS = join(REPO, 'oracle', 'goldens');
const FIXTURES = join(REPO, 'tests', 'fixtures');

export const V1_PIN_PATH = join(REPO, 'oracle', 'v1-open-rows.json');
export const V1_REPORT_PATH = join(REPO, 'docs', 'v1-final-check.md');

/** The committed list. `verified` holds the rows that the gate renders again on every run. */
export interface V1Pin extends CheckSummary {
  readonly $comment: string;
  readonly verified: Readonly<Record<string, Ruling>>;
}

const read = <T>(...path: string[]): T => JSON.parse(readFileSync(join(...path), 'utf8')) as T;

const NOTE_LENGTH = 160;
const short = (note: string): string => (note.length > NOTE_LENGTH ? `${note.slice(0, NOTE_LENGTH - 1)}…` : note);

const SURVEY_FILE = /^parity-([a-z0-9]+)\.json$/;

/** Every row of every bucket of the survey. `parity.json` repeats two of them for another gate. */
export function corpusRows(): CheckRow[] {
  return readdirSync(SURVEY_DIR).flatMap((file) => {
    const type = SURVEY_FILE.exec(file)?.[1];
    if (type === undefined) return [];
    return read<{ fixtures: FixtureRow[] }>(SURVEY_DIR, file).fixtures.map((row) => ({
      id: `svg-${type}/${row.slug}`,
      source: 'corpus',
      conformant: row.verdict === 'conformant',
      note: short(row.firstDiff ?? row.maxDeltaPath ?? row.verdict),
    }));
  });
}

interface BaselineRow {
  readonly slug: string;
  readonly weightedScore?: number | null;
  readonly score?: number;
  readonly diffCount: number | null;
  readonly reason?: string;
  /** The jar's error page, which the gate of the family pairs with ours (ruling 2026-10-10). */
  readonly jarError?: unknown;
}

const BASELINE = 'authored-baseline.json';
const NO_REASON = 'no reason in the baseline';

/** `oracle/goldens/svg-<family>/authored-baseline.json`: a row of no weight is conformant. */
function baselineRows(): CheckRow[] {
  const families = readdirSync(GOLDENS).filter((name) => existsSync(join(GOLDENS, name, BASELINE)));
  return families.flatMap((name) => {
    const file = read<{ fixtures?: BaselineRow[]; rows?: BaselineRow[] }>(GOLDENS, name, BASELINE);
    return (file.fixtures ?? file.rows ?? []).map((row) => ({
      id: `authored-${name.replace(/^svg-/, '')}/${row.slug}`,
      source: 'authored',
      conformant: row.jarError !== undefined || ((row.weightedScore ?? row.score) === 0 && row.diffCount === 0),
      note: short(row.reason ?? NO_REASON),
    }));
  });
}

const PIN_FAMILIES = ['diagram-style-scope', 'document-background'] as const;

/** The two pins that hold one row for each engine and case. */
function pinnedRows(): CheckRow[] {
  return PIN_FAMILIES.flatMap((family) => {
    const { rows } = read<{ rows: Record<string, { conformant: boolean; diffCount: number }> }>(
      GOLDENS,
      `${family}.json`,
    );
    return Object.entries(rows).map(([slug, { conformant, diffCount }]) => ({
      id: `authored-${family}/${slug}`,
      source: 'authored',
      conformant,
      note: `${diffCount} differences`,
    }));
  });
}

const JSON_FAMILY = ['json', 'yaml', 'hcl'] as const;
const PUML = '.puml';

/** The JSON family pins the distance of each row that is not conformant, and no other. */
function jsonFamilyRows(): CheckRow[] {
  const { rows } = read<{ rows: Record<string, unknown> }>(GOLDENS, 'json-family-positional.json');
  return JSON_FAMILY.flatMap((type) =>
    readdirSync(join(FIXTURES, type))
      .filter((file) => file.endsWith(PUML) && existsSync(join(FIXTURES, type, file.replace(PUML, '.svg'))))
      .map((file) => file.slice(0, -PUML.length))
      .map((slug) => ({
        id: `authored-${type}/${slug}`,
        source: 'authored',
        conformant: !(`authored:${type}/${slug}` in rows),
        note: 'placement (oracle/goldens/json-family-positional.json)',
      })),
  );
}

export function allRows(): CheckRow[] {
  return [...corpusRows(), ...baselineRows(), ...pinnedRows(), ...jsonFamilyRows()];
}

export function loadEvidence(verified: Evidence['verified']): Evidence {
  return {
    signed: ledgerIds(read(REPO, 'oracle', 'accepted-divergences.json')),
    verified,
    divergences: readFileSync(join(REPO, 'DIVERGENCES.md'), 'utf8'),
  };
}

export const loadPin = (): V1Pin => read<V1Pin>(V1_PIN_PATH);

export function registeredPlugins(): string[] {
  return registeredEngineTypes(readFileSync(join(REPO, 'src', 'registered-plugins.ts'), 'utf8'));
}

/** The source of a row and the jar's drawing of it, or `undefined` where the row is not one pair of files. */
export function fixturePair(id: string): { markup: string; golden: string } | undefined {
  const [family, slug] = [id.slice(0, id.indexOf('/')), id.slice(id.indexOf('/') + 1)];
  const [puml, svg] = family.startsWith('svg-')
    ? ['in.puml', 'in.svg'].map((file) => join(REPO, 'test-results', 'dot-cache', family.slice(4), slug, file))
    : [PUML, '.svg'].map((end) => join(FIXTURES, family.replace(/^authored-/, ''), `${slug}${end}`));
  if (!existsSync(puml!) || !existsSync(svg!)) return undefined;
  return { markup: readFileSync(puml!, 'utf8'), golden: readFileSync(svg!, 'utf8') };
}
