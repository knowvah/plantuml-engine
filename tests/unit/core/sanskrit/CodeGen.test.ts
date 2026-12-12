/**
 * `Op`, `Code` and `CodeGen` part 1 (T11a). Expected values come from the
 * upstream classes compiled at b066ee08c and run on JDK 21: the instruction
 * listings (`Code.disassemble()`), the opcode tables and the emission errors,
 * never what this port prints.
 */
import { describe, expect, it } from 'vitest';
import * as Ast from '../../../../src/core/sanskrit/Ast.js';
import { BUILD_CLASS } from '../../../../src/core/sanskrit/Builtins-build-class.js';
import { CodeGen } from '../../../../src/core/sanskrit/CodeGen.js';
import { Label } from '../../../../src/core/sanskrit/CodeGen-labels.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyParser } from '../../../../src/core/sanskrit/PyParser.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { compileOutcome } from '../../../helpers/sanskrit-compile.js';
import { Resolver } from '../../../../src/core/sanskrit/Resolver.js';
import { CODEGEN_DEFS_CASES } from './CodeGen.defs.expected.js';
import { OP_ARGS, OP_ROWS, OP_UNKNOWN_MESSAGE } from './Op.expected.js';

describe('Op', () => {
  it('has the opcode, name, jump flag and stack effect of every opcode', () => {
    const rows = [];
    for (let op = 0; op < Op.COUNT; op++) {
      const effects = OP_ARGS.map((a) => Op.effect(op, a)).join(',');
      rows.push(`${op} ${Op.NAMES[op]} jump=${Op.isJump(op)} effect=${effects}`);
    }
    expect(rows).toEqual(OP_ROWS);
  });

  it('throws for an opcode with no entry', () => {
    expect(() => Op.effect(Op.COUNT, 0)).toThrow(OP_UNKNOWN_MESSAGE);
    expect(() => Op.effect(200, 0)).toThrow('opcode 200');
  });

  it('keeps the numeric values the interpreter dispatches on', () => {
    expect([Op.NOP, Op.LOAD_CONST, Op.BINARY_OP, Op.JUMP, Op.CALL, Op.MAKE_FUNCTION, Op.DELETE_GLOBAL_Q]).toEqual([
      0, 6, 19, 43, 50, 53, 67,
    ]);
    expect([Op.BIN_ADD, Op.BIN_XOR, Op.INPLACE, Op.CMP_EQ, Op.CMP_GE]).toEqual([0, 11, 0x100, 0, 5]);
  });
});

describe('CodeGen listings, as upstream compiles them', () => {
  it('has the cases', () => {
    expect(CODEGEN_DEFS_CASES).toHaveLength(44);
  });

  it.each(CODEGEN_DEFS_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(compileOutcome(c.source).replace(/\n$/, '')).toBe(c.expected.replace(/\n$/, ''));
  });
});

describe('the acceptance facts of T11a', () => {
  it('compiles x = 1 to LOAD_CONST, STORE_GLOBAL, None, RETURN (CodeGen.java:237-241,490-586)', () => {
    const code = CodeGen.compile(PyParser.parse('x = 1\n'), 't.py');
    expect(Array.from(code.code, (w) => [Op.NAMES[w & 0xff], w >>> 8])).toEqual([
      ['LOAD_CONST', 0],
      ['STORE_GLOBAL', 0],
      ['LOAD_CONST', 1],
      ['RETURN', 0],
    ]);
    expect(code.consts.map(String)).toEqual(['1', 'None']);
    expect(code.names).toEqual(['x']);
    expect(code.maxStack).toBe(2);
    expect(code.isModule).toBe(true);
  });

  it('gives one constant slot to equal constants', () => {
    const code = CodeGen.compile(PyParser.parse('x = 1\ny = 1\nz = 2\nw = 2\n'), 't.py');
    expect(code.consts.map(String)).toEqual(['1', '2', 'None']);
  });

  it('loads the cell of a captured local, with the closure tuple of makeFunction', () => {
    const outer = CodeGen.compile(PyParser.parse('def f():\n    x = 1\n    def g():\n        return x\n'), 't.py');
    const f = outer.consts[0] as { code: Int32Array; consts: unknown[] };
    const ops = Array.from(f.code, (w) => Op.NAMES[w & 0xff]);
    expect(ops.slice(0, 7)).toEqual([
      'MAKE_CELL',
      'LOAD_CONST',
      'STORE_CELL',
      'LOAD_CLOSURE',
      'BUILD_TUPLE',
      'LOAD_CONST',
      'MAKE_FUNCTION',
    ]);
    expect(Array.from(f.code).at(6)! >>> 8).toBe(4);
  });
});

describe('CodeGen constants (CodeGen.java:147-162)', () => {
  const generator = (): CodeGen => new CodeGen(Resolver.resolve(new Ast.Module(1, 0, [])), '<module>', 't.py');

  it('identifies a constant by its class and value, a float by its bits', () => {
    const g = generator();
    const nan = new PyFloat(Number.NaN);
    const seq = [
      1,
      true,
      new PyFloat(1),
      's',
      PyStr.of('s'),
      PyNone.NONE,
      new PyTuple(['a', 'b']),
      new PyTuple(['a', 'b']),
      new PyTuple(['a']),
      PyTuple.EMPTY,
      new PyTuple([]),
      new PyFloat(0),
      new PyFloat(-0),
      nan,
      new PyFloat(Number.NaN),
      1,
      false,
      new PyFloat(1),
      's',
      't',
      -5,
      0,
      true,
    ];
    expect(seq.map((c) => g.constant(c))).toEqual([
      0, 1, 2, 3, 4, 5, 6, 6, 7, 8, 8, 9, 10, 11, 11, 0, 12, 2, 3, 13, 14, 15, 1,
    ]);
  });

  it('stores a str constant as a PyStr and the others as they are', () => {
    const g = generator();
    g.constant('s');
    g.constant(BUILD_CLASS);
    g.constant(BUILD_CLASS);
    const code = g.finish();
    expect(code.consts).toHaveLength(2);
    expect(code.consts[0]).toBeInstanceOf(PyStr);
    expect(code.consts[1]).toBe(BUILD_CLASS);
  });
});

describe('CodeGen emission (CodeGen.java:78-145)', () => {
  const generator = (): CodeGen => new CodeGen(Resolver.resolve(new Ast.Module(1, 0, [])), '<module>', 't.py');

  it('rejects an argument that does not fit 24 bits', () => {
    expect(() => generator().emit(Op.LOAD_CONST, 0x1000000)).toThrow('program too large (line 1, column 1)');
    expect(() => generator().emit(Op.LOAD_CONST, -1)).toThrow('program too large (line 1, column 1)');
    expect(() => generator().emit(Op.LOAD_CONST, 0xffffff)).not.toThrow();
  });

  it('rejects two jumps to a label at different depths', () => {
    const g = generator();
    const l = new Label();
    g.emit(Op.LOAD_CONST);
    g.emitJump(Op.JUMP_IF_FALSE, l);
    g.emit(Op.LOAD_CONST);
    g.emit(Op.LOAD_CONST);
    expect(() => g.emitJump(Op.JUMP_IF_FALSE, l)).toThrow('stack depth mismatch at line 1: 0 / 1');
  });

  it('rejects binding a label at another depth than the jumps to it', () => {
    const g = generator();
    const l = new Label();
    g.emit(Op.LOAD_CONST);
    g.emitJump(Op.JUMP_IF_FALSE, l);
    g.emit(Op.LOAD_CONST);
    expect(() => g.bind(l)).toThrow('stack depth mismatch binding label at line 1: 0 / 1');
  });

  it('resumes at a label bound after an instruction that does not fall through', () => {
    const g = generator();
    const l = new Label();
    g.emit(Op.LOAD_CONST);
    g.emitJump(Op.JUMP_IF_FALSE_KEEP, l);
    g.emit(Op.RETURN);
    expect(g.reachable).toBe(false);
    g.bind(l);
    g.emit(Op.LOAD_CONST);
    expect([g.depth, g.reachable]).toEqual([2, true]);
  });

  it('emits nothing while the code is unreachable', () => {
    const g = generator();
    g.emit(Op.LOAD_CONST);
    g.emit(Op.RETURN);
    g.emit(Op.LOAD_CONST);
    g.emitJump(Op.JUMP, new Label());
    expect(g.size).toBe(2);
  });

  it('patches a backward and a forward jump to the position of the label', () => {
    const g = generator();
    const back = new Label();
    g.bind(back);
    g.loadConst(7);
    g.emit(Op.POP);
    g.emitJump(Op.JUMP, back);
    expect(g.finish().disassemble()).toBe(
      'code <module> (slots=0, stack=2, args=0)\n' +
        '   0  line 1    LOAD_CONST          0  (7)\n' +
        '   1  line 1    POP                 0\n' +
        '   2  line 1    JUMP                0\n',
    );
    const h = generator();
    const fwd = new Label();
    h.loadConst(7);
    h.emitJump(Op.JUMP_IF_TRUE_KEEP, fwd);
    h.loadConst(7);
    h.bind(fwd);
    expect(h.finish().disassemble()).toBe(
      'code <module> (slots=0, stack=2, args=0)\n' +
        '   0  line 1    LOAD_CONST          0  (7)\n' +
        '   1  line 1    JUMP_IF_TRUE_KEEP   3\n' +
        '   2  line 1    LOAD_CONST          0  (7)\n',
    );
  });
});
