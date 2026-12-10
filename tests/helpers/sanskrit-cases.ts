/**
 * The `.cases` format of `tests/fixtures/python/scripts/cases/README.md`: a
 * list of cases, each a header line `### <outcome>` and the source lines up to
 * the next header. A port of `PyCasesTest.parse` (JDK 21, pin b066ee08c),
 * which the Java and any other implementation share.
 *
 * @see src/test/java/sanskrit/PyCasesTest.java:50-105 at b066ee08c
 */
import { readFileSync, readdirSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The fixture directory of the Python interpreter port. */
export const PYTHON_FIXTURES = fileURLToPath(new URL('../fixtures/python/', import.meta.url));

/**
 * Upstream's Python scripts keep their names on disk with `.txt` appended (`lists.py` is `lists.py.txt`):
 * many are deliberately wrong Python (error-path conformance tests), and a `.py` here is analysed by GitHub's
 * CodeQL Python extractor, whose Code Quality suite raised 620 results on them (#214, maintainer ruling
 * 2026-12-11). Tests strip the suffix, so names, manifests and tracebacks keep the upstream `.py` name.
 */
export const PY_FIXTURE_SUFFIX = '.txt';

/** True for a Python fixture script on disk (`NAME.py.txt`). */
export const isPyFixtureFile = (file: string): boolean => file.endsWith(`.py${PY_FIXTURE_SUFFIX}`);

/** The on-disk path of the fixture script whose upstream path is `pyPath` (`NAME.py`). */
export const pyFixtureFile = (pyPath: string): string => `${pyPath}${PY_FIXTURE_SUFFIX}`;

/** The upstream `NAME.py` path of an on-disk fixture script `NAME.py.txt`. */
export const pyFixtureName = (file: string): string => file.slice(0, -PY_FIXTURE_SUFFIX.length);

/** Where the `.cases` files are. */
export const CASES_DIR = `${PYTHON_FIXTURES}scripts/cases/`;

const MARK = '### ';

export interface CasesCase {
  /** Line of the header in the file, 1-based. */
  readonly headerLine: number;
  /** The header text after "### ", for instance "line 3" or "ok noeol". */
  readonly header: string;
  readonly source: string;
}

/**
 * Splits the text of a `.cases` file. The source of a case is its lines
 * joined by LF and followed by a LF, unless the header ends with "noeol".
 */
export function parseCases(text: string): CasesCase[] {
  const cases: CasesCase[] = [];
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  let n = lines.length;
  if (n > 0 && lines[n - 1] === '') n--; // the final LF of the file ends the last line
  let i = 0;
  while (i < n) {
    if (!lines[i]!.startsWith(MARK)) throw new Error(`line ${i + 1}: a case must start with '${MARK}'`);
    const header = lines[i]!.slice(MARK.length).trim();
    const start = i + 1;
    let end = start;
    while (end < n && !lines[end]!.startsWith(MARK)) end++;
    let source = lines.slice(start, end).join('\n');
    if (!header.endsWith('noeol') && end > start) source += '\n';
    cases.push({ headerLine: i + 1, header, source });
    i = end;
  }
  return cases;
}

/**
 * Every `.cases` file under the fixtures, subdirectories included, with its cases, sorted by path (`/`-separated,
 * relative to {@link CASES_DIR}); fails when there is none, as `PyCasesTest.java:99-102` walks and asserts.
 */
export function readAllCases(): { readonly file: string; readonly cases: CasesCase[] }[] {
  const files = readdirSync(CASES_DIR, { recursive: true, encoding: 'utf8' })
    .map((f) => f.split(sep).join('/'))
    .filter((f) => f.endsWith('.cases'))
    .sort();
  if (files.length === 0) throw new Error(`no .cases file in ${CASES_DIR}`);
  return files.map((file) => ({ file, cases: parseCases(readFileSync(`${CASES_DIR}${file}`, 'utf8')) }));
}
