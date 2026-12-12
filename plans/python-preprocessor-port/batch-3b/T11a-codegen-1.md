# T11a: `Op`, `Code`, `CodeGen` part 1

**Read** (pin, whole): `Op.java` (227), `Code.java` (127), then `CodeGen.java:1-485` (`compile` :12, emit and jump
helpers, constants and names, `genModule` :237, cells, function and lambda bodies, comprehensions :263-315,
`makeFunction` :315, decorators, `classDef` :380, `mangle` :427, `qualname` :439, `finish` :450).

## Steps
1. `Op`: one exported `const` per opcode with the Java value; any name table `Op` has for dumps.
2. `Code`: field for field. `CodeGen.constIndex` keys on `List<Object>` (`CodeGen.java:51`): use a key that gives
   Java `List.equals` semantics (T3 helpers), not identity.
3. `CodeGen` class and part 1 in `CodeGen.ts` / `CodeGen-defs.ts`.
4. Tests: compile tiny programs and assert instruction sequences (opcode names and args) you derive by tracing the
   Java by hand for those inputs; keep them few and small.

## Acceptance
- Given `x = 1`, then the module code is the `LOAD_CONST`/`STORE_*`/return sequence the Java emits (traced and quoted
  in the test comment with `CodeGen.java` lines).
- Given equal constants `(1, 2)` twice, then one constant slot.
- Given a nested function using an outer local, then `LOAD_CLOSURE`/cell setup as `makeFunction` emits it.

Observability: N/A. Rollback: Reversible.
