/**
 * `ReadFilterAddConfig.java:55-82` -- the config lines after each `@start` line (ctc D1).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/preproc2/ReadFilterAddConfig.java
 */
import { describe, expect, it } from 'vitest';
import { rawBlocksOf } from '../../../src/core/BlockUmlBuilder.js';
import { addConfigLines } from '../../../src/core/tim/ReadFilterAddConfig.js';
import { readLines } from '../../../src/core/tim/ReadLineReader.js';

/** `[text, 0-based position]` of each line. */
function located(source: string, config: readonly string[]): [string, number][] {
  return addConfigLines(readLines(source), config).map((s) => [s.getString(), s.getLocation()!.getPosition()]);
}

const DARK = 'skinparam mode dark';

describe('addConfigLines', () => {
  it('inserts after every @start line, at its location, so later lines keep their numbers (:75-76)', () => {
    expect(located('x\n@startuml\nA -> B\n@enduml\n@startjson\n{}\n@endjson', [DARK, '!$a = 1'])).toEqual([
      ['x', 0],
      ['@startuml', 1],
      [DARK, 1],
      ['!$a = 1', 1],
      ['A -> B', 2],
      ['@enduml', 3],
      ['@startjson', 4],
      [DARK, 4],
      ['!$a = 1', 4],
      ['{}', 5],
      ['@endjson', 6],
    ]);
  });

  it('answers the same lines when there is no config (`config.size() > 0`, :75)', () => {
    const lines = readLines('@startuml\n@enduml');
    expect(addConfigLines(lines, [])).toBe(lines);
  });

  it('drops comments and cuts inner ones (`ReadFilterQuoteComment`, :76)', () => {
    const config = ["' a comment", "/' one '/", "/' two", "lines '/", "/' x '/skinparam dpi 90"];
    expect(located('@startuml\n@enduml', config).map(([text]) => text)).toEqual([
      '@startuml',
      'skinparam dpi 90',
      '@enduml',
    ]);
  });
});

describe('rawBlocksOf with config lines', () => {
  const linesOf = (source: string, config: readonly string[]): string[][] =>
    rawBlocksOf(source, { config }).map((raw) => raw.lines.map((s) => s.getString()));

  it('inserts before the backslash merge (`Preprocessor.java:50-53`)', () => {
    expect(linesOf('@startuml\nA\n@enduml', ['skinparam \\', 'dpi 90'])).toEqual([
      ['@startuml', 'skinparam dpi 90', 'A', '@enduml'],
    ]);
  });

  it('puts them before a YAML header, which is then no longer the second line (D1)', () => {
    expect(linesOf('@startuml\n---\na: b\n---\n@enduml', [DARK])).toEqual([
      ['@startuml', DARK, '---', 'a: b', '---', '@enduml'],
    ]);
  });
});
