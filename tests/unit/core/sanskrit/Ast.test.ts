import { describe, expect, it } from 'vitest';
import * as Ast from '../../../../src/core/sanskrit/Ast.js';
import { AstDump } from '../../../../src/core/sanskrit/AstDump.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { UPSTREAM_DUMPS } from './Ast.expected.js';

// Expected dumps come from upstream's `PyParser.parse` + `AstDump.dump` on
// JDK 21 (Ast.expected.ts); the trees are built here by hand, node by node,
// so that every class of Ast and every branch of AstDump is exercised without
// the parser (T9).
const name = (id: string): Ast.Name => new Ast.Name(1, 0, id);
const int = (v: number): Ast.Constant => new Ast.Constant(1, 0, BigInt(v));
const str = (v: string): Ast.Constant => new Ast.Constant(1, 0, v);
const expr = (e: Ast.Expr): Ast.ExprStmt => new Ast.ExprStmt(1, 0, e);
const pass = (): Ast.Pass => new Ast.Pass(1, 0);
const withCtx = <T extends Ast.CtxExpr>(e: T, ctx: Ast.Ctx): T => {
  e.ctx = ctx;
  return e;
};
const store = <T extends Ast.CtxExpr>(e: T): T => withCtx(e, Ast.Ctx.Store);
const tuple = (...elts: Ast.Expr[]): Ast.TupleExpr => new Ast.TupleExpr(1, 0, elts);
const bin = (l: Ast.Expr, op: Ast.Operator, r: Ast.Expr): Ast.BinOp => new Ast.BinOp(1, 0, l, op, r);
const arg = (a: string): Ast.Arg => new Ast.Arg(1, 0, a);
const module = (...body: Ast.Stmt[]): Ast.Module => new Ast.Module(1, 0, body);
const comp = (target: Ast.Expr, iter: Ast.Expr, ifs: Ast.Expr[] = []): Ast.Comprehension =>
  new Ast.Comprehension(1, 0, store(target as Ast.CtxExpr), iter, ifs);
const noArgs: Ast.ArgumentsInit = {
  args: [],
  vararg: undefined,
  kwonlyargs: [],
  kwDefaults: [],
  kwarg: undefined,
  defaults: [],
};

describe('AstDump of a hand-built tree', () => {
  it('s1: an assignment of a sum', () => {
    const tree = module(new Ast.Assign(1, 0, [store(name('x'))], bin(int(1), Ast.Operator.Add, int(2))));
    expect(AstDump.dump(tree)).toBe(UPSTREAM_DUMPS['s1']);
  });

  it('s2: functions, parameters, a class and a lambda', () => {
    const f = new Ast.FunctionDef(1, 0, {
      name: 'f',
      args: new Ast.Arguments(1, 0, {
        args: [arg('a'), arg('b')],
        vararg: arg('args'),
        kwonlyargs: [arg('c'), arg('d')],
        kwDefaults: [undefined, int(2)],
        kwarg: arg('kw'),
        defaults: [int(1)],
      }),
      body: [new Ast.Return(1, 0, name('a'))],
      decorators: [name('dec')],
    });
    const g = new Ast.FunctionDef(1, 0, {
      name: 'g',
      args: new Ast.Arguments(1, 0, { ...noArgs, kwonlyargs: [arg('k')], kwDefaults: [undefined] }),
      body: [new Ast.Return(1, 0, undefined)],
      decorators: [],
    });
    const c = new Ast.ClassDef(1, 0, { name: 'C', bases: [name('B'), name('D')], body: [pass()], decorators: [] });
    const lambda = new Ast.Lambda(
      1,
      0,
      new Ast.Arguments(1, 0, { ...noArgs, args: [arg('x'), arg('y')], defaults: [int(1)] }),
      name('x'),
    );
    const tree = module(f, g, c, new Ast.Assign(1, 0, [store(name('f'))], lambda));
    expect(AstDump.dump(tree)).toBe(UPSTREAM_DUMPS['s2']);
  });

  it('s3: if, while, for, augmented assignment, del, break and continue', () => {
    const ifs = new Ast.If(1, 0, name('a'), [pass()], [new Ast.If(1, 0, name('b'), [pass()], [pass()])]);
    const loop = new Ast.While(
      1,
      0,
      name('c'),
      [
        new Ast.AugAssign(1, 0, store(name('x')), Ast.Operator.Add, int(1)),
        new Ast.Break(1, 0),
        new Ast.Continue(1, 0),
      ],
      [pass()],
    );
    const forLoop = new Ast.For(1, 0, {
      target: store(tuple(store(name('i')), store(name('j')))),
      iter: name('z'),
      body: [new Ast.Delete(1, 0, [withCtx(name('i'), Ast.Ctx.Del)])],
      orelse: [pass()],
    });
    expect(AstDump.dump(module(ifs, loop, forLoop))).toBe(UPSTREAM_DUMPS['s3']);
  });

  it('s4: try, raise, assert, imports, global, nonlocal and a call', () => {
    const handlers = [
      new Ast.ExceptHandler(1, 0, tuple(name('A'), name('B')), 'e', [new Ast.Raise(1, 0, undefined, undefined)]),
      new Ast.ExceptHandler(1, 0, undefined, undefined, [new Ast.Assert(1, 0, name('x'), str('m'))]),
    ];
    const tree = module(
      new Ast.Try(1, 0, [new Ast.Raise(1, 0, name('E'), name('F'))], handlers, [pass()]),
      new Ast.Import(1, 0, [new Ast.Alias(1, 0, 'a.b', 'c'), new Ast.Alias(1, 0, 'd', undefined)]),
      new Ast.ImportFrom(1, 0, 'm', [new Ast.Alias(1, 0, 'n', 'o'), new Ast.Alias(1, 0, 'p', undefined)]),
      new Ast.Global(1, 0, ['g', 'h']),
      new Ast.Nonlocal(1, 0, ['q']),
      expr(new Ast.Call(1, 0, name('f'), [name('x')], [])),
    );
    expect(AstDump.dump(tree)).toBe(UPSTREAM_DUMPS['s4']);
  });

  it('s5: expressions, comprehensions, calls, f-strings, slices and constants', () => {
    const gen = [comp(name('x'), name('y'))];
    const call = new Ast.Call(
      1,
      0,
      name('f'),
      [int(1), new Ast.Starred(1, 0, name('a'))],
      [new Ast.Keyword(1, 0, 'k', int(2)), new Ast.Keyword(1, 0, undefined, name('kw'))],
    );
    const spec = new Ast.JoinedStr(1, 0, [str('>'), new Ast.FormattedValue(1, 0, name('w'), -1, undefined)]);
    const slice = (l?: Ast.Expr, u?: Ast.Expr, s?: Ast.Expr): Ast.Slice => new Ast.Slice(1, 0, l, u, s);
    const exprs: Ast.Expr[] = [
      new Ast.BoolOp(1, 0, Ast.BoolOperator.Or, [
        new Ast.BoolOp(1, 0, Ast.BoolOperator.And, [name('a'), name('b')]),
        new Ast.UnaryOp(1, 0, Ast.UnaryOperator.Not, name('c')),
      ]),
      bin(
        new Ast.UnaryOp(1, 0, Ast.UnaryOperator.USub, name('x')),
        Ast.Operator.Add,
        new Ast.UnaryOp(1, 0, Ast.UnaryOperator.Invert, name('y')),
      ),
      new Ast.IfExp(1, 0, name('u'), name('t'), name('v')),
      new Ast.SetExpr(1, 0, [int(1), int(2)]),
      new Ast.DictExpr(1, 0, [int(1), int(3)], [int(2), int(4)]),
      new Ast.ListComp(1, 0, name('x'), [comp(name('x'), name('y'), [name('z')])]),
      new Ast.GeneratorExp(1, 0, name('x'), gen),
      new Ast.SetComp(1, 0, name('x'), [comp(name('x'), name('y'))]),
      new Ast.DictComp(1, 0, name('k'), name('v'), [comp(tuple(store(name('k')), store(name('v'))), name('w'))]),
      new Ast.Compare(
        1,
        0,
        name('a'),
        [Ast.CmpOperator.Lt, Ast.CmpOperator.LtE, Ast.CmpOperator.IsNot, Ast.CmpOperator.NotIn],
        [name('b'), name('c'), name('d'), name('e')],
      ),
      call,
      new Ast.JoinedStr(1, 0, [new Ast.FormattedValue(1, 0, name('x'), 114, spec)]),
      new Ast.Subscript(1, 0, new Ast.Attribute(1, 0, name('x'), 'y'), slice(int(1), int(2), int(3))),
      new Ast.Subscript(1, 0, name('a'), slice()),
      tuple(int(1), int(2)),
      new Ast.ListExpr(1, 0, [int(1), int(2)]),
      tuple(
        new Ast.Constant(1, 0, undefined),
        new Ast.Constant(1, 0, true),
        new Ast.Constant(1, 0, new PyFloat(1.5)),
        new Ast.Constant(1, 0, false),
      ),
      str('a"b\\c\né\u{1f600}'),
    ];
    expect(AstDump.dump(module(...exprs.map(expr)))).toBe(UPSTREAM_DUMPS['s5']);
  });

  it('s6: every binary operator and a chained comparison', () => {
    const O = Ast.Operator;
    const arith = bin(
      bin(bin(name('a'), O.FloorDiv, bin(name('b'), O.Pow, name('c'))), O.Mod, name('d')),
      O.Sub,
      bin(bin(name('e'), O.Mult, name('f')), O.Div, name('g')),
    );
    const shifted = bin(bin(arith, O.LShift, name('h')), O.RShift, name('i'));
    const bits = bin(bin(shifted, O.BitAnd, name('j')), O.BitOr, bin(name('k'), O.BitXor, name('l')));
    const cmp = new Ast.Compare(
      1,
      0,
      name('m'),
      [Ast.CmpOperator.Eq, Ast.CmpOperator.NotEq, Ast.CmpOperator.Gt, Ast.CmpOperator.GtE, Ast.CmpOperator.In],
      [name('n'), name('o'), name('p'), name('q'), name('r')],
    );
    expect(AstDump.dump(module(expr(bits), expr(cmp)))).toBe(UPSTREAM_DUMPS['s6']);
  });
});

describe('AstDump scalars', () => {
  // Expected values: upstream's AstDump on `new Ast.Constant(1, 0, v)`, JDK 21.
  const dumpOf = (v: Ast.ConstantValue): string => AstDump.dump(new Ast.Constant(1, 0, v));

  it.each([
    ['', 'Constant(value="")'],
    ['a\u0000b\u001f\u007f', 'Constant(value="a\\u{0}b\\u{1f}\\u{7f}")'],
    ['\ud83d', 'Constant(value="\\u{d83d}")'],
    ['\ud83dx', 'Constant(value="\\u{d83d}")'],
    ['\ude00', 'Constant(value="\\u{de00}")'],
    ['😀', 'Constant(value="\\u{1f600}")'],
    ['quote" back\\', 'Constant(value="quote\\" back\\\\")'],
  ])('dumps the string %j', (s, expected) => {
    expect(dumpOf(s)).toBe(`${expected}\n`);
  });

  it.each([
    [NaN, 'float:7ff8000000000000'],
    [-0, 'float:8000000000000000'],
    [1e300, 'float:7e37e43c8800759c'],
    [Infinity, 'float:7ff0000000000000'],
    [5e-324, 'float:0000000000000001'],
    [0.1, 'float:3fb999999999999a'],
  ])('dumps the float %s as its IEEE bits', (d, expected) => {
    expect(dumpOf(new PyFloat(d))).toBe(`Constant(value=${expected})\n`);
  });

  it('dumps ints, booleans and None', () => {
    expect(dumpOf(9223372036854775807n)).toBe('Constant(value=9223372036854775807)\n');
    expect(dumpOf(-5n)).toBe('Constant(value=-5)\n');
    expect(dumpOf(true)).toBe('Constant(value=True)\n');
    expect(dumpOf(false)).toBe('Constant(value=False)\n');
    expect(dumpOf(undefined)).toBe('Constant(value=None)\n');
  });

  it('dumps a node with an int field and a node with none', () => {
    expect(AstDump.dump(new Ast.ImportFrom(1, 0, 'm', []))).toBe('ImportFrom(module="m", names=[], level=0)\n');
    expect(AstDump.dump(new Ast.Pass(1, 0))).toBe('Pass\n');
  });

  it('refuses a value that is no scalar', () => {
    const bad = new Ast.Constant(1, 0, {} as unknown as Ast.ConstantValue);
    expect(() => AstDump.dump(bad)).toThrowError('cannot dump object');
  });
});

describe('Ast nodes', () => {
  it('prints a node as its dump', () => {
    expect(String(int(7))).toBe('Constant(value=7)\n');
  });

  it('keeps the position of a node', () => {
    const n = new Ast.Name(3, 9, 'q');
    expect([n.line, n.col, n.type()]).toEqual([3, 9, 'Name']);
  });

  it('starts a target in the Load context and lets the parser change it', () => {
    const n = name('x');
    expect(n.ctx).toBe(Ast.Ctx.Load);
    n.ctx = Ast.Ctx.Del;
    expect(n.fields()).toEqual(['id', 'x', 'ctx', Ast.Ctx.Del]);
  });

  it('names the function each comprehension compiles to and gives its element', () => {
    const g = [comp(name('x'), name('y'))];
    const elt = name('e');
    const list = new Ast.ListComp(1, 0, elt, g);
    const gexp = new Ast.GeneratorExp(1, 0, elt, g);
    const set = new Ast.SetComp(1, 0, elt, g);
    const dict = new Ast.DictComp(1, 0, name('k'), name('v'), g);
    expect([list, gexp, set, dict].map((c) => c.scopeName())).toEqual([
      '<listcomp>',
      '<genexpr>',
      '<setcomp>',
      '<dictcomp>',
    ]);
    expect([list.getElt(), gexp.getElt(), set.getElt(), dict.getElt()]).toEqual([elt, elt, elt, undefined]);
  });

  it('gives the node names CPython gives, where they differ from the class', () => {
    expect(expr(name('x')).type()).toBe('Expr');
    expect(new Ast.SetExpr(1, 0, []).type()).toBe('Set');
    expect(new Ast.DictExpr(1, 0, [], []).type()).toBe('Dict');
    expect(new Ast.ListExpr(1, 0, []).type()).toBe('List');
    expect(tuple().type()).toBe('Tuple');
    expect(new Ast.Alias(1, 0, 'a', undefined).type()).toBe('alias');
    expect(arg('a').type()).toBe('arg');
    expect(new Ast.Keyword(1, 0, 'k', int(1)).type()).toBe('keyword');
    expect(comp(name('x'), name('y')).type()).toBe('comprehension');
  });

  it('has the enum constants by name', () => {
    expect(Ast.Ctx.Store.name()).toBe('Store');
    expect(String(Ast.Operator.FloorDiv)).toBe('FloorDiv');
    expect(Ast.CmpOperator.IsNot.enumType).toBe('CmpOperator');
    expect(Ast.UnaryOperator.UAdd.name()).toBe('UAdd');
  });

  it('keeps ImportFrom at level 0', () => {
    expect(new Ast.ImportFrom(1, 0, 'm', []).level).toBe(0);
  });
});
