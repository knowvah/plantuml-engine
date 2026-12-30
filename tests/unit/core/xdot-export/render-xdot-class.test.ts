/**
 * A class and an object diagram as xdot (#428), read back from the text that `renderXdotSync` writes: which element
 * is a node, which a cluster, what a link says of itself, and what a reader can search.
 */
import { describe, expect, it } from 'vitest';
import { renderXdotPagesSync, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { pageDifferences } from '../../../helpers/description-picture.js';
import { askedOf } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

type Graph = Extract<XdotResult, { kind: 'graph' }>;

function graphOf(source: string, options?: RenderOptions): Graph {
  const result = renderXdotSync(source, options);
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result;
}

/** The body of a diagram between its start and end lines: the first line of `body` is line 2 of the source. */
function diagram(...body: string[]): string {
  return ['@startuml', ...body, '@enduml'].join('\n');
}

function read(...body: string[]): ReadBack {
  return readBack(graphOf(diagram(...body)).xdot);
}

/** The `type` of each node, by name. */
function typesOf(graph: ReadBack): Record<string, string | undefined> {
  return Object.fromEntries(graph.nodes.map((node) => [node.name, node.attributes['type']]));
}

const askedOfNode = (graph: ReadBack, name: string): Record<string, string> =>
  askedOf(graph.nodes.find((node) => node.name === name)!.attributes);

/** Each edge as `tail -> head` with what a reader can ask of it, in the order of the file. */
function edgesOf(graph: ReadBack): [string, Record<string, string>][] {
  return graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)]);
}

describe('renderXdotSync: the elements of a class diagram', () => {
  it("writes each classifier as a node of the author's keyword", () => {
    const graph = read(
      'class A',
      'abstract class B',
      'interface C',
      'enum D',
      'annotation E',
      'entity F',
      'struct G',
      'exception H',
      'protocol I',
      'metaclass J',
      'stereotype K',
      'dataclass L',
      'record M',
      'abstract N',
      'circle O',
      'diamond P',
    );
    expect(typesOf(graph)).toEqual({
      A: 'class',
      B: 'abstract class',
      C: 'interface',
      D: 'enum',
      E: 'annotation',
      F: 'entity',
      G: 'struct',
      H: 'exception',
      I: 'protocol',
      J: 'metaclass',
      K: 'stereotype',
      L: 'dataclass',
      M: 'record',
      N: 'abstract class',
      O: 'circle',
      P: 'diamond',
    });
    expect(graph.tree).toEqual({ nodes: 'ABCDEFGHIJKLMNOP'.split(''), clusters: {} });
  });

  it('writes an object, a map and a JSON entity as nodes', () => {
    const graph = read('object o', 'map m {', ' k => v', '}', 'json j {', ' "a": 1', '}');
    expect(typesOf(graph)).toEqual({ o: 'object', m: 'map', j: 'json' });
    expect(askedOfNode(graph, 'o')).toEqual({ label: 'o', type: 'object', alias: 'o', line: '2' });
  });

  it('writes a package as a cluster around its classes, and an empty one as a node', () => {
    const graph = read(
      'package web {',
      ' class Fe',
      ' package inner {',
      '  class Deep',
      ' }',
      '}',
      'package none {',
      '}',
    );
    expect(graph.tree).toEqual({
      nodes: ['none'],
      clusters: {
        cluster_web: {
          nodes: ['web.Fe'],
          clusters: { 'cluster_web.inner': { nodes: ['web.inner.Deep'], clusters: {} } },
        },
      },
    });
    expect(askedOf(graph.subgraphs.find(({ name }) => name === 'cluster_web')!.attributes)).toMatchObject({
      label: 'web',
      type: 'package',
    });
    expect(askedOfNode(graph, 'none')).toMatchObject({ label: 'none', type: 'package' });
    expect(askedOfNode(graph, 'web.Fe')).toEqual({
      label: 'Fe',
      type: 'class',
      alias: 'Fe',
      package: 'web',
      line: '3',
    });
  });

  it('names a package by the symbol its stereotype gives it', () => {
    const graph = read('package db <<Database>> {', ' class T', '}', 'package fr <<Frame>> {', ' class U', '}');
    const types = graph.subgraphs.map(({ name, attributes }) => [name, attributes['type']]);
    expect(types).toEqual([
      ['cluster_db', 'database'],
      ['cluster_fr', 'frame'],
    ]);
  });

  it('keeps the display, the alias and the stereotype of a class apart', () => {
    const graph = read('class "Long name" as LN <<svc>> <<core>>');
    expect(askedOfNode(graph, 'LN')).toEqual({
      label: 'Long name',
      type: 'class',
      alias: 'LN',
      stereotype: 'svc core',
      line: '2',
    });
  });

  it('names an element of another kind by its keyword, under allowmixing', () => {
    const graph = read('allowmixing', 'class A', 'component C', 'usecase U', 'actor P', 'database D');
    expect(typesOf(graph)).toEqual({ A: 'class', C: 'component', U: 'usecase', P: 'actor', D: 'database' });
  });

  it('writes a note as a node, with the link to its class', () => {
    const graph = read('class A', 'note right of A : hello');
    expect(Object.values(typesOf(graph))).toEqual(['class', 'note']);
    expect(graph.edges.map((edge) => edge.attributes['type'])).toHaveLength(1);
  });
});

describe('renderXdotSync: the links of a class diagram', () => {
  it('says the kind of each link, and which end has the decoration', () => {
    const graph = read(
      'class A',
      'class B',
      'A <|-- B',
      'A *-- B',
      'A o-- B',
      'A --> B',
      'A ..> B',
      'A ..|> B',
      'A -- B',
      'A <--> B',
    );
    expect(edgesOf(graph)).toEqual([
      ['A -> B', { type: 'extension', dir: 'back', line: '4' }],
      ['A -> B', { type: 'composition', dir: 'back', line: '5' }],
      ['A -> B', { type: 'aggregation', dir: 'back', line: '6' }],
      ['A -> B', { type: 'dependency', line: '7' }],
      ['A -> B', { type: 'dependency', line: '8' }],
      ['A -> B', { type: 'extension', line: '9' }],
      ['A -> B', { type: 'association', dir: 'none', line: '10' }],
      ['A -> B', { type: 'dependency', dir: 'both', line: '11' }],
    ]);
  });

  it('carries the label and both quantifiers', () => {
    const graph = read('class A', 'class B', 'A "1" --> "0..*" B : owns >');
    expect(edgesOf(graph)).toEqual([
      ['A -> B', { label: 'owns', taillabel: '1', headlabel: '0..*', type: 'dependency', line: '4' }],
    ]);
  });

  it('puts the qualifier of an end before its quantifier', () => {
    const graph = read('class A', 'class B', 'A [key] "1" --> "*" B');
    expect(edgesOf(graph)).toEqual([
      ['A -> B', { taillabel: 'key\\n1', headlabel: '*', type: 'dependency', line: '4' }],
    ]);
  });

  it('ends a link to a package at the anchor of its cluster', () => {
    const graph = read('class A', 'package p {', ' class B', '}', 'A --> p');
    expect(edgesOf(graph)).toEqual([['A -> p', { type: 'dependency', lhead: 'cluster_p', line: '6' }]]);
    expect(graphOf(diagram('class A', 'package p {', ' class B', '}', 'A --> p'))).toMatchObject({
      nodes: 2,
      edges: 1,
    });
  });
});

describe('renderXdotSync: what a class shows under its name', () => {
  it('lists the fields and the methods, each with its visibility as the author wrote it', () => {
    const graph = read(
      'class A {',
      ' +id : int',
      ' -name : String',
      ' #{static} count : long',
      ' ~run(x : int) : void',
      ' {abstract} +stop()',
      ' plain',
      '}',
    );
    expect(askedOfNode(graph, 'A')).toEqual({
      label: 'A',
      fields: '+id : int\\n-name : String\\n{static} #count : long\\nplain',
      methods: '~run(x : int) : void\\n{abstract} +stop()',
      type: 'class',
      alias: 'A',
      line: '2',
    });
  });

  it('reads a member without its creole markup, and leaves a separator out', () => {
    const graph = read('class A {', ' +<b>bold</b> : int', ' -- section --', ' +go()', ' ..', ' * mandatory', '}');
    expect(askedOfNode(graph, 'A')).toMatchObject({ fields: '+bold : int\\n*mandatory', methods: '+go()' });
  });

  it('lists the constants of an enum, the fields of an object and the entries of a map', () => {
    const graph = read(
      'enum E {',
      ' RED',
      ' GREEN',
      '}',
      'object o {',
      ' a = 1',
      ' run()',
      '}',
      'map m {',
      ' k => v',
      ' n =>',
      '}',
    );
    expect(askedOfNode(graph, 'E')).toMatchObject({ fields: 'RED\\nGREEN' });
    expect(askedOfNode(graph, 'o')).toMatchObject({ fields: 'a = 1\\nrun()' });
    expect(askedOfNode(graph, 'o')).not.toHaveProperty('methods');
    expect(askedOfNode(graph, 'm')).toMatchObject({ fields: 'k => v\\nn' });
  });

  it('lists only what the drawing shows', () => {
    const graph = read(
      'class A {',
      ' +f : int',
      ' -g : int',
      ' +m()',
      '}',
      'class B {',
      ' +f : int',
      ' +m()',
      '}',
      'hide A methods',
      'hide B fields',
      'hide private members',
    );
    expect(askedOfNode(graph, 'A')).toMatchObject({ fields: '+f : int' });
    expect(askedOfNode(graph, 'A')).not.toHaveProperty('methods');
    expect(askedOfNode(graph, 'B')).toMatchObject({ methods: '+m()' });
    expect(askedOfNode(graph, 'B')).not.toHaveProperty('fields');
  });

  it('lists each value of a JSON entity with its place, as the cells of its table', () => {
    const graph = read(
      'json J {',
      ' "a": [[1, 2], [3]],',
      ' "b": {"c": "**text**"},',
      ' "d": null',
      '}',
      'json K [true, "x"]',
    );
    expect(askedOfNode(graph, 'J')).toEqual({
      label: 'J',
      fields: 'a[0][0]: 1\\na[0][1]: 2\\na[1][0]: 3\\nb.c: text\\nd: null',
      type: 'json',
      alias: 'J',
      line: '2',
    });
    expect(askedOfNode(graph, 'K')).toMatchObject({ fields: '[0]: true\\n[1]: x' });
  });

  it('says the generic parameter of a class', () => {
    const graph = read('class Box<T extends Item>');
    expect(askedOfNode(graph, 'Box')).toMatchObject({ label: 'Box', generic: 'T extends Item' });
  });
});

describe('renderXdotSync: association classes and lollipops', () => {
  it('writes the association as one edge, and ends the line of its class at an anchor named as the author wrote it', () => {
    const source = diagram('class A', 'class B', 'class C', 'A "1" --> "*" B : uses', '(A, B) .. C');
    const graph = readBack(graphOf(source).xdot);
    expect(graph.tree).toEqual({ nodes: ['A', 'B', 'C', '(A, B)'], clusters: {} });
    expect(edgesOf(graph)).toEqual([
      ['A -> B', { label: 'uses', taillabel: '1', headlabel: '*', type: 'dependency', line: '5' }],
      ['(A, B) -> C', { type: 'association', dir: 'none', line: '6' }],
    ]);
    // The point is no element: it is not counted, has nothing to ask and nothing to draw.
    expect(graphOf(source)).toMatchObject({ nodes: 3, edges: 2 });
    expect(graph.nodes.find((node) => node.name === '(A, B)')!.attributes).toMatchObject({ style: 'invis', label: '' });
    expect(pageDifferences(source)).toEqual([]);
  });

  it('draws the whole association in the one edge: both halves of its line, the arrowhead and every text', () => {
    const graph = read('class A', 'class B', 'class C', 'A "1" --> "*" B : uses', '(A, B) .. C');
    const drawn = Object.keys(graph.edges[0]!.attributes).filter((name) => /^_\w+_$/.test(name));
    expect(drawn.sort()).toEqual(['_draw_', '_hdraw_', '_hldraw_', '_ldraw_', '_tldraw_']);
    // One route from A to B through the point: a curve of 3n + 1 points.
    const route = graph.edges[0]!.attributes['pos']!.split(' ');
    expect(route.length % 3).toBe(1);
    expect(route.length).toBeGreaterThan(4);
  });

  it('makes the association of a line that was not written', () => {
    const graph = read('class A', 'class B', 'class C', '(A, B) .. C');
    expect(edgesOf(graph)).toEqual([
      ['A -> B', { type: 'association', dir: 'none', line: '5' }],
      ['(A, B) -> C', { type: 'association', dir: 'none', line: '5' }],
    ]);
  });

  it('names the anchor by the paths of its classes, and puts it in their package', () => {
    const graph = read('package p {', ' class A', ' class B', ' A -- B', '}', 'class C', 'C .. (A, B)');
    expect(graph.tree).toEqual({
      nodes: ['C'],
      clusters: { cluster_p: { nodes: ['p.A', 'p.B', '(p.A, p.B)'], clusters: {} } },
    });
    expect(edgesOf(graph).map(([ends]) => ends)).toEqual(['p.A -> p.B', 'C -> (p.A, p.B)']);
  });

  it('links two associations at their anchors', () => {
    const graph = read('class A', 'class B', 'class C', 'class D', 'A -- B', 'C -- D', '(A, B) .. (C, D)');
    expect(edgesOf(graph).map(([ends]) => ends)).toEqual(['A -> B', 'C -> D', '(A, B) -> (C, D)']);
  });

  it('writes a lollipop as a node with its label, linked to its class', () => {
    const graph = read('class A', 'A -() api', 'A -(( need');
    const lollipops = graph.nodes.filter((node) => node.attributes['type'] === 'lollipop');
    expect(lollipops.map((node) => node.attributes['label'])).toEqual(['api', 'need']);
    expect(graph.edges.map((edge) => edge.tail)).toEqual(['A', 'A']);
    expect(graph.edges.map((edge) => edge.head)).toEqual(lollipops.map((node) => node.name));
  });
});

describe('renderXdotSync: a class diagram that is not drawn', () => {
  it('is unsupported under ELK, which has no boxes to join (ADR-004)', () => {
    const source = diagram('!pragma layout elk', 'class A', 'class B', 'A --> B');
    expect(renderXdotSync(source)).toEqual({ kind: 'unsupported', diagramType: 'class' });
  });

  it('is an error with its line where a command refuses the source', () => {
    const source = diagram('class A', 'usecase U');
    expect(renderXdotSync(source)).toEqual({
      kind: 'error',
      reason: 'source',
      message: "Use 'allowmixing' if you want to mix classes and other UML elements.",
      line: 3,
    });
  });
});

describe('renderXdotSync: the page of a class diagram', () => {
  it.each([
    ['classes and links', diagram('class A {', ' +f : int', ' -m()', '}', 'interface B', 'A ..|> B : does')],
    ['a package, a note and a title', diagram('title T', 'package p {', ' class A', '}', 'note left of A : n')],
    ['objects', diagram('object o {', ' a = 1', '}', 'map m {', ' k => v', '}', 'o --> m')],
  ])('shows what the SVG shows: %s', (_name, source) => {
    expect(pageDifferences(source)).toEqual([]);
  });

  it('draws each page of a document of its own', () => {
    const source = diagram('class A', 'newpage', 'class B', 'class C', 'B --> C');
    const pages = renderXdotPagesSync(source).map((page) => readBack((page as Graph).xdot));
    expect(pages.map((page) => page.tree.nodes)).toEqual([['A'], ['B', 'C']]);
    expect(pages.map((page) => page.edges.length)).toEqual([0, 1]);
  });
});
