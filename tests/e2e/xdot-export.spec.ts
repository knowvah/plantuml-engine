import { test, expect } from '@playwright/test';
import type * as Library from '../../src/index.js';

/** The library as the demo's dev server serves it: the alias of `demo/vite.config.ts`, by Vite's `/@id/` prefix. */
const LIBRARY_URL = '/@id/@knowvah/plantuml-engine';

const SOURCE = `@startuml
actor U
package web {
  component fe
  database db
}
U --> fe : uses
fe --> db
@enduml`;

interface InPage {
  readonly sync: unknown;
  readonly async: unknown;
  readonly posted: unknown;
  readonly unsupported: unknown;
  readonly broken: unknown;
  readonly pages: unknown;
  readonly asyncPages: unknown;
  readonly blocks: readonly { readonly kind: string }[];
}

test.describe('xdot export in a browser', () => {
  test('the xdot functions give the same graph, and a result crosses a message channel', async ({ page }) => {
    await page.goto('/');
    const inPage = await page.evaluate(
      async ({ url, source }): Promise<InPage> => {
        const library = (await import(/* @vite-ignore */ url)) as typeof Library;
        const sync = library.renderXdotSync(source);
        const channel = new MessageChannel();
        const posted = new Promise<unknown>((resolve) => (channel.port2.onmessage = (event) => resolve(event.data)));
        channel.port1.postMessage(sync);
        return {
          sync,
          async: await library.renderXdot(source),
          posted: await posted,
          unsupported: library.renderXdotSync('@startmindmap\n* root\n@endmindmap'),
          broken: library.renderXdotSync('@startuml\nrectangle A\nthis is wrong\n@enduml'),
          pages: library.renderXdotPagesSync(source),
          asyncPages: await library.renderXdotPages(source),
          blocks: await library.renderXdotAll(`${source}\n@startuml\nthis is wrong\n@enduml\n${source}`),
        };
      },
      { url: LIBRARY_URL, source: SOURCE },
    );

    expect(inPage.sync).toMatchObject({ kind: 'graph', nodes: 3, edges: 2 });
    const { xdot } = inPage.sync as { xdot: string };
    expect(xdot.startsWith('digraph {\n  graph [bb="0,0,')).toBe(true);
    expect(xdot).toContain('\n  "U" [label="U", type="actor", alias="U", line="2", shape="box", pos="');
    expect(xdot).toContain(
      '\n  subgraph "cluster_web" {\n    graph [label="web", type="package", alias="web", line="3", bb="',
    );
    expect(xdot).toContain(
      '\n    "web.fe" [label="fe", type="component", alias="fe", package="web", line="4", shape="box", pos="',
    );
    expect(xdot).toContain(
      '\n    "web.db" [label="db", type="database", alias="db", package="web", line="5", shape="box", pos="',
    );
    expect(xdot).toContain('\n  "U" -> "web.fe" [label="uses", type="dependency", line="7", pos="');
    expect(xdot).toMatch(/_ldraw_="[^"]* -uses "/);

    expect(inPage.async).toEqual(inPage.sync);
    expect(inPage.posted).toEqual(inPage.sync);
    expect(inPage.unsupported).toEqual({ kind: 'unsupported', diagramType: 'mindmap' });
    expect(inPage.broken).toEqual({ kind: 'error', reason: 'source', message: 'Syntax Error?', line: 3 });
    expect(inPage.pages).toEqual([inPage.sync]);
    expect(inPage.asyncPages).toEqual([inPage.sync]);
    expect(inPage.blocks.map((block) => block.kind)).toEqual(['graph', 'error', 'graph']);
    expect(inPage.blocks[0]).toEqual(inPage.sync);
    expect(inPage.blocks[1]).toEqual({ kind: 'error', reason: 'source', message: 'Syntax Error?', line: 11 });
  });
});
