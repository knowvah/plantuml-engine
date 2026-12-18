Both changes are done on `feature/parity-queue`. They are not pushed yet, and this issue stays open until the branch merges.

**Year.** The line now reads `Ported from PlantUML, (C) Copyright 2009-2027, Arnaud Roques`, upstream's own range (`License.java:133`). A test in `tests/unit/version/License.test.ts` reads the range from the three jar captures, so a re-pin that brings in a new year fails until our line follows.

**Theme credits.** The Brett Schwarz line is unchanged, and these four lines follow it:

```
Themes (c) by Drakemor https://github.com/Drakemor/RedDress-PlantUML
Theme spacelab-white (c) by KingPlus-lang https://github.com/bschwarz/puml-themes
Themes (c) by future-architect (Apache-2.0) https://github.com/future-architect/puml-themes
Theme _none_ provided by The-Lum
```

The wording is Claude's and yours to change. Where each URL comes from:

- **Drakemor, KingPlus-lang:** the `source:` line in their theme headers, because `NOTICE` gives no URL for them.
- **future-architect:** `NOTICE`.
- **The-Lum:** no URL. `_none_` states no source, licence or copyright, so its line claims none.

A second test reads the authors from the 35 shipped themes. It fails if one is missing from the page, or if an author from the two opt-in theme packages is on it.

**Rows.** The page is now 68 lines, 581 × 827 (it was 64 lines, 581 × 779). `cov-license`, `cov-licence` and `cov-license-upper` are re-signed with this ruling:

| | diffs | weighted |
|---|---|---|
| before | 163 | 197 |
| after | 159 | 223 |

The weighted score rises because we now draw 68 rows where the jar draws 64. No other authored row changed, and the corpus survey lost no conformant row in any engine. `DIVERGENCES.md` no longer lists the two open questions.
