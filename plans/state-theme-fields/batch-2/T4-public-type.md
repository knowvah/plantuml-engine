# T4: the fields leave the public type

**Context.** Only the declarations and the caller's config table are left.

**Read:** `decisions.md#d4-no-shim-the-release-note-carries-the-replacements`; `theme-config-graph.ts:1-60,190-250`;
`tests/helpers/removed-theme-fields.ts`.

**Write:**
- `src/core/theme-graph-colors-a.ts` (7 members), `theme-graph-colors-c.ts` (12): the members with their doc comments. Doc
  comments that stay and point at a deleted field (`rootElementBackground` cites `stateArrowLineColor`'s convention) say it
  themselves.
- `src/core/theme-config-graph.ts`: the 19 entries, `ARROW_TAG`, and constants left unused.
- `tests/fixtures/caller-theme/themes.json:22`: `stateRoundCorner: 6` becomes `styleOverrides: { "stateDiagram.state": {
  "RoundCorner": 6 } }` in the same theme. Its jar `config` lines do not change, so no oracle is rendered again.
- `tests/helpers/removed-theme-fields.ts`: a `REMOVED_STATE_STYLE_FIELDS` list of the 19 names, citing #313. Absence tests use it:
  no built-in theme and no resolved document theme has one of them.
- `tests/unit/core/theme-config-tables.test.ts`; `tests/unit/description/description-caller-theme-links.test.ts` (its first
  block now sets `styleOverrides`); the detector samples in `tests/architecture/{class,description}-style-queries.test.ts`, whose
  "it stays declared" case becomes "it is gone".

## Acceptance
- Given the built d.ts, when diffed with `/tmp/stf-base-dts/`, then the 19 members are gone and no member is new or retyped.
- Given `field-equivalents.mts check`, then it prints `rows 19, missed 0`: each replacement draws the captured render, and each
  deleted field draws nothing and is reported once.
- Given the caller-theme gate, then no row's count moves.

Observability: a deleted field reaches `onWarning` through `warnUnknownFields`; no new code. Rollback: Reversible.
