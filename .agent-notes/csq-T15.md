# csq T15: retire the class cascades

## Observation: a caller that replaces `colors.elements` still needs the document's class values as theme fields
- **Context**: deleting `style-cascade-class*.ts`.
- **Finding**: under such a caller (`style-caller-theme.ts`, `elementsReplaced`), every class read answers its theme
  expression, which the deleted cascades fed. `src/core/style-caller-class-fields.ts` fills those fields for that one case.
  Filling them from each element's merged style instead loses caller colours that reach a class today.
- **Impact**: the module goes when #312 settles what a replaced `colors.elements` means. No other render runs it.
- **Confidence**: High

## Observation: `renderFixtureClass` skipped the styles
- **Context**: four class tests failed once the flat cascades were gone.
- **Finding**: the harness gave the parser no `styleSource` and never called `annotateStyles`, so it measured the theme
  fallback, a path no shipped code takes. It now does both.
- **Impact**: a harness that rebuilds the pipeline by hand has to follow `prepareBlock` and `layoutSync`.
- **Confidence**: High

## Observation: switching the flat styles off finds the readers that still use them
- **Context**: item 4 of the task, class values that still come from the skin layered on the theme.
- **Finding**: dropping the skin runs, then every `<style>` run, from `build-theme.ts` for class and comparing the
  snapshot left only notes (#304) and background-relative colours. `stylePaint` answers `undefined` for `automatic` and
  `#?dark:light`, and each reader then fell back to the theme.
- **Impact**: the same experiment works for any engine that moves to merged styles.
- **Confidence**: High

## Observation: a dark-mode stroke equal to its fill is dropped
- **Context**: `p_relative_texts_dark`.
- **Finding**: `DriverPathSvg.java:56` compares `HColor`s, unmapped (`HColorSimple.java:84-89`). Class paints reach the
  driver as SVG strings already mapped to dark, so black on white (drawn white on white) compares equal.
- **Impact**: 2 diffs, OPEN on #302, which draws clusters with `HColor`s.
- **Confidence**: High
