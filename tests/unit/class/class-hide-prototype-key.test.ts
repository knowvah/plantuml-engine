/**
 * `CommandHideShowByGender` reads its type keyword from a fixed table (`CommandHideShowByGender.java:233-260`); a word
 * outside it is looked up as an entity and refused `No such element` when absent. The port's tables were plain objects
 * indexed with user text, so `constructor` read `Object.prototype.constructor` and the line silently did nothing.
 *
 * The jar oracle is an error page (`tests/fixtures/class-hide-prototype-key/`, `scripts/oracle-render.sh`); ours must
 * be our own error page (user ruling 2026-10-10, docs/svg-conformance.md "Error pages").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import { hasOurErrorBanner } from '../../helpers/our-error-banner.js';

const DIR = new URL('../../fixtures/class-hide-prototype-key/', import.meta.url);
const NAME = 'hide-constructor';
const MESSAGE = 'No such element constructor';

const read = (ext: string): string => readFileSync(new URL(`${NAME}.${ext}`, DIR), 'utf8');

describe('a hide gender word that names an Object.prototype member', () => {
  it('errors where the jar errors', () => {
    expect(read('svg')).toContain(MESSAGE);
    expect(hasOurErrorBanner(renderSync(read('puml')))).toBe(true);
  });

  it('the class parse refuses it as an unknown element', () => {
    const lines = read('puml')
      .split('\n')
      .filter((l) => l !== '' && !l.startsWith('@'));
    const refusal = parseRefusalOf(parseClass({ lines, type: 'class', linePositions: lines.map((_, i) => i) }));
    expect(refusal?.message).toBe(MESSAGE);
    expect(refusal?.kind).toBe('execution');
    expect(refusal?.line).toBe(1);
  });
});
