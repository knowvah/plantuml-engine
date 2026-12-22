# csq planning (2026-12-21, base `34f93478c`)

## Observation: what holds #255's adaml fixture open
- **Context**: Reducing `vega/stdlib/adaml/T01.01-example.puml` (491 diffs) to single settings.
- **Finding**: `skinparam packageStyle frame` alone gives 84 diffs on one package (#217), and `skinparam padding 2` alone
  gives 133 (`SkinParam.java:1167`, no open issue found). `skinparam classHeaderBackgroundColor<<x>>` followed by the
  untagged key gives 4 (#220's mechanism).
- **Impact**: the style re-mirror cannot bring that fixture to 0 on its own.
- **Confidence**: High

## Observation: older brief scripts no longer run
- **Context**: Reusing `plans/hidden-note-host/measurements/measure.mts` and dsq's `svg-snapshot.mts`.
- **Finding**: they import `tests/helpers/utility-assets-store.js`, which no longer exists. Working versions without it are
  in `plans/class-style-queries/measurements/`, and they split the work over 4 processes.
- **Impact**: copy the csq scripts, not the older ones.
- **Confidence**: High
