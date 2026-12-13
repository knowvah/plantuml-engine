/**
 * The jar names an edge by its entities' LEAF names (`Link.java:106-121` `idCommentForSvg()` -> `Entity.java:691-693`
 * `getName()` -> `Quark.java:84-86`). Expected values are the jar's component/fidati-41-kofe029 output:
 * `<!--link ccc03 to ccc05-->`, `<path id="ccc03-ccc05">`.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** `[from, to, path id]` of the one link `lines` draw. */
function namesOf(lines: readonly string[]): [string, string, string] {
  const svg = renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  const [, from, to] = /<!--(?:reverse )?link (\S+) to (\S+)-->/.exec(svg)!;
  return [from!, to!, /<path[^>]* id="([^"]+)"/.exec(svg)![1]!];
}

describe('edge leaf names', () => {
  it('splits a qualified endpoint at the namespace separator', () => {
    expect(
      namesOf([
        'set separator .',
        'component aaa.bbb1.ccc03',
        'component aaa.bbb1.ccc05',
        'aaa.bbb1.ccc03 -- aaa.bbb1.ccc05',
      ]),
    ).toEqual(['ccc03', 'ccc05', 'ccc03-ccc05']);
  });

  it('leaves the names equal to the ids without a separator', () => {
    expect(namesOf(['component a.b', 'component c', 'a.b -- c'])).toEqual(['a.b', 'c', 'a.b-c']);
  });

  it('names an endpoint of a container by its leaf alone', () => {
    expect(namesOf(['set separator .', 'node pkg {', 'component y', 'component z', '}', 'pkg.y -- pkg.z'])).toEqual([
      'y',
      'z',
      'y-z',
    ]);
  });

  it('a self-loop names both ends by the same leaf', () => {
    expect(namesOf(['set separator .', 'component a.b', 'a.b -- a.b']).slice(0, 2)).toEqual(['b', 'b']);
  });
});
