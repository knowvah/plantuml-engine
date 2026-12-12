import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Ast from '../../../../src/core/sanskrit/Ast.js';
import { AstDump } from '../../../../src/core/sanskrit/AstDump.js';
import { PyLexer } from '../../../../src/core/sanskrit/PyLexer.js';
import { module } from '../../../../src/core/sanskrit/PyParser-statements.js';
import { setContext } from '../../../../src/core/sanskrit/PyParser-simple.js';
import { unescape } from '../../../../src/core/sanskrit/PyParser-escapes.js';
import { PyParser } from '../../../../src/core/sanskrit/PyParser.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { Token } from '../../../../src/core/sanskrit/Token.js';
import {
  isPyFixtureFile,
  PYTHON_FIXTURES,
  pyFixtureFile,
  pyFixtureName,
  readAllCases,
} from '../../../helpers/sanskrit-cases.js';
import { CASES_PARSE_OUTCOMES } from './PyParser.cases.expected.js';
import { EXPRESSION_CASES } from './PyParser.exprs.expected.js';
import { STATEMENT_CASES } from './PyParser.stmts.expected.js';

/**
 * `AstDump.dump` of the tree, or `ERR <message> | <line>:<col>`, as upstream's
 * harness printed it; `OK` instead of the dump for a case named `deep...`, whose
 * tree is too large to keep.
 */
function render(source: string, dump = true): string {
  try {
    const tree = PyParser.parse(source);
    return dump ? AstDump.dump(tree).replace(/\n+$/, '') : 'OK';
  } catch (e) {
    if (!(e instanceof PySyntaxError)) throw e;
    return `ERR ${e.message} | ${e.line}:${e.col}`;
  }
}

describe('PyParser statements against the upstream parser', () => {
  it('has the cases', () => {
    expect(STATEMENT_CASES.length).toBe(57);
  });

  it.each(STATEMENT_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(render(c.source)).toBe(c.expected);
  });
});

describe('PyParser statement acceptance', () => {
  it('parses a def, its parameters and its body into the upstream dump', () => {
    const body = AstDump.dump(PyParser.parse('def f(a, *b, c, **d):\n    pass\n'));
    expect(body).toContain('name="f"');
    expect(body).toContain('vararg=arg(arg="b", annotation=None)');
    expect(body).toContain('kwarg=arg(arg="d", annotation=None)');
  });

  it('reports an unsupported statement with the position of its keyword', () => {
    expect(() => PyParser.parse('def f():\n    pass\n    with a: pass\n')).toThrowError(
      new PySyntaxError("'with' is not supported", 3, 4),
    );
  });
});

describe('PyParser token helpers', () => {
  const parser = (src: string): PyParser => new PyParser(PyLexer.tokenize(src));

  it('does not move past END and gives END for a peek beyond it', () => {
    const ps = parser('x\n');
    expect(ps.next().text).toBe('x');
    expect(ps.next().kind).toBe(Token.NEWLINE);
    expect(ps.next().kind).toBe(Token.END);
    expect(ps.next().kind).toBe(Token.END);
    expect(ps.peekAt(5).kind).toBe(Token.END);
    expect(ps.p).toBe(2);
  });

  it('peeks ahead without moving', () => {
    const ps = parser('a = b\n');
    expect(ps.peekAt(1).text).toBe('=');
    expect(ps.peekAt(2).text).toBe('b');
    expect(ps.p).toBe(0);
  });

  it('accepts and expects operators and keywords', () => {
    const ps = parser('if x:\n');
    expect(ps.isKw('if')).toBe(true);
    expect(ps.acceptKw('while')).toBe(false);
    expect(ps.acceptKw('if')).toBe(true);
    expect(ps.expectName()).toBe('x');
    expect(ps.acceptOp(',')).toBe(false);
    expect(ps.expectOp(':').text).toBe(':');
    ps.expectNewline();
    expect(ps.peek().kind).toBe(Token.END);
    ps.expectNewline();
  });

  it('words its errors with the offending token', () => {
    expect(() => parser('x\n').expectKw('if')).toThrowError("expected 'if' but found 'x' (line 1, column 1)");
    expect(() => parser('x\n').expectOp('(')).toThrowError("expected '(' but found 'x' (line 1, column 1)");
    expect(() => parser('1\n').expectName()).toThrowError("expected a name but found '1' (line 1, column 1)");
    const ps = parser('x y\n');
    ps.next();
    expect(() => ps.expectNewline()).toThrowError("expected end of line but found 'y' (line 1, column 3)");
  });

  it('formats invalid() with the token, NEWLINE and END as words', () => {
    expect(parser('+\n').invalid().message).toBe("invalid syntax near '+' (line 1, column 1)");
    const ps = parser('\n');
    expect(ps.invalid().message).toBe("invalid syntax near 'END' (line 2, column 1)");
  });

  it('counts nesting and refuses the 201st level', () => {
    const ps = parser('x\n');
    for (let i = 0; i < 200; i++) ps.enter();
    expect(ps.depth).toBe(200);
    expect(() => ps.enter()).toThrowError('too many levels of nesting (line 1, column 1)');
  });
});

describe('PyParser expressions, strings and f-strings against the upstream parser', () => {
  it('has the cases', () => {
    expect(EXPRESSION_CASES.length).toBe(241);
  });

  it.each(EXPRESSION_CASES.map((c) => [c.name, c] as const))('%s', (name, c) => {
    expect(render(c.source, !name.startsWith('deep'))).toBe(c.expected);
  });
});

// The rest ports src/test/java/sanskrit/PyParserTest.java (JDK 21, pin b066ee08c).
const SYNTAX_FILES = ['statements', 'expressions', 'strings', 'numbers', 'layout', 'classes', 'decorators'];
// Line endings depend on core.autocrlf, so CRLF is normalized to LF: AstDump and the reference dumps always use LF.
const read = (path: string): string => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const AST_DIR = `${PYTHON_FIXTURES}python-ast/`;

describe('PyParserTest.syntaxFilesMatchTheReferenceDumps', () => {
  it.each(SYNTAX_FILES)('%s', (name) => {
    const source = read(pyFixtureFile(`${AST_DIR}${name}.py`));
    const expected = read(`${AST_DIR}${name}.ast`);
    expect(AstDump.dump(PyParser.parse(source))).toBe(expected);
  });
});

describe('PyParserTest.testScriptsMatchCPython', () => {
  // Upstream compares each script's dump with CPython's, through tools/dump_ast.py; the oracle here is the SHA-256
  // of the dump of the upstream parser (make-ast-fixtures.mjs), which that test holds equal to CPython's.
  const SCRIPTS = `${PYTHON_FIXTURES}scripts/`;
  const manifest = JSON.parse(readFileSync(`${PYTHON_FIXTURES}ast-sha256.json`, 'utf8')) as Record<string, string>;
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
    const dump = AstDump.dump(PyParser.parse(read(pyFixtureFile(`${SCRIPTS}${script}`))));
    expect(createHash('sha256').update(dump).digest('hex')).toBe(manifest[script]);
  });
});

describe('PyParserTest', () => {
  const assertSyntaxError = (source: string): void => {
    expect(() => PyParser.parse(source)).toThrowError(PySyntaxError);
  };

  it('deepNestingIsAnErrorNotAStackOverflow', () => {
    assertSyntaxError(`x = ${'('.repeat(100000)}`);
    assertSyntaxError(`x = ${'- '.repeat(100000)}1`);
    assertSyntaxError(Array.from({ length: 1000 }, (_, i) => `${' '.repeat(i)}if a:\n`).join(''));
    assertSyntaxError(`x = ${'not '.repeat(100000)}1`);
    assertSyntaxError(`x = ${'['.repeat(100000)}`);
  });

  it('truncatedAndDamagedSourceOnlyGivesSyntaxErrors', () => {
    let parsed = 0;
    for (const name of SYNTAX_FILES) {
      const source = read(pyFixtureFile(`${AST_DIR}${name}.py`));
      for (let cut = 0; cut < source.length; cut += 37) {
        const truncated = source.slice(0, cut);
        const damaged = source.slice(0, cut) + source.slice(Math.min(source.length, cut + 1));
        for (const text of [truncated, damaged]) {
          try {
            PyParser.parse(text);
            parsed++;
          } catch (e) {
            expect(e).toBeInstanceOf(PySyntaxError);
          }
        }
      }
    }
    // some of the cuts fall between statements and parse; the point is that no other error escapes
    expect(parsed).toBeGreaterThan(0);
  });

  it('errorsReportTheirLine', () => {
    expect(() => PyParser.parse('x = 1\ny = 2\nz = (\n')).toThrowError(/line/);
    expect(catchSyntaxError('x = 1\ny = 2\nz = 3 ?\n').line).toBe(3);
    expect(catchSyntaxError('def f():\n    x = 1\n    with a: pass\n').line).toBe(3);
  });

  it('crlfLineEndingsAreAccepted', () => {
    expect(PyParser.parse('x = 1\r\ny = 2\r\n').body).toHaveLength(2);
  });

  it('treeCanBeNavigated', () => {
    const module = PyParser.parse('def f(a, b=2):\n    return a + b\n');
    const def = module.body[0] as Ast.FunctionDef;
    expect(def.name).toBe('f');
    expect(def.args.args).toHaveLength(2);
    expect(def.args.defaults).toHaveLength(1);
    const ret = def.body[0] as Ast.Return;
    expect((ret.value as Ast.BinOp).op).toBe(Ast.Operator.Add);
    expect(def.type()).toBe('FunctionDef');
    expect(def.line).toBe(1);
    expect(ret.line).toBe(2);
  });

  it('stringValuesAreDecoded', () => {
    const module = PyParser.parse(String.raw`x = 'a\n\x41\u00e9\U0001F600\101'` + "\ny = r'\\n'\n");
    const value = (stmt: Ast.Stmt | undefined): Ast.ConstantValue => ((stmt as Ast.Assign).value as Ast.Constant).value;
    expect(value(module.body[0])).toBe('a\nA\u00e9\uD83D\uDE00A');
    expect(value(module.body[1])).toBe('\\n');
    const big = PyParser.parse('x = 1_000 + 0xff\n');
    const sum = (big.body[0] as Ast.Assign).value as Ast.BinOp;
    expect((sum.left as Ast.Constant).value).toBe(1000n);
    expect((sum.right as Ast.Constant).value).toBe(255n);
  });
});

function catchSyntaxError(source: string): PySyntaxError {
  try {
    PyParser.parse(source);
  } catch (e) {
    if (e instanceof PySyntaxError) return e;
    throw e;
  }
  throw new Error(`no syntax error for ${JSON.stringify(source)}`);
}

describe('the .cases files, parse only', () => {
  // A case compiles through the lexer, the parser, the resolver and the code generator (`Interp.compile`); here the
  // first two run. A case expecting an error from a later stage parses fine: CASES_PARSE_OUTCOMES, made by running the
  // upstream parser on each case, says which ones; they join the compile run at T10/T11.
  const all = readAllCases();

  it('reads every case', () => {
    expect(all.map((f) => f.file)).toEqual([
      'accepted.cases',
      'class_bodies.cases',
      'class_decorators.cases',
      'class_other.cases',
      'class_special_methods.cases',
      'parser_invalid.cases',
      'parser_unsupported.cases',
    ]);
    expect(all.flatMap((f) => f.cases)).toHaveLength(179);
  });

  const outcome = (source: string): string => {
    try {
      PyParser.parse(source);
      return 'ok';
    } catch (e) {
      if (!(e instanceof PySyntaxError)) throw e;
      return `line ${e.line}`;
    }
  };

  it.each(all.flatMap((f) => f.cases.map((c) => [`${f.file}:${c.headerLine}`, c] as const)))('%s', (key, c) => {
    const got = outcome(c.source);
    expect(got).toBe(CASES_PARSE_OUTCOMES[key]);
    // a parse error is the one the case expects; "ok" stands for a success or an error of a later stage
    if (got !== 'ok') expect(got).toBe(c.header);
    if (c.header.startsWith('ok')) expect(got).toBe('ok');
  });

  it('settles 152 of the 179 at the parse stage and leaves 27 for the resolver and the code generator', () => {
    const outcomes = all.flatMap((f) => f.cases.map((c) => ({ c, got: outcome(c.source) })));
    const deferred = outcomes.filter(({ c, got }) => !c.header.startsWith('ok') && got === 'ok');
    expect(deferred).toHaveLength(27);
    expect(outcomes.filter(({ got }) => got !== 'ok')).toHaveLength(123);
    expect(outcomes.filter(({ c }) => c.header.startsWith('ok'))).toHaveLength(29);
  });
});

// Branches the lexer's token stream cannot reach, kept from the Java and tried here with what the Java would be given.
describe('PyParser branches the lexer never feeds', () => {
  const tok = (kind: number, text = ''): Token => new Token(kind, text, 1, 0);
  const t = (text: string): Token => tok(Token.NAME, text);
  const KW = (text: string): Token => tok(Token.KEYWORD, text);
  const OP = (text: string): Token => tok(Token.OP, text);

  const upstreamDump = (name: string): string => STATEMENT_CASES.find((c) => c.name === name)?.expected ?? 'missing';
  const dumpOf = (tokens: Token[]): string => AstDump.dump(module(new PyParser(tokens))).replace(/\n+$/, '');

  it('skips a NEWLINE token between the statements of a module (PyParser.java:127-129)', () => {
    const tokens = [tok(Token.NEWLINE), KW('pass'), tok(Token.NEWLINE), tok(Token.NEWLINE), tok(Token.END)];
    expect(dumpOf(tokens)).toBe(upstreamDump('pass'));
  });

  it('skips a NEWLINE token inside a block (PyParser.java:222-224)', () => {
    const tokens = [
      ...[KW('def'), t('f'), OP('('), OP(')'), OP(':'), tok(Token.NEWLINE), tok(Token.INDENT), tok(Token.NEWLINE)],
      ...[KW('pass'), tok(Token.NEWLINE), tok(Token.NEWLINE), tok(Token.DEDENT), tok(Token.END)],
    ];
    expect(dumpOf(tokens)).toBe(upstreamDump('defEmpty'));
  });

  it('refuses a starred assignment target (PyParser.java:609-610)', () => {
    const starred = new Ast.Starred(4, 2, new Ast.Name(4, 3, 'a'));
    expect(() => setContext(starred, Ast.Ctx.Store)).toThrowError(
      'starred assignment targets are not supported (line 4, column 3)',
    );
  });

  it('keeps a trailing lone backslash of a literal body (PyParser.java:1413-1416)', () => {
    expect(unescape('a\\', tok(Token.STRING))).toBe('a\\');
  });
});
