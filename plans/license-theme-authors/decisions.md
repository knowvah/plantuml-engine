# Decisions

## Auto-confirmed (unattended)

Planned unattended on 2026-12-17 from #290. Every decision took the planner's recommendation; the rejected options and
the evidence are recorded for audit. The user already ruled on both changes (#179, 2026-11-24: "should always extend to
the current year" and "Yes, it should"), and #290 says the credit wording is ours.

## D1. The year is upstream's literal, tied to the jar captures by a test

`COPYRIGHT_AND_PROJECT` prints `Ported from PlantUML, (C) Copyright 2009-2027, Arnaud Roques`, from `License.java:133`.

A new test in `tests/unit/version/License.test.ts` reads `cov-license.svg`, `cov-licence.svg` and
`cov-license-upper.svg` from `tests/fixtures/utility/`, takes the range from each
`(C) Copyright <range>, Arnaud Roques`, and expects the port's `Ported from PlantUML` line to carry it. A re-pin
refreshes those captures (`cfb9ecd55` moved them from 2024 to 2027), so the test fails until the literal follows.

- **Rejected:** computing the year from a clock. #290 rules it out, and the render clock defaults to instant 0.
- **Rejected:** reading `License.java` from the upstream checkout. CI has no such checkout; the captures are committed.

## D2. Four credit lines follow the Brett Schwarz line, in `NOTICE` order

The Brett Schwarz line stays as it is, where upstream puts it (`License.java:235`). After it, before Twemoji:

```
Themes (c) by Drakemor https://github.com/Drakemor/RedDress-PlantUML
Theme spacelab-white (c) by KingPlus-lang https://github.com/bschwarz/puml-themes
Themes (c) by future-architect (Apache-2.0) https://github.com/future-architect/puml-themes
Theme _none_ provided by The-Lum
```

| Author (`NOTICE:93-108`) | Core themes | Where the URL comes from |
|---|---|---|
| Brett Schwarz | 22 | upstream's line |
| Drakemor | 8 (`reddress-*`) | theme header `source:` |
| KingPlus-lang | 1 (`spacelab-white`) | theme header `source:` (it adapts Brett Schwarz's `spacelab`) |
| future-architect | 3 (`mars`, `toy`, `vibrant`) | `NOTICE` |
| The-Lum | 1 (`_none_`) | none stated anywhere |

- #290 says to take names, counts and URLs from `NOTICE`. Names and counts do. `NOTICE` has no URL for Drakemor or
  KingPlus-lang; it cites each theme's header as its own source ("By that header"), so the header's `source:` fills
  the gap. The counts were checked against `THEME_SOURCES` at planning: 22 + 8 + 1 + 3 + 1 = 35.
- `_none_` states no licence and no copyright, so its line claims neither; "provided by" is upstream's own form
  (`License.java:227-228`). No URL is invented for The-Lum.
- A single-theme author's line names the theme. `(Apache-2.0)` follows the form of the elk-engine line.
- `_none_` draws literally: creole underline needs two underscores. Checked at planning in the port and in the jar.
- The widest new line measures 485.925, under the page's widest (570.9), so the page stays 581 wide.
- **Rejected:** one line listing all five authors. It would replace upstream's line, which #290 keeps, and lose URLs.
- **Rejected:** printing theme counts. No existing credit line does, and they would go stale.
- **Rejected:** editing `NOTICE`. It already credits every author correctly.

## D3. A test derives the authors from the shipped themes

`License.test.ts` reads each `author:` header in `THEME_SOURCES` (`src/core/themes-source.ts`) and expects the page's
theme credit lines to name exactly those authors, once each. It also expects no author of a theme in
`packages/themes-unlicensed` or `packages/themes-gpl` on the page. A re-pin that adds a core author then fails the
test rather than shipping an uncredited theme.

- **Rejected:** deriving the credit lines from the headers in `src/`. The page's text is a ruled literal table, as
  every other line of `License.ts` is; only the check is derived.

## D4. The rows are re-measured, never predicted, and only they change

T3 runs `build-authored-baseline.mts` and keeps only its three license blocks. The builder has drifted from the
manifest for unrelated rows (`.agent-notes/lec-T2.md`), so its other changes are discarded. `cov-refuse-license` must
not move.

- **Rejected:** hand-editing the numbers. That is fitting.
- **Rejected:** committing the builder's whole output. #290: "no other row's verdict moves".

## D5. Re-signing keeps the 2026-11-12 acceptance and adds #290

Same form as `plans/license-elk-credit/decisions.md` D4. In each of the three `oracle/accepted-divergences.json`
entries, `match`, `scope` and `acceptedAt` stay. `acceptedBy` becomes
`user (ruling 2026-11-12, #179; rulings 2026-11-24, #282 and #290)`. `reason` gets the new measurement and names the
year and the theme credits. Edit as text, not through a JSON round-trip.

## D6. The prose follows the page

- `DIVERGENCES.md` license section: item 1 prints `2009-2027` and says a test holds it to the captures; item 7 lists
  the four added theme lines and #290; the "Open questions" paragraph goes, because both questions are answered; the
  "Rows" paragraph gets the measured page size, line count and numbers.
- `License.ts` JSDoc for both tables, and the matching comments in the tests.
- Historical briefs (`plans/license-page/`, `plans/license-elk-credit/`) are not edited.

## Operational readiness (Phase 4, auto-confirmed)

- Observability: N/A, a pure render path with no new observable operation.
- Rollback: Reversible (revert the commit).
- Scalability and on-call: N/A, a library string table.
- Backwards compatibility: no API, type or schema change; `dist/*.d.ts` unchanged (stop condition 5).
