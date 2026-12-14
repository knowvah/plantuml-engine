/**
 * What the ELK maker reads off a description link: the core `Link` (`CucaDiagramFileMakerElk.java:190-278`,
 * `MyElkEdge.java:159-180`). Expected strokes and texts are the oracle jar's, kept as the fixtures under
 * `tests/fixtures/description-elk-links/` (`scripts/oracle-render.sh`).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { ElkBackend } from '../../../src/index.js';
import { renderSync } from '../../../src/index.js';
import { prepareElkOnce } from '../../oracle/svg-conformance/render-fixture-class.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/description-elk-links');
const ELK_PRAGMA = '!pragma layout elk';

let elk: ElkBackend;
beforeAll(async () => {
  elk = await prepareElkOnce();
});

function render(source: string): string {
  return renderSync(
    source,
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml', elk }),
  );
}

const fixture = (name: string, ext: 'puml' | 'svg'): string => readFileSync(join(FIXTURES, `${name}.${ext}`), 'utf8');

/** The `stroke` style of every drawn line and polygon, in document order. */
function strokesOf(svg: string): string[] {
  return [...svg.matchAll(/<(?:line|polygon)[^>]* style="(stroke:[^"]*)"/g)].map((m) => m[1]!);
}

/** The `<text>` contents drawn at the quantifier and label size, in document order. */
function labelTextsOf(svg: string): string[] {
  return [...svg.matchAll(/<text[^>]*font-size="13"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
}

describe('ELK link colours (MyElkEdge.java:159-180)', () => {
  const COLOURS = 'elk-link-colours';

  it('draws the strokes the jar draws', () => {
    expect(strokesOf(render(fixture(COLOURS, 'puml')))).toEqual(strokesOf(fixture(COLOURS, 'svg')));
  });

  it('gives `#red;line.dashed` its 7,7 dash and `#red;line.bold` its width 2', () => {
    const [dashed, , bold] = strokesOf(render(fixture(COLOURS, 'puml')));
    expect(dashed).toBe('stroke:#F00;stroke-width:1;stroke-dasharray:7,7;');
    expect(bold).toBe('stroke:#F00;stroke-width:2;');
  });
});

describe('ELK link texts (Labels.java:78-103)', () => {
  const LINE = 'A --> B : "1" (x) "n"';
  const sourceOf = (pragma: string): string =>
    ['@startuml', pragma, 'component A', 'component B', LINE, '@enduml'].join('\n');

  it('draws the label and quantifiers svek draws', () => {
    const svek = labelTextsOf(render(sourceOf('')));
    expect(svek.slice().sort()).toEqual(['1', 'n', 'x']);
    expect(labelTextsOf(render(sourceOf(ELK_PRAGMA))).sort()).toEqual(svek.slice().sort());
  });

  it('strips the parentheses of a whole label the way the jar does', () => {
    expect(labelTextsOf(fixture('elk-link-quantifiers', 'svg'))).toContain('x');
    expect(labelTextsOf(render(fixture('elk-link-quantifiers', 'puml')))).toEqual(
      labelTextsOf(fixture('elk-link-quantifiers', 'svg')),
    );
  });
});
