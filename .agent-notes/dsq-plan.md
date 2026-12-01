## Observation: a caller theme reaches a description diagram only on the background and clusters
- **Context**: Planning #222 step 3 (#307, description) unattended on 2026-11-30 at `2f507e3b9`.
- **Finding**: `plans/description-style-queries/measurements/caller-theme-probe.mjs` against `dist/plantuml-engine.js`:
  `theme: 'dark'` changes only the background rect; a `Partial<Theme>` with `colors.border`/`colors.text`,
  `fontSize`/`fontFamily`, or `'sketchy'` changes nothing; `colors.elements.package` or `graph.packageBackground`
  changes the cluster path. Leaves and links already draw their per-element `entityStyle`/`arrowStyle` before any
  theme fallback (description-divergence-drive D2).
- **Impact**: The D4 caller tier for description is narrow (background, cluster fill/border). Contrast state before
  ssq, where a caller theme reached every stroke.
- **Confidence**: High (probe run; one source).

## Observation: upstream's description commands never build a Stereogroup
- **Context**: Same planning; #222 lists `Stereogroup` as part of the style layer.
- **Finding**: `grep -rl Stereogroup ~/git/knowvah/plantuml/src/main/java/net` hits `activitydiagram3/**`,
  `statediagram/command/CommandCreate{State,PackageState}.java` and `stereo/*` only.
- **Impact**: Steps 3 (description) and 4 (class) have no Stereogroup work unless class commands differ; check
  `classdiagram/command/` before planning #308.
- **Confidence**: High

## Observation: a description cluster never reads its own style's Shadowing (#250)
- **Context**: Same planning, inventory of theme reads.
- **Finding**: `renderer-cluster.ts:292` resolves shadowing only through `resolveElementShadowing(theme, ...)`, and
  `collectTagStyle` (`style-map-element.ts:224-262`) has no shadowing case, so a `<style>` tag's `Shadowing` is
  lost. Upstream reads `Cluster#getStyle().getShadowing()` (`Cluster.java:316-317,387-392`). Leaves and notes already
  read the style first. `archimate_deployment`/`azure_simple` first diff: `svg/defs[1][childCount]` 0 vs 1.
- **Impact**: The fix belongs on the cluster's style read (dsq T6), not a new theme-tier case.
- **Confidence**: High
