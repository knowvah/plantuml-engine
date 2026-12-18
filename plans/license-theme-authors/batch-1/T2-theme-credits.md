# T2: credit every core-theme author

**Context.** The page credits Brett Schwarz for the themes; core ships 35 themes by five authors (`NOTICE:93-108`).
Decisions: [D2](../decisions.md#d2-four-credit-lines-follow-the-brett-schwarz-line-in-notice-order),
[D3](../decisions.md#d3-a-test-derives-the-authors-from-the-shipped-themes).

**Write-set.** `src/diagrams/version/License.ts` (`CREDITS` and its JSDoc, `:119-140`);
`tests/unit/version/License.test.ts`, `PSystemLicense.test.ts`, `PSystemLicenseFactory.test.ts`.

**Read-set.** `License.java:226-237`; `NOTICE:93-108`; `scripts/theme-packages.json`;
`tests/unit/core/themes-source.test.ts:13-35` (how tests import the two theme packages); in `PSystemLicense.test.ts`,
`ROW_SOURCES`, `PAGE_SIZE`, "the row derivation" and the elk-engine text test.

## Steps

1. **Red, `License.test.ts`.** Insert D2's four lines after the Brett Schwarz line in the test's `CREDITS` and in the
   page literal; the page is now 68 lines (test name and `toHaveLength`). Update the `CREDITS` JSDoc.
2. **Red, the author test (D3).** Read each theme's `author:` header; `[Name](url)` means `Name`. With the page lines
   that start with `Theme ` or `Themes `:
   - the core authors are exactly Brett Schwarz 22, Drakemor 8, KingPlus-lang 1, future-architect 3, The-Lum 1;
   - each core author is named by exactly one of those lines, and there are as many lines as authors;
   - a credit line's URL, where it has one, is a prefix of a `source:` header of that author's themes;
   - no author of a theme in `packages/themes-unlicensed` or `packages/themes-gpl` appears anywhere on the page. Split
     `Denis Bondarenko feat Matthew Leather` into its two names.
3. **Red, `PSystemLicense.test.ts`.** Add four `'measured', // item 7: theme authors (#290)` entries to `ROW_SOURCES`
   after the Themes entry. Change 64 to 68 in names, comments and lengths, and `PAGE_SIZE` to `['581px', '827px']`
   from the comment's formula, `(int)(68 × 12 + 2 × 5) + 1`. Assert the four lines are drawn as `<text>` in order
   between the Brett Schwarz and Twemoji rows, as the elk-engine test does.
4. **Red, `PSystemLicenseFactory.test.ts`.** Title `:76` and height `:79`: `581 x 827`.
5. **Green.** Add the four lines to `CREDITS` in `License.ts`. The JSDoc says they credit the other core-theme authors
   per `NOTICE`, by the ruling of 2026-11-24 (#290), and that the themes in the two opt-in packages are not credited.
6. **Measure.** `npx vitest run tests/unit/version`, then the authored ratchet. Journal which rows fail: only the
   three license rows may.
7. **Commit** `feat(version): credit every core-theme author`, footer `Refs: #290`.

## Interface contract (consumed by T3)

The page is 68 lines: Brett Schwarz at index 57 (0-based), the four new lines at 58-61, Twemoji at 62, the closing
blank at 67. It draws at 581 × 827.

## Acceptance

- Given the NONE licence, when the credits are built, then D2's four lines follow the Brett Schwarz line and precede
  Twemoji, and every other line is unchanged.
- Given the 35 core themes, when their `author:` headers are read, then the page credits exactly those authors, once
  each.
- Given the nine themes in the two opt-in packages, then none of their authors is on the page.
- Given `PSystemLicense.create` on `license`, when exported, then the SVG is 581 × 827 with every row on the 12px pitch.

Observability N/A — no new observable operations. Rollback Reversible (revert the commit).
