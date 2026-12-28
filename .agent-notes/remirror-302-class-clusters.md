# #302 step 3: class clusters and empty packages through core

## Observation: a caller theme's `package.stereotypeFont` does not reach an empty package
- **Context**: Moving the class empty-package leaf to core `EntityImageEmptyPackage`.
- **Finding**: A caller theme is config lines (#312); `colors.elements.package.stereotypeFont` becomes the rule
  `package { stereotype { FontColor } }` (`theme-config-elements.ts:43`). The stereotype of an empty package is
  `FontConfiguration.create(skinParam, FontParam.PACKAGE_STEREOTYPE, stereotype)` (`EntityImageEmptyPackage.java:131`),
  which reads `skinparam` lines alone (`FontConfiguration.java:202-206`). The jar draws that stereotype black under the
  same `<style>` rule and colours a drawn cluster's (`tests/fixtures/class-cluster-core/leaf-style-stereo`). The class
  string renderer used to fill it from the theme.
- **Impact**: `csq-group-style.test.ts` asserts black for the empty package and the theme colour for the cluster. A
  caller who wants the empty package's stereotype coloured sets `skinparam packageStereotypeFontColor`.
- **Confidence**: High

## Observation: a dark diagram's style colours reach the drivers already mapped
- **Context**: `tests/fixtures/class-style/p_relative_texts_dark`, 2 diffs before and after the move.
- **Finding**: `DriverPathSvg.java:56` drops the stroke when `color.equals(back)`, compared unmapped
  (`HColorSimple.java:84-89`), and maps to dark in the driver (`ColorMapper.java:68-72`). In the port
  `StyleBuilder.ts#getMergedStyle` answers a dark diagram's colours already mapped (`darkSchemeStyle`,
  `DARK_SCHEME_BUILDERS`), so core `Cluster` hands the path driver white on white and the stroke goes. Drawing clusters
  with `HColor`s did not close the row, as `csq-T15.md` expected it would.
- **Impact**: The row stays open. Closing it means carrying the dark partner to the drivers and selecting
  `ColorMapper.DARK_MODE`, for every reader of a merged style, in every engine.
- **Confidence**: High

## Observation: the ELK refusal of stereotyped packages was only the engine copy's
- **Context**: `class-elk-adapter.ts#assertSupported` refused a package with a stereotype or a legend under
  `!pragma layout elk`.
- **Finding**: With the adapter's group reads on `core/elk/my-elk-cluster-reads.ts`, nine jar probes of stereotyped,
  nested, styled, hidden-stereotype, legend and empty packages under ELK render at 0 diffs
  (`tests/fixtures/class-cluster-core/elk-stereo*`, `elk-legend*`, `elk-empty-stereo`), and `class-style/p_elk` went
  from 27 diffs to 0.
- **Impact**: The refusal is gone. Notes, notes on links and `together` groups are still refused (#305, #271).
- **Confidence**: High

## Observation: `m255_adaml_example` rose from 443 to 453 diffs while its group became right
- **Context**: `tests/oracle/svg-conformance/class-style.authored.test.ts`, the one open row whose count rose.
- **Finding**: Compared with the same row rendered at `5a16fd63f`: two diffs left (a folder's `path` and `line` where
  the jar has a frame's `rect` and `path`) and twelve came (the frame's four rect numbers and eight path numbers). The
  twelve carry the offsets every other element of the row has, from leaves 4 px short under `skinparam padding` (#399).
- **Impact**: The ceiling is 453 and the row names #399 alone.
- **Confidence**: High

## Observation: a muted group's AST copies are still read, by description leaves only
- **Context**: Checking whether `copyMutedEntityFields` (`class-namespace.ts`) and `copyGroupFields`
  (`class-group-entities.ts`) were dead once the empty package read its entity.
- **Finding**: Without the stereotype, colour and url copies one authored row moved
  (`class-style/p_pkg_shadow_mixed`, an empty `database d <<t>> { }`): an empty symbol container is an
  `EntityImageDescription` leaf (`GeneralImageBuilder.java:206-208`), which class still draws from the record. The
  legend copy, `Namespace.legend`, `Classifier.legend` and `Namespace.colors` had no reader and are removed.
- **Impact**: #303 moves that leaf to core; the three copies and `Namespace.color`/`colorSpec`/`stereotype`/`url` can
  go then.
- **Confidence**: High

## Observation: upstream's style `Padding` commits are not in the spec checkout
- **Context**: #302 asks to port upstream commits `b171ee485` and `1f45e78e0`.
- **Finding**: Neither commit is in `~/git/knowvah/plantuml`, and the oracle jar is pinned before them.
- **Impact**: Not ported. It needs the spec checkout synced and the oracle re-pinned, both outside this repository.
- **Confidence**: High
