# Batch 2: the jar's dumps, then the switch

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T7](T7-dumps.md) | Re-dump the three storage fixtures from the oracle jar's `StyleIndex`; test the port's index against them | orchestrator | `tests/unit/core/style/fixtures/**`, fixture tests | T6 | [x] |
| [T8](T8-switch.md) | `Style`, `StyleBuilder`, `StyleLoader`, `Value*` onto `StyleQuery`/`StyleIndex`/`RawStyleParser`; `StyleSignatureBasic` becomes the D2 adapter | typescript-pro | `src/core/style/*.ts`, their tests | T7 | [x] |

T8 is the first reachable change of the mission. Its batch close runs the full survey and verdict-diff; a lost row
with no upstream `file:line` is stop condition 1.

## Interface contracts (consumed by batch 3)

- `StyleBuilder.getMergedStyle(query: StyleQuery): Style | undefined` and
  `getMergedStyleSpecial(query: StyleQuery, ancestorRank: number)` (`StyleBuilder.java:135-158`).
- `Style.getQuery(): StyleQuery`; `getSignature()` is gone from `Style`.
- `StyleSignatureBasic` (adapter, deleted in T13): same public surface as today, plus `toQuery(): StyleQuery`; its
  `getMergedStyle(builder)` returns `builder?.getMergedStyle(this.toQuery())`.
- The style-text entry points (`StyleLoader`/`mindmap-style-builder`/`skinparam-style-block`/`style-command`) call
  `RawStyleParser` + `LegacyStyleFlattener`; the old `StyleParser` has no production caller after T8.

## Batch close

Task contract "Batch close", with the survey.
