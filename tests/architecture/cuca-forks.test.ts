/**
 * Re-mirror fitness function (user ruling 2026-11-26; umbrellas #299-#305).
 *
 * Upstream draws every cuca diagram through one shared layer (`CucaDiagram`,
 * `Entity`, `GeneralImageBuilder`, `SvekEdge`, `ClusterHeader`, …). The port
 * has faithful copies under `src/core/`, but class, description and state grew
 * their own, so one upstream mechanism became one issue per engine. This test
 * pins today's engine-local copies (`cuca-fork-pin.json`) and lets the list
 * only shrink:
 *
 * - a fork not in the pin fails: route the file through the core port instead;
 * - a pinned fork that is gone fails too, so the pin cannot go stale.
 *
 * A mission that ports a new class into `src/core/` and so exposes existing
 * forks regenerates the pin with `npx tsx scripts/update-cuca-fork-pin.ts`
 * and says so in its decision journal.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findCucaForks, forkKey, forkedClassesIn, type CucaFork } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN_PATH = join(REPO, 'tests/architecture/cuca-fork-pin.json');

const pinned = (): CucaFork[] => (JSON.parse(readFileSync(PIN_PATH, 'utf8')) as { forks: CucaFork[] }).forks;

describe('forkedClassesIn', () => {
  const core = new Set(['SvekEdge', 'Cluster', 'Entity']);

  it('counts a cited core class the file does not import', () => {
    const source = '/** @see net/sourceforge/plantuml/svek/SvekEdge.java:299 and Cluster#drawU */\nconst x = 1;';
    expect(forkedClassesIn(source, core)).toEqual(['Cluster', 'SvekEdge']);
  });

  it('does not count a cited class whose core port the file imports', () => {
    const source = "import { SvekEdge } from '../../core/svek/SvekEdge.js';\n/** @see SvekEdge.java */";
    expect(forkedClassesIn(source, core)).toEqual([]);
  });

  it('does not count a cited class the file reaches through an imported core subclass', () => {
    const source =
      "import { AbstractEntityDiagram } from '../../core/classdiagram/AbstractEntityDiagram.js';\n/** @see CucaDiagram.java */";
    const subclasses = new Map([['CucaDiagram', ['AbstractEntityDiagram']]]);
    expect(forkedClassesIn(source, new Set(['CucaDiagram']), subclasses)).toEqual([]);
    expect(forkedClassesIn(source, new Set(['CucaDiagram']))).toEqual(['CucaDiagram']);
  });

  it('ignores classes core does not port and mentions outside @see', () => {
    const source = '/** @see GraphvizImageBuilder.java */\n// Entity.java is mentioned here only';
    expect(forkedClassesIn(source, core)).toEqual([]);
  });
});

describe('engine-local copies of the shared cuca layer (re-mirror ruling 2026-11-26)', () => {
  const current = findCucaForks(REPO);
  const pin = new Set(pinned().map(forkKey));
  const now = new Set(current.map(forkKey));

  it('adds no new fork: route the file through the src/core/ port instead', () => {
    expect(current.map(forkKey).filter((key) => !pin.has(key))).toEqual([]);
  });

  it('keeps the pin shrink-only: remove retired forks from cuca-fork-pin.json', () => {
    expect([...pin].filter((key) => !now.has(key))).toEqual([]);
  });
});
