/**
 * Mission `linetype-ortho-routing` T6: `skinparam linetype` reaches the description graph. Core reads it from the
 * diagram's skin param (`DotStringFactory.java:157-163`, `SkinParam#getDotSplines`).
 *
 * The single description-engine fixture that carries `splines=` in its pinned jar DOT
 * (`.agent-notes/lor-containment.md`): `zosaxo-93-nici652` (component, ortho).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import { toSvekDot } from '../../../src/core/svek-dot-emit.js';

const GOLDENS = join(dirname(fileURLToPath(import.meta.url)), '../../../oracle/goldens/description');

const measurer = new DeterministicMeasurer();

function captureFirst(puml: string): DotInputGraph {
  const captured = captureGraphs(() => {
    renderSync(puml, { measurer });
  });
  return captured[0]!;
}

/** The single `splines`/`forcelabels` line of a fixture's own pinned jar
 *  DOT (`svek-1.dot`), or `undefined` if it carries none. */
function jarSplinesLine(slug: string): string | undefined {
  const dot = readFileSync(join(GOLDENS, slug, 'svek-1.dot'), 'utf8');
  return dot.split('\n').find((l) => l.includes('splines') || l.includes('forcelabels'));
}

/** The single `splines`/`forcelabels` line our own `toSvekDot` emits for a
 *  fixture's captured `DotInputGraph`, or `undefined` if it carries none. */
function ourSplinesLine(slug: string): string | undefined {
  const puml = readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8');
  const dot = toSvekDot(captureFirst(puml));
  return dot.split('\n').find((l) => l.includes('splines') || l.includes('forcelabels'));
}

describe('skinparam linetype on the description graph', () => {
  it('carries linetype: "ortho" on the DotInputGraph', () => {
    const puml = ['@startuml', 'skinparam linetype ortho', 'component A', 'component B', 'A --> B', '@enduml'].join(
      '\n',
    );
    expect(captureFirst(puml).linetype).toBe('ortho');
  });

  it('carries linetype: "polyline" on the DotInputGraph', () => {
    const puml = ['@startuml', 'skinparam linetype polyline', 'component A', 'component B', 'A --> B', '@enduml'].join(
      '\n',
    );
    expect(captureFirst(puml).linetype).toBe('polyline');
  });

  it('leaves linetype absent (not explicit undefined) with no skinparam set', () => {
    const puml = ['@startuml', 'component A', 'component B', 'A --> B', '@enduml'].join('\n');
    expect('linetype' in captureFirst(puml)).toBe(false);
  });
});

describe('zosaxo-93-nici652 (ortho): emitted splines line matches the pinned jar DOT', () => {
  it('splines=ortho;forcelabels=true; on one line, matching svek-1.dot', () => {
    const jar = jarSplinesLine('zosaxo-93-nici652');
    const ours = ourSplinesLine('zosaxo-93-nici652');
    expect(jar).toBe('splines=ortho;forcelabels=true;');
    expect(ours).toBe(jar);
  });
});
