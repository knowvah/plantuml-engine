## Observation: getXargs semantics changed
- **Context**: porting TContext.java:1264-1286 at T23.
- **Finding**: `getXargs()` now reads the `(SL) `-prefixed `toString()` of the first line and keeps what follows the first space, trimmed; `%xargs()` and `puml.xargs` share it. Bare `@startuml` gives `@startuml`.
- **Impact**: any test expecting the old stripped value is stale; the jar prints "[@startuml] [@startuml]".
- **Confidence**: High (jar probe)

## Observation: default random seam is a constant
- **Status**: Superseded (T24, `149545d61`): the internal random seam landed (`src/core/internal-render-options.ts`, `InternalRenderOptions#random`); the ratchet injects a seeded `JavaRandom` and `puml/random_range` left the ratchet list.
- **Context**: `puml/random_range` vega fixture.
- **Finding**: `createDefaultTimEnvironment().random.nextInt` is `() => 0`; the jar uses `new Random()` (RandomFunction.java:62, PythonRunner.java:215-238). Fixture needs real draws, so it stays in the ratchet list.
- **Impact**: needs an internal `random` seam (PreprocessOptions, InternalRenderOptions, src/index.ts) if wanted.
- **Confidence**: High

## Observation: 50 of 53 remaining vega cases are error-page decoration
- **Status**: Superseded (T24, `c71bcb2bf`): error fixtures are judged as error pages (2026-10-10 ruling plus VegaInputFile.java:597-628); all 50 pass.
- **Context**: ratchet list at T23.
- **Finding**: our banner "plantuml-engine version 0.2.0 / unknown" vs jar `Version.fullDescription()` (PSystemError.java:160), and `[From string (line N) ]` vs `[From <file> (line N) ]` (PSystemError.java:281-282). With both patched in a scratch script all 50 compare clean.
- **Impact**: harness/comparator work (T24), not preprocessor work.
- **Confidence**: High

## Observation: theme_same_as_legacy#svg is not Python
- **Finding**: a plain `!theme cerulean` + `title True 9` diagram has the same 15 diffs vs the jar; preproc output matches.
- **Impact**: pre-existing theme/title styling divergence in the sequence engine.
- **Confidence**: Medium
