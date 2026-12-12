/**
 * `Interp.compile` without the interpreter (lexer, parser, resolver, code
 * generator; Interp.java:141), reported the way the upstream drivers print it.
 */
import { CodeGen } from '../../src/core/sanskrit/CodeGen.js';
import { PyParser } from '../../src/core/sanskrit/PyParser.js';
import { PySyntaxError } from '../../src/core/sanskrit/PySyntaxError.js';

/** The `Code.disassemble()` listing of a source, or `ERROR line L col C | message` for its syntax error. */
export function compileOutcome(source: string): string {
  try {
    return CodeGen.compile(PyParser.parse(source), 't.py').disassemble();
  } catch (e) {
    if (!(e instanceof PySyntaxError)) throw e;
    return `ERROR line ${e.line} col ${e.col} | ${e.detail}`;
  }
}
