/** The rules of the v1.0 final check (#136), on rows made up for the purpose. */
import { describe, expect, it } from 'vitest';
import {
  classifyRow,
  isNamedIn,
  ledgerIds,
  pinProblems,
  summarize,
  type CheckRow,
  type Evidence,
} from '../../../scripts/lib/v1-final-check.js';
import { renderV1Report, v1Line } from '../../../scripts/lib/v1-final-check-report.js';
import { factoryProblems, KNOWN_FACTORIES } from '../../../scripts/lib/known-factories.js';

const SLUG = 'cepivu-60-lobe416';

function row(over: Partial<CheckRow>): CheckRow {
  return { id: `svg-activity/${SLUG}`, source: 'corpus', conformant: false, note: 'svg/g[1]/image[1]', ...over };
}

function evidence(over: Partial<Evidence>): Evidence {
  return { signed: new Set(), verified: {}, divergences: '', ...over };
}

describe('classifyRow', () => {
  it('counts a conformant row as conformant, whatever else is recorded about it', () => {
    const signed = new Set([`svg-activity/${SLUG}`]);
    expect(classifyRow(row({ conformant: true }), evidence({ signed }))).toBe('conformant');
  });

  it('accepts a row the ledger signs', () => {
    expect(classifyRow(row({}), evidence({ signed: new Set([`svg-activity/${SLUG}`]) }))).toBe('signed');
  });

  it('accepts a Smetana row only where a render showed that placement alone differs', () => {
    const git = row({ id: 'svg-unknown/figagi-40-mila236' });
    expect(classifyRow(git, evidence({}))).toBe('unexplained');
    expect(classifyRow(git, evidence({ verified: { [git.id]: 'smetana' } }))).toBe('smetana');
  });

  it('keeps a row that DIVERGENCES.md names and nobody signed open', () => {
    expect(classifyRow(row({}), evidence({ divergences: 'KaTeX: `cepivu` and others' }))).toBe('named');
  });

  it('counts a baseline that cites DIVERGENCES.md as naming its row', () => {
    const cited = row({ id: 'authored-factories/cov-math-back', source: 'authored', note: 'DIVERGENCES.md "KaTeX"' });
    expect(classifyRow(cited, evidence({}))).toBe('named');
  });

  it('says when nothing accounts for a row', () => {
    expect(classifyRow(row({}), evidence({ divergences: 'cepivus' }))).toBe('unexplained');
  });
});

describe('isNamedIn', () => {
  it('finds a corpus slug by its first word, and an authored one only in full', () => {
    expect(isNamedIn(`svg-activity/${SLUG}`, 'rows cepivu, fonusa')).toBe(true);
    expect(isNamedIn('authored-git/cov-unicode', 'cov is a prefix')).toBe(false);
    expect(isNamedIn('authored-git/cov-unicode', '`cov-unicode` differs')).toBe(true);
    expect(isNamedIn('authored-git/cov-unicode', '`cov-unicode-2` differs')).toBe(false);
  });
});

describe('ledgerIds', () => {
  it('takes the exact ids of the entries in force', () => {
    const entries = [{ match: { id: 'svg-class/a' } }, { match: { id: 'authored-json/b' } }];
    expect([...ledgerIds({ entries })]).toEqual(['svg-class/a', 'authored-json/b']);
  });

  it('refuses a glob, which the check does not read', () => {
    expect(() => ledgerIds({ entries: [{ match: { idPattern: 'svg-*' } }] })).toThrow('idPattern');
  });
});

describe('summarize', () => {
  it('counts each status per source and lists the open rows by id', () => {
    const rows = [row({ conformant: true, id: 'svg-a/x' }), row({ id: 'svg-b/y' }), row({ id: 'svg-a/z' })];
    const authored = row({ id: 'authored-c/w', source: 'authored', note: 'why' });
    const result = summarize([...rows, authored], evidence({ divergences: 'the row w', signed: new Set(['svg-b/y']) }));
    expect(result.counts.corpus).toEqual({
      conformant: 1,
      signed: 1,
      smetana: 0,
      formula: 0,
      named: 0,
      unexplained: 1,
    });
    expect(result.counts.authored).toEqual({
      conformant: 0,
      signed: 0,
      smetana: 0,
      formula: 0,
      named: 1,
      unexplained: 0,
    });
    expect(result.open).toEqual({
      'authored-c/w': { status: 'named', note: 'why' },
      'svg-a/z': { status: 'unexplained', note: 'svg/g[1]/image[1]' },
    });
  });
});

describe('pinProblems', () => {
  it('says nothing when the pin is the list', () => {
    expect(pinProblems(['a', 'b'], ['b', 'a'])).toEqual([]);
  });

  it('names a row that is newly open, and one that closed and is still pinned', () => {
    expect(pinProblems(['new'], ['gone'])).toEqual([
      'new: neither conformant nor accepted, and not in the pin; the list may only shrink',
      'gone: closed; take it out with `npm run v1:check`',
    ]);
  });
});

describe('renderV1Report', () => {
  const open = {
    'authored-c/w': { status: 'named', note: 'a | b' },
    'svg-a/z': { status: 'unexplained', note: 'svg/g[1]' },
  } as const;
  const counts = {
    corpus: { conformant: 5, signed: 1, smetana: 2, formula: 0, named: 0, unexplained: 1 },
    authored: { conformant: 3, signed: 0, smetana: 0, formula: 0, named: 1, unexplained: 0 },
  };

  it('gives the counts, then the rows nothing accounts for before the named ones', () => {
    const report = renderV1Report({ counts, open });
    expect(report).toContain('| corpus | 9 | 5 | 1 | 2 | 0 | 0 | 1 |');
    expect(report).toContain('**2 of 13 rows are open.**');
    expect(report.indexOf('`svg-a/z`')).toBeLessThan(report.indexOf('`authored-c/w`'));
    expect(report).toContain('| `authored-c/w` | a \\| b |');
  });

  it('gives the dashboard its count', () => {
    expect(v1Line({ counts, open })).toContain('2 of 13 rows are neither conformant nor accepted');
  });
});

describe('factoryProblems', () => {
  const known = [
    { factory: 'AFactory', line: 1, plugin: 'a' },
    { factory: 'BFactory', line: 2, excluded: 'ruling' },
  ];

  it('accepts a plugin for each factory, or a reason for none', () => {
    expect(factoryProblems(known, ['a'], [])).toEqual([]);
  });

  it('names a factory without its plugin, and a plugin no factory asks for', () => {
    expect(factoryProblems(known, ['c'], ['d'])).toEqual([
      'AFactory (PSystemBuilder.java:1): no plugin `a` is registered',
      'plugin `c` belongs to no known factory',
    ]);
    expect(factoryProblems(known, ['a', 'd'], ['d'])).toEqual([]);
  });

  it('lists every factory that upstream adds, in its order', () => {
    const lines = KNOWN_FACTORIES.map(({ line }) => line);
    expect(lines).toEqual([...lines].sort((a, b) => a - b));
    expect(KNOWN_FACTORIES).toHaveLength(48);
  });
});
