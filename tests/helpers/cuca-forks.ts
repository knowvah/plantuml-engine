/**
 * Engine-local copies of the shared cuca layer (re-mirror ruling 2026-11-26,
 * umbrellas #299-#305).
 *
 * A file under `src/diagrams/` is a *fork* of upstream class `C` when its
 * `@see` names `C.java` (or `C#member`), `src/core/` already ports `C` under
 * one of {@link CORE_CUCA_DIRS}, and the file does not import that core module.
 * Citing the class while importing the core port is a legitimate consumer, and
 * so is importing a core subclass of it (`StateDiagram` extends core
 * `AbstractEntityDiagram`, which extends core `CucaDiagram`; cmde T1).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

/** The shared cuca layer's homes in `src/core/`, the command layer (#300) included. */
export const CORE_CUCA_DIRS = [
  'src/core/svek',
  'src/core/cucadiagram',
  'src/core/abel',
  'src/core/plasma',
  'src/core/elk',
  'src/core/sdot',
  'src/core/command',
  'src/core/classdiagram',
  'src/core/objectdiagram',
  'src/core/statediagram',
];
const DIAGRAMS_DIR = 'src/diagrams';
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const SEE_LINE = /@see\b[^\n]*/g;
const CITED_CLASS = /\b([A-Z][A-Za-z0-9_]*)(?:\.java\b|#)/g;
const CORE_DIR = 'src/core';
const EXTENDS = /export\s+(?:abstract\s+)?class\s+([A-Z][A-Za-z0-9_]*)\s+extends\s+([A-Z][A-Za-z0-9_]*)/g;

export interface CucaFork {
  /** Repo-relative, `/`-separated. */
  readonly file: string;
  /** The upstream class name the file cites. */
  readonly upstream: string;
}

/**
 * Upstream classes `source` cites in `@see` lines, ports in `coreClasses`, and does not import, directly or
 * through a core subclass (`subclasses`: class name to every core class that extends it, transitively).
 */
export function forkedClassesIn(
  source: string,
  coreClasses: ReadonlySet<string>,
  subclasses: ReadonlyMap<string, readonly string[]> = new Map(),
): string[] {
  const cited = new Set<string>();
  for (const line of source.match(SEE_LINE) ?? []) {
    for (const [, name] of line.matchAll(CITED_CLASS)) {
      if (name !== undefined && coreClasses.has(name)) cited.add(name);
    }
  }
  const imports = (name: string): boolean => new RegExp(`from '[^']*/${name}\\.js'`).test(source);
  return [...cited].filter((name) => !imports(name) && !(subclasses.get(name) ?? []).some(imports)).sort();
}

/** Every core class mapped to the core classes that extend it, transitively. */
export function coreSubclasses(repo: string): Map<string, string[]> {
  const parentOf = new Map<string, string>();
  for (const path of tsFiles(join(repo, CORE_DIR)))
    for (const [, child, parent] of readFileSync(path, 'utf8').matchAll(EXTENDS))
      if (child !== undefined && parent !== undefined) parentOf.set(child, parent);
  const out = new Map<string, string[]>();
  for (const child of parentOf.keys())
    for (let parent = parentOf.get(child); parent !== undefined; parent = parentOf.get(parent))
      out.set(parent, [...(out.get(parent) ?? []), child]);
  return out;
}

function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsFiles(path);
    return path.endsWith('.ts') && !path.endsWith('.d.ts') ? [path] : [];
  });
}

const posix = (repo: string, path: string): string => relative(repo, path).split(sep).join('/');

/** PascalCase module names under {@link CORE_CUCA_DIRS}. */
export function coreCucaClasses(repo: string): Set<string> {
  return new Set(
    CORE_CUCA_DIRS.flatMap((dir) => tsFiles(join(repo, dir)))
      .map((path) => basename(path, '.ts'))
      .filter((name) => PASCAL_CASE.test(name)),
  );
}

/** Every fork under `src/diagrams/`, sorted by file then class. */
export function findCucaForks(repo: string): CucaFork[] {
  const core = coreCucaClasses(repo);
  const subclasses = coreSubclasses(repo);
  return tsFiles(join(repo, DIAGRAMS_DIR))
    .map((path) => ({ file: posix(repo, path), names: forkedClassesIn(readFileSync(path, 'utf8'), core, subclasses) }))
    .flatMap(({ file, names }) => names.map((upstream) => ({ file, upstream })))
    .sort((a, b) => a.file.localeCompare(b.file) || a.upstream.localeCompare(b.upstream));
}

export const forkKey = (fork: CucaFork): string => `${fork.file} ${fork.upstream}`;
