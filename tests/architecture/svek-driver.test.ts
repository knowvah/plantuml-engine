/**
 * sdc T11: the svek driver lives once, in core (#301, step 1).
 *
 * - No engine forks a class of this layer: a file under `src/diagrams/` cites the class only while importing its core
 *   port (`forkedClassesIn`, the re-mirror rule of `cuca-fork-pin.json`). The rule holds for every directory there, so a
 *   new engine is covered from its first file. The layer is counted here over its own classes, `src/core/dot/` included
 *   (`DotData`, `CucaDiagramSimplifierActivity`), which the general pin's `CORE_CUCA_DIRS` does not scan.
 * - Every cuca engine lays out only through the core driver: none of their files calls `layoutGraph`. Legacy activity and
 *   cheneer came first (sdc, #333). State joined them (ssd T13, 2026-12-08, #334).
 * - Description joined them (dsd, 2026-12-12, #335), under the same rule; its ELK path (#305) runs core's ELK maker.
 * - Class joined them last (csd, 2026-12-22, #336), its ELK path included.
 * - `src/core/` holds exactly one module declaring each class, and none of the driver's modules imports an engine
 *   (decisions.md D5).
 * - Only state, description and class supply the port-only seams, `leafImageOf` (ssd D2, retired by #303) and `minMaxOf`
 *   (ssd D4, retired by #302/#303), each from the one module that hands core its driver seams (`svek-driver-seams.ts`).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { coreSubclasses, forkedClassesIn } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIAGRAMS_DIR = 'src/diagrams';
const DIAGRAMS_PATH = join(REPO, DIAGRAMS_DIR);
const CORE_DIR = 'src/core';
/** The driver's homes: the modules this layer added and their siblings. */
const DRIVER_DIRS = ['src/core/svek', 'src/core/dot', 'src/core/sdot'];
/** The upstream classes of the svek driver layer (README "Objective"). */
const LAYER_CLASSES = [
  'GraphvizImageBuilder',
  'CucaDiagramFileMakerSvek',
  'CucaDiagramFileMaker',
  'DotStringFactory',
  'SvekNode',
  'SvekEdge',
  'SmetanaEdge',
  'SvekResult',
  'Bibliotekon',
  'DotData',
  'ClusterManager',
  'ColorSequence',
  'GroupMakerActivity',
  'CucaDiagramSimplifierActivity',
] as const;
/** The cuca engines, all on the core driver: none of their files calls `layoutGraph`. */
const ON_CORE = ['activity-legacy', 'cheneer', 'state', 'description', 'class'];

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

/** The port-only engine seams of `SvekDriverSeams` (`svek-driver-seams.ts`). */
const ENGINE_SEAM = /\b(?:leafImageOf|minMaxOf)\s*:/;
/** The port-only seam that keeps a pass in the jar's frame (`svek-driver-seams.ts#SvekDriverSeams.svekFrame`). */
const FRAME_SEAM = /\bsvekFrame\s*:/;
/** The one module per engine that supplies them (ssd D2/D4, dsd D2/D4, csd D2/D4). */
const SEAM_SUPPLIERS = [
  'src/diagrams/class/class-svek-pass.ts',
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
  return new Map(tsFiles(DIAGRAMS_PATH).map((path) => [posix(path), readFileSync(path, 'utf8')]));
}

describe('the svek driver lives once, in core (sdc T11)', () => {
  const sources = diagramSources();

  it('no engine forks a class of the layer', () => {
    expect(new Set([...sources.keys()].map((file) => file.split('/')[2]))).toEqual(new Set(readdirSync(DIAGRAMS_PATH)));
    expect(layerForks(sources).map(([, file, name]) => `${file} ${name}`)).toEqual([]);
  });

  it.each([
    ['activity-legacy', 'renderer.ts'],
    ['class', 'class-svek-read.ts'],
    ['a-new-engine', 'layout.ts'],
  ])('fails on a %s file that cites GraphvizImageBuilder.java without importing core', (engine, name) => {
    const file = `${DIAGRAMS_DIR}/${engine}/${name}`;
    const cited = new Map([[file, `${sources.get(file) ?? ''}\n/** @see GraphvizImageBuilder.java */\n`]]);
    expect(layerForks(cited)).toEqual([[engine, file, 'GraphvizImageBuilder']]);
  });

  it.each(ON_CORE)('no %s file calls layoutGraph: it lays out only through the core driver', (engine) => {
    const callers = [...sources]
      .filter(([file, source]) => file.startsWith(`${DIAGRAMS_DIR}/${engine}/`) && /\blayoutGraph\b/.test(source))
      .map(([file]) => file);
    expect(callers).toEqual([]);
  });

  it.each([
    ['state', 'state-hidden.ts'],
    ['description', 'layout-package-style.ts'],
    ['class', 'class-port-style.ts'],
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

  it('only state, description and class supply the leafImageOf and minMaxOf seams (ssd, dsd, csd D2, D4)', () => {
    const src = new Map(tsFiles(join(REPO, 'src')).map((path) => [posix(path), readFileSync(path, 'utf8')]));
    expect(engineSeamSuppliers(src)).toEqual(SEAM_SUPPLIERS);
  });

  it('only class and description keep their pass in the jar frame: they alone supply the svekFrame seam', () => {
    const src = new Map(tsFiles(join(REPO, 'src')).map((path) => [posix(path), readFileSync(path, 'utf8')]));
    expect(engineSeamSuppliers(src, FRAME_SEAM)).toEqual([
      'src/diagrams/class/class-svek-pass.ts',
      'src/diagrams/description/description-svek-pass.ts',
    ]);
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
