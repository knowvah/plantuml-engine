/**
 * cmde T11: the description engine stays on the core cuca model (#299, description step, #310).
 *
 * - No `src/diagrams/description` file is an engine-local copy of `CucaDiagram`, `Entity`, `Link`, `Quark`,
 *   `HideOrShow`, `Plasma` or `EntityFactory` in the fork pin (`cuca-fork-pin.json`). One entry is allowed, named with
 *   its owner: `renderer-uid.ts`'s phantom-group uids, which wait on the svek driver reading core phantom entities
 *   (#301, the svek umbrella; evidence in its comment of 2026-11-29).
 * - No description file declares its own entity store, scope stack, counter or hide fold again: it exports none of the
 *   retired helpers' names, and `ParseState` declares none of the retired fields.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { CucaFork } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DESCRIPTION_DIR = 'src/diagrams/description/';
const MODEL_CLASSES: ReadonlySet<string> = new Set([
  'CucaDiagram',
  'Entity',
  'Link',
  'Quark',
  'HideOrShow',
  'Plasma',
  'EntityFactory',
]);
/** The one description model copy left, and the umbrella that retires it (#301). */
const ALLOWED = new Set(['src/diagrams/description/renderer-uid.ts Plasma']);
/** The retired helpers whose return would mean a second description model (cmde README "Done when"). */
const RETIRED_EXPORTS = [
  'emitNode',
  'ensureEndpoint',
  'effectiveHiddenIds',
  'effectiveRemovedIds',
  'resolveStillUnknown',
  'countQuarksByName',
];
/** The retired `ParseState` fields: the by-name indexes, the parent-array index, the container stack, the counter. */
const RETIRED_FIELDS = ['nodesById', 'qualifiedNodesById', 'parentArrayById', 'containerStack', 'uidCounter'];

/** The 9 description entries of the base pin (`11e168849`). */
const BASE_ENTRIES: readonly CucaFork[] = [
  { file: 'src/diagrams/description/ast-link.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/description/ast.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/description/ast.ts', upstream: 'HideOrShow' },
  { file: 'src/diagrams/description/command-table-directives.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/description/description-elk-adapter.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/description/element-grammar.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/description/namespace-groups.ts', upstream: 'Plasma' },
  { file: 'src/diagrams/description/namespace-pack.ts', upstream: 'Entity' },
  { file: 'src/diagrams/description/renderer-uid.ts', upstream: 'Plasma' },
];

/** The description forks of the model layer a pin lists, minus the allowed one. */
export function descriptionModelForks(forks: readonly CucaFork[]): string[] {
  return forks
    .filter((f) => f.file.startsWith(DESCRIPTION_DIR) && MODEL_CLASSES.has(f.upstream))
    .map((f) => `${f.file} ${f.upstream}`)
    .filter((key) => !ALLOWED.has(key));
}

function pin(): CucaFork[] {
  const raw = readFileSync(join(REPO, 'tests/architecture/cuca-fork-pin.json'), 'utf8');
  return (JSON.parse(raw) as { forks: CucaFork[] }).forks;
}

function descriptionSources(): Array<[string, string]> {
  return readdirSync(join(REPO, DESCRIPTION_DIR))
    .filter((f) => f.endsWith('.ts'))
    .map((name) => [name, readFileSync(join(REPO, DESCRIPTION_DIR, name), 'utf8')]);
}

describe('the description engine stays on the core cuca model (cmde T11)', () => {
  it('pins no description fork of CucaDiagram, Entity, Link, Quark, HideOrShow, Plasma or EntityFactory', () => {
    expect(descriptionModelForks(pin())).toEqual([]);
  });

  it('fails on a pin that re-adds any of the base entries except the one #301 owns', () => {
    for (const fork of BASE_ENTRIES) {
      const key = `${fork.file} ${fork.upstream}`;
      expect(descriptionModelForks([...pin(), fork])).toEqual(ALLOWED.has(key) ? [] : [key]);
    }
  });

  it('exports none of the retired entity-store, endpoint, fold or count helpers', () => {
    const offenders: string[] = [];
    for (const [name, source] of descriptionSources())
      for (const helper of RETIRED_EXPORTS)
        if (new RegExp(`export\\s+(?:function|const|let|interface|type)\\s+${helper}\\b`).test(source))
          offenders.push(`${name} ${helper}`);
    expect(offenders).toEqual([]);
  });

  it('declares none of the retired ParseState fields', () => {
    const source = readFileSync(join(REPO, DESCRIPTION_DIR, 'parse-state.ts'), 'utf8');
    const body = /export interface ParseState \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '';
    expect(body.length).toBeGreaterThan(0);
    expect(RETIRED_FIELDS.filter((field) => new RegExp(`^\\s+${field}\\??:`, 'm').test(body))).toEqual([]);
  });
});
