/**
 * cms T10: the state engine stays on the core cuca model (#299, state step).
 *
 * - No `src/diagrams/state` file is an engine-local copy of `CucaDiagram`, `Entity`, `Link`, `Quark`, `HideOrShow`,
 *   `Plasma` or `EntityFactory` in the fork pin (`cuca-fork-pin.json`, the re-mirror fitness function). One entry is
 *   allowed, named with its owner: the composite description block's `Entity#getStateDescription`, which waits on
 *   `ClusterHeader` (#302, the cluster umbrella).
 * - No state file declares its own scope stack, by-name index or hide fold again: it exports none of the retired
 *   helpers' names.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { CucaFork } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const STATE_DIR = 'src/diagrams/state/';
const MODEL_CLASSES: ReadonlySet<string> = new Set([
  'CucaDiagram',
  'Entity',
  'Link',
  'Quark',
  'HideOrShow',
  'Plasma',
  'EntityFactory',
]);
/** The one state model copy left, and the umbrella that retires it (#302). */
const ALLOWED = new Set(['src/diagrams/state/state-composite-description-block.ts Entity']);
/** The retired helpers whose return would mean a second state model (cms README "Done when"). */
const RETIRED_EXPORTS = ['makeScope', 'resolveOrCreateDottedPath', 'globalByName', 'markHidden'];

/** The state forks of the model layer a pin lists, minus the allowed one. */
export function stateModelForks(forks: readonly CucaFork[]): string[] {
  return forks
    .filter((f) => f.file.startsWith(STATE_DIR) && MODEL_CLASSES.has(f.upstream))
    .map((f) => `${f.file} ${f.upstream}`)
    .filter((key) => !ALLOWED.has(key));
}

function pin(): CucaFork[] {
  const raw = readFileSync(join(REPO, 'tests/architecture/cuca-fork-pin.json'), 'utf8');
  return (JSON.parse(raw) as { forks: CucaFork[] }).forks;
}

describe('the state engine stays on the core cuca model (cms T10)', () => {
  it('pins no state fork of CucaDiagram, Entity, Link, Quark, HideOrShow, Plasma or EntityFactory', () => {
    expect(stateModelForks(pin())).toEqual([]);
  });

  it('fails on a pin that re-adds any of the 19 state entries the mission started from', () => {
    const base: CucaFork[] = [
      { file: 'src/diagrams/state/state-parse-resolve.ts', upstream: 'Quark' },
      { file: 'src/diagrams/state/state-hidden.ts', upstream: 'Link' },
      { file: 'src/diagrams/state/state-directives.ts', upstream: 'HideOrShow' },
    ];
    for (const fork of base) expect(stateModelForks([...pin(), fork])).toEqual([`${fork.file} ${fork.upstream}`]);
  });

  it('exports none of the retired scope-stack, by-name or hide-fold helpers', () => {
    const offenders: string[] = [];
    for (const name of readdirSync(join(REPO, STATE_DIR)).filter((f) => f.endsWith('.ts'))) {
      const source = readFileSync(join(REPO, STATE_DIR, name), 'utf8');
      for (const helper of RETIRED_EXPORTS)
        if (new RegExp(`export\\s+(?:function|const|let|interface|type)\\s+${helper}\\b`).test(source))
          offenders.push(`${name} ${helper}`);
    }
    expect(offenders).toEqual([]);
  });
});
