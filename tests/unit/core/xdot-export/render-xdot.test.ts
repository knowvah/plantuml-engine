import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { descriptionPlugin } from '../../../../src/diagrams/description/index.js';
import { xdotElementsOf } from '../../../../src/diagrams/description/description-xdot.js';
import { render, renderSync, renderXdot, renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { descriptionNodeGeo } from '../../../helpers/description-geo.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

const SAMPLE = `@startuml
actor U
package web {
  component fe
  package inner {
    database db
  }
}
U "1" --> "many" fe : uses
fe --> db
U --> web : enters
@enduml`;

type Graph = Extract<XdotResult, { kind: 'graph' }>;

function graphOf(result: XdotResult): Graph {
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result;
}

function read(source: string, options?: Parameters<typeof renderXdotSync>[1]): ReadBack {
  return readBack(graphOf(renderXdotSync(source, options)).xdot);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('renderXdotSync: a description diagram', () => {
  it('writes each leaf as a node named by its path, and each link between leaves as an edge', () => {
    const result = graphOf(renderXdotSync(SAMPLE));
    expect(result).toMatchObject({ nodes: 3, edges: 2 });
    const graph = readBack(result.xdot);
    expect(graph.nodes.map((node) => node.name)).toEqual(['U', 'web.fe', 'web.inner.db']);
    expect(graph.edges.map((edge) => [edge.tail, edge.head])).toEqual([
      ['U', 'web.fe'],
      ['web.fe', 'web.inner.db'],
    ]);
    // Clusters are #423's: until then a package is drawn on the page.
    expect(graph.subgraphs).toEqual([]);
  });

  it('writes the smallest diagram exactly: the page with its background, the box of the node and its two drawings', () => {
    const graph = read('@startuml\nrectangle A\n@enduml');
    expect(graph.graph).toEqual({
      bb: '0,0,48.659,55.488',
      xdotversion: '1.7',
      _draw_: 'S 15 -setlinewidth(1) S 5 -solid c 9 -#00000000 C 7 -#ffffff P 4 0 55.488 48.659 55.488 48.659 0 0 0 ',
    });
    expect(graph.nodes).toEqual([
      {
        name: 'A',
        attributes: {
          shape: 'box',
          pos: '21.83,30.244',
          width: '0.41193',
          height: '0.50678',
          _draw_:
            'S 17 -setlinewidth(0.5) S 5 -solid c 7 -#181818 C 7 -#f1f1f1 b 25 9.5 48.488 17.72 48.488 25.939 48.488 ' +
            '34.159 48.488 35.54 48.488 36.659 47.369 36.659 45.988 36.659 35.492 36.659 24.996 36.659 14.5 36.659 ' +
            '13.119 35.54 12 34.159 12 25.939 12 17.72 12 9.5 12 8.119 12 7 13.119 7 14.5 7 24.996 7 35.492 7 45.988 ' +
            '7 47.369 8.119 48.488 9.5 48.488 ',
          _ldraw_: 'F 14 10 -sans-serif c 7 -#000000 t 0 T 17 24.953 -1 9.659 1 -A ',
        },
      },
    ]);
  });

  it('keeps the parts of a link apart: its line, its head and its three labels', () => {
    const [labelled, plain] = read(SAMPLE).edges;
    // The link bends around the package, so its line has more than one curve.
    expect(Object.keys(labelled!.attributes).sort()).toEqual([
      '_draw_',
      '_hdraw_',
      '_hldraw_',
      '_ldraw_',
      '_tldraw_',
      'pos',
    ]);
    expect(labelled!.attributes['_ldraw_']).toContain('-uses ');
    expect(labelled!.attributes['_tldraw_']).toContain('-1 ');
    expect(labelled!.attributes['_hldraw_']).toContain('-many ');
    expect(labelled!.attributes['_draw_']).toMatch(/ c 7 -#181818 B \d+ [\d. ]+ $/);
    expect(labelled!.attributes['_hdraw_']).toMatch(/ P 5 [\d. ]+ $/);
    expect(Object.keys(plain!.attributes).sort()).toEqual(['_draw_', '_hdraw_', 'pos']);
  });

  it('writes the route of an edge from its tail to its head', () => {
    const graph = read('@startuml\nrectangle A\nrectangle B\nA --> B\nB --> A\n@enduml');
    const yOf = (pos: string, which: number): number => Number(pos.split(' ').at(which)!.split(',')[1]);
    const [down, up] = graph.edges;
    // y is up in xdot, and A is drawn above B.
    expect(yOf(down!.attributes['pos']!, 0)).toBeGreaterThan(yOf(down!.attributes['pos']!, -1));
    expect(yOf(up!.attributes['pos']!, 0)).toBeLessThan(yOf(up!.attributes['pos']!, -1));
  });

  it('draws on the page what is not a node or an edge yet: a package, and a link that ends at one', () => {
    const graph = read(SAMPLE);
    const page = graph.graph['_draw_']!;
    expect(page).toContain('-web ');
    expect(page).toContain('-inner ');
    expect(page).toContain('-enters ');
    expect(page).not.toContain('-uses ');
  });

  it('keeps the parts of a link apart in a handwritten diagram too', () => {
    const graph = read('@startuml\nskinparam handwritten true\nrectangle A\nrectangle B\nA --> B : uses\n@enduml');
    expect(Object.keys(graph.edges[0]!.attributes).sort()).toEqual(['_draw_', '_hdraw_', '_ldraw_', 'pos']);
  });

  it('leaves out an element that is hidden, with the links that end at it', () => {
    const result = graphOf(renderXdotSync('@startuml\nrectangle A\nrectangle B\nA --> B\nhide B\n@enduml'));
    expect(result).toMatchObject({ nodes: 1, edges: 0 });
    expect(readBack(result.xdot).nodes.map((node) => node.name)).toEqual(['A']);
  });

  it('draws no background on a transparent page, and a colour or a gradient as the SVG has it', () => {
    const page = (background: string): string =>
      read(`@startuml\nskinparam backgroundColor ${background}\nrectangle A\n@enduml`).graph['_draw_'] ?? '';
    expect(page('transparent')).toBe('');
    expect(page('#EEEEEE')).toContain('C 7 -#eeeeee P 4 ');
    expect(page('red/blue')).toMatch(/C \d+ -\[[\d. ]+ 2 0 7 -#ff0000 1 7 -#0000ff\] P 4 /);
  });
});

describe('renderXdotSync: as renderSync', () => {
  it('lays the diagram out once and builds no SVG', () => {
    const parse = vi.spyOn(descriptionPlugin, 'parse');
    const layout = vi.spyOn(descriptionPlugin, 'layoutSync');
    const draw = vi.spyOn(descriptionPlugin, 'render');
    expect(renderXdotSync(SAMPLE).kind).toBe('graph');
    expect([parse.mock.calls.length, layout.mock.calls.length, draw.mock.calls.length]).toEqual([1, 1, 0]);
  });

  it('resolves an include from the store, and reads the options of the caller', () => {
    const includeStore = new MapIncludeStore();
    includeStore.set('parts.puml', 'rectangle Included');
    const source = '@startuml\n!include parts.puml\nrectangle Root\n@enduml';
    expect(read(source, { includeStore }).nodes.map((node) => node.name)).toEqual(['Included', 'Root']);
    expect(renderSync(source, { includeStore })).toContain('>Included</text>');
  });

  it('takes a skinparam and the theme of the caller as the SVG does', () => {
    const source = '@startuml\nskinparam rectangleBackgroundColor #ABCDEF\nrectangle A\n@enduml';
    expect(renderSync(source)).toContain('fill="#ABCDEF"');
    expect(read(source).nodes[0]!.attributes['_draw_']).toContain('C 7 -#abcdef ');

    const background = /background:(#[0-9A-F]{6});/.exec(renderSync(source, { theme: 'dark' }))![1]!;
    expect(background).not.toBe('#FFFFFF');
    expect(read(source, { theme: 'dark' }).graph['_draw_']).toContain(`C 7 -${background.toLowerCase()} P 4 `);
  });

  it('gives the same result as the async form', async () => {
    expect(await renderXdot(SAMPLE)).toEqual(renderXdotSync(SAMPLE));
  });

  it('leaves render and renderSync as they were', async () => {
    const svg = renderSync(SAMPLE);
    expect(svg).toContain('data-diagram-type="DESCRIPTION"');
    expect(await render(SAMPLE)).toBe(svg);
  });
});

describe('renderXdot: includes', () => {
  it('fetches an include, as render does', async () => {
    const includeStore = new MapIncludeStore();
    includeStore.set('parts.puml', 'rectangle Included');
    const source = '@startuml\n!include parts.puml\nrectangle Root\n@enduml';
    const result = graphOf(await renderXdot(source, { includeStore }));
    expect(readBack(result.xdot).nodes.map((node) => node.name)).toEqual(['Included', 'Root']);
  });
});

describe('an xdot result', () => {
  it('is plain data: it survives a structured clone and JSON', () => {
    const result = renderXdotSync(SAMPLE);
    expect(structuredClone(result)).toEqual(result);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    expect(Object.keys(result).sort()).toEqual(['edges', 'kind', 'nodes', 'xdot']);
  });

  it('can be saved as a file that reads back as the same graph', () => {
    const { xdot } = graphOf(renderXdotSync(SAMPLE));
    const folder = mkdtempSync(join(tmpdir(), 'xdot-'));
    try {
      const file = join(folder, 'sample.xdot');
      writeFileSync(file, xdot);
      expect(readBack(readFileSync(file, 'utf8'))).toEqual(readBack(xdot));
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it('says that a diagram type has no xdot, before any layout', () => {
    const layout = vi.spyOn(descriptionPlugin, 'layoutSync');
    expect(renderXdotSync('@startuml\nAlice -> Bob\n@enduml')).toEqual({
      kind: 'unsupported',
      diagramType: 'sequence',
    });
    const elk = '@startuml\n!pragma layout elk\nrectangle A\nrectangle B\nA --> B\n@enduml';
    expect(renderXdotSync(elk)).toEqual({ kind: 'unsupported', diagramType: 'description' });
    expect(layout).not.toHaveBeenCalled();
  });

  it('never throws for a bad source: the result says what is wrong, and where when that is known', () => {
    expect(renderXdotSync('@startuml\nrectangle A\nthis is wrong\n@enduml')).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'Syntax Error?',
      line: 3,
    });
    expect(renderXdotSync('nothing to draw')).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'No valid @start/@end found, please check the version',
    });
    expect(renderXdotSync('@startuml\n!foo = %nosuch()\nrectangle A\n@enduml')).toMatchObject({
      kind: 'error',
      reason: 'source',
      line: 2,
    });
  });

  it('reports a fault of the library as internal, and an include that cannot be opened as an include', async () => {
    vi.spyOn(descriptionPlugin, 'layoutSync').mockImplementation(() => {
      throw new Error('layout broke');
    });
    const internal = { kind: 'error', reason: 'internal', message: 'layout broke' };
    expect(renderXdotSync(SAMPLE)).toEqual(internal);
    expect(await renderXdot(SAMPLE)).toEqual(internal);

    const missing = await renderXdot('@startuml\n!include <nosuch/lib>\nrectangle A\n@enduml');
    expect(missing).toMatchObject({ kind: 'error', reason: 'include' });
  });

  it('is a graph with nothing in it for a block that holds no line', () => {
    const result = graphOf(renderXdotSync('@startuml\n\n@enduml'));
    expect(result).toMatchObject({ nodes: 0, edges: 0 });
    expect(readBack(result.xdot)).toMatchObject({ graph: { bb: '0,0,0,0' }, nodes: [], edges: [] });
  });
});

describe('xdotElementsOf', () => {
  it('gives each element its uid, its path and its box, and leaves out a hidden one with what is inside it', () => {
    const inside = descriptionNodeGeo({ id: 'fe', uid: 'ent0002', path: 'web.fe', x: 5, y: 6 });
    const nodes = [
      descriptionNodeGeo({ id: 'web', uid: 'ent0001', path: 'web', width: 200, height: 90, children: [inside] }),
      descriptionNodeGeo({ id: 'gone', uid: 'ent0003', hidden: true, children: [descriptionNodeGeo({ id: 'in' })] }),
    ];
    expect(xdotElementsOf(nodes)).toEqual([
      {
        uid: 'ent0001',
        path: 'web',
        x: 0,
        y: 0,
        width: 200,
        height: 90,
        children: [{ uid: 'ent0002', path: 'web.fe', x: 5, y: 6, width: 100, height: 40, children: [] }],
      },
    ]);
  });
});
