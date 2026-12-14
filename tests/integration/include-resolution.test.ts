/**
 * Where an include is looked up, and what an include is, against the jar (#237, #247, #241, #352).
 *
 * Each row of `ROWS` is one case of `tests/fixtures/include-resolution/`, rendered in the three ways a host can call
 * the port (`INCLUDE_WAYS`). A row short of agreement is held at its exact count with the issue or the reason that
 * explains it; one that reaches agreement fails here until its cell is moved.
 */
import { posix } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  INCLUDE_WAYS,
  includeCaseNames,
  jarDrewErrorPage,
  lastText,
  linesOfErrorPage,
  readIncludeCase,
  renderIncludeCase,
} from '../helpers/include-cases.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';

/** The jar draws, and so do we, at 0 diffs. */
const ZERO = 'ZERO';
/** The jar errors, and our error page says the same: the locations, the lines above the fault, and the message. */
const ERROR = 'ERROR';

/** The jar errors with `cannot include`. Our error page draws too, with a message of the include seam. */
interface OwnError {
  /** How the message begins. */
  readonly says: string;
}

interface Open {
  readonly diffs: number;
  readonly why: string;
  /** How the last text of ours begins: without it another fault with as many diffs would go unseen. */
  readonly shows: string;
}
type Cell = typeof ZERO | typeof ERROR | OwnError | Open;

const open = (diffs: number, why: string, shows: string): Open => ({ diffs, why, shows });

/** No place holds `what`: the store misses it under each of `keys`. */
const notFound = (what: string, keys: string, directive = '!include'): OwnError => ({
  says: `Cannot resolve ${directive} '${what}': it is not in the IncludeStore.\nLooked up as: ${keys}.\n`,
});
/** The prefetch walk reports what the fetcher says of `key`. */
const notFetched = (key: string): OwnError => ({ says: `404 ${key}` });

/** D3: the store cannot tell that an imported path is missing, or is a folder (DIVERGENCES.md). */
const NO_IMPORT_CHECK = 'the store cannot tell whether an imported path exists';
/** D7: the host supplies the file in its own store. */
const WALK_COMPUTED = 'the prefetch walk reads the text, so it cannot compute a name';
const WALK_PYTHON = 'the prefetch walk does not see puml.read';

/** The walk asked for the name as written, so the interpreter misses the one that it computes. */
const computed = (key: string): Open => open(5, WALK_COMPUTED, notFound(key, key).says);
const each = (cell: Cell): readonly [Cell, Cell, Cell] => [cell, cell, cell];

/** One cell for each of `INCLUDE_WAYS`, in its order. */
const ROWS: Readonly<Record<string, readonly [sync: Cell, hosted: Cell, async: Cell]>> = {
  'bare-var': [ZERO, ZERO, ZERO],
  'block-merge': [ZERO, ZERO, ZERO],
  'block-uncomment': [ZERO, ZERO, ZERO],
  bracket: [ERROR, ERROR, ERROR],
  colons: [ZERO, ZERO, ZERO],
  'computed-nested': [ZERO, ZERO, open(5, WALK_COMPUTED, notFound('b.iuml', 'lib/b.iuml').says)],
  'computed-root': [ZERO, ZERO, computed('a.iuml')],
  'define-in-include': [ZERO, ZERO, computed('lib/a.iuml')],
  'define-once': [ZERO, ZERO, ZERO],
  'define-path': [ZERO, ZERO, computed('lib/a.iuml')],
  'definelong-param': each({ says: 'Syntax Error? (Assumed diagram type: sequence)' }),
  'dollar-file': [ZERO, ZERO, ZERO],
  embed: [ZERO, ZERO, ZERO],
  'err-in-block': [ERROR, ERROR, ERROR],
  'err-in-frag': [ERROR, ERROR, ERROR],
  'frag-merge': each(open(5, '#361', 'Syntax Error?')),
  'ident-dot': [ZERO, ZERO, ZERO],
  'ident-nested': [ZERO, ZERO, ZERO],
  'ident-once': [ERROR, ERROR, ERROR],
  'import-computed': [ZERO, ZERO, open(5, WALK_COMPUTED, notFound('x.iuml', 'x.iuml, arch.zip/x.iuml').says)],
  'import-folder': each(open(5, NO_IMPORT_CHECK, 'A')),
  'import-late': each(notFound('x.iuml', 'x.iuml')),
  'import-missing': each(open(5, NO_IMPORT_CHECK, 'B')),
  'import-stdlib': [ERROR, ERROR, ERROR],
  'import-url': [ERROR, ERROR, ERROR],
  missing: [notFound('lib/nope.iuml', 'lib/nope.iuml'), notFetched('lib/nope.iuml'), notFetched('lib/nope.iuml')],
  'nest-root-only': [notFound('x.iuml', 'lib/x.iuml'), notFound('x.iuml', 'lib/x.iuml'), notFetched('lib/x.iuml')],
  'nest-shadow': [ZERO, ZERO, ZERO],
  'nest-up-root': [ZERO, ZERO, ZERO],
  nest1: [ZERO, ZERO, ZERO],
  nest2: [ZERO, ZERO, ZERO],
  'percent-file': [ZERO, ZERO, ZERO],
  'proc-called-below': [ZERO, ZERO, ZERO],
  'proc-caller': [ZERO, ZERO, ZERO],
  'proc-inside': [ZERO, ZERO, ZERO],
  'proc-param': [ZERO, ZERO, computed('a.iuml')],
  'proc-root-only': [ZERO, ZERO, ZERO],
  'python-read': [ZERO, ZERO, open(5, WALK_PYTHON, "Python error: RuntimeError: cannot read 't.txt'")],
  restore: [ZERO, ZERO, ZERO],
  'sel-empty': [ERROR, ERROR, ERROR],
  'sel-fragment': [ZERO, ZERO, ZERO],
  'sel-huge': [ERROR, ERROR, ERROR],
  'sel-ids': [ZERO, ZERO, ZERO],
  'sel-in-sub': [ZERO, ZERO, ZERO],
  'sel-index-and-id': [ZERO, ZERO, ZERO],
  'sel-many': [ZERO, ZERO, ZERO],
  'sel-missing': [ERROR, ERROR, ERROR],
  'sel-missing-id': [ERROR, ERROR, ERROR],
  'sel-none-then-0': [ZERO, ZERO, ZERO],
  'sel-once-other': [ZERO, ZERO, ZERO],
  'sel-once-same': [ERROR, ERROR, ERROR],
  'sel-regex': each(open(5, '#360', 'cannot include lib.iuml!fir.t')),
  'sel-regex-bad': [ERROR, ERROR, ERROR],
  'sel-same-twice': [ZERO, ZERO, ZERO],
  'sel-self': [ZERO, ZERO, ZERO],
  'sel-two': [ZERO, ZERO, ZERO],
  'self-plain': [ZERO, ZERO, open(5, '#362', 'Circular !include detected: self.iuml → self.iuml')],
  'skin-before-block': each(open(4, '#364', 'one')),
  'sub-comment': [ZERO, ZERO, ZERO],
  'sub-folder': [ZERO, ZERO, ZERO],
  'sub-ident': [ZERO, ZERO, ZERO],
  'sub-many': [ZERO, ZERO, ZERO],
  'sub-missing-file': [
    notFound('nope.iuml', 'nope.iuml', '!includesub'),
    notFetched('nope.iuml'),
    notFetched('nope.iuml'),
  ],
  'sub-nested': [ZERO, ZERO, ZERO],
  'sub-replay-folder': [ZERO, ZERO, ZERO],
  'sub-self': [ZERO, ZERO, ZERO],
  'theme-body': each(open(2, '#364', 'A')),
  'theme-from-nested': [ZERO, ZERO, ZERO],
  'theme-local-nested': [ZERO, ZERO, ZERO],
  'theme-nested-from-up': [ZERO, ZERO, ZERO],
  'up-import-zip-include': [ZERO, ZERO, ZERO],
  'up-include-before-import': each(notFound('lib/c.iuml', 'lib/c.iuml')),
  'up-included-file-has-startuml': [ZERO, ZERO, ZERO],
  'up-includesub-from-zip': [ZERO, ZERO, ZERO],
  'up-missing-entry': [
    notFound('lib/missing.iuml', 'lib/missing.iuml, archive.zip/lib/missing.iuml'),
    notFetched('lib/missing.iuml'),
    notFetched('lib/missing.iuml'),
  ],
  'up-nested-relative-include': [ZERO, ZERO, ZERO],
  'up-root-relative-from-nested': [ZERO, ZERO, ZERO],
  'yaml-block': [ZERO, ZERO, ZERO],
  'yaml-frag': [ZERO, ZERO, ZERO],
  'zip-abs': [ZERO, ZERO, ZERO],
  'zip-dotdot': [ZERO, ZERO, ZERO],
  'zip-escape': [
    { says: `Cannot resolve !include '../../outside.iuml': it is not in the IncludeStore.\nFrom where it is named,` },
    { says: `Cannot resolve !include '../../outside.iuml': it is not in the IncludeStore.\nFrom where it is named,` },
    { says: `Cannot resolve !include '../../outside.iuml', named in arch.zip/lib/esc.iuml: it climbs out` },
  ],
  'zip-flat': [ZERO, ZERO, ZERO],
  'zip-from-nested-local': [ZERO, ZERO, ZERO],
  'zip-import-sibling': [ZERO, ZERO, ZERO],
  'zip-import-up': [ZERO, ZERO, ZERO],
  'zip-local-first': [ZERO, ZERO, ZERO],
  'zip-missing': [
    notFound('lib/nope.iuml', 'lib/nope.iuml, arch.zip/lib/nope.iuml'),
    notFetched('lib/nope.iuml'),
    notFetched('lib/nope.iuml'),
  ],
  'zip-nested': [ZERO, ZERO, ZERO],
  'zip-nested-import': [ZERO, ZERO, ZERO],
  'zip-no-local': [
    notFound('outside.iuml', 'arch.zip/lib/outside.iuml, arch.zip/outside.iuml'),
    notFound('outside.iuml', 'arch.zip/lib/outside.iuml, arch.zip/outside.iuml'),
    notFetched('arch.zip/lib/outside.iuml'),
  ],
  'zip-once': [ZERO, ZERO, ZERO],
  'zip-restore': [ZERO, ZERO, ZERO],
  'zip-root-relative': [ZERO, ZERO, ZERO],
  'zip-same-name': [notFound('two.iuml', 'two.iuml, a/x.zip/two.iuml'), notFetched('two.iuml'), notFetched('two.iuml')],
  'zip-same-name-first': [ZERO, ZERO, ZERO],
  'zip-sel': [ZERO, ZERO, ZERO],
  'zip-sel-missing': [ERROR, ERROR, ERROR],
  'zip-shadow': [ZERO, ZERO, ZERO],
  'zip-sibling': [ZERO, ZERO, ZERO],
  'zip-sub': [ZERO, ZERO, ZERO],
  'zip-theme': [ZERO, ZERO, ZERO],
  'zip-theme-from': [ZERO, ZERO, ZERO],
  'zip-twice': [ZERO, ZERO, ZERO],
  'zip-two': [ZERO, ZERO, ZERO],
};

describe('include resolution against the jar', () => {
  it('holds every case of the directory', () => {
    expect(Object.keys(ROWS).sort()).toEqual(includeCaseNames());
  });

  describe.each(Object.entries(ROWS))('%s', (name, cells) => {
    it.each(INCLUDE_WAYS.map((way, i) => [way, cells[i]!] as const))('%s', async (way, cell) => {
      const c = readIncludeCase(name);
      const jarErrs = jarDrewErrorPage(c);

      const { svg, errorPage, asked } = await renderIncludeCase(c, way);
      const diffs = compareSvg(svg, c.jarSvg, 'deterministic').diffs.length;

      // The store holds every file, so the fetcher is asked only for what no file has the name of (`$p`).
      if (way === 'hosted') expect(asked.filter((target) => posix.normalize(target) in c.files)).toEqual([]);

      if (cell === ZERO) {
        expect({ diffs, errorPage, jarErrs }).toEqual({ diffs: 0, errorPage: false, jarErrs: false });
      } else if (cell === ERROR) {
        expect({ errorPage, jarErrs }).toEqual({ errorPage: true, jarErrs: true });
        expect(linesOfErrorPage(svg)).toEqual(linesOfErrorPage(c.jarSvg));
      } else if ('says' in cell) {
        expect({ errorPage, jarErrs }).toEqual({ errorPage: true, jarErrs: true });
        expect(lastText(svg).slice(0, cell.says.length)).toBe(cell.says);
      } else {
        const agrees = jarErrs ? errorPage : diffs === 0 && !errorPage;
        expect({ agrees, diffs }, cell.why).toEqual({ agrees: false, diffs: cell.diffs });
        expect(lastText(svg).slice(0, cell.shows.length)).toBe(cell.shows);
      }
    });
  });
});
