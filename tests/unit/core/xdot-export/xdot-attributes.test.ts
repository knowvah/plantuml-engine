/**
 * The names and the readable attributes of nodes and links (#422; ADR-004, decisions 2 and 5), read back from
 * the text that `renderXdotSync` writes.
 */
import { describe, expect, it } from 'vitest';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import {
  OWN_ATTRIBUTES,
  placedLines,
  placedText,
  textOfLines,
} from '../../../../src/core/xdot-export/xdot-attributes.js';
import { xdotElementsOf, xdotLinksOf } from '../../../../src/diagrams/description/description-xdot.js';
import { ColorMapper } from '../../../../src/core/klimt/color/ColorMapper.js';
import { jarMeasurer } from '../../../../src/core/measurer-jar.js';
import { renderXdotSync, type RenderOptions } from '../../../../src/index.js';
import { descriptionNodeGeo } from '../../../helpers/description-geo.js';
import { GRAPHVIZ_ATTRIBUTES } from '../../../helpers/graphviz-attributes.js';
import { askedOf } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

function read(source: string, options?: RenderOptions): ReadBack {
  const result = renderXdotSync(source, options);
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return readBack(result.xdot);
}

/** The body of a diagram between its start and end lines: the first line of `body` is line 2 of the source. */
function diagram(...body: string[]): string {
  return ['@startuml', ...body, '@enduml'].join('\n');
}

/** Each node by name, with what a reader can ask of it. */
function nodesOf(graph: ReadBack): Record<string, Record<string, string>> {
  return Object.fromEntries(graph.nodes.map((node) => [node.name, askedOf(node.attributes)]));
}

/** Each edge as `tail -> head`, with what a reader can ask of it, in the order of the file. */
function edgesOf(graph: ReadBack): [string, Record<string, string>][] {
  return graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)]);
}

/** The asked attributes of the only node of `body`. */
function nodeOf(...body: string[]): Record<string, string> {
  return askedOf(read(diagram(...body)).nodes[0]!.attributes);
}

/** What can be asked of the node `name` of `body`, beside a component: one line alone can be another diagram's. */
function besideAnchor(name: string, ...body: string[]): Record<string, string> {
  return nodesOf(read(diagram('component anchor', ...body)))[name]!;
}

function kindOf(name: string, ...body: string[]): string | undefined {
  return besideAnchor(name, ...body)['type'];
}

/** The asked attributes of the first edge of `body`. */
function edgeOf(...body: string[]): Record<string, string> {
  return askedOf(read(diagram(...body)).edges[0]!.attributes);
}

const TIERS = diagram(
  'actor "The **User**" as U <<human>> <<ext>> [[https://example.org/u{User tip}]]',
  'package "Web tier" as web <<tier>> {',
  '  component "Front\\nEnd" as fe #red;line:blue;text:green',
  '  package inner {',
  '    database "Front\\nEnd" as db',
  '  }',
  '}',
  'U --> fe : uses //it//',
  'U "1" --> "many" fe : again',
  'fe -[#00FF00,dashed]-> db',
  'fe *-- db : owns',
  'U -[hidden]-> db',
  'fe <|.. U',
);

describe('a diagram with aliases, stereotypes, nested packages, parallel links and one display twice', () => {
  const graph = read(TIERS);

  it('names each node by its path and writes its text, kind, alias, stereotypes, package, link and line', () => {
    expect(nodesOf(graph)).toEqual({
      U: {
        label: 'The User',
        type: 'actor',
        alias: 'U',
        stereotype: 'human ext',
        URL: 'https://example.org/u',
        tooltip: 'User tip',
        line: '2',
      },
      'web.fe': {
        label: 'Front\\nEnd',
        type: 'component',
        alias: 'fe',
        package: 'web',
        line: '4',
        fillcolor: '#ff0000',
        color: '#0000ff',
        fontcolor: '#008000',
      },
      // The same display as `fe`: the name and the alias tell them apart.
      'web.inner.db': { label: 'Front\\nEnd', type: 'database', alias: 'db', package: 'web.inner', line: '6' },
    });
  });

  it('writes each link as its own edge in the order of the source, with its texts, kind, direction and line', () => {
    expect(edgesOf(graph)).toEqual([
      ['U -> web.fe', { label: 'uses it', type: 'dependency', line: '9' }],
      ['U -> web.fe', { label: 'again', taillabel: '1', headlabel: 'many', type: 'dependency', line: '10' }],
      ['web.fe -> web.inner.db', { type: 'dependency', line: '11', color: '#00ff00' }],
      ['web.fe -> web.inner.db', { label: 'owns', type: 'composition', dir: 'back', line: '12' }],
      // Line 13 is hidden, and is not drawn. The SVG draws this link before the two above.
      ['web.fe -> U', { type: 'extension', dir: 'back', line: '14' }],
    ]);
  });

  it('writes the attributes of a node before those that draw it', () => {
    const names = Object.keys(graph.nodes.find((node) => node.name === 'U')!.attributes);
    expect(names).toEqual([
      'label',
      'type',
      'alias',
      'stereotype',
      'URL',
      'tooltip',
      'line',
      'shape',
      'pos',
      'width',
      'height',
      '_draw_',
      '_ldraw_',
    ]);
  });
});

describe('names', () => {
  it('keeps every name when lines that have nothing to do with it are added, removed or moved', () => {
    const edited = diagram(
      'rectangle Before',
      'package "Web tier" as web <<tier>> {',
      '  package inner {',
      '    database "Front\\nEnd" as db',
      '  }',
      '  queue q',
      '  component "Front\\nEnd" as fe',
      '}',
      'actor "The **User**" as U',
      'Before --> q',
      'fe <|.. U',
    );
    const names = read(edited).nodes.map((node) => node.name);
    expect(names).toEqual(expect.arrayContaining(['U', 'web.fe', 'web.inner.db']));
    expect(read(edited).edges.at(-1)).toMatchObject({ tail: 'web.fe', head: 'U' });
  });

  it('doubles a backslash in a name, in the node and in the edges that end at it', () => {
    const graph = read(diagram('rectangle "a\\\\"', 'rectangle b', '"a\\\\" --> b'));
    expect(graph.nodes.map((node) => node.name)).toEqual(['a\\\\\\\\', 'b']);
    expect(graph.edges[0]).toMatchObject({ tail: 'a\\\\\\\\', head: 'b' });
  });
});

describe('label: the text as it is drawn, without creole', () => {
  it.each([
    ['**bold** //italic// __under__ --struck-- ~~wave~~ ""mono""', 'bold italic under struck wave mono'],
    ['<b>b</b> <i>i</i> <u>u</u> <s>s</s> <w>w</w>', 'b i u s w'],
    ['<color:red>red</color> <size:20>big</size> <font:courier>f</font> <back:yellow>bk</back>', 'red big f bk'],
    ['H<sub>2</sub>O x<sup>2</sup> <U+00E9>', 'H2O x2 é'],
    ['[[https://example.org shown]] and [[https://example.org]]', 'shown and https://example.org'],
    ['an escaped ~**star', 'an escaped **star'],
    ['one\\ntwo\\nthree', 'one\\ntwo\\nthree'],
    ['  padded  ', 'padded'],
  ])('reads %j as %j', (display, label) => {
    expect(nodeOf(`rectangle "${display}" as r`)['label']).toBe(label);
  });

  it('doubles a backslash that is drawn, so that Graphviz does not read an escape', () => {
    expect(nodeOf('rectangle "C:\\\\dir" as r')['label']).toBe('C:\\\\dir');
  });

  it('reads the title, the items, the table and the last line of a block, a rule as an empty line', () => {
    const block = ['rectangle r [', '= Title', '* item', '----', '|= a |= b |', '| 1 | 2 |', 'last', ']'];
    expect(besideAnchor('r', ...block)['label']).toBe('Title\\nitem\\n\\na b\\n1 2\\nlast');
  });

  it('has no label for an element that draws no text', () => {
    expect(nodeOf('rectangle " " as r')).toEqual({ type: 'rectangle', alias: 'r', line: '2' });
  });
});

describe('placedText: texts that an engine placed itself', () => {
  const at = (text: string, x: number, y: number) => ({ text, x, y });

  it('reads them line by line from the top, each from the left, whatever order they come in', () => {
    const texts = [at('world', 40, 10), at('second', 0, 30), at(' hello ', 0, 10)];
    expect(placedLines(texts)).toEqual(['hello world', 'second']);
    expect(placedText(texts)).toBe('hello world\nsecond');
  });

  it('is empty for no text, and has no empty line at its ends', () => {
    expect(placedText([])).toBe('');
    expect(textOfLines(['', 'a', 'b', ''])).toBe('a\nb');
  });
});

describe('the attributes of a node', () => {
  it.each([
    ['actor a', 'actor'],
    ['actor/ a', 'actor-business'],
    [':a:', 'actor'],
    ['usecase a', 'usecase'],
    ['(a)', 'usecase'],
    ['() a', 'interface'],
    ['[a]', 'component'],
    ['database a', 'database'],
    ['queue a', 'queue'],
    ['cloud a', 'cloud'],
  ])('writes the kind of `%s` as %s', (line, type) => {
    expect(kindOf('a', line)).toBe(type);
  });

  it('writes what a json and a map leaf hold as their kind', () => {
    expect(kindOf('J', 'json J {', '"a": 1', '}')).toBe('json');
    expect(kindOf('M', 'map M {', 'a => 1', '}')).toBe('map');
  });

  it('writes the label of a spotted stereotype, and every label when one is hidden', () => {
    expect(nodeOf('rectangle a <<(S,#FF0000) spot>> <<second one>>')['stereotype']).toBe('spot second one');
    expect(nodeOf('hide stereotype', 'rectangle a <<x>>')['stereotype']).toBe('x');
  });

  it('writes a link without a tooltip as the SVG titles it', () => {
    expect(nodeOf('rectangle a [[https://example.org/a]]')).toMatchObject({
      URL: 'https://example.org/a',
      tooltip: 'https://example.org/a',
    });
  });

  it('writes a colour of the author as hex, whatever it was written as, and none it did not give', () => {
    expect(nodeOf('rectangle a #LightBlue')).toMatchObject({ fillcolor: '#add8e6' });
    expect(nodeOf('rectangle a #line:FF000080')).toMatchObject({ color: '#ff000080' });
    expect(Object.keys(nodeOf('rectangle a #text:red'))).toEqual(['label', 'type', 'alias', 'line', 'fontcolor']);
    expect(nodeOf('skinparam rectangleBackgroundColor red', 'rectangle a')).not.toHaveProperty('fillcolor');
  });

  it('writes no colour for a gradient, which is not one colour', () => {
    expect(nodeOf('rectangle a #red/blue')).not.toHaveProperty('fillcolor');
  });

  it('writes the line of the element that a link line made', () => {
    expect(nodesOf(read(diagram('rectangle a', '', 'a --> b')))).toMatchObject({ a: { line: '2' }, b: { line: '4' } });
  });
});

describe('the attributes of a link', () => {
  it.each([
    ['a --> b', undefined],
    ['a <-- b', 'back'],
    ['a <--> b', 'both'],
    ['a -- b', 'none'],
    ['a o-- b', 'back'],
    ['a --* b', undefined],
  ])('writes the direction of `%s` as %s, and keeps the ends in the order of the source', (line, dir) => {
    const graph = read(diagram('rectangle a', 'rectangle b', line));
    expect(graph.edges[0]).toMatchObject({ tail: 'a', head: 'b' });
    expect(askedOf(graph.edges[0]!.attributes)['dir']).toBe(dir);
  });

  it.each([
    ['a --> b', 'dependency'],
    ['a --|> b', 'extension'],
    ['a *-- b', 'composition'],
    ['a o-- b', 'aggregation'],
    ['a -- b', 'association'],
  ])('writes the kind of `%s` as the SVG does: %s', (line, type) => {
    expect(edgeOf('rectangle a', 'rectangle b', line)['type']).toBe(type);
  });

  it('writes the label and both end labels without creole, a line break as `\\n`', () => {
    expect(edgeOf('rectangle a', 'rectangle b', 'a "**1**" --> "0..//n//" b : one\\ntwo')).toMatchObject({
      label: 'one\\ntwo',
      taillabel: '1',
      headlabel: '0..n',
    });
  });

  it('writes the colour of the author as hex', () => {
    expect(edgeOf('rectangle a', 'rectangle b', 'a -[#DarkGreen]-> b')['color']).toBe('#006400');
    expect(edgeOf('rectangle a', 'rectangle b', 'a --> b #blue')['color']).toBe('#0000ff');
  });

  it('leaves out a hidden link, and keeps the others in the order of the source', () => {
    const graph = read(diagram('rectangle a', 'rectangle b', 'a --> b : one', 'a -[hidden]-> b', 'a --> b : three'));
    expect(edgesOf(graph).map(([, asked]) => asked['label'])).toEqual(['one', 'three']);
  });
});

describe("line: the line of the author's source", () => {
  it('counts the lines of the source, blank lines and comments too', () => {
    const graph = read(diagram('', "' a comment", 'rectangle a', '', 'rectangle b', 'a --> b'));
    expect(nodesOf(graph)).toMatchObject({ a: { line: '4' }, b: { line: '6' } });
    expect(edgesOf(graph)[0]![1]['line']).toBe('7');
  });

  it('gives what an include makes the line of the include', () => {
    const includeStore = new MapIncludeStore();
    includeStore.set('parts.puml', 'rectangle one\nrectangle two\none --> two');
    const graph = read(diagram('rectangle root', '!include parts.puml', 'root --> two'), { includeStore });
    expect(nodesOf(graph)).toMatchObject({ root: { line: '2' }, one: { line: '3' }, two: { line: '3' } });
    expect(edgesOf(graph).map(([, asked]) => asked['line'])).toEqual(['3', '4']);
  });

  it('gives what a procedure or a loop makes the line that calls it', () => {
    const graph = read(
      diagram(
        '!procedure $box($name)',
        '  rectangle $name',
        '!endprocedure',
        '$box("p")',
        '!$i = 0',
        '!while $i < 2',
        '  rectangle w$i',
        '  !$i = $i + 1',
        '!endwhile',
        'rectangle last',
      ),
    );
    const lines = Object.fromEntries(Object.entries(nodesOf(graph)).map(([name, asked]) => [name, asked['line']]));
    expect(lines).toEqual({ p: '5', w0: '8', w1: '8', last: '11' });
  });
});

describe('line: a library of procedures, as C4 is', () => {
  it('gives each element and link the line that calls the procedure, not a line of the library', () => {
    const includeStore = new MapIncludeStore();
    includeStore.set(
      'lib.puml',
      [
        '!procedure Box($alias, $label)',
        '  rectangle "$label" as $alias <<box>>',
        '!endprocedure',
        '!procedure Rel($from, $to, $label)',
        '  $from --> $to : $label',
        '!endprocedure',
      ].join('\n'),
    );
    const source = diagram('!include lib.puml', 'Box(a, "First")', 'Box(b, "Second")', '', 'Rel(a, b, "uses")');
    const graph = read(source, { includeStore });
    expect(nodesOf(graph)).toEqual({
      a: { label: 'First', type: 'rectangle', alias: 'a', stereotype: 'box', line: '3' },
      b: { label: 'Second', type: 'rectangle', alias: 'b', stereotype: 'box', line: '4' },
    });
    expect(edgesOf(graph)).toEqual([['a -> b', { label: 'uses', type: 'dependency', line: '6' }]]);
  });
});

describe('the names of the attributes', () => {
  // A state diagram writes the one attribute a description diagram has no use for: what a state shows under its name.
  const STATES = diagram('state Idle : waiting', 'Idle --> Done : go');
  // A class diagram writes what a class shows under its name, and its generic parameter (#428).
  const CLASSES = diagram('class Box<T> {', ' +f : int', ' +m()', '}');
  const written = new Set(
    [TIERS, STATES, CLASSES]
      .flatMap((source) => [...read(source).nodes, ...read(source).edges])
      .flatMap((part) => Object.keys(askedOf(part.attributes))),
  );

  it("are Graphviz's where Graphviz has the meaning, and otherwise names that Graphviz does not read", () => {
    const own = [...written].filter((name) => !GRAPHVIZ_ATTRIBUTES.has(name)).sort();
    expect(own).toEqual([...OWN_ATTRIBUTES].sort());
    expect([...written].filter((name) => GRAPHVIZ_ATTRIBUTES.has(name)).sort()).toEqual(
      ['URL', 'color', 'dir', 'fillcolor', 'fontcolor', 'headlabel', 'label', 'taillabel', 'tooltip'].sort(),
    );
  });

  it('are lower case, without a prefix, when they are our own', () => {
    for (const name of OWN_ATTRIBUTES) expect(name).toMatch(/^[a-z]+$/);
  });
});

describe('a geometry that is built by hand', () => {
  const drawing = { mapper: ColorMapper.IDENTITY, measurer: jarMeasurer };
  const inside = descriptionNodeGeo({ id: 'fe', uid: 'ent0007', path: 'web.fe', x: 5, y: 6 });
  const nodes = [
    descriptionNodeGeo({ id: 'web', uid: 'ent0003', path: 'web', width: 200, height: 90, children: [inside] }),
    descriptionNodeGeo({ id: 'gone', uid: 'ent0004', hidden: true, children: [descriptionNodeGeo({ id: 'in' })] }),
  ];

  it('gives each element its uid, path, box and order, and leaves out a hidden one with what is inside it', () => {
    const leaf = { uid: 'ent0007', path: 'web.fe', x: 5, y: 6, width: 100, height: 40, order: 7 };
    expect(xdotElementsOf({ nodes }, drawing)).toEqual([
      {
        uid: 'ent0003',
        path: 'web',
        x: 0,
        y: 0,
        width: 200,
        height: 90,
        order: 3,
        attributes: {},
        children: [{ ...leaf, attributes: {}, children: [] }],
      },
    ]);
  });

  it('has no links', () => {
    expect(xdotLinksOf({ nodes }, drawing)).toEqual([]);
  });
});
