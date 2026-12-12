# Decisions (ppp)

All ten were taken unattended on 2026-12-09 and are listed under "Auto-confirmed (unattended)" below with the
options rejected and the evidence. A finding that contradicts one is stop condition 3: amend this file with the date,
then halt.

| ID | Decision (one line) |
|---|---|
| D1 | `sanskrit` lives in `src/core/sanskrit/`, one module per Java class, upstream names. |
| D2 | A Python `int` is a JS `number`; a Python `float` is a port-only immutable `PyFloat`. |
| D3 | `PyDict`/`PySet` sit on a port-only `JavaLinkedHashMap` with Java `equals`/`hashCode` over `norm` keys. |
| D4 | Long methods meet the complexity hook by splitting at upstream boundaries only; `Interp.run` becomes an opcode handler table. |
| D5 | Java `long` arithmetic stays `number` where provably below 2^53, `bigint` elsewhere, each site commented. |
| D6 | The interpreter's clock and `puml.random` come from the existing render clock and seeded TIM random. |
| D7 | `TContext` is re-mirrored: chunks replace the body, the beside-body routing retires. |
| D8 | `TContext` reads the YAML header through `src/diagrams/yaml/` under a new layering `ALLOWLIST` entry. |
| D9 | `puml.edition` is `"jar"`; `puml.version` is the TIM `PLANTUML_VERSION` value. |
| D10 | Upstream's tests are copied into `tests/fixtures/python/`, vega SVG oracles re-rendered, and both suites run as shrink-only ratchets. |

## Auto-confirmed (unattended)

### D1: where the interpreter lives

- **Chosen:** `src/core/sanskrit/<Class>.ts`, one module per class of `src/main/java/sanskrit` (`Interp.ts`,
  `PyParser.ts`, ...). A file the hook would refuse (over 500 lines) is split into `<Class>.ts` plus
  `<Class>-<part>.ts` along upstream method groups; the class stays one `class` where Java has one (part files hold
  free functions taking the instance, each `@see Class.java:N`).
- **Rejected:** `src/sanskrit/` at the top level: `tests/architecture/layering.test.ts` and the catalog know only
  `src/core` and `src/diagrams`, and `net/atmp` already maps to `src/core/atmp/`. A JS Python implementation
  (Skulpt, Brython, Pyodide): none implements upstream's subset, its 32-bit ints (`PyInt.java:4-9`), its limits or its
  error messages, so no library forces a divergence (CLAUDE.md "A divergence exists only where a library forces it").
- **Evidence:** `src/core/atmp/` exists; `sanskrit` has no dependency outside `java.*` (imports surveyed at the pin:
  `java.util`, `java.math`).

### D2: value representation

- **Chosen:** Java `Integer` → `number` (always an int32: `PyInt` checks every result, `PyInt.java:22-41`);
  `Double` → `PyFloat` (port-only, `readonly v: number`, `@see` the Java sites that box a `Double`); `Boolean` →
  `boolean`; `String` → `string`; `PyNone.NONE` → a singleton; Java `null` → `undefined`. `instanceof Integer` reads
  `typeof x === 'number'`, `instanceof Double` reads `x instanceof PyFloat`, so each Java type test maps to one TS test.
- **Rejected:** float as `number` and int wrapped: ints dominate (loop counters, indices, `len`), so wrapping them
  costs more and changes more call sites. One untagged `number`: `1` and `1.0` print differently and are different
  keys before `norm` (`PyDict.java:43-48`); the distinction would be lost.

### D3: dict and set keys

- **Chosen:** a port-only `JavaLinkedHashMap<K, V>` (`src/core/sanskrit/JavaLinkedHashMap.ts`): Java `equals`/
  `hashCode` over the normalised key (`PyDict.norm`, `PyDict.java:29-75`): `number` and `string` by value, `PyFloat`
  by `Double.equals`/`Double.hashCode`, `PyTuple` structurally (`Arrays.equals`/`Arrays.hashCode`,
  `PyTuple.java:15-22`), `PyHashKey` by its `__hash__` then `__eq__` (`PyHashKey.java:22-29`), other objects by
  identity. Iteration is insertion order, as `LinkedHashMap`. `java-hash.ts` ports `String.hashCode`,
  `Integer.hashCode`, `Double.hashCode`, `Arrays.hashCode` (also what `hash()` returns, if `Builtins` uses them).
- **Plain `HashMap`s** (`Interp.globals`, `PyModule.members`, `Methods` tables, kwargs maps: `Interp.java:23-25,174,
  1004`, `Methods.java:43,493,721`): where the Java iteration order is observable in output or an error message,
  replay it (the `src/core/java-hash-set.ts` mechanism); otherwise a TS `Map` with a comment stating why the order is
  unobservable.
- **Rejected:** canonical-string keys (`'f:1.5'`): `PyHashKey` needs a user `__eq__` call, which no string encodes.
  Plain `Map` everywhere: identity keys break tuples and `1 == 1.0`.

### D4: the complexity hook

- **Chosen:** the hook (`~/.claude/hooks/check-complexity.py`) exempts nothing in this repository, and new files have
  no baseline. So: `Interp.run`'s `switch (ins & 0xff)` (`Interp.java:507` onward, ~70 arms) becomes a handler table
  indexed by opcode, each handler the arm's statements transcribed, with a mutable frame record (`code`, `f`,
  `globals`, `pc`, `sp`, stack) whose mutation contract is documented on the type. Every other method over a limit is
  split only at upstream statement boundaries into helpers named `<method>_<part>`, each `@see` its line range.
  No arm or branch is merged, reordered or dropped.
- **Rejected:** one long function: the hook blocks it, and `#lizard forgives` fails on large functions with nested
  closures (`.agent-notes/N16-lizard-forgive-nested-closures.md`). Asking the user to list `src/core/sanskrit/` in
  `~/.claude/hooks/complexity-ignore` (as `src/core/math/ASCIIMathTeXImg.ts` is): it needs a write outside the
  repository, which this run may not make. The split is reversible if the user later prefers that.

### D5: Java `long` arithmetic

- **Chosen:** `PyInt` computes `(long) x op y` and checks the int32 range (`PyInt.java:56-62`). In JS, an int32 sum,
  difference or product is either exact or already outside int32 (a product above 2^53 is far outside it), so
  `number` arithmetic plus the same range test gives the same answer. Bit shifts never use JS `<<`/`>>` where Java uses
  `long`. Use `bigint` only where a Java `long` can exceed 2^53 and its exact value matters (step and memory counters
  up to `200000000L` fit in a `number`). Comment each such site with the bound.
- **Rejected:** `bigint` everywhere: slow, and it changes every comparison.

### D6: clock and random

- **Chosen:** `Interp` takes a clock; standalone, it is `DEFAULT_CLOCK` (`src/core/clock.ts`, instant 0). `TContext`
  hands `PythonRunner` the render clock, the one `%now` reads. `puml.random` draws from the TIM environment's seeded
  random, as `%random` does (`PythonRunner.java` `random` → `RandomFunction.nextInt`; port `RandomFunction.ts:39`).
- **Rejected:** `Date.now()`/`Math.random()`: CLAUDE.md "No `Date.now()`/`Math.random()` in rendering paths". This is
  the existing seam, not a new divergence (gantt-engine-port D3a, `clock.ts:1-20`).

### D7: TContext re-mirror

- **Chosen:** `buildCodeIterator` iterates `collapsePython(body, ftype)` (`TContext.java:224-226`), so a chunk reaches
  `executeOneLineNotSafe` as one `PYTHON` line (`:353-367`) and runs through `executePython` (`:574-586`) or its
  `legacyLines`. The port-only `chunkOfLine`, `EaterAffectation`'s `ranAsPython` and `CodeIteratorAffectation`'s
  Python arm retire, as `.agent-notes/py3032-legacy-assignment-2026-11.md` foresaw. `TContextPython.ts` stays as the
  split file holding TContext's Python half (`python()`, `legacyLines`, `isPythonDiagram`, `isInText`,
  `executePython`, `interpolatePython`, `addExpandingMacros`, `parseYamlHeader`, `withPythonHint`), because
  `TContext.ts` is already 483 lines.
- **Rejected:** keeping the beside-body routing and calling the interpreter from `CodeIteratorAffectation`: a
  structural divergence (CLAUDE.md "A structural divergence IS the bug").

### D8: the YAML header

- **Chosen:** `TContextPython.ts` imports `src/diagrams/yaml/yaml-parser.ts` and `monomorph.ts#monomorphToPlain`,
  with a new `ALLOWLIST` entry in `tests/architecture/layering.test.ts` citing `TContext.java:79-80,435-452`
  (upstream `tim` imports `yaml.parser`). `BlockUmlBuilder` hands `getYamlHeader` to `TContext.setYamlHeader`
  (`TContext.java:400`; upstream caller found by grepping `setYamlHeader`).
- **Rejected:** moving the YAML parser into `src/core/yaml/`: about 1,050 lines and some 25 importers move, larger and
  harder to undo; it can follow later. A small header parser in core: a fork of upstream's one parser.
- **Evidence:** precedent `ALLOWLIST` entry `src/core/klimt/sprite/PSystemListArchimateSprites.ts` →
  `src/diagrams/donors/` (`layering.test.ts:84-90`).

### D9: `puml.edition` and `puml.version`

- **Chosen:** `edition` is `"jar"`: CLAUDE.md "Mirror the jar's output exactly", and the oracle is the jar.
  `version` is `getEnvironmentValue("PLANTUML_VERSION")` as `TContext.java:422` reads it, i.e. whatever the port's
  TIM environment gives (the #155 ruling governs `%version()`).
- **Rejected:** `"js"`: upstream's TeaVM build answers it, but choosing it here is a divergence from the oracle, which
  only the user may sign. Named as an open question in the README; no fixture pins the value
  (`vega/python/puml/edition_is_jar_js_or_c*.puml` accept all three).

### D10: fixtures and ratchets

- **Chosen:** T1 copies, from the pin, `src/test/resources/python/**` to `tests/fixtures/python/scripts/` and
  `src/test/resources/vega/python/**` to `tests/fixtures/python/vega/`, with a node script so the copy is
  reproducible. Each vega fixture whose front matter lists `svg` gets an oracle rendered with
  `scripts/oracle-render.sh` into `tests/fixtures/python/vega-oracle/` (front matter stripped first, as
  `tests/fixtures/py-legacy-3032/` was). Two shrink-only ratchets assert that every case outside their
  expected-failure list passes and every case on it still fails, so the list is always exact.
- **Rejected:** reading `~/git/knowvah/plantuml` at test time: CI has no upstream checkout. Upstream's `.svg`
  files: `VegaCheckerSvg.java:17` writes `SvgCleaner.clean` output, not raw jar output.

## Operational readiness

- **Observability:** no metrics or traces (a library). Console output, as the jar's: `puml.log` writes `[Log] …`
  through `EaterLog.write` to `console.error`, as `!log` does (upstream's `System.err`), and a host failure inside
  a preprocessor line is logged to `console.error` before it becomes "Fatal parsing error" (`TContext`
  `executeOneLineSafe`, upstream's `Logme.error`). A Python error surfaces as the jar's error page (`Python error:`,
  `Python syntax error:`), drawn by the existing preprocessor failure path.
<!-- Code review: reverting this commit also reverts the non-Python colour/sprite fixes (parseColor transparent, SpriteMonochrome, hsl_color alpha clamp). Revisit if a rollback of the Python preprocessor alone is needed; cherry-pick those fixes first. -->
- **Rollback:** Reversible. Revert the squashed commit; per-task history stays under `python-preprocessor-port/pre-squash`.
- **Scalability:** upstream bounds a diagram's script to 10,000,000 steps (`PythonRunner.java` `setMaxSteps`) plus
  `Memory.java`'s allocation limits; both port exactly, so a runaway script stops with upstream's error rather than
  freezing a browser tab. The `perf` scripts measure interpreter speed (journal their times at T18b).
- **Failure modes:** a runaway script (step limit, error page); a `!x = 1` routed wrongly (the ratchets and the
  survey catch it); a JS exception inside the interpreter (caught where `TContext` catches `EaterException`; a raw
  `TypeError` reaching the renderer is a bug to fix, not to catch).
- **Backwards compatibility:** no API change. Diagrams with Python lines change output, toward the jar's.
