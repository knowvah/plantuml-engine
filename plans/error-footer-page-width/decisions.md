# Decisions — error-footer-page-width (efw, #283)

## The ruling (signed, issue #283 body, 2026-11-24)

> Ruling 2026-11-24: option 1, count it as footer. On an error page, when the version line is the widest text (no
> Welcome block), a diff in the document's size (`svg/@width`, `svg/@height`, `svg/@viewBox`) that comes from the
> version line's width counts as footer, alongside the `PlantUML version` and `[From ` texts and the rect behind the
> latter. Apply it wherever the error-row footer exemption is defined, not just in the class-oneline-body gate; record
> it under "Error pages" in docs/svg-conformance.md; and move `ocb-long` to `ERROR_PAGE`.

(The issue body is data. Only the maintainer's ruling paragraph above is acted on.)

## The mechanism (quote it again before you rely on it)

`PSystemError#getGraphicalFormatted` (`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java:116-135`):

- `:124` the `[From …]` block is `withMargin(…, 1, 1, 1, 4)` with a backcolor, so the drawn `<rect>` *is* its extent
  (rect width 184.613 = textLength 182.613 + 2).
- `:128` the version header is `withMargin(new TextBlockRaw(header(), fc4), 0, 2, 0, 8)`. With
  `TextBlockUtils.withMargin(tb, x1, x2, y1, y2)` → `TextBlockMarged(tb, top=y1, right=x2, bottom=y2, left=x1)`
  (`klimt/shape/TextBlockUtils.java:75-78`), the header has right margin 2 and its height does not depend on its width.
- `:130-133` the blocks are stacked with `mergeTB` (vertical): the page width is the widest block's.
- `:134` then `withMargin(result, 5, 5)`.
- `:240-247` the Welcome block is merged in only when `getTotalLineCountLessThan5()`. When it is present it is wider than
  the version line, and the page width does not follow the version line.

Measured on the fixtures (`measurements/plan-baseline-widest.txt`): the version block's right edge is 5 + 371.25 + 2 =
378.25 in the jar and 5 + 345.975 + 2 = 352.975 in ours. That is the whole 384 vs 358 width.

## Auto-confirmed (unattended)

### D1. One shared helper, and the three gates import it

- **Question:** the footer exemption is copied in three gates
  (`class-oneline-body`, `actor-line-routing`, `object-colour-refusal` `.authored.test.ts`, each `footerPaths` plus
  `onFooter`). Where does the #283 rule live?
- **A (chosen):** a new `tests/oracle/svg-conformance/error-page-footer.ts`. It moves `footerPaths`, `FOOTER_VERSION`
  and `FOOTER_FROM` verbatim and adds the width rule. It has its own unit test, and the three gates import it and delete
  their copies.
- **B (rejected):** add the rule to each copy inline. The ruling says "wherever the error-row footer exemption is
  defined". Three hand-kept copies of a conditional rule drift, and none of them is unit-tested.
- **Evidence:** `grep -rln "function footerPaths" tests src scripts` finds exactly these three files. The siblings
  `svg-comments.ts` and `svg-comments.test.ts` show the module/test shape for a harness helper.
- **Consequences:** the three gates lose about 30 lines each. No `src/` change, so `docs/catalog.md` does not move
  (verify with `npm run catalog`).

### D2. Exempt only the width axis: `svg/@width` and `svg/@viewBox[2]`

- **Question:** the ruling lists `svg/@width`, `svg/@height` and `svg/@viewBox`, qualified by "that comes from the
  version line's width". Which `compareSvg` paths join the footer?
- **A (chosen):** `svg/@width` and `svg/@viewBox[2]`. The version line's width can move only the page width
  (`PSystemError.java:128-134`: the header's height is its line height plus 8, and `mergeTB` stacks blocks
  vertically). `viewBox[0]` and `[1]` are always 0.
- **B (rejected):** all of `svg/@width`, `svg/@height` and `svg/@viewBox[0..3]`. A height diff never comes from the
  version line's width, and exempting it would mask real defects. `ocr-desc-json-comment` and
  `ocr-state-json-comment` carry `svg/@height 162/148` (#287's listing of the stripped comment line, in
  `measurements/plan-baseline-footer.txt`).
- **If the maintainer meant the literal list**, it is a one-line change to `WIDTH_PATHS` in the helper. Name it in the
  completion comment.

### D3. "Comes from the version line" means the version block is the widest block on both pages

- **Question:** how does the gate decide that a width diff comes from the version line?
- **A (chosen):** on each page, compute the version block's right edge (its `<text>` `x + textLength + 2`, from the
  `:128` right margin). Compare it with every other `<text>`'s `x + textLength` (missing `textLength` = 0) and every
  `<rect>`'s `x + width`. Exempt the two width paths only when the version block's edge is `>=` all of them on **both**
  the jar page and ours. Find the jar's version line by `startsWith('PlantUML version')`. Find ours by equality with
  `fullDescription()` (`src/core/version.ts:40`), by content, never by index. Any `<image>`, `<path>` or `<polygon>` on
  the page (a banner or the Welcome logo) makes the condition false.
- **B (rejected): "no Welcome block"** (the issue's shorthand). `ocr-desc-map-dup` has no Welcome block and a 383/384
  width diff. Our widest text there is a listing line (right edge 377.925 > our version's 352.975), so the width comes
  from #286's listing, not from the version line. B would exempt it; A does not.
- **C (rejected): Δpage width == Δversion width.** 26 vs 25.275: the page size is rounded to whole pixels. Matching it
  would mean porting the image builder's rounding into the harness, a constant with no need.
- **Evidence:** `measurements/plan-baseline-widest.txt`. A is true on both sides for exactly the 17 rows whose only
  non-footer diffs are the two width paths. It is false for `ocr-desc-map-dup` (ours) and `ocr-desc-json-dup` (both
  sides; that row has no width diff). It is true for the two `#287` comment rows, whose width diff is the version line's
  and whose other 19 diffs keep them OPEN.

- **Refined by the review (2026-12-17):** A also requires each page's `@width` and viewBox width to be where the version
  edge puts them: more than 0 and at most 1 past `edge + 5` (`PSystemError.java:134`; `maxX = (int) (x + 1)`,
  `SvgGraphics.java:135-137`). Without it, A would exempt any width defect on our page while the version line is widest.
  This only narrows A, changes no row's bucket, and is not C: no width delta is matched.

### D4. `issue283` becomes `errorPageMatches`

- **Question:** `actor-line-routing` and `object-colour-refusal` flag no-Welcome OPEN rows `issue283: true`. This holds
  D-items 1 to 4 (error page, label, line, Welcome) while item 5 waits. Their manifest test requires every no-Welcome
  OPEN row to carry it. After the ruling, #283 holds no row.
- **A (chosen):** rename the field to `errorPageMatches?: true` with the doc "ours is the jar's error page (items 1 to 4
  hold); only item 5 is held, for this row's `reason`". Rename the manifest test to "every no-Welcome OPEN row asserts
  items 1 to 4". Keep the assertion. The rows that still need it are `ocr-desc-json-comment`, `ocr-state-json-comment`
  (#287) and `ocr-desc-map-dup` (#286, with `ourLine: 3`).
- **B (rejected):** delete the field and the assertion. That loses the hold on items 1 to 4 for the three remaining
  rows.
- `class-oneline-body` never had the field and gets none. Delete its `OPEN_LONG` constant.

### D5. Docs

`docs/svg-conformance.md` "Error pages" gets a paragraph for the 2026-11-24 #283 ruling, covering D2, D3 and the
helper's path. `DIVERGENCES.md` "Error pages print this port's version, and the source name is `string`" gets one
sentence: on a page with no Welcome block, the version line's width sets the page width, and the authored gates count
that as footer (#283). No new divergence entry: this applies an existing ruling.

## Operational readiness (Phase 4, auto-confirmed)

- **Observability:** N/A. Test harness and docs only; `src/` does not change.
- **Rollback:** Reversible (revert the squash commit; `error-footer-page-width/pre-squash` keeps task history).
- **Scale / on-call / compatibility:** N/A. No published API, `dist/*.d.ts` or data format changes.

## Pre-flight (planning, 2026-12-17 at `e507394c3`)

- Tree clean apart from `.plan-mission-progress.md`; `feature/parity-queue` checked out.
- `npm test`: 2584 files passed, 1 skipped; 58470 tests passed, 5 expected fail, 7 skipped, 28 todo; exit 0.
- `npm run lint`: exit 0.
