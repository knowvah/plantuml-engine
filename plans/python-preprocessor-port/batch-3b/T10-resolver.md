# T10: `Scope`, `Resolver`

**Read** (pin, whole): `Scope.java` (109), `Resolver.java` (457). Section 9 of `PYTHON_PREPROCESSOR.md` (`global`,
`nonlocal`, closures, classes).

## Steps
1. Port both; `Resolver` sets the same scope facts on the tree that `CodeGen` reads (fast locals, cells, free vars,
   globals).
2. Errors byte for byte (`nonlocal` at module level, name used before `global`, ...).
3. Tests: resolve small programs and assert the per-function sets (locals, cells, frees) by name.

## Acceptance
- Given `def f():\n    x = 1\n    def g():\n        return x\n`, then `x` is a cell of `f` and free in `g`.
- Given `nonlocal x` at module level, then upstream's exact message.
- Given a class body reading a module global, then the global, not a class-local.

Observability: N/A. Rollback: Reversible.
