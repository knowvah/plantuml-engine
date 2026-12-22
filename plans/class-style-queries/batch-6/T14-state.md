# T14: two state values still off the style

**Read first:** `EntityImageState.java:80-130`; `EntityImageCircleStart.java`, `CircleStart.java:80-100`,
`EntityImageCircleEnd.java`, `CircleEnd.java:75-112`; `.agent-notes/ssq-T6.md`; row 32 of
`plans/state-style-queries/decision-journal.md`.

**Evidence from planning:** `StateZoneText` (`state-box-style.ts`) carries a fill, size, family and hyperlink but no font
style, and neither `state-pseudo-style.ts` nor `renderer-pseudostate.ts` mentions shadowing, while core `CircleStart.ts:59`
and `CircleEnd.ts:66` do.

**Do:**
1. Carry the name and description zones' `FontStyle` from the merged style to the sizer and the renderer. Bold text is
   wider, so both must use it.
2. Give start and end circles their style's shadow, and the drawing the extra extent it needs.

## Acceptance
- Given `m258_sonyxperiadev_state` and `m258_rose_state`, then both are ZERO.
- Given a composite state with a later `root { FontStyle }`, then it matches a jar probe.
- Given `CSQ_ENGINES=state`, then every mode-1 snapshot difference is toward the jar and no state survey row is lost.

Observability: N/A. Rollback: Reversible (revert the commit).
