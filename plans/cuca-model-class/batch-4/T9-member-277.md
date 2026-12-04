# T9: #277, a member tip follows its own hide fold

**Ruling (on #277, 2026-11-24):** "yes, match the jar. A member tip follows its own hide fold; `hide *` hides it, as
the jar does. This overrides the brief's 'never set on a `'tips'` geo' instruction."

**Upstream:** `net/atmp/CucaDiagram.java:836-837` (`isNoteWithSingleLinkAttachedTo` returns null for anything but
`NOTE`, so a TIPS leaf folds its own `hides2` rules in `isHidden` `:778-794`), `svek/SvekResult.java:82-90` (a hidden
entity is drawn through `UHidden`), `klimt/drawing/AbstractUGraphic.java:199-217` (comments before the hidden test).

## Steps (diagnosis rules apply: state the mechanism before the fix)

1. Measure both rows (`hnh-tips-hide-star`, `hnh-tips-hide-star-show-host`) with `measure.mts` and against
   `scripts/oracle-render.sh` after T8. Read `note-hidden.ts#markHiddenNotes` and `renderer-note-dispatch.ts
   #renderOneNote`'s tips branch: where is the tip still drawn?
2. Write the mechanism artifact (mechanism, origin `file:line`, causal chain, ruled out) in the journal.
3. Carry core's answer onto the `'tips'` geo and draw a hidden tip as upstream draws a hidden entity (only what
   `UHidden` lets through: compare with the description engine's `renderer-hidden-graphic.ts`, cmde journal 29, and
   reuse it if it fits rather than writing a second copy).
4. Move both rows into `ZERO` in `hidden-note-host.authored.test.ts`; `hnh-tips-on-member` (`hide B` on the host) must
   still draw its tip. Check the issue's repro against the oracle.

## Acceptance

- Given #277's repro (`class A { m() }`, `class B`, `A --> B`, a tip on `A::m()`, `hide *`, `show A`), then no tip is
  drawn and `compareSvg` against the oracle gives 0 diffs.
- Given `hnh-tips-on-member`, then the tip is still drawn (its host's hide does not reach it).
- Given `measure.mts` over `tests/fixtures/hidden-note-host`, then every other row is unchanged.

Observability: N/A. Rollback: Reversible.
