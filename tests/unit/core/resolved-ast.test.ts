/** A refused resolution is thrown with the page to draw, and with what the command threw as its cause. */
import { describe, expect, it } from 'vitest';

import type { Resolution } from '../../../src/core/dispatcher.js';
import { DiagramRefusal } from '../../../src/core/error/error-diagrams.js';
import { refuse } from '../../../src/core/parse-refusal.js';
import { astOf } from '../../../src/core/resolved-ast.js';

/** What {@link astOf} throws for a refusal with that root cause. */
function thrownFor(rootCause?: Error): unknown {
  const refusal = { ...refuse('execution', 3, 1, 'boom'), ...(rootCause === undefined ? {} : { rootCause }) };
  const resolution = { plugin: { type: 'state' }, refusal, ast: undefined } as unknown as Resolution;
  try {
    return astOf(resolution);
  } catch (e) {
    return e;
  }
}

describe('astOf', () => {
  it('throws a refusal with the error of the command as its cause', () => {
    const rootCause = new Error('NumberFormatException: x');
    const thrown = thrownFor(rootCause);
    expect(thrown).toBeInstanceOf(DiagramRefusal);
    expect((thrown as DiagramRefusal).message).toBe('boom');
    expect((thrown as DiagramRefusal).cause).toBe(rootCause);
  });

  it('gives a refusal nothing threw no cause', () => {
    expect((thrownFor() as DiagramRefusal).cause).toBeUndefined();
  });
});
