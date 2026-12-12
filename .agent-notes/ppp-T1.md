## Observation: the CLI names a block's SVG after `@startuml <name>`
- **Context**: rendering vega/python oracles with `scripts/oracle-render.sh` (ppp T1).
- **Finding**: `puml/xargs_after_startuml.puml` starts `@startuml foo bar`; the jar wrote `foo bar.svg`, not
  `xargs_after_startuml.svg` (`BlockUml.getFileOrDirname`). `render-vega-oracles.mjs` falls back to that name.
- **Impact**: any batch oracle script keyed by the input basename misses such fixtures silently.
- **Confidence**: High

## Observation: PREPROC output is `BlockUmlOk.seedSource`
- **Context**: comparing vega `.preproc` files (ppp T1).
- **Finding**: the jar's PREPROC format writes the first block's `BlockUml#getData()` lines, each + `\n`, `@start`/
  `@end` and blank lines included (`SourceStringReader.java:178-184`). The port's equivalent is
  `buildBlockUmls(src)[0].seedSource`; `preprocess(src).lines` drops the `@` lines.
- **Impact**: compare `.preproc` byte-for-byte through `seedSource`, not by filtering `preprocess().lines`.
- **Confidence**: High

## Observation: lint-staged cannot lint `plans/**/*.mts`
- **Context**: committing `py-status.mts` (ppp T1).
- **Finding**: typed eslint rules throw "requires type information" on any `plans/` script (no tsconfig covers it),
  and lint-staged runs eslint on every staged `.mts`/`.mjs`. Fixed by `plans/**` in `eslint.config.ts` ignores.
- **Impact**: none further; `npm run lint` never covered `plans/`.
- **Confidence**: High
