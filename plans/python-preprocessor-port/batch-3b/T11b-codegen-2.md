# T11b: `CodeGen` part 2

**Read** (pin): `CodeGen.java:485-1176` (`statements` :485, `statement` :490, `assign`/`store`/`storeSequence`/
`delete`, `binOp` :642, `augAssign`, `if`/`while`/`for`/`assert`/`raise`/`try` :711-858, `expression` :877,
`displayElements`, `unary`, `compareOp`/`compare`, `call` :1117).

## Steps
1. `CodeGen-statements.ts`, `CodeGen-expressions.ts`; split `statement` and `expression` per D4 at their node-kind
   branches.
2. `tryStatement`'s handler table and `finally` duplication exactly as the Java builds them.
3. Tests as T11a: a handful of traced sequences (`try/except/finally`, `for … else`, chained comparison, call with
   `*args`/`**kw`).

## Acceptance
- Given `a < b < c`, then the DUP/ROT/jump sequence the Java emits (traced).
- Given `try: f()\nfinally: g()`, then the handler entries and the duplicated `finally` body as the Java builds them.
- Given every `Ast` statement and expression node, then `CodeGen` has a branch for it (coverage ≥ 90%).

Observability: N/A. Rollback: Reversible.
