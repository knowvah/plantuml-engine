# ctc: a caller theme as config lines (#312, 2026-12-22)

## Observation: `preprocess(source)` does not apply config lines
- **Context**: Unit tests and probes that call `preprocess` with a plain string.
- **Finding**: The config of `RenderOptions.theme` goes in at `BlockUmlBuilder.ts#splitSource`. `preprocess(string)` ignores
  `PreprocessOptions.config`.
- **Impact**: Test a caller theme through `renderSync`, or the test passes without any theme.
- **Confidence**: High

## Observation: an extra line after `@start` is not neutral
- **Context**: Comparing a themed render with the same lines written into the source.
- **Finding**: Thirteen corpus inputs change when one comment line is added: a `---` YAML header is only read on line 2, and
  error pages print the extra line. `@startcreole`, `@startmath` and `@startlatex` print or hash their source.
- **Impact**: Compare against a source with the same number of lines, spelled the same way.
- **Confidence**: High

## Observation: the jar's error page varies from run to run
- **Context**: Re-rendering `tests/fixtures/caller-theme/yaml_header.dark.svg`.
- **Finding**: The jar adds a donation banner to some error pages at random, which changes the page's size. The error text
  under it stays the same.
- **Impact**: A changed error-page oracle is not a finding until its text differs.
- **Confidence**: High

## Observation: doc comments of `Theme` fields reach `dist/plantuml-engine.d.ts`
- **Context**: Rewording a comment that named a deleted module moved the d.ts.
- **Finding**: JSDoc on the `theme-graph-colors-*.ts` fields is copied into the bundle. A plain `//` comment is not.
- **Impact**: While the d.ts must not move, put corrections in `//` comments (csq T15 and ctc T7 did).
- **Confidence**: High

## Observation: `git grep -E '\b'` matches nothing on macOS
- **Context**: Checking that a symbol has no reader left.
- **Finding**: `\b` in an ERE silently finds nothing here. `git grep -P` and `git grep -w` work.
- **Impact**: An empty result looks like proof that nothing reads the symbol.
- **Confidence**: High

## Observation: some diagram types refuse every config line
- **Context**: Listing the documents that draw an error page only when a theme's lines are in them.
- **Finding**: `@startbpm`, `@startflow` and the `help` pages refuse even one `skinparam` line; `@startdot` and one-word
  diagrams (`version`, `license`) refuse a `<style>` block. The jar draws the same `Syntax Error?` page for them.
- **Impact**: A themed render of these is an error page by design. It is not a regression of the theme code.
- **Confidence**: High

## Observation: `!theme sketchy` crashes three class fixtures
- **Context**: `class/bidusa-22-jutu505`, `lecelo-92-loma110` and `ruliki-78-biji661`, which draw sprites, with that line.
- **Finding**: `affineSegment: unsupported coord length` (`src/core/klimt/shape/UPath.ts:99`). It happens at `d31bd81a9` too,
  with the line written in the source. The jar draws them. The theme is not the cause: any `scale` or `skinparam dpi` does
  it, and sketchy sets `dpi 100`. The class engine scales a sprite's path with `UPath#affine`
  (`class-scale-geo-row.ts:94`), which refuses a curve, as `USegment.java:105-106` does.
- **Impact**: Filed as #406, blocked by #344. No gate shows it: the fixtures do not hold that line.
- **Confidence**: High

## Observation: `npm audit` lists six moderate advisories, all dev-only
- **Context**: Reviewing the lock file, which cannot hold a comment.
- **Finding**: All six come from `semver` under `@microsoft/api-extractor` (GHSA-rfgr-cjwv-66j6). They are older than ctc,
  which changed no dependency. The fix `npm audit` offers is a downgrade to `api-extractor` 7.9.0.
- **Impact**: Code review: pre-existing. Revisit if an affected package becomes a runtime dependency.
- **Confidence**: High
