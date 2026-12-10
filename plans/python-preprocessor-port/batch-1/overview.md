# Batch 1: fixtures, harness, Java primitives

The ground every later task stands on: upstream's tests in the repo with their oracles, two ratchets that start with
every case on their expected-failure list, and the Java semantics the interpreter needs (`BigDecimal`, hash codes,
`LinkedHashMap`). No interpreter code yet.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Import upstream Python fixtures, render vega oracles, write both ratchets and `py-status.mts` | orchestrator | `tests/fixtures/python/**`, `tests/unit/core/sanskrit/scripts.ratchet.test.ts`, `tests/unit/core/tim/python-vega.ratchet.test.ts`, `tests/helpers/python-fixtures.ts`, `plans/python-preprocessor-port/measurements/*` | T0 | [x] |
| T2 | Extend `BigDecimal` for `Fmt` and `MathLib` | typescript-pro | `src/core/decimal/BigDecimal.ts` (+ part file), `src/core/decimal/README.md`, `tests/unit/core/decimal/*` | T0 | [x] |
| T3 | `java-hash.ts` and `JavaLinkedHashMap.ts` | typescript-pro | `src/core/sanskrit/java-hash.ts`, `src/core/sanskrit/JavaLinkedHashMap.ts`, `tests/unit/core/sanskrit/java-hash.test.ts`, `tests/unit/core/sanskrit/JavaLinkedHashMap.test.ts` | T0 | [x] |

T1-T3 have disjoint write-sets, but run them one at a time (task contract: one writer).

Interface outputs of this batch:
- T1: `tests/helpers/python-fixtures.ts` exports `listScripts(): { name: string; source: string; expected?: string }[]`
  and `listVega(): { name: string; source: string; preproc?: string; oracleSvg?: string }[]` (front matter stripped,
  CRLF normalised to LF as `PyScriptsTest.read` does). Each ratchet reads `<ratchet>.expected-failures.json`, a
  sorted `string[]` of names.
- T2: `BigDecimal.fromDouble(d: number)`, `round(mc: MathContext)`, `setScale(n: number, rm: RoundingMode)`,
  `unscaledValue(): bigint`, `scale(): number`, `MathContext { precision; roundingMode }`,
  `RoundingMode = 'HALF_EVEN' | 'UP' | 'DOWN' | ...` (only the modes `sanskrit` uses, listed by T2).
- T3: `javaStringHashCode(s): number`, `javaDoubleHashCode(d): number`, `javaArraysHashCode(items, hashOf): number`;
  `class JavaLinkedHashMap<K, V>` with `constructor(hash: (k: K) => number, equals: (a: K, b: K) => boolean)`,
  `get`, `put`, `remove`, `containsKey`, `size`, `clear`, insertion-ordered `keys()`/`values()`/`entries()`.
