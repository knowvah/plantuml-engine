# T12: `Interp`

**Read** (pin, whole): `Interp.java` (1105). D4, D5, D6. `Code.java`, `Op.java` again for operand encoding.

## Steps
1. `Interp.ts`: the class, its fields (`globals`, `builtins`, `modules`, `handled`, `frames`, `pcs`, steps, depth,
   limits), the public API in the batch overview, `callGeneric`, `instantiate`, `invoke`, `bind`, `execute`,
   `findHandler`, `excMatches`, `toRaise` (`Interp.java:1-507`). `globals`/`builtins`/`modules` are `HashMap`s: decide
   per T3's journal list whether any iteration is observable.
2. `Interp-run.ts` (and more parts as needed): the dispatch loop of `run` (`Interp.java:507` on). One handler per
   `case Op.X`, in a table indexed by opcode; the frame record carries `pc`, `sp`, the value stack and locals. The
   loop keeps upstream's step counting (`tick`), the exception path to `findHandler`, and `pcs[depth]` updates in the
   same order. Each handler cites its `case` lines.
3. Default clock `DEFAULT_CLOCK` (`src/core/clock.ts`); `currentTimeMillis()` reads the injected clock.
4. Replace the T1 ratchet stub with a real runner (`new Interp(append).run(source, name)`), as `PyScriptsTest.run`.
   Remove every script that now passes from the list (expect few: builtins are T15).
5. Tests: limits (`ExecutionLimitError` at `maxSteps`, `RecursionError` at depth, caught by `except RecursionError`:
   `PyScriptsTest.callDepthIsLimitedAndCatchable`), a bare `raise` re-raises the handled exception, every opcode
   reached at least once by a small program (coverage).

## Acceptance
- Given `def f(n):\n    return f(n + 1)\ntry:\n    f(0)\nexcept RecursionError:\n    print('caught')\n`, then output
  `caught\n` (once `print` exists in T15; until then assert through a test builtin).
- Given `setMaxSteps(100)` and an infinite loop, then the upstream `ExecutionLimitError` message.
- Given each `Op` constant, then the table has a handler (a test iterates `Op`).

Observability: N/A. Rollback: Reversible.
