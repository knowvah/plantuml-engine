/**
 * RETIRED (T12, 2026-12-12): description lays out through the core driver, so this now compares core with core and
 * its zero gaps prove nothing. Kept as the record of the numbers in `gaps.md`.
 *
 * dsd: feed the core svek driver with each parsed description diagram, its own skin param (T8) and its leaf image
 * adapter (T11), and compare its DOT with the graph description's own layout builds: structurally
 * (`compareStructural`), then node by node (size, shape, shield margins, port rows). Only runs while description
 * still lays itself out (before T12).
 *
 * Usage: npx tsx plans/description-svek-driver/measurements/spike-core-dot.mts [-v] <puml>...
 *        npx tsx plans/description-svek-driver/measurements/spike-core-dot.mts --list <file with one path per line>
 * `list-inputs.mts` prints every golden, cache and fixture input that dispatches to description.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const R = resolve(import.meta.dirname, '../../..');
const { renderSync } = await import(`${R}/src/index.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { setLayoutInputObserver } = await import(`${R}/src/core/graph-layout.ts`);
const { descriptionPlugin } = await import(`${R}/src/diagrams/description/index.ts`);
const { descriptionLeafImageOf } = await import(`${R}/src/diagrams/description/description-leaf-image.ts`);
const { applyPackageStyle } = await import(`${R}/src/diagrams/description/layout-package-style.ts`);
const { CucaDiagramFileMakerSvek } = await import(`${R}/src/core/svek/CucaDiagramFileMakerSvek.ts`);
const { EntityImageDegenerated } = await import(`${R}/src/core/svek/EntityImageDegenerated.ts`);
const { svekDriverSeamsOf } = await import(`${R}/src/core/svek/svek-driver-seams.ts`);
const { compareStructural, dotInputToStructural } = await import(`${R}/tests/oracle/svek-dot.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);

const argv = process.argv.slice(2);
const verbose = argv.includes('-v');
const rest = argv.filter((a) => a !== '-v');
const slugs = rest[0] === '--list' ? readFileSync(rest[1]!, 'utf8').trim().split('\n') : rest;
// The jar's bundled sprites and emoji, as the DOT-parity gate passes them.
const { combineAssetStores } = await import(`${R}/src/core/asset-store.ts`);
const { buildSpriteAssetsStore } = await import(`${R}/tests/helpers/sprite-assets-store.ts`);
const { buildEmojiAssetsStore } = await import(`${R}/tests/helpers/emoji-assets-store.ts`);
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
const tally = new Map<string, string[]>();
const add = (k: string, s: string) => tally.set(k, [...(tally.get(k) ?? []), s]);

/** One node's fields the structural compare does not read, rounded past float noise. */
const nodeKey = (n: any): string => {
  const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
  const shield = n.shieldMargins;
  return JSON.stringify([
    round(n.width),
    round(n.height),
    n.shape ?? 'rect',
    shield === undefined ? null : [shield.x1, shield.x2, shield.y1, shield.y2].map(round),
    (n.portRows ?? null)?.map((r: any) => [r.id, round(r.position), round(r.height)]) ?? null,
    n.portPad ?? null,
  ]);
};
/** The sorted node keys of `graph`, its group anchors left out (their ids differ, and they carry no leaf). */
const nodeKeys = (graph: any): string =>
  graph.nodes
    .filter((n: any) => !/-anchor$|^za/.test(n.id) && n.shape !== 'point')
    .map(nodeKey)
    .sort()
    .join('\n');

/** Renders `slug`, keeping the graphs and the first AST handed to description's layout. */
function renderOwn(slug: string): { cap: any; graphs: any[]; own: any[]; threw: boolean } {
  const opts = withJarCompatibleStyleInput({
    measurer: new DeterministicMeasurer(),
    includeStore: fixtureIncludeStore(),
    assetStore,
    filename: 'in.puml',
  });
  let cap: any;
  let threw = false;
  const orig = (descriptionPlugin as any).layoutSync;
  (descriptionPlugin as any).layoutSync = (ast: any, theme: any, measurer: any) => {
    cap ??= { ast, theme, measurer };
    return orig(ast, theme, measurer);
  };
  const graphs: any[] = [];
  setLayoutInputObserver(({ graph }: any) => graphs.push(graph));
  try {
    renderSync(readFileSync(slug, 'utf8'), opts);
  } catch {
    threw = true;
  } finally {
    (descriptionPlugin as any).layoutSync = orig;
  }
  return { cap, graphs, own: graphs.splice(0), threw };
}

function diffOf(own: any, core: any): string[] {
  const diff: any = compareStructural(dotInputToStructural(own), dotInputToStructural(core));
  const bad = Object.entries(diff)
    .filter(([k, v]) => k !== 'structurallyEqual' && (v === false || (k === 'maxSizeDeltaIn' && (v as number) > 1e-6)))
    .map(([k]) => k)
    .sort();
  return nodeKeys(own) === nodeKeys(core) ? bad : [...bad, 'NODES'];
}

function compare(slug: string): string {
  const { cap, graphs, own, threw } = renderOwn(slug);
  if (cap === undefined) return 'not-description';
  if (threw) return 'render-throw';
  const { theme, measurer } = cap;
  const ast = { ...cap.ast, nodes: applyPackageStyle(cap.ast.nodes, theme) };
  const diagram = ast.diagram ?? ast.nodes.find((n: any) => n.entity)?.entity.getDiagram();
  if (diagram === undefined) return own.length === 0 ? 'no graph, no entity' : 'THROW no diagram';
  diagram.eventuallyBuildPhantomGroups(undefined);
  const image = new CucaDiagramFileMakerSvek(diagram).getTextBlock({
    ...svekDriverSeamsOf(measurer),
    leafImageOf: descriptionLeafImageOf(ast, theme, measurer),
  } as any);
  const core = graphs.at(-1);
  if (own.length === 0 || core === undefined) {
    if (own.length === 0 && core === undefined) return 'no graph on either side';
    return own.length === 0 ? 'DIFF graph on the core side only' : 'DIFF graph on our side only';
  }
  if (image instanceof EntityImageDegenerated) return 'DIFF degenerate with a graph';
  // An embedded diagram lays out its own graphs while this one is sized and drawn.
  const mine = own.find((g) => diffOf(g, core).length === 0) ?? own[0];
  const bad = diffOf(mine, core);
  if (bad.length > 0 && verbose) {
    console.log(slug, bad, JSON.stringify(mine).slice(0, 6000));
    console.log('CORE', JSON.stringify(core).slice(0, 6000));
  }
  return bad.length > 0 ? `DIFF ${bad.join(',')}` : 'EQUAL';
}

for (const slug of slugs) {
  try {
    add(compare(slug), slug);
  } catch (e: any) {
    add(`THROW ${String(e).slice(0, 140)}`, slug);
    if (verbose) console.log(slug, e.stack);
  } finally {
    setLayoutInputObserver(undefined);
  }
}
for (const [k, v] of [...tally].sort((a, b) => b[1].length - a[1].length))
  console.log(`${v.length}\t${k}\t${v.slice(0, 6).join(' ')}`);
