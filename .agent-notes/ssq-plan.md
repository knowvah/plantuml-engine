## Observation: a caller theme reaches state today, but not chen or activity-legacy
- **Context**: Planning #306 (umbrella #222, step 2: state) unattended on 2026-11-28 at `eb413fb99`.
- **Finding**: Rendering the same source with `renderSync(src, {})` and `{ theme: 'dark' }` (or a `Partial<Theme>`)
  from `dist/plantuml-engine.js`: state, activity and sequence SVGs change (state strokes `#181818` → `#CCC`); chen and
  activity-legacy SVGs are byte-identical. The engines already on the core cuca model read per-element styles and
  dropped the caller theme's reach without a ruling. `build-theme.ts:212-215` documents the caller `Partial<Theme>` as
  winning over everything.
- **Impact**: Any per-element style move (#306, #307, #308) silently narrows the published `RenderOptions.theme`
  unless it keeps a caller tier. The ssq brief keeps it through the `style-element-scope.ts:404-415` default
  comparison (decisions.md D4) and files the leftover field question.
- **Confidence**: High (probe run; chen/activity-legacy result not traced to a line).

## Observation: the state `Theme` fields are read from a caller theme, unlike the activity resolvers
- **Context**: Same planning, against the 2026-11-28 #222 ruling that moved the activity resolvers off `Theme`.
- **Finding**: That ruling rested on the resolvers being overwritten before any read (`activity-box-style.ts:144-167`).
  The `state*` graph fields (`stateBorderColorByStereo` etc., `dist/plantuml-engine.d.ts:2582,2643-2644`) are merged
  from a caller `Partial<Theme>` at Stage 4 and read by the state renderer, so a caller value takes effect today.
- **Impact**: Deleting them is a public-contract question for the maintainer (the #156 precedent), not internal
  plumbing.
- **Confidence**: High
