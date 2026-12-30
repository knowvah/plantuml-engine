/**
 * The three results of the xdot functions (#427; ADR-004, decision 1): a graph, an unsupported diagram type, or
 * an error with its line in the caller's own source.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DiagramType } from '../../../../src/core/block-extractor.js';
import { registry } from '../../../../src/core/dispatcher.js';
import type { DiagramPlugin } from '../../../../src/core/dispatcher-types.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { messageOf } from '../../../../src/core/xdot-export/xdot-result.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../../../src/core/elk/layout-services.js';
import { descriptionPlugin } from '../../../../src/diagrams/description/index.js';
import { renderSync, renderXdot, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { readBack } from '../../../helpers/xdot-graph.js';

/** The types that a plugin is registered for. No plugin is of type `object` (the class plugin draws it) or `unknown`. */
type RegisteredType = Exclude<DiagramType, 'object' | 'unknown'>;

/** One source of each type in the registry: the smallest that its plugin takes. */
const SOURCE_OF: Readonly<Record<RegisteredType, string>> = {
  sequence: '@startuml\nAlice -> Bob\n@enduml',
  class: '@startuml\nclass A\n@enduml',
  state: '@startuml\nstate S\n@enduml',
  description: '@startuml\ncomponent A\n@enduml',
  activity: '@startuml\nstart\n:a;\nstop\n@enduml',
  'activity-legacy': '@startuml\n(*) --> "a"\n@enduml',
  timing: '@startuml\nrobust "R" as R\n@0\nR is Idle\n@enduml',
  mindmap: '@startmindmap\n* root\n@endmindmap',
  gantt: '@startgantt\n[T] lasts 2 days\n@endgantt',
  wbs: '@startwbs\n* root\n@endwbs',
  json: '@startjson\n{"a": 1}\n@endjson',
  yaml: '@startyaml\na: 1\n@endyaml',
  hcl: '@starthcl\na = 1\n@endhcl',
  board: '@startboard\nA\n@endboard',
  chronology: '@startchronology\n2020-01-01 a\n@endchronology',
  files: '@startfiles\n/a/b.txt\n@endfiles',
  packetdiag: '@startpacketdiag\npacketdiag {\n  0-7: A\n}\n@endpacketdiag',
  nwdiag: '@startnwdiag\nnwdiag {\n  network n {\n    a;\n  }\n}\n@endnwdiag',
  ebnf: '@startebnf\na = "b";\n@endebnf',
  regex: '@startregex\na+\n@endregex',
  wire: '@startwire\n* a\n@endwire',
  bpm: '@startbpm\n:a;\n@endbpm',
  flow: '@startflow\n1 "a"\n@endflow',
  chen: '@startchen\nentity A {\n}\n@endchen',
  crash: '@startcrash\nanything goes\n@endcrash',
  git: '@startgit\n* a\n@endgit',
  creole: '@startcreole\nhello\n@endcreole',
  math: '@startmath\nx^2\n@endmath',
  latex: '@startlatex\nx^2\n@endlatex',
  def: '@startdef\na\n@enddef',
  help: '@startuml\nhelp types\n@enduml',
  sprites: '@startsprites\nlistsprite\n@endsprites',
  chart: '@startchart\nbar "a" [1, 2]\n@endchart',
  dot: '@startdot\ndigraph G {\n  a -> b\n}\n@enddot',
  salt: '@startsalt\n{\n  [ok]\n}\n@endsalt',
};

/** One element and no link: what the smallest source of most types holds. */
const ONE_NODE = { nodes: 1, edges: 0 };

/**
 * The types that are drawn as a graph, each with what its source above holds. Every other type is unsupported. A
 * legacy activity diagram has no source without an arrow: `(*) --> "a"` is the start, the activity and their link.
 * A sequence diagram has its two participants and their message, and an activity diagram its start, its step and
 * its stop with the two arrows between them.
 */
const DRAWN_AS_GRAPH: ReadonlyMap<DiagramType, { nodes: number; edges: number }> = new Map([
  ['description', ONE_NODE],
  ['state', ONE_NODE],
  ['class', ONE_NODE],
  ['activity-legacy', { nodes: 2, edges: 1 }],
  ['activity', { nodes: 3, edges: 2 }],
  ['sequence', { nodes: 2, edges: 1 }],
]);

/** The plugins of the registry that `renderXdotSync` asks. The list is private: a test has no other way to it. */
const PLUGINS: readonly DiagramPlugin[] = registry['plugins'];

const EMPTY_XDOT = 'digraph {\n  graph [bb="0,0,0,0", xdotversion="1.7"];\n}\n';
const EMPTY_GRAPH: XdotResult = { kind: 'graph', xdot: EMPTY_XDOT, nodes: 0, edges: 0 };

function sourceError(message: string, line?: number): XdotResult {
  return { kind: 'error', reason: 'source', message, ...(line === undefined ? {} : { line }) };
}

function storeOf(files: Readonly<Record<string, string>>): MapIncludeStore {
  const store = new MapIncludeStore();
  for (const [name, text] of Object.entries(files)) store.set(name, text);
  return store;
}

/** A fetcher that serves `files`, and rejects for any other target. */
function fetcherOf(files: Readonly<Record<string, string>>): NonNullable<RenderOptions['fetcher']> {
  return (target) => (target in files ? Promise.resolve(files[target]!) : Promise.reject(new Error(`404 ${target}`)));
}

/** The `(line N)` that the SVG error page gives for the source itself: the last `[From string (line N) ]`. */
function lineOnErrorPage(source: string, options?: RenderOptions): number {
  const lines = [...renderSync(source, options).matchAll(/\[From string \(line (\d+)\) \]/g)];
  return Number(lines.at(-1)![1]);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a graph', () => {
  it('carries the text and the counts of what the text holds', () => {
    const result = renderXdotSync(
      '@startuml\nrectangle A\nrectangle B\nrectangle C\nA --> B\nB --> C\nA --> C\n@enduml',
    );
    expect(Object.keys(result).sort()).toEqual(['edges', 'kind', 'nodes', 'xdot']);
    expect(result).toMatchObject({ kind: 'graph', nodes: 3, edges: 3 });
    const read = readBack((result as Extract<XdotResult, { kind: 'graph' }>).xdot);
    expect([read.nodes.length, read.edges.length]).toEqual([3, 3]);
  });

  it.each([
    ['nothing at all', '@startuml\n@enduml'],
    ['a blank line', '@startuml\n\n@enduml'],
    ['a comment', "@startuml\n' nothing yet\n@enduml"],
    ['a variable', '@startuml\n!$x = 1\n@enduml'],
    ['nothing, of another type', '@startmindmap\n@endmindmap'],
  ])('is a graph with no nodes for an empty diagram, not an error: %s', (_what, source) => {
    expect(renderXdotSync(source)).toEqual(EMPTY_GRAPH);
    expect(readBack(EMPTY_XDOT)).toMatchObject({ nodes: [], edges: [], subgraphs: [] });
  });
});

describe('an unsupported diagram type', () => {
  const REGISTERED = [...new Set(PLUGINS.map((plugin) => plugin.type))].sort();

  it('has a source here for every type in the registry', () => {
    expect(REGISTERED).toHaveLength(35);
    expect(Object.keys(SOURCE_OF).sort()).toEqual(REGISTERED);
  });

  it.each(REGISTERED)(
    '%s: a graph if it is drawn as one, else unsupported with its type, before any layout',
    (type) => {
      const layouts = PLUGINS.flatMap((plugin) => [
        ...('layoutSync' in plugin ? [vi.spyOn(plugin, 'layoutSync')] : []),
        ...('layout' in plugin ? [vi.spyOn(plugin, 'layout')] : []),
      ]);
      const result = renderXdotSync(SOURCE_OF[type as RegisteredType]);
      const drawn = DRAWN_AS_GRAPH.get(type);
      if (drawn !== undefined) {
        expect(result).toMatchObject({ kind: 'graph', ...drawn });
        return;
      }
      expect(result).toEqual({ kind: 'unsupported', diagramType: type });
      for (const layout of layouts) expect(layout).not.toHaveBeenCalled();
    },
  );

  it('is the same from the async function', async () => {
    expect(await renderXdot(SOURCE_OF.mindmap)).toEqual({ kind: 'unsupported', diagramType: 'mindmap' });
    expect(await renderXdot(SOURCE_OF.dot)).toEqual({ kind: 'unsupported', diagramType: 'dot' });
  });

  it.each([
    ['a graph', SOURCE_OF.dot],
    ['a graph that graphviz would refuse', '@startdot\ndigraph G {\n  a -> \n@enddot'],
    ['no header line', '@startdot\nhello\n@enddot'],
    ['nothing', '@startdot\n@enddot'],
  ])('@startdot is unsupported whatever it holds: %s', (_what, source) => {
    expect(renderXdotSync(source)).toEqual({ kind: 'unsupported', diagramType: 'dot' });
  });

  it('is `unknown` for a start word that no plugin takes', () => {
    expect(renderXdotSync('@startditaa\n+--+\n@endditaa')).toEqual({ kind: 'unsupported', diagramType: 'unknown' });
  });

  it('is not a description diagram that asks for the ELK layout: that needs its backend', () => {
    const layout = vi.spyOn(descriptionPlugin, 'layoutSync');
    const source = '@startuml\n!pragma layout elk\nrectangle A\n@enduml';
    expect(renderXdotSync(source)).toEqual({ kind: 'error', reason: 'internal', message: ELK_RENDER_SYNC_UNSUPPORTED });
    expect(layout).not.toHaveBeenCalled();
  });
});

describe('an error in the source', () => {
  it('carries the message and the line, counted from 1 in the whole source', () => {
    expect(renderXdotSync('@startuml\nrectangle A\n\nthis is wrong\n@enduml')).toEqual(sourceError('Syntax Error?', 4));
    const after = 'Some text first.\n\n@startuml\nrectangle A\nthis is wrong\n@enduml';
    expect(renderXdotSync(after)).toEqual(sourceError('Syntax Error?', 5));
  });

  it('is an error for a type that is not drawn as a graph too: the source does not say what it is', () => {
    expect(renderXdotSync('@startuml\nAlice -> Bob\nwhat is this\n@enduml')).toEqual(sourceError('Syntax Error?', 3));
    expect(renderXdotSync('@startgantt\n[T] lasts 2 days\nnonsense\n@endgantt')).toEqual(
      sourceError('Syntax Error?', 3),
    );
  });

  it('gives the line that the SVG error page gives', () => {
    const store = storeOf({ 'bad.puml': 'rectangle ok\nthis is wrong\n' });
    const sources = [
      '@startuml\nrectangle A\n\nthis is wrong\n@enduml',
      '@startuml\nrectangle A\n\nnote left of nosuch\ntext\nend note\n@enduml',
      '@startuml\nrectangle A\n\n\n!include bad.puml\n@enduml',
    ];
    const lines = sources.map((source) => (renderXdotSync(source, { includeStore: store }) as { line?: number }).line);
    expect(lines).toEqual([4, 6, 5]);
    expect(lines).toEqual(sources.map((source) => lineOnErrorPage(source, { includeStore: store })));
  });

  describe('inside an included file', () => {
    const FILES = {
      'bad.puml': 'rectangle ok\nthis is wrong\n',
      'outer.puml': 'rectangle outer\n!include bad.puml\n',
      'pre.puml': 'rectangle ok\n\n\n!$x = %nosuch()\n',
    };
    const BAD = '@startuml\nrectangle A\n!include bad.puml\nrectangle B\n@enduml';
    const NESTED = '@startuml\nrectangle A\n\n!include outer.puml\n@enduml';
    const PREPROCESSOR = '@startuml\nrectangle A\n!include pre.puml\n@enduml';

    it('is on the line of the source that includes the file, not on a line of the file', async () => {
      expect(renderXdotSync(BAD, { includeStore: storeOf(FILES) })).toEqual(sourceError('Syntax Error?', 3));
      expect(await renderXdot(BAD, { fetcher: fetcherOf(FILES) })).toEqual(sourceError('Syntax Error?', 3));
    });

    it('is on the line of the source for a file that an included file includes', async () => {
      expect(renderXdotSync(NESTED, { includeStore: storeOf(FILES) })).toEqual(sourceError('Syntax Error?', 4));
      expect(await renderXdot(NESTED, { fetcher: fetcherOf(FILES) })).toEqual(sourceError('Syntax Error?', 4));
    });

    it('is on the line of the source for an error of the preprocessor too', () => {
      const result = renderXdotSync(PREPROCESSOR, { includeStore: storeOf(FILES) });
      expect(result).toEqual(sourceError('Unknown built-in function %nosuch', 3));
    });
  });

  describe('from the preprocessor', () => {
    it('is on its own line in the source', () => {
      const source = '@startuml\nrectangle A\n!$x = %nosuch()\n@enduml';
      expect(renderXdotSync(source)).toEqual(sourceError('Unknown built-in function %nosuch', 3));
    });

    it('is on the line that calls a procedure, for a line that the procedure adds', () => {
      const store = storeOf({ 'lib.puml': '!procedure Bad()\nthis is wrong too\n!endprocedure\n' });
      const source = '@startuml\n!include lib.puml\nrectangle A\n\nBad()\n@enduml';
      expect(renderXdotSync(source, { includeStore: store })).toEqual(sourceError('Syntax Error?', 5));
    });

    it('is on the line that calls a function, also when no line was run between: an assignment', () => {
      const source =
        '@startuml\n!function $bad()\n!return %nosuch()\n!endfunction\nrectangle A\n\n!$x = $bad()\n@enduml';
      expect(renderXdotSync(source)).toEqual(sourceError('Unknown built-in function %nosuch', 7));
    });

    it('is on the line of the body for a loop, which the source holds', () => {
      const source = '@startuml\nrectangle A\n!$i = 0\n!while $i < 2\nwrong $i here\n!$i = $i + 1\n!endwhile\n@enduml';
      expect(renderXdotSync(source)).toEqual(sourceError('Syntax Error?', 5));
    });

    it('is on the line that is left open', () => {
      const source = '@startuml\nrectangle A\n!if (1 == 1)\nrectangle B\n@enduml';
      expect(renderXdotSync(source)).toEqual(sourceError('!if without !endif', 3));
    });

    it('is on the line of a theme that is not known', () => {
      const source = '@startuml\n!theme nosuchtheme\nrectangle A\n@enduml';
      expect(renderXdotSync(source)).toEqual(sourceError('Cannot load theme nosuchtheme', 2));
    });
  });

  describe('a block that does not end', () => {
    it('is on the line of the @start whose @end is missing', () => {
      expect(renderXdotSync('@startuml\nrectangle A\n')).toEqual(sourceError('@startuml without @enduml', 1));
      const later = 'Some text first.\n@startmindmap\n* root\n';
      expect(renderXdotSync(later)).toEqual(sourceError('@startmindmap without @endmindmap', 2));
    });

    it('has no line when no block starts', () => {
      const message = 'No valid @start/@end found, please check the version';
      expect(renderXdotSync('rectangle A\n')).toEqual(sourceError(message));
      expect(renderXdotSync('')).toEqual(sourceError(message));
    });

    it('does not hide a block that ends before it', () => {
      const source = '@startuml\nrectangle A\n@enduml\n@startuml\nrectangle B\n';
      expect(renderXdotSync(source)).toMatchObject({ kind: 'graph', nodes: 1 });
    });
  });
});

describe('an error of an include', () => {
  const SOURCE = '@startuml\nrectangle A\n\n!include gone.puml\n@enduml';

  it('is on the line of the include that renderXdotSync cannot read without a store', () => {
    const result = renderXdotSync(SOURCE);
    expect(result).toMatchObject({ kind: 'error', reason: 'include', line: 4 });
    expect((result as { message: string }).message).toContain('options.includeStore');
  });

  it('is on the line of the include that the store does not hold', () => {
    const result = renderXdotSync(SOURCE, { includeStore: storeOf({}) });
    expect(result).toMatchObject({ kind: 'error', reason: 'include', line: 4 });
    expect((result as { message: string }).message).toContain("Cannot resolve !include 'gone.puml'");
  });

  it('is on the line of the source for a file that an included file names', () => {
    const store = storeOf({ 'chain.puml': 'rectangle c\n!include gone.puml\n' });
    const result = renderXdotSync('@startuml\n!include chain.puml\n@enduml', { includeStore: store });
    expect(result).toMatchObject({ kind: 'error', reason: 'include', line: 2 });
  });

  it('carries what the fetcher rejected with, on the line of the include', async () => {
    expect(await renderXdot(SOURCE, { fetcher: fetcherOf({}) })).toEqual({
      kind: 'error',
      reason: 'include',
      message: '404 gone.puml',
      line: 4,
    });
  });

  it('is on the line of the source when the fetcher rejects for a file that an included file names', async () => {
    const fetcher = fetcherOf({ 'chain.puml': 'rectangle c\n!include deeper/gone.puml\n' });
    expect(await renderXdot('@startuml\n\n!include chain.puml\n@enduml', { fetcher })).toEqual({
      kind: 'error',
      reason: 'include',
      message: '404 deeper/gone.puml',
      line: 3,
    });
  });

  it('carries what was thrown as text when it is not an Error', () => {
    expect(messageOf('offline')).toBe('offline');
    expect(messageOf(new Error('refused'))).toBe('refused');
  });
});

describe('an internal error', () => {
  it('is a fault after the source was read: it has no line', async () => {
    vi.spyOn(descriptionPlugin, 'layoutSync').mockImplementation(() => {
      throw new Error('layout broke');
    });
    const internal = { kind: 'error', reason: 'internal', message: 'layout broke' };
    expect(renderXdotSync(SOURCE_OF.description)).toEqual(internal);
    expect(await renderXdot(SOURCE_OF.description)).toEqual(internal);
  });

  it('is a source that is not a string, from either function', async () => {
    const notASource = null as unknown as string;
    expect(renderXdotSync(notASource)).toMatchObject({ kind: 'error', reason: 'internal' });
    expect(await renderXdot(notASource)).toMatchObject({ kind: 'error', reason: 'internal' });
  });
});

describe('every result', () => {
  const store = storeOf({ 'bad.puml': 'this is wrong\n' });
  const RESULTS: readonly XdotResult[] = [
    renderXdotSync(SOURCE_OF.description),
    renderXdotSync(SOURCE_OF.mindmap),
    renderXdotSync('@startuml\nrectangle A\n!include bad.puml\n@enduml', { includeStore: store }),
    renderXdotSync('@startuml\nrectangle A\n!include gone.puml\n@enduml'),
    renderXdotSync('@startuml\nrectangle A\n'),
  ];

  it('is one of the three kinds', () => {
    expect(RESULTS.map((result) => result.kind)).toEqual(['graph', 'unsupported', 'error', 'error', 'error']);
  });

  it('is plain data: it survives a structured clone and JSON', () => {
    for (const result of RESULTS) {
      expect(structuredClone(result)).toEqual(result);
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    }
  });
});
