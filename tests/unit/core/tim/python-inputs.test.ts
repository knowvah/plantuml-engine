/**
 * The diagram's own inputs to the Python interpreter (side hunks of 0537b558644 at b066ee08c):
 * `puml.args` (Defines.java `asStrings`, TimLoader `setArguments`), the YAML header
 * (TContext.java:431-453 `parseYamlHeader`) and the reserved macro names (FunctionsSet.java:114-129).
 * Messages are the jar's: `tests/fixtures/python/vega/{metadata,macro}/*.puml` carry the pages.
 */
import { describe, expect, it } from 'vitest';
import { LineLocationImpl } from '../../../../src/core/tim/LineLocationImpl.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { preprocess, preprocessOrError } from '../../../../src/core/preprocessor.js';

const failureMessage = (source: string, yamlHeader: readonly string[] = []): string => {
  const location = new LineLocationImpl('header.puml', undefined);
  const header = yamlHeader.map((line) => new StringLocated(line, location));
  const outcome = preprocessOrError(source, undefined, { yamlHeader: header });
  if (outcome.ok) throw new Error('expected a failure');
  return (outcome.failure.cause as Error).message;
};

describe('puml.args', () => {
  it('exposes the -D defines to Python', () => {
    const src = '@startuml\n!emit(puml.args["a"] + puml.args["b"])\n@enduml\n';
    const out = preprocess(
      src,
      new Map([
        ['a', '1'],
        ['b', '2'],
      ]),
    );
    expect(out.lines).toContain('12');
  });
});

describe('the YAML header', () => {
  it('reports a duplicate key as the jar does', () => {
    const msg = failureMessage('@startuml\n!emit("x")\n@enduml\n', ['name: a', 'name: b']);
    expect(msg).toBe("Invalid YAML header: duplicate key 'name' (line 2)");
  });

  it('requires a map', () => {
    const msg = failureMessage('@startuml\n!emit("x")\n@enduml\n', ['- a', '- b']);
    expect(msg).toBe('The YAML header must be a map of keys and values');
  });
});

describe('reserved macro names', () => {
  it('refuses a legacy !define named like a Python macro', () => {
    const src =
      '@startuml\n!python\n@macro\ndef color(n):\n    return "#FFCCCC"\n!endpy\n' +
      '!define color(n) #CCE5FF\n@enduml\n';
    expect(failureMessage(src)).toBe("'color' is already a Python macro of the diagram");
  });
});
