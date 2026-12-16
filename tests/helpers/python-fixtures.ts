/**
 * Upstream's Python tests, copied at the oracle pin by
 * `plans/python-preprocessor-port/measurements/import-fixtures.mjs` (ppp T1, D10).
 *
 * - `scripts/`: `src/test/resources/python/**`, each `.py` stored as `.py.txt` (`PY_FIXTURE_SUFFIX`). A `.py`
 *   with a `.out` must print exactly it
 *   (`PyScriptsTest.java:47-70`).
 * - `vega/`: `src/test/resources/vega/python/**`. Each `.puml` carries a `---` front matter that
 *   `VegaInputFile.parse` strips (`VegaInputFile.java:100-125`); `.preproc` is the jar's PREPROC
 *   output (`SourceStringReader.java:178-184`). The SVG oracle is `vega-oracle/`, rendered by
 *   `render-vega-oracles.mjs` (upstream's `.svg` is `SvgCleaner` output, `VegaCheckerSvg.java:17`).
 *
 * Text is read as UTF-8 with CRLF normalised to LF (`PyScriptsTest.read`, `VegaChecker.java:31-33`).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { YamlParser } from '../../src/diagrams/yaml/yaml-parser.js';
import type { IncludeStore } from '../../src/core/tim/IncludeStore.js';
import { fixtureIncludeStore } from './fixture-include-store.js';
import { isPyFixtureFile, PYTHON_FIXTURES, pyFixtureName } from './sanskrit-cases.js';

const ROOT = PYTHON_FIXTURES;
export const SCRIPTS_DIR = join(ROOT, 'scripts');
export const VEGA_DIR = join(ROOT, 'vega');
export const VEGA_ORACLE_DIR = join(ROOT, 'vega-oracle');

/** The `---` line that opens and closes a vega front matter (`VegaInputFile.java:73`). */
const YAML_DELIMITER = '---';

export interface PythonScript {
  /** Path relative to `scripts/`, `/`-separated, as `PyScriptsTest` names its dynamic tests. */
  readonly name: string;
  readonly source: string;
  /** CPython's output, when the script has a `.out`. */
  readonly expected?: string;
}

export interface VegaFixture {
  /** Path relative to `vega/` without `.puml`. */
  readonly name: string;
  /** The PlantUML source, front matter stripped, lines joined with `\n` (`getPumlSourceAsString`). */
  readonly source: string;
  /** The front matter's `output:` formats; `['svg']` when absent (`VegaInputFile.java:131-134,253-262`). */
  readonly outputs: readonly string[];
  readonly preproc?: string;
  readonly oracleSvg?: string;
  /** Front matter `expected-status` (`VegaInputFile.java:getExpectedStatus`): 400 = the jar draws an error page. */
  readonly expectedStatus?: number;
  /** `expected-error-line`: `ErrorUml#getPosition` of the first error, 0-based (`VegaInputFile.java:597-628`). */
  readonly expectedErrorLine?: number;
  /** `expected-error-message`: `ErrorUml#getError` of the first error. */
  readonly expectedErrorMessage?: string;
  /** `!include` targets and `puml.read` files beside the fixture, keyed by their relative path. */
  readonly includeStore: IncludeStore;
}

const read = (path: string): string => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

function walk(dir: string): string[] {
  return readdirSync(dir)
    .flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))
    .sort();
}

const relName = (dir: string, path: string): string => relative(dir, path).split('\\').join('/');

/** Every script under `scripts/` (`NAME.py.txt` on disk, named `NAME.py`), sorted by path. */
export function listScripts(): PythonScript[] {
  return walk(SCRIPTS_DIR)
    .filter(isPyFixtureFile)
    .map((file) => {
      const p = pyFixtureName(file);
      const out = p.replace(/\.py$/, '.out');
      const script = { name: relName(SCRIPTS_DIR, p), source: read(file) };
      return existsSync(out) ? { ...script, expected: read(out) } : script;
    });
}

/** `VegaInputFile.parse`: the front matter lines and the PlantUML lines. */
export function splitFrontMatter(text: string): { yaml: string[]; puml: string[] } {
  const yaml: string[] = [];
  const puml: string[] = [];
  let inside = false;
  let done = false;
  for (const line of text.split('\n')) {
    if (!done && line.trim() === YAML_DELIMITER) {
      done = inside;
      inside = !inside;
      continue;
    }
    (inside ? yaml : puml).push(line);
  }
  return { yaml, puml };
}

function outputsOf(yaml: readonly string[]): string[] {
  const line = yaml.find((l) => /^output\s*:/.test(l));
  if (line === undefined) return ['svg'];
  return line
    .replace(/^output\s*:/, '')
    .split(',')
    .map((s) => s.trim());
}

/**
 * A front matter scalar as `VegaInputFile#getYamlString` reads it, through the port of upstream's own
 * `YamlParser`; `undefined` when the key is absent or not a scalar (`VegaInputFile.java:170-178`).
 */
function yamlString(yaml: readonly string[], key: string): string | undefined {
  if (yaml.length === 0) return undefined;
  const root = new YamlParser().parse(yaml);
  if (root.type !== 'MAP') return undefined;
  if (![...root.keys()].includes(key)) return undefined;
  const value = root.getMapValue(key);
  return value.type === 'SCALAR' ? value.getValue() : undefined;
}

/** A number of the front matter, or undefined; a value that is not a number is a broken fixture. */
function optionalNumber(v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error(`front matter: '${v}' is not a number`);
  return n;
}

/** Sibling files a fixture may `!include` or `puml.read`, then the stdlib/theme fixture store. */
function siblingStore(dir: string): IncludeStore {
  const local = (path: string): string | undefined => {
    const file = join(dir, path);
    return /\.(inc|txt|json)$/.test(path) && existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  };
  const shared = fixtureIncludeStore();
  return {
    get: (path) => local(path) ?? shared.get(path),
    has: (path) => local(path) !== undefined || shared.has(path),
    // Code review: this IncludeStore wrapper forwards getPumlResource but not
    // getJsonResource, so a stdlib %load_json here silently answers the default.
    // Revisit if a fixture in this harness uses %load_json('<bundle/file.json>').
    getPumlResource: (fullname) => shared.getPumlResource?.(fullname),
    getPackagedTheme: (name) => shared.getPackagedTheme?.(name),
    packagedThemeNames: () => shared.packagedThemeNames?.() ?? [],
  };
}

export function errorExpectations(yaml: readonly string[]): Partial<VegaFixture> {
  const status = optionalNumber(yamlString(yaml, 'expected-status'));
  const line = optionalNumber(yamlString(yaml, 'expected-error-line'));
  const message = yamlString(yaml, 'expected-error-message');
  return {
    ...(status === undefined ? {} : { expectedStatus: status }),
    ...(line === undefined ? {} : { expectedErrorLine: line }),
    ...(message === undefined ? {} : { expectedErrorMessage: message }),
  };
}

/** Every `.puml` under `vega/`, sorted by path, with its `.preproc` and jar SVG when they exist. */
export function listVega(): VegaFixture[] {
  return walk(VEGA_DIR)
    .filter((p) => p.endsWith('.puml'))
    .map((p) => {
      const name = relName(VEGA_DIR, p).replace(/\.puml$/, '');
      const { yaml, puml } = splitFrontMatter(read(p));
      const preprocPath = p.replace(/\.puml$/, '.preproc');
      const svgPath = join(VEGA_ORACLE_DIR, `${name}.svg`);
      return {
        name,
        source: puml.join('\n'),
        outputs: outputsOf(yaml),
        ...(existsSync(preprocPath) ? { preproc: read(preprocPath) } : {}),
        ...errorExpectations(yaml),
        ...(existsSync(svgPath) ? { oracleSvg: readFileSync(svgPath, 'utf8') } : {}),
        includeStore: siblingStore(dirname(p)),
      };
    });
}

/** The fixture's file name, for `PreprocessOptions.filename` (`%filename()`). */
export const vegaFileName = (f: VegaFixture): string => `${basename(f.name)}.puml`;
