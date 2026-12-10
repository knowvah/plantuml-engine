/**
 * The hint added to a legacy error on a line that would be a Python block
 * opener if it ended with a colon (section 6 of PYTHON_PREPROCESSOR.md).
 * `!if`, `!while` and `!else` exist in both languages, and a missing colon
 * makes the line legacy; its error is then confusing ("Unknown built-in
 * function len").
 *
 * @see PythonHint.java:35-79 at b066ee08c
 */
import { javaTrim } from '../java-number-format.js';
import { Interp } from '../sanskrit/Interp.js';
import { PyError } from '../sanskrit/PyError.js';
import { PySyntaxError } from '../sanskrit/PySyntaxError.js';
import { ExecutionLimitError } from '../sanskrit/ExecutionLimitError.js';
import type { StringLocated } from './StringLocated.js';

/** @see PythonHint.java:50 */
export const HINT = " (looks like Python, is the ':' missing?)";

/**
 * The hint for an error found on this line, or `undefined` (upstream's
 * `null`). Only called when there is an error.
 * @see PythonHint.java:55-72 `hint`
 */
export function hint(line: StringLocated): string | undefined {
  const type = line.getType();
  if (type !== 'IF' && type !== 'WHILE' && type !== 'ELSE') return undefined;
  const text = statement(line.getString());
  if (text.endsWith(':')) return undefined;
  // With the colon, does it read as Python? An else needs an if before it.
  const code = type === 'ELSE' ? `if x:\n    pass\n${text}:\n    pass\n` : `${text}:\n    pass\n`;
  try {
    Interp.compile(code, '<hint>');
    return HINT;
  } catch (e) {
    // Java's `catch (RuntimeException e)`: PySyntaxError, PyError and ExecutionLimitError are all of them
    // Code review: PythonHint.hint swallows only PySyntaxError, PyError and ExecutionLimitError; Java swallows every
    // RuntimeException. Revisit if Interp.compile starts throwing another error class.
    if (e instanceof PySyntaxError || e instanceof PyError || e instanceof ExecutionLimitError) return undefined;
    throw e;
  }
}

/**
 * The text of a "!" line without the bang and the blanks around.
 * @see PythonHint.java:74-78 `statement`
 */
function statement(line: string): string {
  const trimmed = javaTrim(line);
  return trimmed.startsWith('!') ? javaTrim(trimmed.substring(1)) : trimmed;
}
