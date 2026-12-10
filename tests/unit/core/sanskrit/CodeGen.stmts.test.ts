/**
 * `CodeGen` part 2 (T11b): statements, expressions, calls. Expected values
 * come from the upstream classes compiled at b066ee08c and run on JDK 21:
 * listings of 136 programs, the hash of the listing of each of the 162 fixture
 * scripts (`make-code-fixtures.mjs`), and the outcome of every `.cases` case at
 * the stage that raises it. Never what this port prints.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Ast from '../../../../src/core/sanskrit/Ast.js';
import type { Node } from '../../../../src/core/sanskrit/Node.js';
import { CodeGen } from '../../../../src/core/sanskrit/CodeGen.js';
import { expression } from '../../../../src/core/sanskrit/CodeGen-expressions.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { binOp, statement, store } from '../../../../src/core/sanskrit/CodeGen-statements.js';
import { PyParser } from '../../../../src/core/sanskrit/PyParser.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { Resolver } from '../../../../src/core/sanskrit/Resolver.js';
import {
  isPyFixtureFile,
  PYTHON_FIXTURES,
  pyFixtureFile,
  pyFixtureName,
  readAllCases,
  type CasesCase,
} from '../../../helpers/sanskrit-cases.js';
import { compileOutcome } from '../../../helpers/sanskrit-compile.js';
import { CODEGEN_STMTS_CASES } from './CodeGen.stmts.expected.js';
import { CASES_STAGE_OUTCOMES } from './stages.cases.expected.js';

describe('CodeGen listings, as upstream compiles them (statements and expressions)', () => {
  it('has the cases', () => {
    expect(CODEGEN_STMTS_CASES).toHaveLength(136);
  });

  it.each(CODEGEN_STMTS_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(compileOutcome(c.source).replace(/\n$/, '')).toBe(c.expected.replace(/\n$/, ''));
  });
});

describe('the acceptance facts of T11b', () => {
  /** The opcode names of a module's code, with their arguments, as `NAME arg`. */
  const listing = (source: string): string[] =>
    Array.from(CodeGen.compile(PyParser.parse(source), 't.py').code, (w) => `${Op.NAMES[w & 0xff]} ${w >>> 8}`);

  it('compiles a < b < c to the DUP/ROT3/JUMP_IF_FALSE_KEEP chain and its cleanup (CodeGen.java:1086-1115)', () => {
    expect(listing('a < b < c\n')).toEqual([
      'LOAD_GLOBAL 0',
      'LOAD_GLOBAL 1',
      'DUP 0',
      'ROT3 0',
      'COMPARE_OP 2',
      'JUMP_IF_FALSE_KEEP 9',
      'LOAD_GLOBAL 2',
      'COMPARE_OP 2',
      'JUMP 11',
      'ROT2 0',
      'POP 0',
      'POP 0',
      'LOAD_CONST 0',
      'RETURN 0',
    ]);
  });

  it('compiles try/except: body, handler entry and re-raise as the Java builds them (CodeGen.java:795-854)', () => {
    const code = CodeGen.compile(PyParser.parse('try:\n    f()\nexcept E:\n    g()\n'), 't.py');
    expect([
      Array.from(code.excStart),
      Array.from(code.excEnd),
      Array.from(code.excHandler),
      Array.from(code.excDepth),
    ]).toEqual([[0], [3], [4], [0]]);
    expect(code.nslots).toBe(1);
    expect(code.maxStack).toBe(3);
    expect(code.slotNames).toEqual([undefined]);
  });

  it('rejects `finally`: the parser has no final body (Resolver.java:136)', () => {
    expect(() => PyParser.parse('try:\n    f()\nfinally:\n    g()\n')).toThrow(PySyntaxError);
  });

  it('compiles a call with *args and **kw to BUILD_LIST/LIST_EXTEND/BUILD_DICT/DICT_MERGE_KW/CALL_EX (CodeGen.java:1149-1174)', () => {
    expect(listing('f(*a, k=1, **kw)\n')).toEqual([
      'LOAD_GLOBAL 0',
      'BUILD_LIST 0',
      'LOAD_GLOBAL 1',
      'LIST_EXTEND 1',
      'BUILD_DICT 0',
      'LOAD_CONST 0',
      'LOAD_CONST 1',
      'DICT_ADD_KW 1',
      'LOAD_GLOBAL 2',
      'DICT_MERGE_KW 1',
      'CALL_EX 1',
      'POP 0',
      'LOAD_CONST 2',
      'RETURN 0',
    ]);
  });
});

describe('every kind of node has a branch', () => {
  const kinds = (source: string): string[] => {
    const seen = new Set<string>();
    const walk = (o: unknown): void => {
      if (o instanceof Ast.Module || o instanceof Ast.Stmt || o instanceof Ast.Expr) seen.add(o.type());
      if (typeof o === 'object' && o !== null && 'fields' in o) {
        for (const f of (o as Node).fields()) walk(f);
      } else if (Array.isArray(o)) o.forEach(walk);
    };
    walk(PyParser.parse(source));
    return [...seen];
  };

  it('compiles a program holding every statement and expression kind the parser makes', () => {
    const compiled = CODEGEN_STMTS_CASES.filter((c) => !c.expected.startsWith('ERROR')).flatMap((c) => kinds(c.source));
    expect(new Set(compiled)).toEqual(
      new Set([
        'Module',
        'Expr',
        'Constant',
        'Name',
        'Call',
        'Attribute',
        'Subscript',
        'Slice',
        'Assign',
        'AugAssign',
        'Tuple',
        'List',
        'Set',
        'Dict',
        'BinOp',
        'UnaryOp',
        'BoolOp',
        'Compare',
        'IfExp',
        'Lambda',
        'ListComp',
        'SetComp',
        'DictComp',
        'GeneratorExp',
        'JoinedStr',
        'FormattedValue',
        'Starred',
        'If',
        'While',
        'For',
        'Break',
        'Continue',
        'Pass',
        'Return',
        'FunctionDef',
        'ClassDef',
        'Delete',
        'Assert',
        'Raise',
        'Try',
        'Import',
        'ImportFrom',
        'Global',
        'Nonlocal',
      ]),
    );
  });
});

describe('the fixture scripts', () => {
  const SCRIPTS = `${PYTHON_FIXTURES}scripts/`;
  const manifest = JSON.parse(readFileSync(`${PYTHON_FIXTURES}code-sha256.json`, 'utf8')) as Record<string, string>;
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true })
      .flatMap((e) =>
        e.isDirectory() ? walk(`${dir}${e.name}/`) : isPyFixtureFile(e.name) ? [`${dir}${pyFixtureName(e.name)}`] : [],
      )
      .sort();
  const scripts = walk(SCRIPTS).map((f) => f.slice(SCRIPTS.length));

  it('lists every script', () => {
    expect(scripts).toEqual(Object.keys(manifest).sort());
    expect(scripts).toHaveLength(162);
  });

  it.each(scripts)('%s', (script) => {
    const source = readFileSync(pyFixtureFile(`${SCRIPTS}${script}`), 'utf8').replaceAll('\r\n', '\n');
    let text: string;
    try {
      text = escapeLoneSurrogates(CodeGen.compile(PyParser.parse(source), 't.py').disassemble());
    } catch (e) {
      if (!(e instanceof PySyntaxError)) throw e;
      text = `ERR ${e.message}\n`;
    }
    expect(createHash('sha256').update(text).digest('hex')).toBe(manifest[script]);
  });
});

describe('the .cases files, compile stage', () => {
  const byKey = new Map<string, CasesCase>(
    readAllCases().flatMap((f) => f.cases.map((c) => [`${f.file}:${c.headerLine}`, c] as const)),
  );
  const keys = Object.keys(CASES_STAGE_OUTCOMES);

  it.each(keys)('%s', (key) => {
    const c = byKey.get(key)!;
    const got = compileOutcome(c.source);
    const want = CASES_STAGE_OUTCOMES[key]!.compile;
    if (want === 'ok') {
      expect(got.startsWith('ERROR')).toBe(false);
    } else {
      const [line, detail] = want.split(' | ');
      expect(got.startsWith(`ERROR ${line} col `)).toBe(true);
      expect(got.endsWith(` | ${detail}`)).toBe(true);
      // an error of the code generator is the one the case expects
      expect(line).toBe(c.header);
    }
  });

  it('settles the 27 deferred cases: 25 at the resolver, 2 at the code generator', () => {
    const deferred = keys.filter((k) => !byKey.get(k)!.header.startsWith('ok'));
    const atCodeGen = deferred.filter((k) => CASES_STAGE_OUTCOMES[k]!.resolve === 'ok');
    expect(atCodeGen).toEqual(['class_other.cases:1', 'parser_unsupported.cases:80']);
    expect(deferred.every((k) => CASES_STAGE_OUTCOMES[k]!.compile !== 'ok')).toBe(true);
  });
});

/** A lone surrogate cannot go through the Java harness's stdout: it is written as `\uXXXX` (make-code-fixtures.mjs). */
function escapeLoneSurrogates(s: string): string {
  return s.replace(
    /(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

describe('CodeGen branches the parser and the resolver never reach', () => {
  const generator = (): CodeGen => new CodeGen(Resolver.resolve(new Ast.Module(1, 0, [])), '<module>', 't.py');
  const name = (id: string, line: number, col: number): Ast.Name => new Ast.Name(line, col, id);
  const none = (line: number, col: number): Ast.Constant => new Ast.Constant(line, col, undefined);
  const starred = new Ast.Starred(3, 5, name('a', 3, 6));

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

  it('rejects an unknown statement and an unknown expression', () => {
    expect(() => statement(generator(), new WeirdStmt(7, 3))).toThrow('unsupported statement Weird (line 7, column 4)');
    expect(() => expression(generator(), new WeirdExpr(8, 4))).toThrow(
      'unsupported expression WeirdE (line 8, column 5)',
    );
  });

  it('rejects a starred expression outside a call and a starred element of a display', () => {
    expect(() => expression(generator(), starred)).toThrow("can't use starred expression here (line 3, column 6)");
    const module = new Ast.Module(1, 0, [new Ast.ExprStmt(1, 0, new Ast.ListExpr(1, 0, [name('a', 1, 1), starred]))]);
    expect(() => CodeGen.compile(module, 't.py')).toThrow(
      'starred expressions in displays are not supported (line 3, column 6)',
    );
    const bare = new Ast.Module(1, 0, [new Ast.ExprStmt(2, 0, starred)]);
    expect(() => CodeGen.compile(bare, 't.py')).toThrow("can't use starred expression here (line 3, column 6)");
  });

  it('rejects a target it cannot store to, delete or augment', () => {
    expect(() => store(generator(), none(4, 2))).toThrow('cannot assign to Constant (line 4, column 3)');
    const pair = new Ast.TupleExpr(5, 0, [name('a', 5, 1), starred]);
    expect(() => store(generator(), pair)).toThrow('starred assignment targets are not supported (line 3, column 6)');
    const del = new Ast.Delete(6, 0, [none(6, 3)]);
    expect(() => statement(generator(), del)).toThrow('cannot delete Constant (line 6, column 4)');
    const aug = new Ast.AugAssign(7, 0, none(7, 0), Ast.Operator.Add, name('x', 7, 5));
    expect(() => statement(generator(), aug)).toThrow('illegal target for augmented assignment (line 7, column 1)');
  });

  it('rejects an operator the table does not hold, at position 0:0', () => {
    const foreign = { name: () => 'Weird' } as unknown as Ast.Operator;
    expect(() => binOp(foreign)).toThrow('unsupported operator Weird (line 0, column 1)');
  });
});

describe('CodeGen branches the parser and the resolver never reach', () => {
  const generator = (): CodeGen => new CodeGen(Resolver.resolve(new Ast.Module(1, 0, [])), '<module>', 't.py');
  const name = (id: string, line: number, col: number): Ast.Name => new Ast.Name(line, col, id);
  const none = (line: number, col: number): Ast.Constant => new Ast.Constant(line, col, undefined);
  const starred = new Ast.Starred(3, 5, name('a', 3, 6));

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

  it('rejects an unknown statement and an unknown expression', () => {
    expect(() => statement(generator(), new WeirdStmt(7, 3))).toThrow('unsupported statement Weird (line 7, column 4)');
    expect(() => expression(generator(), new WeirdExpr(8, 4))).toThrow(
      'unsupported expression WeirdE (line 8, column 5)',
    );
  });

  it('rejects a starred expression outside a call and a starred element of a display', () => {
    expect(() => expression(generator(), starred)).toThrow("can't use starred expression here (line 3, column 6)");
    const module = new Ast.Module(1, 0, [new Ast.ExprStmt(1, 0, new Ast.ListExpr(1, 0, [name('a', 1, 1), starred]))]);
    expect(() => CodeGen.compile(module, 't.py')).toThrow(
      'starred expressions in displays are not supported (line 3, column 6)',
    );
    const bare = new Ast.Module(1, 0, [new Ast.ExprStmt(2, 0, starred)]);
    expect(() => CodeGen.compile(bare, 't.py')).toThrow("can't use starred expression here (line 3, column 6)");
  });

  it('rejects a target it cannot store to, delete or augment', () => {
    expect(() => store(generator(), none(4, 2))).toThrow('cannot assign to Constant (line 4, column 3)');
    const pair = new Ast.TupleExpr(5, 0, [name('a', 5, 1), starred]);
    expect(() => store(generator(), pair)).toThrow('starred assignment targets are not supported (line 3, column 6)');
    const del = new Ast.Delete(6, 0, [none(6, 3)]);
    expect(() => statement(generator(), del)).toThrow('cannot delete Constant (line 6, column 4)');
    const aug = new Ast.AugAssign(7, 0, none(7, 0), Ast.Operator.Add, name('x', 7, 5));
    expect(() => statement(generator(), aug)).toThrow('illegal target for augmented assignment (line 7, column 1)');
  });

  it('rejects an operator the table does not hold, at position 0:0', () => {
    const foreign = { name: () => 'Weird' } as unknown as Ast.Operator;
    expect(() => binOp(foreign)).toThrow('unsupported operator Weird (line 0, column 1)');
  });
});
