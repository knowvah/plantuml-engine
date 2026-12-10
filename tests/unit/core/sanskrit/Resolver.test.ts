/**
 * `Scope` and `Resolver`. Expected values come from the upstream classes
 * compiled at b066ee08c and run on JDK 21 (`Resolver.expected.ts`,
 * `stages.cases.expected.ts`), never from this port.
 */
import { describe, expect, it } from 'vitest';
import * as Ast from '../../../../src/core/sanskrit/Ast.js';
import { PyParser } from '../../../../src/core/sanskrit/PyParser.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { Resolver } from '../../../../src/core/sanskrit/Resolver.js';
import { Scope } from '../../../../src/core/sanskrit/Scope.js';
import { readAllCases, type CasesCase } from '../../../helpers/sanskrit-cases.js';
import { collectScopes, dumpScopes } from '../../../helpers/sanskrit-scope-dump.js';
import { RESOLVER_CASES } from './Resolver.expected.js';
import { CASES_STAGE_OUTCOMES } from './stages.cases.expected.js';

const NOWHERE = 'ERROR';

/** Parse and resolve, as `Interp.compile` does before the code generator (Interp.java:141). */
function resolveOutcome(source: string): string {
  try {
    const m = PyParser.parse(source);
    Resolver.resolve(m);
    return dumpScopes(m);
  } catch (e) {
    if (!(e instanceof PySyntaxError)) throw e;
    return `${NOWHERE} line ${e.line} col ${e.col} | ${e.detail}`;
  }
}

function scopesOf(source: string): Map<string, Scope> {
  const m = PyParser.parse(source);
  Resolver.resolve(m);
  return new Map(collectScopes(m).map((s) => [s.name, s]));
}

describe('Resolver on small programs, as upstream leaves the scopes', () => {
  it('has the cases', () => {
    expect(RESOLVER_CASES).toHaveLength(53);
  });

  it.each(RESOLVER_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const got = resolveOutcome(c.source);
    expect(got.replace(/\n$/, '')).toBe(c.expected.replace(/\n$/, ''));
  });
});

describe('the acceptance facts of T10', () => {
  it('makes x a cell of f and free in g', () => {
    const scopes = scopesOf('def f():\n    x = 1\n    def g():\n        return x\n');
    const f = scopes.get('f')!;
    const g = scopes.get('g')!;
    expect(f.kindOf('x')).toBe(Scope.K_CELL);
    expect(f.flags('x') & Scope.CELL).toBe(Scope.CELL);
    expect(g.kindOf('x')).toBe(Scope.K_FREE);
    expect([...g.freeNames]).toEqual(['x']);
    expect(g.slotNames).toEqual(['x']);
  });

  it('rejects nonlocal at module level with the exact message and position', () => {
    expect(() => Resolver.resolve(PyParser.parse('nonlocal x\n'))).toThrow(
      'nonlocal declaration not allowed at module level (line 1, column 1)',
    );
  });

  it('reads a module global from a class body as a global, not a class local', () => {
    const scopes = scopesOf('g = 1\nclass C:\n    a = g\n');
    const c = scopes.get('C')!;
    expect(c.kind).toBe(Scope.CLASS);
    expect(c.kindOf('g')).toBe(Scope.K_GLOBAL);
    expect(c.kindOf('a')).toBe(Scope.K_LOCAL);
    expect(c.isLocal('g')).toBe(false);
  });
});

describe('Scope', () => {
  const node = new Ast.Pass(4, 2);

  it('keeps the Java numeric values of its constants', () => {
    expect([Scope.MODULE, Scope.FUNCTION, Scope.COMPREHENSION, Scope.CLASS]).toEqual([0, 1, 2, 3]);
    expect([Scope.BOUND, Scope.USED, Scope.GLOBAL, Scope.NONLOCAL, Scope.PARAM, Scope.CELL]).toEqual([
      1, 2, 4, 8, 16, 32,
    ]);
    expect([Scope.K_GLOBAL, Scope.K_LOCAL, Scope.K_CELL, Scope.K_FREE]).toEqual([0, 1, 2, 3]);
  });

  it('ors flags in place and reports 0 for an unknown name', () => {
    const s = new Scope(Scope.FUNCTION, 'f', undefined, node);
    expect(s.flags('a')).toBe(0);
    s.addFlags('a', Scope.USED);
    s.addFlags('b', Scope.BOUND);
    s.addFlags('a', Scope.BOUND);
    expect(s.flags('a')).toBe(3);
    expect([...s.symbols]).toEqual([
      ['a', 3],
      ['b', 1],
    ]);
  });

  it('lays out parameters, then locals, then free names; the module has no slots of its own', () => {
    const f = new Scope(Scope.FUNCTION, 'f', undefined, node);
    f.addFlags('loc', Scope.BOUND);
    f.addFlags('p', Scope.PARAM | Scope.BOUND);
    f.addFlags('g', Scope.BOUND | Scope.GLOBAL);
    f.params.push('p');
    f.freeNames.add('fr');
    f.layout();
    expect(f.slotNames).toEqual(['p', 'loc', 'fr']);
    expect([f.firstFree, f.nslots]).toEqual([2, 3]);
    expect(f.slotOf('fr')).toBe(2);
    expect(f.kindOf('g')).toBe(Scope.K_GLOBAL);
    const m = new Scope(Scope.MODULE, '<module>', undefined, node);
    m.addFlags('x', Scope.BOUND);
    m.layout();
    expect(m.nslots).toBe(0);
    expect(m.kindOf('x')).toBe(Scope.K_GLOBAL);
  });

  it('fails on the slot of a name that has none, as Java does with a null', () => {
    const s = new Scope(Scope.FUNCTION, 'f', undefined, node);
    expect(() => s.slotOf('nope')).toThrow(TypeError);
  });
});

describe('Resolver branches the parser never feeds', () => {
  const module = (...body: Ast.Stmt[]): Ast.Module => new Ast.Module(1, 0, body);

  class WeirdStmt extends Ast.Stmt {
    type(): string {
      return 'Weird';
    }
    fields(): readonly unknown[] {
      return [];
    }
  }
  class WeirdExpr extends Ast.Expr {
    type(): string {
      return 'WeirdE';
    }
    fields(): readonly unknown[] {
      return [];
    }
  }

  it('rejects an unknown statement', () => {
    expect(() => Resolver.resolve(module(new WeirdStmt(7, 3)))).toThrow(
      'unsupported statement Weird (line 7, column 4)',
    );
  });

  it('rejects an unknown expression', () => {
    expect(() => Resolver.resolve(module(new Ast.ExprStmt(2, 0, new WeirdExpr(8, 4))))).toThrow(
      'unsupported expression WeirdE (line 8, column 5)',
    );
  });

  it('rejects an assignment to a constant', () => {
    const stmt = new Ast.Assign(2, 0, [new Ast.Constant(2, 5, undefined)], new Ast.Constant(2, 9, undefined));
    expect(() => Resolver.resolve(module(stmt))).toThrow('cannot assign to Constant (line 2, column 6)');
  });
});

describe('Resolver nesting limit (Resolver.java:21,56-61)', () => {
  const chain = (n: number): string => `x = 1${' + 1'.repeat(n)}\n`;

  it('accepts a chain of 998 additions', () => {
    expect(() => Resolver.resolve(PyParser.parse(chain(998)))).not.toThrow();
  });

  it('rejects a chain of 999 additions', () => {
    expect(() => Resolver.resolve(PyParser.parse(chain(999)))).toThrow('too many levels of nesting (line 1, column 5)');
  });

  it('counts one level per generator of a comprehension', () => {
    const source = `x = [1${' for a in b'.repeat(1001)}]\n`;
    expect(() => Resolver.resolve(PyParser.parse(source))).toThrow('too many levels of nesting (line 1, column 5)');
  });
});

describe('the .cases files, resolver stage', () => {
  const byKey = new Map<string, CasesCase>(
    readAllCases().flatMap((f) => f.cases.map((c) => [`${f.file}:${c.headerLine}`, c] as const)),
  );
  const keys = Object.keys(CASES_STAGE_OUTCOMES);

  const outcome = (source: string): string => {
    try {
      Resolver.resolve(PyParser.parse(source));
      return 'ok';
    } catch (e) {
      if (!(e instanceof PySyntaxError)) throw e;
      return `line ${e.line} | ${e.detail}`;
    }
  };

  it('covers the 56 cases that parse', () => {
    expect(keys).toHaveLength(56);
  });

  it.each(keys)('%s', (key) => {
    const c = byKey.get(key)!;
    const got = outcome(c.source);
    expect(got).toBe(CASES_STAGE_OUTCOMES[key]!.resolve);
    // an error of the resolver is the one the case expects
    if (got !== 'ok') expect(got.split(' | ')[0]).toBe(c.header);
  });

  it('settles 25 of the 27 deferred cases at the resolver, leaving 2 for the code generator', () => {
    const deferred = keys.filter((k) => !byKey.get(k)!.header.startsWith('ok'));
    expect(deferred).toHaveLength(27);
    const atResolver = deferred.filter((k) => CASES_STAGE_OUTCOMES[k]!.resolve !== 'ok');
    expect(atResolver).toHaveLength(25);
    expect(deferred.filter((k) => !atResolver.includes(k))).toEqual([
      'class_other.cases:1',
      'parser_unsupported.cases:80',
    ]);
  });
});
