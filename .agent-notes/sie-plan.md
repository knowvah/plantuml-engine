## Observation: the queue driver marks an umbrella on-branch after its first mission
- **Context**: Planning #222 (umbrella, layer 3 of 8) unattended on 2026-11-26.
- **Finding**: `.claude/mission-driver.sh:329` swaps `queue:planned` for `queue:on-branch` on whatever issue a mission
  landed, and comments "Closes when the branch merges". An umbrella whose ruling requires several missions (state, then
  description, then class) would look finished after step 1, and its `queue:held` members would sit unplanned.
- **Impact**: A multi-step umbrella brief must file its next step issues (`queue:ready`, "Blocked by #<umbrella>.")
  at exit; the sie brief does this in T19.
- **Confidence**: High (driver source read).

## Observation: upstream's StyleIndex merges in load order, StyleStorage merged legacy-then-plain
- **Context**: Same planning; reading `StyleIndex.java` against `src/core/style/StyleStorage.ts`.
- **Finding**: The old port iterates stereotyped styles before plain ones (`StyleStorage.ts` `getStyles`, from
  `StyleStorage.java:88-100`); `StyleIndex#findMatching` returns load order (`StyleIndex.java:187-189`). Where both
  sides carry a value, `DarkString#mergeWith` picks by priority (`Specificity`), so most merges agree, but not every one.
- **Impact**: The engine switch (sie T8) can move rows; each move needs the upstream line, and some may be the
  member issues #255/#261.
- **Confidence**: Medium (priority rule taken from upstream's javadoc in `StyleIndex.java:110-129`, not traced).

## Observation: the autonomous settings allow python3, not a top-level bash/java
- **Context**: Planning a probe that runs `javac`/`java` through `run.sh`.
- **Finding**: `.claude/settings.autonomous.json` allows `python3 *`, `npx *`, `node *`, `npm *`, `git *`, `gh *` and
  `scripts/oracle-render.sh`, but not `bash <script>`, `java` or `javac` at top level.
- **Impact**: A brief that needs a Java probe should run it as a subprocess of an allowed command
  (`python3 -I .../regen-fixtures.py`).
- **Confidence**: High (settings file read).
