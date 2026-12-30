/**
 * `}` with no open body: `CommandEndPackage` pops whatever is on top, the root included, and errors when nothing is
 * left (cmc review 2, each case checked against the jar with `scripts/oracle-render.sh`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandEndPackage.java:71-78
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:177-186,367-374
 */
import { describe, expect, it } from 'vitest';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { parseClass as parseClassAst } from './parse-helper.js';

const NO_PACKAGE_DEFINED = 'No package or namespace defined';

describe('closeBraceScope', () => {
  it('pops the root on a stray } and still draws the page when nothing follows', () => {
    const ast = parseClassAst({ lines: ['class A', 'class B', 'A --> B', '}'], type: 'class' });
    expect(ast.classifiers.map((c) => c.id)).toEqual(['A', 'B']);
    expect(ast.relationships.map((r) => [r.from, r.to])).toEqual([['A', 'B']]);
  });

  it('refuses a second stray } with "No package or namespace defined"', () => {
    const parsed = parseClass({ lines: ['class A', '}', '}'], type: 'class' });
    expect(parseRefusalOf(parsed)).toMatchObject({ refused: true, message: NO_PACKAGE_DEFINED });
  });

  it('refuses a later command that reads the popped current group, with what it threw', () => {
    const refusal = parseRefusalOf(
      parseClass({ lines: ['class A', '}', 'class C'], type: 'class', linePositions: [1, 2, 3] }),
    );
    expect(refusal).toMatchObject({ kind: 'execution', line: 3, rootCause: { message: 'IllegalStateException' } });
  });

  it('closes a package, then a together block, then refuses nothing', () => {
    const ast = parseClassAst({ lines: ['package p {', 'class A', '}', 'together {', 'class B', '}'], type: 'class' });
    expect(ast.namespaces.map((n) => n.id)).toEqual(['p']);
    expect(ast.classifiers.map((c) => c.id)).toEqual(['p.A', 'B']);
  });
});
