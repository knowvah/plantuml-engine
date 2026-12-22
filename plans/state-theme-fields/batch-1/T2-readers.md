# T2: the state engine stops reading the fields

**Context.** A `State` with a core entity reads its merged style (#306). What still reads the fields is the fallback for a
hand-built record, plus the side paths of T1.

**Read:** `decisions.md#d2-the-fallbacks-lose-the-tier`; `src/diagrams/state/state-render-colors.ts`;
`state-box-style.ts:120-155,262-345`; `state-sizing.ts:310-340,440-500`; `renderer-json.ts`.

**Write (`src/diagrams/state/`):**
- `state-render-colors.ts`: remove the reads of the four `*ByStereo` maps, `stateLineThickness`, `stateRoundCorner` and
  `stateCascadeRoundCorner`. `resolveStateBackgroundByStereo`, `resolveStateFontSize`, `resolveStateBoxRadius` and
  `stateRoundCornerOf` then have nothing left to do: delete them, and let callers use `stateNameFontSizeOf(theme)` and
  `SKIN_ROUND_CORNER`. Narrow the `node` parameters that only carried `stereotype`.
- `state-arrow-style.ts`: `legacyTagLabelColor` becomes `legacyLabelColor`.
- `state-creole-opts.ts`: the link colour is `elements.root.hyperlinkColor` in both zones, the stroke the legacy one. Drop the
  `zone` parameter where it no longer chooses anything.
- `state-box-style.ts`, `state-sizing.ts` and other callers; doc comments that name a deleted helper or field.

**Tests:** `tests/unit/state/state-{render-colors,sizing,arrow-style,bucket-colors}.test.ts`,
`tests/architecture/state-style-queries.test.ts` (`state-creole-opts.ts` leaves `THEME_READERS`; tighten the header text). The
detector's own cases keep a `graph.state*` sample, so a new read is still caught.

**Keep:** the element buckets, `rootElementBackground`, `stateMessageAlignment`, and `resolveStateBorder`'s inline colour.

## Acceptance
- Given T1's rows, when the gate runs, then no count rose and each named attribute equals the jar's: json stroke `#181818`,
  json cells sized for 14, `H` at the jar's x, link fill `#00F`. Lower each `maxDiffs`; a row at 0 moves to `ZERO`.
- Given every other input, when `compare` runs, then it lists T1's four rows and nothing else.
- Given a hand-built state with a stereotype and a theme with an element bucket, then it draws the bucket's colour.
- Given `git grep` for the 19 names under `src/diagrams/`, then it prints nothing.

Observability: N/A. Rollback: Reversible.
