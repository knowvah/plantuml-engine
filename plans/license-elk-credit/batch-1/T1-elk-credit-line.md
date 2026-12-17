# T1: the ELK credit line

**Context.** #282's ruling (2026-11-24, option 2): once #265 replaces elkjs, add the #179 ruling's line, credit
nothing for elkjs. #265 landed at `2b75e2996`. Decisions: [D1](../decisions.md#d1-the-line-is-179s-text-between-katex-and-pako),
[D2](../decisions.md#d2-nothing-credits-elkjs), [D5](../decisions.md#d5-the-prose-follows-the-page).

**Write-set.** `src/diagrams/version/License.ts` (`CREDITS` and its JSDoc, `:119-138`),
`tests/unit/version/License.test.ts`, `tests/unit/version/PSystemLicense.test.ts`.

**Read-set.** `License.java:226-237`; `gh issue view 179 --json body --jq .body` (the line at body line 83);
`License.ts:119-138`, `:255-268` (`end3` pushes `CREDITS`); `License.test.ts:113-132`, `:152-207`;
`PSystemLicense.test.ts:1-20`, `:119-183`, `:236-300`.

## Steps

1. **Red, `License.test.ts`.** Insert the line into the test's own `CREDITS` after KaTeX; insert it into the
   63-line literal (`:156-203`) after the KaTeX line; rename the test to 64 lines and assert `toHaveLength(64)`;
   update the JSDoc at `:113-117` (D5). Run `npx vitest run tests/unit/version/License.test.ts`: it must fail on
   the missing line.
2. **Red, `PSystemLicense.test.ts`.** Insert `'measured', // item 7: ELK (#282)` into `ROW_SOURCES` after the
   KaTeX entry. Change `63` to `64` in the header comment (`:9`), the `PAGE_SIZE` comment (`:242-244`; "64 x 12 =
   768 high"), both `toHaveLength(63)` and both test names. Set `PAGE_SIZE` to the height the comment's formula
   gives: `(int)(64 × 12 + 2 × 5) + 1` = `779px`; keep `581px` unless the "no measured line wider" test fails (README
   not-a-stop). Check any later index into `ours[...]` (for example `ours[48]` at `:300`) still points at the line it
   names: the ELK line sits after it, so indexes before the credits are unchanged; verify, do not assume.
3. **Green.** In `License.ts`, add to `CREDITS`, after the KaTeX line, exactly:
   `'ELK layout by @knowvah/elk-engine (EPL-2.0) https://github.com/knowvah/elk-engine',`
   and rewrite the JSDoc: ruling 2026-11-12 item 7 plus ruling 2026-11-24 (#282), the elk-engine line in the
   #179 ruling's order after #265 made `@knowvah/elk-engine` the only ELK backend; keep the `@see` to
   `License.java:226-237`.
4. **D2 check.** `grep -rn -i elkjs src/ NOTICE DIVERGENCES.md`: journal the result. A credit naming elkjs in
   `src/diagrams/version/` or `NOTICE` is removed here; mentions of elkjs as history elsewhere are not credits.
5. **Measure.** `npx vitest run tests/unit/version` (read the count), then the authored ratchet: journal which rows
   fail (expected: exactly `cov-license`, `cov-licence`, `cov-license-upper`). `cov-refuse-license` must pass.
6. **Commit** `feat(version): credit elk-engine on the license page`, footer `Refs: #282`.

## Interface contract (consumed by T2)

The page `License.getCurrent().getText1(NONE) ++ getText2(NONE)` is 64 strings; index 60 (0-based) is the ELK line,
between KaTeX (59) and pako (61); index 63 is the closing blank. `PSystemLicense` draws it as a 581 × 779 page
(height derived, not measured by hand).

## Acceptance

- Given the NONE licence, when `getText2` runs, then its credits are Twemoji, KaTeX, the ELK line (exact #179 text),
  pako, xmldom, `' '`, and the whole page is 64 lines.
- Given `PSystemLicense.create` on `license`, when exported with the deterministic measurer, then the SVG root is
  `581px` × `779px` and every row sits on the 12px pitch at its derived x / textLength, the ELK row `measured`.
- Given the repo, when `grep -rn -i elkjs src/diagrams/version NOTICE` runs, then it prints nothing.
- Given T1's commit, when the authored ratchet runs, then only the three license rows differ from their baseline.

Observability N/A — no new observable operations. Rollback Reversible (revert the commit).
