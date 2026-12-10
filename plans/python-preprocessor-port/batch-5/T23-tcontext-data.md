# T23: `TContext` data and the side changes

**Read** (pin): `TContext.java:387-452` (`setArguments`, `setYamlHeader`, `python()`, `parseYamlHeader`),
`:935-975` (`getThemeMetadata`, `readResource`, `themeMetadataAsStrings`), `TimLoader.java:61-71`,
`BlockUml.java:154`; then `git -C ~/git/knowvah/plantuml diff 0537b558644~1 b066ee08c -- <file>` for each side file of
the commit: `tim/{FunctionsSet,EaterLog}.java`, `tim/iterator/CodeIterator{If,While,Foreach}.java`,
`tim/builtin/{Feature,Getenv,RandomFunction}.java`, `text/StringLocated.java`, `preproc/{Defines,
ReadLineWithYamlHeader}.java`, `yaml/parser/*.java`, `klimt/creole/legacy/AtomText.java`, `klimt/shape/TileText.java`,
`klimt/color/HColorSimple.java`, `klimt/drawing/font/StringBounderFromWidthTable.java`. Some hunks are already ported
(the `!if … without !endif` check): verify each against the port and journal "already ported" or the change.

## Steps
1. YAML header (D8): `BlockUmlBuilder` passes `getYamlHeader(...)` to the TIM context; `parseYamlHeader` uses
   `src/diagrams/yaml/yaml-parser.ts` + `monomorphToPlain`; add the `ALLOWLIST` entry in
   `tests/architecture/layering.test.ts` citing `TContext.java:79-80,435-452`. Error texts byte for byte.
2. `setArguments` from the port's defines (what `TimLoader.java:61` passes); `readResource`; theme metadata;
   `functionsSet.setReservedNames` and the `FunctionsSet` change (a legacy function may not take a macro's name).
3. Each remaining side hunk, with a test per behaviour.
4. Measure as T22.

## Acceptance
- Given a diagram with a `---` YAML header and `!emit(puml.metadata["title"])`, then the jar's output (a
  `vega/python/metadata` fixture).
- Given an invalid YAML header and Python that reads it, then `Invalid YAML header: …` on the header's first line.
- Given a legacy function declared with a macro's name, then upstream's error.
- Given `tests/architecture/layering.test.ts`, then green with exactly one new entry.

Observability: N/A. Rollback: Reversible.
