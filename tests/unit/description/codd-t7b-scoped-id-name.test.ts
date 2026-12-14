/**
 * A collision-resolved container/leaf/note id is the scoped key `<scope>\u0000<name>` (namespace-groups.ts);
 * the jar prints the bare name (`Quark#getName`), so the NUL must never reach the `<!--cluster NAME-->` comment.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java (UComment "cluster " + group.getName())
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** Two packages, each holding `body`, so each name `body` declares collides under the separator. */
function svgOf(...body: string[]): string {
  const twice = ['first', 'second'].flatMap((name) => [`package ${name} {`, ...body, '}']);
  const source = ['@startuml', 'set separator .', ...twice, '@enduml'].join('\n');
  return renderSync(source, { measurer: new DeterministicMeasurer() });
}

describe('scoped ids never leak NUL into comments', () => {
  it('cluster', () => {
    const svg = svgOf('rectangle physical1 {', 'component c', '}');
    expect(svg.match(/<!--cluster physical1-->/g)).toHaveLength(2);
    expect(svg).not.toContain('\u0000');
  });

  it('leaf', () => {
    const svg = svgOf('component leaf1');
    expect(svg.match(/<!--entity leaf1-->/g)).toHaveLength(2);
    expect(svg).not.toContain('\u0000');
  });

  it('note', () => {
    const svg = svgOf('note "x" as n1');
    expect(svg.match(/>x<\/text>/g)).toHaveLength(2);
    expect(svg).not.toContain('\u0000');
  });
});
