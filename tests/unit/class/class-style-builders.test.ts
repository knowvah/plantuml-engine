/**
 * csq T2 (D2): the class parse executes its `skinparam` and `<style>` declarations in source order, and each element
 * answers the builder upstream reads for it: the entity's (`Entity.java:760-773`), the diagram's
 * (`SkinParam.java:156-162`), the link's (`SvekEdge.java:1369-1371`). A `newpage` page starts from the bare skin
 * (`CommandNewpage.java:80-88`).
 */
import { describe, expect, it } from 'vitest';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import type { PName } from '../../../src/core/style/PName.js';
import type { StyleQuery } from '../../../src/core/style/StyleQuery.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import type { Relationship } from '../../../src/diagrams/class/ast.js';
import { classSourceOf, parseClassLines } from '../../helpers/class-parse.js';
const ARROW = StyleQueries.ARROW.add('classDiagram');

const linkBuilder = (r: Relationship): StyleBuilder => r.link!.getStyleBuilder() as StyleBuilder;

function read(builder: StyleBuilder | undefined, query: StyleQuery, pname: PName): string | undefined {
  return builder?.getMergedStyle(query)?.value(pname).asString() ?? undefined;
}

describe('the class parse executes its declarations in source order', () => {
  it('a key assigned twice executes twice, each at its own line', () => {
    const ast = parseClassLines('skinparam arrowColor red', 'A --> B', 'skinparam arrowColor blue', 'B --> C');
    expect(ast.relationships.map((r) => read(linkBuilder(r), ARROW, 'LineColor'))).toEqual(['red', 'blue']);
  });

  it('refuses a <style> block that does not parse', () => {
    const parsed = parseClass(classSourceOf('<style>', 'class { RoundCorner abc }', '</style>', 'class A'));
    expect(parsed).toMatchObject({ kind: 'execution' });
  });
});
