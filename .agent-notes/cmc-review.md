## Observation: the refusal gate cannot see a jar error page that opens with the Welcome tutorial
- **Context**: cuca-model-class review (finding on `refusal-baseline.json` rows `fegafi-82-xiri255`,
  `revosa-68-goci965`).
- **Finding**: `tests/oracle/svg-conformance/refusal-coverage-gate.ts:77` and `routing-conformance-gate.ts:72` read
  only the first `HEAD_BYTES = 4096` of a golden. For a source under five lines, `PSystemError.java:260-262` draws
  `PSystemWelcome` above the error, so the jar's error banner lands near byte 5354 and the gate classifies the golden
  as `jarRendered: true`. Rows where both the jar and the port error are then pinned `known-gap` instead of counting
  as conformant error pages (ruling 2026-10-10). The same mechanism excuses 12 `unknown` rows (comment in
  `refusal-coverage.test.ts:240-252`) and 4 activity rows (`unknown-ledger/add4-T0b-activity.json`).
- **Impact**: this note is the tracker the two class rows' `reason` fields cite. The fix is a gate change: scan for
  the error signature past the Welcome block, or read the whole golden for error classification only. That fix
  would turn these rows into conformant error pages. No GitHub issue was filed from the headless review session.
- **Confidence**: High

## Observation: pre-squash shas in the ledgers resolve only through local tags
- **Context**: cuca-model-class review Note on `oracle/accepted-divergences.json` (`retiredBy` `8b78ee53c`, 9 rows)
  and `oracle/goldens/svg-conformance/refusal-baseline.json` (`measuredAgainstCommit` `304a1c34`, 2 rows). JSON
  carries no comments, so the review's comment lives here.
- **Finding**: Code review: retiredBy/measuredAgainstCommit shas (8b78ee53c, 304a1c34) are pre-squash commits
  reachable only through the local tag cuca-model-class/pre-squash. Revisit if that tag is not pushed or is deleted
  after the squash merge, at which point these references dangle.
- **Impact**: push `cuca-model-class/pre-squash` with the merge, or rewrite these fields to the squash commit.
- **Confidence**: High (`git tag -l` shows the tag; both shas are commits only through it)

## Observation: two more lizard TypeScript parse quirks
- **Context**: complexity findings 41 and 43 in the cuca-model-class review.
- **Finding**: (1) A `#` inside a regex literal (`replace(/#/g, '')`) makes lizard read the rest of the line as a
  directive and lose the function's end: `parseNoteOnLinkColors` measured 33 NLOC across the next three functions.
  `replaceAll('#', '')` behaves the same and parses correctly. (2) `if (...) { ... }` followed by a parenthesised cast
  call (`(same[0] as Association).createSecondAssociation(...)`) consumes a `#lizard forgives` set earlier in the
  body. It is the call-consumption quirk of `.agent-notes/O1-lizard-forgive-call-consumption.md`. That is why
  `AbstractClassOrObjectDiagram#associationClass3` still warns despite its marker. Interfaces declared right after a
  function are also counted into that function's NLOC. Declare them before it.
- **Impact**: when lizard reports a function far longer than its body, check its `length`/line span before
  refactoring.
- **Confidence**: High (bisected by deleting lines one at a time)

## Observation: a long link line still parses quadratically outside ARROW_RE
- **Context**: review 2, Warning on `class-link-type.ts` `ARROW_RE` (made atomic, `(?=([-=.]+))\2`).
- **Finding**: `arrowGroupsOf` is now linear (200,000 dashes in a few ms), but rendering `A <16,000 dashes> B` still
  takes about 6 s. The same input took the same time at `f58a10e41` (measured in a throwaway worktree), so the cost
  is in another stage of the class relationship path, not in `ARROW_RE`.
- **Impact**: a class source with a very long arrow can still stall a render. Profile `parseRelationshipWithArrow`
  (`REL_RE`, `REL_COLOR_CAPTURE_RE`) and layout with a 16k-dash link before a fix.
- **Confidence**: High (timings); Medium (that the parse regexes, not layout, are the cost)

## Observation: a note muted to a package keeps the jar's leaf display as the cluster title
- **Context**: review 2, D33 (`muteLeafRecord` now also unbinds the note record).
- **Finding**: for `note "hello" as N` followed by `package N {}`, the jar titles the cluster with the muted leaf's
  display (`hello`); ours titles it `N`. The note record is now gone from `ast.notes` as upstream drops it; only the
  title differs.
- **Impact**: a separate parity fix in the group title path (the group display after `muteToType`), not in
  `muteLeafRecord`.
- **Confidence**: High (jar oracle via `scripts/oracle-render.sh`)

## Observation: crash-page line numbers differ for a read of a popped root group
- **Context**: review 2, D44 (`}` with no open body pops the root, `CommandEndPackage.java:71-78`).
- **Finding**: `class A` / `}` / `class C` crashes on both sides (`IllegalStateException`), but the jar's crash page
  cites line 7 and ours line 5 for the same source (ours counts from the `@startuml` body).
- **Impact**: error-page parity only (ruling 2026-10-10 treats both as conformant); relevant if crash-page line
  numbers become a conformance target.
- **Confidence**: High (jar oracle)

## Observation: three class parser divergences found while probing bad names (review 2, D39)
- **Context**: jar probes in `/tmp/d39` for the switch to the throwing `quarkInContext`.
- **Finding**: (1) `class B extends a..`: the jar's `CommandCreateClass` regex rejects it (`Syntax Error?`); ours
  matches and refuses `Bad name since . is a separator` (both error pages). (2) `B..x <<s>>`: the jar runs
  `CommandStereotype` (registered before `CommandLinkClass`, `ClassDiagramFactory.java:141,143`) and crashes on the
  bad name; ours parses a link `B .. x` and draws. (3) A link `[[url]]` under `skinparam topurl`: the jar emits
  `http://t/x.html`, ours `x.html`. The renderer reads `Relationship.url` (`class-url.ts`), which never applies
  `topurl`; the core link now carries the prefixed url (`newClassLink`), but nothing draws from it.
- **Impact**: (2) and (3) are drawn-output divergences that need their own parity fixes; (1) is error-page only.
- **Confidence**: High (each checked against the jar with `scripts/oracle-render.sh`)
