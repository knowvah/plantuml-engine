# Decisions — teoz-over-several-push (tosp)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-17 from issue #268. Each decision took the planner's recommendation; the rejected
options and the evidence are recorded so the maintainer can audit them. Java paths are under
`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`, at the pin `1b659af4e` (`oracle/pin.json`, the
checkout's HEAD). The issue's line numbers are from the previous pin `b066ee08c`.

### What upstream does (read at the pin)

- `PlayingSpace#ensureDisjoint` (`sequencediagram/teoz/PlayingSpace.java:238-286`) reads all four of
  `a.getMinX()`, `a.getMaxX()`, `b.getMinX()`, `b.getMaxX()` first. It skips the pair on a shared anchor
  (`:263-264`) or when `cannotPushApart` holds (`:280-281`). Otherwise it calls `bMin.ensureBiggerThan(aMax)`
  (`:283-286`).
- `cannotPushApart` (`:294-311`) is false whenever `left` is not a lone `Note`. When `left` is an `OVER_SEVERAL`
  note, it compares the note's rightmost participant against `leftmostPosB(right)` (`:317-342`). It is already
  ported (`sequence-layout-parallel-disjoint.ts#cannotPushApart`, from the #3022 port).
- `NoteTile` (`sequencediagram/teoz/NoteTile.java`), for `OVER_SEVERAL`:
  - `getUsedWidth` (`:176-188`) is `max(preferred, ls2.getPosD().getCurrentValue() - ls1.getPosB().getCurrentValue())`,
    read when it is called.
  - `getX` (`:191-209`) is `RealUtils.middle(ls1.getPosC(), ls2.getPosC()).addFixed(-used / 2)`.
  - `getMinX` (`:315-322`) is `RealUtils.min(getX, ls1.getPosB())`.
  - `getMaxX` (`:325-332`) is `RealUtils.max(getX + used, ls2.getPosD())`.
- `NotesTile` (`sequencediagram/teoz/NotesTile.java`):
  - `getUsedWidth` (`:140-145`) is the preferred width only.
  - An `OVER_SEVERAL` member's `getX` (`:165-169`) is `middle(posC1, posC2) - width / 2`.
  - `getMinX`/`getMaxX` (`:228-246`) are the min of every member's `getX` and the max of every member's `getX2`.
    They add no `posB`/`posD` candidates.
- `RealUtils.middle` (`real/RealUtils.java:61-63`) builds a `RealMiddle2` (`real/RealMiddle2.java:40-75`). Its
  `ensureBiggerThan` registers one force on the middle (`:66-68`), and a push splits evenly between the two ends
  (`:71-74`). This is already ported as `sequence-real-line.ts#RealMiddle2`.
- There is one `xorigin.compileNow()` (`SequenceDiagramFileMakerTeoz.java:116`), after `mainTile.addConstraints()`
  (`:115`). `RealImpl#addAtLeast` creates its variable at `currentValue + delta` (`real/RealImpl.java:56-60`).
  So every `getCurrentValue()` read during registration sees the heads laid end to end: `posB[i] = Σ widths[<i]`.
  `sequence-tile-margins.ts` (header `:16-18`, `addTileMargins` `:207-212`) relies on the same fact.

**Port.** `noteTileFootprint` (`src/diagrams/sequence/sequence-note-width.ts`) returns `undefined` as soon as one
member is `OVER_SEVERAL`. The JSDoc says this is because no `Anchor` can spell a midpoint. `tileFootprint`
(`sequence-layout-parallel-disjoint.ts`) maps that to `UNREACHABLE`, so `disjoint` registers nothing, whatever
`cannotPushApart` returns.

### D1. A midpoint is a new `Anchor` variant, resolved by `RealMiddle2`

**Question.** How does a footprint candidate name `middle(posC(i), posC(j)) + offset`?

- **A (taken).** Make `Anchor` (`sequence-layout-participant-constraints.ts:68-72`) a discriminated union. The point
  variant `{ index, offset, at: 'B' | 'C' | 'D' }` is unchanged. Add a middle variant
  `{ index, index2, offset, at: 'M' }`. `anchorReal` (`sequence-real-force.ts:164-169`) resolves it to
  `middle(posC(index), posC(index2)).addFixed(offset)`, which is the shape of `NoteTile.java:199-203`. Every
  consumer that switches on `at` must then say what it does with `'M'`, and the compiler enforces it. The only
  such consumer outside the solver is `leastOf` (`sequence-layout-parallel-disjoint.ts:300-304`). No `'M'` anchor
  can reach it: a group's children add no standalone-note footprint (`otherChild`), and a top/bottom wrapper wraps a
  message. State that with a type or a quoted contract, not a silent rank.
- **B (rejected).** Change `DisjointConstraint.lows/highs` to `NotePoint[]`. `NotePoint` already spells a midpoint
  (`sequence-layout-participant-constraints.ts:98-101`). But that changes the constraint shape for every tile kind
  (messages, groups, exo, life events) to serve one, so it has a wider blast radius for the same Real graph.
- **C (rejected).** Add an optional `index2` to the existing `Anchor`. Every consumer that ignores the new field,
  such as `leastOf` or `shift`, would silently treat a midpoint as the centre of `index`. That is the error class a
  discriminant exists to stop.

**Evidence.** A reverted planning prototype of A + D2 (`measurements/planning-prototype.diff`, about 30 lines over
5 files, evidence only and not the implementation) took all 22 rows in `measurements/fixtures/` to 0 diffs. It moved
0 of the 94 `render-hash.mts` rows and left 159 of 160 files green across `tests/unit/sequence` and the two sequence
ratchets. The one failure was a cold-cache timeout, explained in journal row 0.

**Consequences.** `Anchor` stops being an `interface`. `NotePoint.anchors` keeps using point anchors only, and
`notesGroupConstraints` is unchanged. Whether `Anchor` is exported or renamed decides whether `docs/catalog.md`
moves: run `npm run catalog` if it does.

### D2. The pre-solve `getUsedWidth` reads the heads laid end to end, carried on the `Scan`

**Question.** Where does `NoteTile#getUsedWidth`'s registration-time read of `posD(ls2) - posB(ls1)` come from?
The row is solved after the scan.

- **A (taken).** The `Scan` carries each head's pre-solve `posB`, `Σ widths[<i]`, from one pure helper. Both scan
  builders use that helper: `scanMessageLabels` and `addTileMargins`. `addTileMargins` already computes the same
  array as `Row.posB` and should use the helper too, so the two cannot drift. `scanMessageLabels` takes the head
  widths as a required argument. `computeParticipantLayout` (`sequence-layout-participants.ts:70-111`) computes
  `participantWidths` before the scan instead of after it. `computeParticipantWidths` reads only the participants
  and `ctx`: verify that before moving it. `noteTileFootprint` then computes
  `used = max(noteComponentWidth, posD2 - posB1)` with `posD2 = posB[i2] + widths[i2]`, exactly as
  `sequence-tile-margins.ts#severalNote` does. The values stay doubles, as the Java's `getUsedWidth` is.
- **B (rejected).** An anchor kind that carries the note width and reads `posB`/`posD` `getCurrentValue()` inside
  `anchorReal` at registration. It gives the same values, because nothing compiles before registration. But it puts
  measurement into the solver, and an anchor stops being a point. Upstream also computes the double in the tile
  (`getX`) and hands the Real graph a fixed offset.
- **C (rejected).** Read the solved positions from the previous layout pass, as `MessageLevels` does for live
  levels. The jar reads pre-solve, so this would fit the solution rather than mirror the read.

**Evidence.** The same prototype. `over-reversed-left-of` (`note over B, A`) is the row that tells A from a
written-order mistake. The jar draws it 266 wide against 276 for `note over A, B`, because `posD(A) - posB(B) < 0`
and so `used` falls back to the preferred width. The prototype matches both.

**Consequences.** The `scanMessageLabels` signature changes, along with its callers in `tests/unit/sequence/`
(`note-width.test.ts:40`, `width-terms.test.ts:118`, `group-clearance.test.ts:538,582,597`). The written order of
`note over X, Y` is kept: `participants[0]` is `ls1`, `participants[1]` is `ls2`.

### D3. A `NotesTile` with an `OVER_SEVERAL` member gets its footprint too, in its own task

**Question.** `noteTileFootprint` serves both the lone `NoteTile` and a `/` group's `NotesTile`. Is the group case
in scope?

- **A (taken).** Yes, as T2. Each member is a point, `middle(posC1, posC2) ± width / 2` for an `OVER_SEVERAL` member,
  and the group adds no `posB`/`posD` candidates and no pre-solve read (`NotesTile.java:140-145,165-169,228-246`).
  A `Notes` is never itself the `&` member (`NotesTile.java:95-99`). It can still be the earlier tile of a run, and
  then `ensureDisjoint` reads its footprint.
- **B (rejected).** Leave it for a later issue. It is the same function and the same missing anchor. Two measured
  rows diverge on the base (`notes-group-then-right` 18, `notes-group-several-second` 20) and reach 0 with it.
  CLAUDE.md treats an edge case found in scope as the work.

### D4. The rows are held in a new all-zero authored gate

- **A (taken).** `tests/fixtures/teoz-over-several-push/<row>.puml` + `<row>.svg` (the jar's render, via
  `scripts/oracle-render.sh`), gated by `tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts`
  through `describeAuthoredRows` (`tests/helpers/authored-rows.ts`), as `teoz-self-note-stack.authored.test.ts`
  does. The issue's repro is `issue-over-left-of`. `tests/unit/sequence/teoz-3022-note-over-several.test.ts` and its
  two upstream fixtures stay as they are. Re-rendered at the pin `1b659af4e`, both oracles are byte-identical to the
  committed `b066ee08c` copies (journal row 0).
- **B (rejected).** Add the rows to the `teoz-3022` unit test. It checks neither rows on disk nor SVG comments.
- **C (rejected).** Add them to `oracle/goldens/svg-sequence/` ratchets, which hold corpus rows, not authored ones.

**Rows (22).** The first 20 (T1) are lone `NoteTile`s:
- the issue repro;
- the note as the left tile beside a note `left of` / `right of` / `over`, a message, a group, or another
  over-several note;
- the note as the right tile, after a note `right of` (both written orders), a forward message or a reverse
  message;
- the written order reversed, a note wider than its heads, a three-participant span, a long first head;
- `note over A, A`, a three-tile run, `hnote`/`rnote`, activation, and a box.

Five rows are controls already at 0 on the base: `message-then-over`, `over-activated`, `over-box`,
`over-left-of-same-end` and `reverse-message-then-over`. The last 2 (T2) are `/` groups: `notes-group-then-right`
and `notes-group-several-second`.

### D5. No pinned golden or corpus verdict is expected to move

All 94 corpus/fixture/golden rows that hold a note over several hashed identically before and after the prototype.
That includes `gacujo-48-leto751`, the corpus row whose source comment reads "& over two participants does not
[work]". It is conformant today: its `&` note is the right tile, and the jar's push changes nothing there. After
T1 the port registers that push too, so the row becomes the guard for that direction. Any moved hash at exit is
measured against its oracle (stop 1 if a conformant row is lost).

### Out of scope, measured: a `&` tile beside a group

`measurements/side/` holds three rows whose diffs this mechanism does not touch:
- `group-with-message-then-left-of`: 14 diffs, all in height (130 vs the jar's 152).
- `group-with-over-one-then-left-of`: 34 diffs (width 297 vs 420, and height).
- `group-with-over-then-left-of`: 34 diffs; the prototype leaves it at 34.

The height gap appears even with no note in the group, so it is a separate mechanism in how a `&` tile after
`end` is placed, plus a width gap: `otherChild` (`sequence-layout-parallel-disjoint.ts`) gives a group no footprint
for a standalone note child. T3 files this per the filing rules. It is not fixed here.
