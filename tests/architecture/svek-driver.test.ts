/**
 * sdc T11: the svek driver lives once, in core (#301, step 1).
 *
 * - No legacy activity, Chen EER, state or description file forks a class of this layer: each cites the class only
 * while importing its
 *   core port (`forkedClassesIn`, the re-mirror rule of `cuca-fork-pin.json`). The layer is counted here over its own
 *   classes, `src/core/dot/` included (`DotData`, `CucaDiagramSimplifierActivity`), which the general pin's
 *   `CORE_CUCA_DIRS` does not scan.
 * - State joined them (ssd T13, 2026-12-08, #334): it lays out only through the core driver, and no state file
 *   calls `layoutGraph`.
 * - Description joined them (dsd, 2026-12-12, #335), under the same rule; its ELK path (#305) runs core's ELK maker.
 * - Class still forks it: its counts are pinned (2026-12-05, sdc T11), so the step mission sees its target. The pin is
 *   exact: a step that retires forks lowers the count here in the same commit, and no count may rise.
 * - `src/core/` holds exactly one module declaring each class, and none of the driver's modules imports an engine
 *   (decisions.md D5).
 * - Only state and description supply the port-only seams, `leafImageOf` (ssd D2, retired by #303) and `minMaxOf`
 *   (ssd D4, retired by #302/#303), each from the one module that hands core its driver seams (`svek-driver-seams.ts`).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { coreSubclasses, forkedClassesIn } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIAGRAMS_DIR = 'src/diagrams';
const CORE_DIR = 'src/core';
/** The driver's homes: the modules this layer added and their siblings. */
const DRIVER_DIRS = ['src/core/svek', 'src/core/dot'];
/** The upstream classes of the svek driver layer (README "Objective"). */
const LAYER_CLASSES = [
  'GraphvizImageBuilder',
  'CucaDiagramFileMakerSvek',
  'CucaDiagramFileMaker',
  'DotStringFactory',
  'SvekNode',
  'SvekEdge',
  'SvekResult',
  'Bibliotekon',
  'DotData',
  'ClusterManager',
  'ColorSequence',
  'GroupMakerActivity',
  'CucaDiagramSimplifierActivity',
] as const;
/** The engines on the core driver: no fork of the layer left. */
const ON_CORE = ['activity-legacy', 'cheneer', 'state', 'description'];
/** The engines whose own step moved them onto the driver: none of their files calls `layoutGraph`. */
const MOVED_BY_STEP = ['state', 'description'];
/** Per engine, per class: the forks left for the class step mission (measured at T11). */
const STEP_COUNTS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  class: { SvekEdge: 9, GraphvizImageBuilder: 4, SvekResult: 4, SvekNode: 3, DotStringFactory: 1, Bibliotekon: 1 },
};

function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsFiles(path);
    return path.endsWith('.ts') && !path.endsWith('.d.ts') ? [path] : [];
  });
}

const posix = (path: string): string => relative(REPO, path).split(sep).join('/');

/** Every `[engine, file, class]` fork of the layer under `src/diagrams/`. */
export function layerForks(sources: ReadonlyMap<string, string>): [string, string, string][] {
  const layer = new Set<string>(LAYER_CLASSES);
  const subclasses = coreSubclasses(REPO);
  const out: [string, string, string][] = [];
  for (const [file, source] of sources) {
    const engine = file.slice(DIAGRAMS_DIR.length + 1).split('/')[0]!;
    for (const name of forkedClassesIn(source, layer, subclasses)) out.push([engine, file, name]);
  }
  return out;
}

/** `layerForks` counted per engine and class. */
function countsOf(forks: readonly [string, string, string][]): Record<string, Record<string, number>> {
  const counts: Record<string, Record<string, number>> = {};
  for (const [engine, , name] of forks) {
    const perEngine = (counts[engine] ??= {});
    perEngine[name] = (perEngine[name] ?? 0) + 1;
  }
  return counts;
}

/** The port-only engine seams of `SvekDriverSeams` (`svek-driver-seams.ts`). */
const ENGINE_SEAM = /\b(?:leafImageOf|minMaxOf)\s*:/;
/** The port-only seam that keeps a pass in the jar's frame (`svek-driver-seams.ts#SvekDriverSeams.svekFrame`). */
const FRAME_SEAM = /\bsvekFrame\s*:/;
/** The one module that supplies them: state's composite read-back (ssd D2/D4). */
const SEAM_SUPPLIERS = [
  'src/diagrams/description/description-svek-pass.ts',
  'src/diagrams/state/state-svek-composite.ts',
];

/** Every file outside the driver's own homes that supplies an engine seam. */
export function engineSeamSuppliers(sources: ReadonlyMap<string, string>, seam: RegExp = ENGINE_SEAM): string[] {
  return [...sources]
    .filter(([file, source]) => !DRIVER_DIRS.some((dir) => file.startsWith(`${dir}/`)) && seam.test(source))
    .map(([file]) => file);
}

function diagramSources(): Map<string, string> {
  return new Map(tsFiles(join(REPO, DIAGRAMS_DIR)).map((path) => [posix(path), readFileSync(path, 'utf8')]));
}

describe('the svek driver lives once, in core (sdc T11)', () => {
  const sources = diagramSources();
  const forks = layerForks(sources);

  it('legacy activity, Chen EER, state and description fork no class of the layer', () => {
    expect(forks.filter(([engine]) => ON_CORE.includes(engine)).map(([, file, name]) => `${file} ${name}`)).toEqual([]);
  });

  it('fails on an activity-legacy file that cites GraphvizImageBuilder.java without importing core', () => {
    const file = `${DIAGRAMS_DIR}/activity-legacy/renderer.ts`;
    const cited = new Map([[file, `${sources.get(file)!}\n/** @see GraphvizImageBuilder.java */\n`]]);
    expect(layerForks(cited)).toEqual([['activity-legacy', file, 'GraphvizImageBuilder']]);
  });

  it('class forks it exactly as pinned', () => {
    const counts = countsOf(forks);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(STEP_COUNTS).sort());
    for (const engine of Object.keys(STEP_COUNTS)) expect(counts[engine], engine).toEqual(STEP_COUNTS[engine]);
  });

  it.each(MOVED_BY_STEP)('no %s file calls layoutGraph: it lays out only through the core driver', (engine) => {
    const callers = [...sources]
      .filter(([file, source]) => file.startsWith(`${DIAGRAMS_DIR}/${engine}/`) && /\blayoutGraph\b/.test(source))
      .map(([file]) => file);
    expect(callers).toEqual([]);
  });

  it.each([
    ['state', 'state-hidden.ts'],
    ['description', 'layout-package-style.ts'],
  ])('fails on a %s file that cites SvekResult.java without importing core', (engine, name) => {
    const file = `${DIAGRAMS_DIR}/${engine}/${name}`;
    const cited = new Map([[file, `${sources.get(file)!}\n/** @see SvekResult.java */\n`]]);
    expect(layerForks(cited)).toEqual([[engine, file, 'SvekResult']]);
  });

  it('src/core declares each class of the layer in exactly one module', () => {
    const core = tsFiles(join(REPO, CORE_DIR)).map((path) => ({
      file: posix(path),
      source: readFileSync(path, 'utf8'),
    }));
    const homes = Object.fromEntries(
      LAYER_CLASSES.map((name) => {
        const declares = new RegExp(`export\\s+(?:abstract\\s+)?class\\s+${name}\\b`);
        return [name, core.filter(({ source }) => declares.test(source)).map(({ file }) => file)];
      }),
    );
    for (const name of LAYER_CLASSES) expect(homes[name], name).toHaveLength(1);
    expect(homes.DotData).toEqual(['src/core/dot/DotData.ts']);
    expect(homes.GraphvizImageBuilder).toEqual(['src/core/svek/GraphvizImageBuilder.ts']);
  });

  it('only state and description supply the leafImageOf and minMaxOf seams (ssd D2, D4; dsd D2, D4)', () => {
    const src = new Map(tsFiles(join(REPO, 'src')).map((path) => [posix(path), readFileSync(path, 'utf8')]));
    expect(engineSeamSuppliers(src)).toEqual(SEAM_SUPPLIERS);
  });

  it('only description keeps its pass in the jar frame: it alone supplies the svekFrame seam', () => {
    const src = new Map(tsFiles(join(REPO, 'src')).map((path) => [posix(path), readFileSync(path, 'utf8')]));
    expect(engineSeamSuppliers(src, FRAME_SEAM)).toEqual(['src/diagrams/description/description-svek-pass.ts']);
  });

  it('fails on a state file that supplies svekFrame', () => {
    const file = `${DIAGRAMS_DIR}/state/state-svek-composite.ts`;
    const supplied = new Map([[file, `${sources.get(file)!}\nconst seams = { svekFrame: true };\n`]]);
    expect(engineSeamSuppliers(supplied, FRAME_SEAM)).toEqual([file]);
  });

  it('fails on a legacy activity file that supplies minMaxOf', () => {
    const file = `${DIAGRAMS_DIR}/activity-legacy/renderer.ts`;
    const supplied = new Map([[file, `${sources.get(file)!}\nconst seams = { minMaxOf: undefined };\n`]]);
    expect(engineSeamSuppliers(supplied)).toEqual([file]);
  });

  it('no module of the driver imports an engine (D5)', () => {
    const offenders = DRIVER_DIRS.flatMap((dir) => tsFiles(join(REPO, dir)))
      .filter((path) => /from '[^']*\/diagrams\//.test(readFileSync(path, 'utf8')))
      .map(posix);
    expect(offenders).toEqual([]);
  });
});
