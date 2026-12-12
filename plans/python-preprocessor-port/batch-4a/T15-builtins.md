# T15: `Builtins`

**Read** (pin, whole): `Builtins.java` (744). `PYTHON_STDFUNCTIONS.md` (the documented builtins).

## Steps
1. `Builtins.ts` + parts. `print` writes through `Interp.write`. `hash()` returns what the Java returns (T3).
   `sorted`/`list.sort` stability and key handling as the Java implements it (port its algorithm or prove
   `Array.prototype.sort` (stable) gives the same result for its comparator; journal which).
2. Remove scripts that now pass from the ratchet list; journal the count (most `go/` and `language/` scripts should
   pass from here).

## Acceptance
- Given `print(1, 'a', None, sep='-')`, then `1-a-None\n`.
- Given `sorted([3, 1, 2], key=lambda x: -x)`, then `[3, 2, 1]`.
- Given `int('12', 16)`, then `18`; `int('x')`, then upstream's `ValueError` text.

Observability: N/A. Rollback: Reversible.
