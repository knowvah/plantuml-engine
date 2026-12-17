## Observation: a failing `!include` outside every block pre-empts the no-valid-start image

- **Context**: no-valid-start-error review, 2026-12-15, checking a review Note on `src/index.ts` `render()`.
- **Finding**: `!include nosuch-file.puml` + `hello there` (no `@start`), and the same include before an
  unclosed `@startuml`, give the jar's string API `blocks=0` and the no-valid-start image
  (`NoValidStartProbe.java`: "No valid @start/@end found, please check the version" /
  "@startuml without @enduml"). Ours: `render()`/`renderPages()` draw a `PSystemError` page "Failed to fetch
  !include nosuch-file.puml", because `prepareIncludeStore(source)` (`src/index.ts`, `render`) walks the whole
  source, lines outside any block too, and rejects before `readBlockUmls`. `renderSync` with no
  `includeStore` throws its `!include ... not supported in renderSync` error page; with an empty store it draws
  the jar's image. Pre-existing: the base `ea5aa11fd` drew the same error page.
- **Impact**: one more symptom of D2's recorded gap (the port splits raw lines; upstream splits the
  preprocessor's output). A fix belongs with that gap, not in an entry point. No issue filed from the review;
  the inline `// Code review:` comment in `render()` points here in substance.
- **Confidence**: High (both sides measured; jar via the string-API probe, ours via vitest on `src/index.ts`).
