/**
 * csd: feed the core svek driver with each parsed class diagram and compare its DOT with the graph class's own layout
 * builds (`compareStructural`, then node by node), then the
 * two solved layouts, which is where a different node or edge order, port or `together` shows. Core's leaves are sized by
 * class's adapter (`class-leaf-image.ts`, T11). Every `newpage` page is compared. Only runs before the move.
 *
 * The page is parsed twice: class's own layout mutates the diagram, and so does the driver.
 * What the driver throws on (roles, `Kal`, kermor notes) is one tally row each. `--no-roles` hides the roles from the
 * driver, to see what lies behind that throw.
 *
 * Where class's own graph differs from core's, the jar's `svek-1.dot` decides, when there is one: beside the input, or
 * at `<dir>/<input name>/svek-1.dot` with `--jar <dir>`. `JAR` is a row whose core DOT is the jar's.
 *
 * Usage: npx tsx plans/class-svek-driver/measurements/spike-core-dot.mts [-v] [--no-roles] [--shard i/n] --list <file>
 *        npx tsx plans/class-svek-driver/measurements/spike-core-dot.mts [-v] <puml>...
 * Output: `<count>\t<verdict>\t<inputs>`; with `--shard`, one `ROW\t<verdict>\t<input>` row per input, to be merged.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
const R = resolve(import.meta.dirname, '../../..');
const { renderSync } = await import(`${R}/src/index.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { layoutGraph, setLayoutInputObserver } = await import(`${R}/src/core/graph-layout.ts`);
const { collapseEmptyNamespacesFinal } = await import(`${R}/src/diagrams/class/class-namespace.ts`);
const { preMeasureClassifiers } = await import(`${R}/src/diagrams/class/layout.ts`);
const { annotateStyles } = await import(`${R}/src/diagrams/class/class-style-annotate.ts`);
const { ClassLeafImages } = await import(`${R}/src/diagrams/class/class-leaf-image.ts`);
const { classPlugin } = await import(`${R}/src/diagrams/class/index.ts`);
const { CucaDiagramFileMakerSvek } = await import(`${R}/src/core/svek/CucaDiagramFileMakerSvek.ts`);
const { svekDriverSeamsOf } = await import(`${R}/src/core/svek/svek-driver-seams.ts`);
const { Link } = await import(`${R}/src/core/abel/Link.ts`);
const { compareStructural, dotInputToStructural, parseSvekDot, SIZE_CONFORMANCE_TOLERANCE_IN } = await import(`${R}/tests/oracle/svek-dot.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);
const { combineAssetStores } = await import(`${R}/src/core/asset-store.ts`);
const { buildSpriteAssetsStore } = await import(`${R}/tests/helpers/sprite-assets-store.ts`);
const { buildEmojiAssetsStore } = await import(`${R}/tests/helpers/emoji-assets-store.ts`);

const argv = process.argv.slice(2);
const flag = (name: string): boolean => argv.includes(name);
const valueOf = (name: string): string | undefined => (flag(name) ? argv[argv.indexOf(name) + 1] : undefined);
const verbose = flag('-v');
const shard = valueOf('--shard')?.split('/').map(Number);
const list = valueOf('--list');
const jarDir = valueOf('--jar');
const all = list === undefined ? argv.filter((a) => a.endsWith('.puml')) : readFileSync(list, 'utf8').trim().split('\n');
const slugs = shard === undefined ? all : all.filter((_, i) => i % shard[1]! === shard[0]);
if (flag('--no-roles')) for (const m of ['getRole1', 'getRole2']) Link.prototype[m] = () => undefined;

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
class Stop extends Error {}

/** Renders `slug` with class's `layoutSync` replaced by `own` for its first call. */
function withFirstLayout(slug: string, own: (args: any[], orig: any) => any): void {
  const plugin = classPlugin as any;
  const orig = plugin.layoutSync;
  let first = true;
  plugin.layoutSync = (...args: any[]) => {
    if (!first) return orig.apply(plugin, args);
    first = false;
    return own(args, (...a: any[]) => orig.apply(plugin, a));
  };
  const opts = withJarCompatibleStyleInput({
    measurer: new DeterministicMeasurer(),
    includeStore: fixtureIncludeStore(),
    assetStore,
    filename: 'in.puml',
  });
  try {
    renderSync(readFileSync(slug, 'utf8'), opts);
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
  } finally {
    plugin.layoutSync = orig;
  }
}

/** Every graph laid out while `run` runs. */
function graphsOf(run: () => void): any[] {
  const graphs: any[] = [];
  setLayoutInputObserver(({ graph }: any) => graphs.push(structuredClone(graph)));
  try {
    run();
  } finally {
    setLayoutInputObserver(undefined);
  }
  return graphs;
}

/** Runs the core driver on one parsed page, its leaves sized by class's adapter (T11), and answers the graph it laid
 *  out: `undefined` for a degenerate page. Bodies and notes are measured first, as an embedded diagram lays out too. */
function driveCore(page: any, theme: any, measurer: any): any {
  const ast = collapseEmptyNamespacesFinal(page);
  const { diagram } = ast;
  const leaves = new ClassLeafImages({ ast, theme, measurer, measured: preMeasureClassifiers(ast, theme, measurer) });
  for (const note of ast.notes) leaves.noteMeasure(note);
  const graphs = graphsOf(() => {
    diagram.eventuallyBuildPhantomGroups(undefined);
    new CucaDiagramFileMakerSvek(diagram).getTextBlock({
      ...svekDriverSeamsOf(measurer),
      leafImageOf: leaves.imageOf,
      minMaxOf: () => undefined,
    } as any);
  });
  return graphs.at(-1);
}

/** The pages of a parse and each one's theme, as `layoutClass` walks them. */
function pagesOf([ast, skinTheme, measurer, services]: any[]): { page: any; theme: any; measurer: any }[] {
  const themed = (t: any): any => (ast.sprites === undefined ? t : { ...t, sprites: ast.sprites });
  const themes = [skinTheme, ...(services?.laterPageThemes ?? [])];
  return (ast.pages ?? [ast]).map((page: any, i: number) => ({ page, theme: themed(themes[i] ?? skinTheme), measurer }));
}

/** Core's DOT of every page. `renderSync` draws a throw as an error page, so the driver's own is kept and rethrown. */
function coreOf(slug: string): any[] {
  let failure: unknown;
  let graphs: any[] = [];
  withFirstLayout(slug, (args) => {
    try {
      annotateStyles(args[0], args[1], args[3]);
      graphs = pagesOf(args).map(({ page, theme, measurer }) => driveCore(page, theme, measurer));
    } catch (e) {
      failure = e;
    }
    throw new Stop();
  });
  if (failure !== undefined) throw failure;
  return graphs;
}

const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
const nodeKey = (n: any): string =>
  JSON.stringify([
    round(n.width),
    round(n.height),
    n.shape ?? 'rect',
    n.shieldMargins === undefined
      ? null
      : [n.shieldMargins.x1, n.shieldMargins.x2, n.shieldMargins.y1, n.shieldMargins.y2].map(round),
    (n.portRows ?? null)?.map((r: any) => [r.id, round(r.position), round(r.height)]) ?? null,
  ]);
const nodeKeys = (g: any): string =>
  g.nodes
    .filter((n: any) => n.shape !== 'point')
    .map(nodeKey)
    .sort()
    .join('\n');
function diffOf(own: any, core: any): string[] {
  const diff: any = compareStructural(dotInputToStructural(own), dotInputToStructural(core));
  const bad = Object.entries(diff)
    .filter(([k, v]) => k !== 'structurallyEqual' && (v === false || (k === 'maxSizeDeltaIn' && (v as number) > 1e-6)))
    .map(([k]) => k)
    .sort();
  return nodeKeys(own) === nodeKeys(core) ? bad : [...bad, 'NODES'];
}

/** The solved nodes and edge points of `graph`, ids left out, rounded past float noise. */
function solvedOf(graph: any): { nodes: string; edges: string } {
  const r = layoutGraph(structuredClone(graph));
  const px = (v: number): number => Math.round(v * 1e3) / 1e3;
  const anchors = new Set(graph.nodes.filter((n: any) => n.shape === 'point').map((n: any) => n.id));
  return {
    nodes: r.nodes
      .filter((n: any) => !anchors.has(n.id))
      .map((n: any) => [n.x, n.y, n.width, n.height].map(px).join())
      .sort()
      .join('\n'),
    edges: r.edges
      .map((e: any) => e.points.map((q: any) => `${px(q.x)},${px(q.y)}`).join(' '))
      .sort()
      .join('\n'),
  };
}
/** What of the jar's DOT `core` does not answer, or `undefined` without a jar DOT for `slug`. */
function jarDiffOf(slug: string, core: any): string[] | undefined {
  const dots = [join(dirname(slug), 'svek-1.dot')];
  if (jarDir !== undefined) dots.unshift(join(jarDir, basename(slug, '.puml'), 'svek-1.dot'));
  const dot = dots.find((f) => existsSync(f));
  if (dot === undefined) return undefined;
  const diff: any = compareStructural(parseSvekDot(readFileSync(dot, 'utf8')), dotInputToStructural(core));
  return Object.entries(diff)
    .filter(([k, v]) =>
      k === 'maxSizeDeltaIn' ? (v as number) > SIZE_CONFORMANCE_TOLERANCE_IN : k !== 'structurallyEqual' && v === false,
    )
    .map(([k]) => k);
}

/** What still differs once two equal DOTs are laid out: order, ports and `together` show only here. */
function layoutDiffOf(own: any, core: any): string {
  const a = solvedOf(own);
  const b = solvedOf(core);
  if (a.nodes !== b.nodes) return 'DIFF solved nodes';
  return a.edges === b.edges ? 'EQUAL' : 'DIFF solved edges';
}

/** `verdict`, settled by the jar's DOT when there is one. */
function againstJar(slug: string, core: any, verdict: string): string {
  const jar = jarDiffOf(slug, core);
  if (jar === undefined) return verdict;
  return jar.length === 0 ? `JAR (own: ${verdict})` : `${verdict} | jar: ${jar.join(',')}`;
}

/** The last of `graphs` that lays out a record of `page`; the others are embedded diagrams'. */
function ownGraphOf(graphs: any[], page: any): any {
  const ids = new Set([...page.classifiers, ...page.namespaces, ...page.notes].map((r: any) => r.id));
  return graphs.filter((g) => g.nodes.length === 0 || g.nodes.some((n: any) => ids.has(n.id))).at(-1);
}

/** One page: class's own graph against core's. */
function comparePage(slug: string, own: any, core: any): string {
  if (own === undefined || core === undefined)
    return own === core ? 'no graph (degenerate)' : `DIFF graph on ${own === undefined ? 'core' : 'our'} side only`;
  const bad = diffOf(own, core);
  const verdict = bad.length === 0 ? layoutDiffOf(own, core) : `DIFF ${bad.join(',')}`;
  if (verdict === 'EQUAL') return verdict;
  if (verbose) console.log(slug, verdict, `\nOWN  ${JSON.stringify(own)}\nCORE ${JSON.stringify(core)}`);
  return againstJar(slug, core, verdict);
}

function compare(slug: string): string {
  let pages: any[] = [];
  let elk = false;
  const graphs = graphsOf(() =>
    withFirstLayout(slug, (args, orig) => {
      pages = pagesOf(args).map(({ page }) => page);
      elk = args[0].layoutEngine === 'elk';
      return orig(...args);
    }),
  );
  if (pages.length === 0) return 'not laid out as class';
  if (elk) return 'elk';
  const cores = coreOf(slug);
  return [...new Set(pages.map((page, i) => comparePage(slug, ownGraphOf(graphs, page), cores[i])))].sort().join(' + ');
}

const tally = new Map<string, string[]>();
for (const slug of slugs) {
  let verdict: string;
  try {
    verdict = compare(slug);
  } catch (e: any) {
    if (verbose) console.log(slug, e.stack);
    verdict = `THROW ${String(e.message ?? e).split('\n')[0]!.slice(0, 120)}`;
  }
  if (shard === undefined) tally.set(verdict, [...(tally.get(verdict) ?? []), slug]);
  else console.log(`ROW\t${verdict}\t${slug}`);
}
for (const [k, v] of [...tally].sort((a, b) => b[1].length - a[1].length))
  console.log(`${v.length}\t${k}\t${v.slice(0, 6).join(' ')}`);
