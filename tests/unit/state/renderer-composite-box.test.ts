import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/**
 * dss T3c site 6: `RoundedContainer#drawU` (`RoundedContainer.java:76-95`) draws the north (name),
 * centre (description) and south (body) zones; `RoundedSouth.java:60-61` skips a transparent one.
 * Oracle rows `state__cascade-bg-diag` (autonom `A`: `<path d="M69.12,111 L155.12,111 ..." fill="#AAA"/>`
 * under the header path) and `state__cluster-bg-diag` (cluster `A`: second path from the divider down).
 */
describe('renderComposite -- body zone (dss T3c)', () => {
  // ssq T8: the zones' back colours are the entity's merged styles' (`InnerStateAutonom.java:106-118`,
  // `Cluster.java:459-471`), read through the parse. A nested style block sits on its own lines.
  const STYLE = [
    '<style>',
    'stateDiagram {',
    'name {',
    'BackGroundColor #AAAAAA',
    '}',
    'body {',
    'BackGroundColor #CCCCCC',
    '}',
    '}',
    '</style>',
  ];
  const NAME_ONLY = ['<style>', 'stateDiagram {', 'name {', 'BackGroundColor #AAAAAA', '}', '}', '</style>'];
  const AUTONOM = ['state A {', 'state B', '}'];
  const CLUSTER = [...AUTONOM, 'state X', 'X --> B'];
  const render = (...lines: string[]): string =>
    renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  const paths = (svg: string): string[] => svg.match(/<path [^>]*\/>/g) ?? [];

  it('autonom: header in the name colour, then the body from the divider to the bottom in the body colour', () => {
    const [header, body] = paths(render(...STYLE, ...AUTONOM));
    expect(header).toContain('fill="#AAA"');
    expect(body).toContain('fill="#CCC"');
    expect(body).toMatch(/^<path d="M7,31 L/);
  });

  it('autonom: no body path at the default (transparent) body', () => {
    expect(paths(render(...AUTONOM))).toHaveLength(1);
  });

  it('autonom with an action zone: the body starts below the description divider', () => {
    const [, body] = paths(render(...STYLE, 'state A {', 'state B', '}', 'A : d'));
    // header 24 + action zone (14 + 5) from y 31: body top y = 31 + 19 = 50
    expect(body).toMatch(/^<path d="M7,50 L/);
  });

  it('cluster shape: the body path comes from the body zone, not from the header colour', () => {
    const fills = paths(render(...STYLE, ...CLUSTER)).map((p) => /fill="([^"]*)"/.exec(p)?.[1]);
    expect(fills.slice(0, 2)).toEqual(['#AAA', '#CCC']);
    const nameOnly = render(...NAME_ONLY, ...CLUSTER);
    expect(paths(nameOnly)[0]).toContain('fill="#AAA"');
    expect(nameOnly).not.toContain('fill="#CCC"');
  });
});
