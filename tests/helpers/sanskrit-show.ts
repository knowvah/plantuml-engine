/**
 * A neutral printer of interpreter values, independent of `PyOps.str`: the text
 * `print` gives for the values the programs use, so a test can check a value
 * without going through the code under test. A top-level str is bare, a str
 * inside a container is quoted; an exception prints its one argument. Not a
 * port of anything.
 */
import { PyDict } from '../../src/core/sanskrit/PyDict.js';
import { PyFloat } from '../../src/core/sanskrit/PyFloat.js';
import { PyException } from '../../src/core/sanskrit/PyException.js';
import { PyList } from '../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../src/core/sanskrit/PyNone.js';
import { PySet } from '../../src/core/sanskrit/PySet.js';
import { PyStr } from '../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../src/core/sanskrit/PyTuple.js';

function item(v: unknown): string {
  if (PyStr.is(v)) return `'${PyStr.text(v)}'`;
  return show(v);
}

/** A float as Python prints the ones the tests use: `2.0`, `3.5`, `inf`, `nan`; not a port of `Fmt.repr`. */
export function showFloat(d: number): string {
  if (Number.isNaN(d)) return 'nan';
  if (!Number.isFinite(d)) return d < 0 ? '-inf' : 'inf';
  return Number.isInteger(d) && Math.abs(d) < 1e16 ? d.toFixed(1) : String(d);
}

/** The text `print(v)` writes. */
export function show(v: unknown): string {
  if (PyStr.is(v)) return PyStr.text(v);
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v === PyNone.NONE) return 'None';
  if (v instanceof PyFloat) return showFloat(v.v);
  if (v instanceof PyException) return String(v.args[0]);
  if (v instanceof PyList) return `[${v.items.map(item).join(', ')}]`;
  if (v instanceof PyTuple) return `(${v.items.map(item).join(', ')}${v.items.length === 1 ? ',' : ''})`;
  if (v instanceof PySet) return `{${v.items().map(item).join(', ')}}`;
  if (v instanceof PyDict) return `{${[...v.map.values()].map((e) => `${item(e.key)}: ${item(e.value)}`).join(', ')}}`;
  return String(v);
}
