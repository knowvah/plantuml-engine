/**
 * cmde T4a/T4b: identity and hierarchy go through `DescriptionDiagram` (core quarks, `reallyCreateLeaf`, `gotoGroup`,
 * `cpt1`), and the AST is its projection. Every expected uid tick is derived by hand from upstream's creation order.
 */
import { describe, expect, it } from 'vitest';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { SCOPE_KEY_SEP } from '../../../src/diagrams/description/namespace-groups.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { descriptionAst } from './parse-description-ast.js';
import { linkView, nodeView } from '../../helpers/description-view.js';

function parse(lines: readonly string[]): DescriptionDiagramAST {
  return descriptionAst(parseDescription({ lines, type: 'description' }));
}

function refusal(lines: readonly string[]): ParseRefusal {
  const result = parseRefusalOf(parseDescription({ lines, type: 'description' }));
  if (result === undefined) throw new Error('expected a refusal');
  return result;
}

/** `[id, creationIndex, children]` per node, recursively: the projection's shape in one value. */
type Shape = [string, number | undefined, Shape[]];
function shape(nodes: readonly DescriptiveNode[]): Shape[] {
  return nodes.map((n) => [n.id, nodeView(n).creationIndex, shape(n.children)]);
}

describe('leaves through the diagram', () => {
  it('reuses a redeclared leaf of the same type and ticks the link after the auto-created endpoint', () => {
    const ast = parse(['[A]', 'component A', 'A --> B']);
    expect(shape(ast.nodes)).toEqual([
      ['A', 1, []],
      ['B', 2, []],
    ]);
    expect(ast.nodes[0]!.entity?.getUid()).toBe('ent0001');
    expect(ast.links.map((l) => linkView(l).creationIndex)).toEqual([3]);
  });

  it('resolves a name globally without a separator, as quarkInContext does', () => {
    // CucaDiagram.java:251-255: `firstWithName` -- the second `component a` is the root one (jar: one `a`).
    const ast = parse(['component a', 'node n {', 'component a', '}']);
    expect(shape(ast.nodes)).toEqual([
      ['a', 1, []],
      ['n', 2, []],
    ]);
  });

  it('refuses a redeclaration with another type', () => {
    const r = refusal(['component a', 'node a2 {', 'actor a', '}']);
    expect([r.kind, r.line, r.message]).toEqual(['execution', 2, 'This element (a) is already defined']);
  });

  it('refuses a free note whose code exists (CommandFactoryNote.java:206-209)', () => {
    const r = refusal(['note "x" as N', 'note "y" as N']);
    expect([r.line, r.message]).toEqual([1, 'Note already created: N']);
  });

  it('keeps two same-named ports apart under a separator and resolves the dotted endpoint (I1b)', () => {
    const ast = parse([
      'set separator .',
      'node srv1 {',
      'portin br0',
      '}',
      'node srv2 {',
      'portin br0',
      '}',
      'srv1.br0 --> srv2.br0',
    ]);
    expect(shape(ast.nodes)).toEqual([
      ['srv1', 1, [['br0', 2, []]]],
      ['srv2', 3, [['br0', 4, []]]],
    ]);
    expect([ast.links[0]!.from, ast.links[0]!.to]).toEqual([`srv1${SCOPE_KEY_SEP}br0`, `srv2${SCOPE_KEY_SEP}br0`]);
    expect(linkView(ast.links[0]!).creationIndex).toBe(5);
    const second = ast.nodes[1]!.children[0]!.entity!;
    expect(second.getUid()).toBe('ent0004');
    expect(second.getParentContainer()).toBe(ast.nodes[1]!.entity);
  });
});

describe('groups, together and pages through the diagram', () => {
  it('reenters a group and files later children under it', () => {
    const ast = parse(['package P {', '[a]', '}', 'package P {', '[b]', '}']);
    expect(shape(ast.nodes)).toEqual([
      [
        'P',
        1,
        [
          ['a', 2, []],
          ['b', 3, []],
        ],
      ],
    ]);
  });

  it('mutes a leaf to a group when a container reuses its name', () => {
    const ast = parse(['[X]', 'node X {', '[y]', '}']);
    expect(shape(ast.nodes)).toEqual([['X', 1, [['y', 2, []]]]]);
    expect([ast.nodes[0]!.declaredAsGroup, ast.nodes[0]!.symbol]).toEqual([true, 'node']);
    expect(ast.nodes[0]!.entity?.isGroup()).toBe(true);
  });

  it('names an anonymous group from cpt1 (`getUniqueSequence("##")`)', () => {
    const ast = parse(['package {', '[a]', '}']);
    expect(shape(ast.nodes)).toEqual([['##1', 2, [['a', 3, []]]]]);
  });

  it('gives the entities created while a together block is on top that block', () => {
    const ast = parse(['together {', '[a]', '[b]', '}', '[c]', 'together {', '}']);
    const blocks = ast.nodes.map((n) => n.entity!.getTogether());
    expect(blocks[0]).toBeDefined();
    expect(blocks[1]).toBe(blocks[0]);
    expect(blocks[2]).toBeUndefined();
  });

  it('gives a nested together block its parent', () => {
    const ast = parse(['together {', '[a]', 'together {', '[b]', '}', '}']);
    const [outer, inner] = ast.nodes.map((n) => n.entity!.getTogether());
    expect(inner!.getParent()).toBe(outer);
  });

  it('ends the first page at `newpage` (one diagram per page, D7)', () => {
    const ast = parse(['[a]', '[b]', 'newpage', '[c]']);
    expect(shape(ast.nodes)).toEqual([
      ['a', 1, []],
      ['b', 2, []],
    ]);
  });

  it('keeps no state between parses (a `{{ }}` embed re-enters the parser)', () => {
    const source = ['component A', 'note right of A', '{{', 'component X', '}}', 'end note'];
    const first = parse(source);
    const second = parse(source);
    expect(shape(first.nodes)).toEqual([
      ['A', 1, []],
      ['GMN2', 3, []],
    ]);
    expect(shape(second.nodes)).toEqual(shape(first.nodes));
    expect(first.links.map((l) => linkView(l).creationIndex)).toEqual([4]);
  });
});
