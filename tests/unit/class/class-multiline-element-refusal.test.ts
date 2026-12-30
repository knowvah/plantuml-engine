/**
 * `CommandCreateElementMultilines#executeNow` resolves its name with `quarkInContext(true, cleanId(idShort))`
 * (`CommandCreateElementMultilines.java:211`), whose `Failable.get()` throws on a refused name
 * (`CucaDiagram.java:246-248`): the jar shows its crash page. The port's multi-line element calls the same throwing
 * lookup (cmc review 2), so the class parse throws and `renderSync` draws our error page.
 *
 * Each row's jar oracle is an error page (`tests/fixtures/class-multiline-element-refusal/`,
 * `scripts/oracle-render.sh`); ours must be our own error page (user ruling 2026-10-10, docs/svg-conformance.md
 * "Error pages").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import { hasOurErrorBanner } from '../../helpers/our-error-banner.js';

const DIR = new URL('../../fixtures/class-multiline-element-refusal/', import.meta.url);

const read = (name: string, ext: string): string => readFileSync(new URL(`${name}.${ext}`, DIR), 'utf8');

/** The `@startuml` body as the class parser receives it. */
function bodyOf(name: string): string[] {
  return read(name, 'puml')
    .split('\n')
    .filter((l) => l !== '' && !l.startsWith('@'));
}

describe('a refused multi-line element name (CommandCreateElementMultilines)', () => {
  for (const name of ['not-a-package', 'bad-name'] as const) {
    it(`${name}: errors where the jar errors`, () => {
      expect(read(name, 'svg')).toContain('java.lang.IllegalStateException');
      expect(hasOurErrorBanner(renderSync(read(name, 'puml')))).toBe(true);
    });

    it(`${name}: the class parse refuses the block at its closing line, with what it threw`, () => {
      const lines = bodyOf(name);
      const refusal = parseRefusalOf(parseClass({ lines, type: 'class', linePositions: lines.map((_, i) => i) }));
      expect(refusal).toMatchObject({
        kind: 'execution',
        line: lines.indexOf(']'),
        rootCause: { message: 'IllegalStateException' },
      });
    });
  }
});
