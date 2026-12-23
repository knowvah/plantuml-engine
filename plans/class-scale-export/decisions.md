# Decisions (cse)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #344 --branch feature/parity-queue` on 2026-12-22 at `0c2827e17`. Nobody
confirmed these. Each records the rejected options and the evidence, so the user can audit it.

Java lines are at the **oracle pin** `1b659af4e` (D8). `TextBlockExporter.java` is in `core/`.

### D1: Class draws at 1x, and core `exportTo` scales it once

**Decision.** `layoutClass` returns unscaled geometry plus the `ScaleSpec`. `renderClass` draws inside
`withDeferredFormat(isExportScaled(scale, dpi), …)` and puts `scaleSpec`, `dpi` and `numbersDeferred` on the fragment.
`finalizeClassFragment` calls `exportTo`. This is the pattern state, sequence, description and activity already use.

**Rejected.** *Scale the chrome inside class too:* a second copy of `computeScaleFactor`, over a dimension the class
layout does not know, and ELK and #406 stay broken. *Draw all of class through klimt now:* that is #302, #303 and #304.

**Evidence.** `TextBlockExporter.java:310-320` computes the factor over block, chrome and margin. Spike: 72 of 72 probes
at 0, no corpus row further from the jar.

### D2: `scaleK` and `ScaledTheme` go in the same mission

**Decision.** After D1 the factor is always 1 in class. Batch 4 removes the parameter, the un-scaling helpers and the
type. **Rejected.** *Leave `k = 1` in place:* dead code in 31 files (corrected 2026-12-23: planned as 33), and a second scale path that a later change could
wake up. The issue asks for no caller of `scaleClassGeometry`; keeping its theme half would only hide the rest.

### D3: Each `newpage` page exports itself

**Decision.** A page keeps its own raw dimension, document margin and scale, and its slice carries them.
`later-pages.ts#laterPage` hands on the last `dpi` set before the page. Nothing else crosses a page.

**Rejected.** *One factor for the stacked pages (today):* `NewpagedDiagram#getExporter` exports the page's own diagram,
and `descdiagram/command/CommandNewpage.java:83-91` copies only `dpi`. **Evidence.** The pages set has 13 rows, 12 above
0 today, and all are at 0 in the spike. It includes an unscaled defect: a sliced page adds its margin twice.

### D4: One `maybeDrawBorder`, shared by class, state and sequence

**Decision.** Sequence already ports it whole: colour or thickness alone, thickness, round corner, sized from the
exported dimension with chrome (`TextBlockExporter.java:326-343`). Move it to core `diagram-border.ts`; class and state
drop their partial copy, which ignores thickness and corner and draws nothing when there is a title.

**Rejected.** *Fix class's copy alone:* the state copy is the same function. **Evidence.** All 11 border probes go to 0, and
no sequence or state corpus row moves.

### D5: The string passes edit tag attributes only

**Decision.** `shiftFragmentBody`, `formatScaledFragmentBody` and `scaleActivityBody` match `x="10"` anywhere, so they
rewrite a diagram's own text. They get one helper that applies the edit inside tags only.

**Why here.** D1 sends every class text through these passes. Without it, a member `x="10"` would be a new loss.
**Rejected.** *Escape quotes in text:* the jar writes them raw. **Constraint.** The tag regex must be linear: CodeQL
fails on polynomial ones. A small scanner is as good.

### D6: State's background takes the exported dimension untruncated

**Decision.** `finalizeStateFragment` truncates the background rect after scaling; the jar writes `format(maxX)`
(`SvgGraphics.java:855-866`). Fixed in T2, as it is the same finalizer layer. The unit test "truncates the rect to the
integer canvas, as before" asserts the defect, and is rewritten from the jar's `state-bg` render.

### D7: No new divergence

Every residual below has another cause and another issue. None may be signed off here.

### D8: The spec is the oracle pin

Read and cite Java at `1b659af4e`. The issue quotes `b066ee08c`; the lines moved, the behaviour did not.

### D9: Deferred text widths under a scale

`class-cluster-header.ts` already builds a deferred body for a scaled header. Under the outer deferred draw it must use
that body, or 5 rows round `textLength` twice (0.001 off). `svg-format.ts` exposes whether a draw is deferred. When T7
removes `k`, only the deferred body stays, if the 1x output does not move.

## Out of scope, each with its cause

| What | Why |
|---|---|
| `!option handwritten true` under scale, 4 diffs | The handwritten filter: #402 |
| `<latex>` in a scaled class, 1 diff | KaTeX instead of JLaTeXMath, already in `DIVERGENCES.md` |
| `!pragma layout smetana`, 185 diffs | Same count at 1x: Smetana geometry, never chased (project ruling 2026-08-09) |
| ~~Description and activity draw no diagram border at all~~ | Amended 2026-12-23: T10 fixed both (journal 27). 14 other engines lack it: #409 |
| Clusters, leaves and notes as strings | #302, #303, #304 |

## Operational readiness

- **Observability:** N/A. A pure function with no runtime service. The gates are the signal.
- **Rollback:** Reversible. Revert the squash commit; no data or format is stored.
- **Scale and load:** no new pass beyond the one other engines already run. The body is walked once more when scaled.
- **Failure modes:** a scaled class diagram drawn wrong. Detected by the authored gate and the survey.
- **Compatibility:** no API or type change. Scaled, titled, bordered and multi-page class output changes toward the jar.

**Amended 2026-12-23 (post-merge review).** The blast radius is wider than the lines above say:

- **Every engine:** the shift, format, scale and colour-mapper passes edit whole attributes (`serialized-markup.ts`), so a
  text or a tooltip that reads like an attribute no longer changes. This runs at 1x too.
- **State, sequence, description, activity:** the diagram border comes from `diagram-border.ts`. It ignores a `<style>`
  corner, and one thicker than the document draws nothing.
- **Colours:** an unparsable half of `?light:dark` is white in every engine, and `pathHoverColor` prints only a hex. A
  scheme or `automatic` there is an error page, as in the jar.
- **D9:** `svg-format.ts` no longer exposes whether a draw is deferred. Nothing read it after T7.
