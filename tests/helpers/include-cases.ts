/**
 * The cases of `tests/fixtures/include-resolution/`: one folder per case, with `diagram.puml`, the files that it
 * names, and the jar's `diagram.svg`. An archive is kept as its tree, `arch.zip.d/`, because the port has no zip
 * reader: a host puts the entries in the store as `arch.zip/<entry>`.
 *
 * The cases come from `plans/include-resolution/measurements/make-probes.py`. The seven `up-*` cases are upstream's
 * own `src/test/resources/vega/nonreg/group2896`.
 *
 * Code review: the fixtures keep `arch.zip.d` trees, while each `diagram.svg` came from a generated `arch.zip`, and
 * nothing checks that they match. Revisit if an archive fixture changes or a zip reader is added.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';

import { setErrorPageObserver } from '../../src/core/error/error-renderer.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { MapIncludeStore } from '../../src/core/tim/IncludeStore.js';
import { render, renderSync } from '../../src/index.js';

export const INCLUDE_CASES = join(import.meta.dirname, '..', 'fixtures', 'include-resolution');

const DIAGRAM = 'diagram.puml';
const JAR_SVG = 'diagram.svg';
const ARCHIVE_TREE = /\.zip\.d(?=\/)/u;
/** The location line that every error page of the jar prints. */
const JAR_ERROR_LOCATION = '[From';

/**
 * How a host calls the port. `sync`: `renderSync` with a store that holds every file. `hosted`: `render()` with that
 * store and a fetcher that always fails. `async`: `render()` with no store and a fetcher that serves the files.
 */
export const INCLUDE_WAYS = ['sync', 'hosted', 'async'] as const;
export type IncludeWay = (typeof INCLUDE_WAYS)[number];

export interface IncludeCase {
  readonly source: string;
  /** Store key to content: the path from the folder of the diagram. */
  readonly files: Readonly<Record<string, string>>;
  readonly jarSvg: string;
}

export interface IncludeRender {
  readonly svg: string;
  /** Whether our error page drew. */
  readonly errorPage: boolean;
  /** What the fetcher was asked for, in order. */
  readonly asked: readonly string[];
}

export function includeCaseNames(): string[] {
  return readdirSync(INCLUDE_CASES).sort();
}

export function readIncludeCase(name: string): IncludeCase {
  const folder = join(INCLUDE_CASES, name);
  const files: Record<string, string> = {};
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name)
      .slice(folder.length + 1)
      .replaceAll('\\', '/');
    if (path === DIAGRAM || path === JAR_SVG) continue;
    files[path.replace(ARCHIVE_TREE, '.zip')] = readFileSync(join(folder, path), 'utf8');
  }
  return {
    source: readFileSync(join(folder, DIAGRAM), 'utf8'),
    files,
    jarSvg: readFileSync(join(folder, JAR_SVG), 'utf8'),
  };
}

export function jarDrewErrorPage(c: IncludeCase): boolean {
  return c.jarSvg.includes(JAR_ERROR_LOCATION);
}

const ENTITIES: Readonly<Record<string, string>> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };

function decoded(text: string): string {
  return text
    .replace(/&#(\d+);/gu, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gu, (entity, name: string) => ENTITIES[name] ?? entity);
}

function textsOf(svg: string): string[] {
  return [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/gu)]
    .map((match) => decoded(match[1]!).trim())
    .filter((t) => t !== '');
}

export function lastText(svg: string): string {
  return textsOf(svg).at(-1) ?? '';
}

/**
 * What an error page says of the fault, without the welcome text above it. The jar names the diagram by its file, and
 * we name it `string`.
 */
export function linesOfErrorPage(svg: string): string[] {
  const texts = textsOf(svg).map((text) =>
    text.replace(`${JAR_ERROR_LOCATION} ${DIAGRAM}`, `${JAR_ERROR_LOCATION} string`),
  );
  return texts.slice(texts.findIndex((text) => text.startsWith(JAR_ERROR_LOCATION)));
}

function svgOf(c: IncludeCase, way: IncludeWay, asked: string[]): Promise<string> | string {
  const measurer = new DeterministicMeasurer();
  const includeStore = new MapIncludeStore(c.files);
  if (way === 'sync') return renderSync(c.source, { measurer, includeStore });

  const fetcher = (target: string): Promise<string> => {
    asked.push(target);
    const content = way === 'async' ? c.files[posix.normalize(target)] : undefined;
    return content === undefined ? Promise.reject(new Error(`404 ${target}`)) : Promise.resolve(content);
  };
  return render(c.source, way === 'async' ? { measurer, fetcher } : { measurer, includeStore, fetcher });
}

export async function renderIncludeCase(c: IncludeCase, way: IncludeWay): Promise<IncludeRender> {
  const asked: string[] = [];
  let errorPage = false;
  setErrorPageObserver(() => {
    errorPage = true;
  });
  try {
    const svg = await svgOf(c, way, asked);
    return { svg, errorPage, asked };
  } finally {
    setErrorPageObserver(undefined);
  }
}
