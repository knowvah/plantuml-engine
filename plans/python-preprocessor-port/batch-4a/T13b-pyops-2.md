# T13b: `PyOps` part 2

**Read** (pin): the rest of `PyOps.java`: attribute get/set/delete, descriptors and bound methods, iteration
protocol, call dispatch helpers, `str`/`repr` of every type (list, dict, set, tuple, float repr via `Fmt` if the Java
calls it), indexing and slicing, `contains`, `len`.

## Steps
1. Remaining `PyOps-*.ts` parts. `repr` of a float: port whatever the Java calls (likely `Fmt`); if that is T16, leave
   a placeholder and list the scripts it blocks.
2. Replace the remaining `unported: PyOps.*` placeholders.
3. Remove scripts that now pass from the ratchet list.

## Acceptance
- Given `repr({'a': [1, (2,)]})`, then `{'a': [1, (2,)]}`.
- Given `'abc'[::-1]`, then `'cba'`; given `[1,2,3][5]`, then `IndexError: list index out of range` (upstream text).
- Given an instance attribute miss, then upstream's `AttributeError` text.

Observability: N/A. Rollback: Reversible.
