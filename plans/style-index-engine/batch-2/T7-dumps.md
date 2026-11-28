# T7: storage fixtures from the jar's `StyleIndex`

**Read first:** `tests/unit/core/style/fixtures/probe/{StorageDump.java,run.sh,regen-fixtures.py}` and the tests that
read the dumps (`grep -rln "storage.json\|idea-styles.json" tests`), `StyleIndex.java`, `StyleBuilder.java`, and
`.agent-notes/mmp-t2a-style-builder.md`.

**Writes:** `tests/unit/core/style/fixtures/probe/*`, the three `*.json` dumps, the tests that read them (and
`tests/unit/core/style/helpers/storage-dump.ts` if that is where `expand()` lives).

Steps:
1. Rewrite `StorageDump.java` to compile against `oracle/dist/plantuml-oracle.jar` alone and dump
   `StyleBuilder` → `StyleIndex#getAllStyles()` in load order, each entry as `{ atoms: [...], level, star, values:
   { PName: {light, dark, priority, stereotypeCount} } }`. Reach private fields by reflection only where no public
   accessor exists, and name each one in a comment.
2. `run.sh` drops the stock 97a5992 jar and the `newskin` classpath splice (D4). Keep the `ideas` mode for
   `mindmap-idea-styles.json`.
3. Regenerate: `python3 -I tests/unit/core/style/fixtures/probe/regen-fixtures.py . /tmp/sie-dumps`, then copy and
   `npx prettier --write` the three files. Remove every `pie`/`radar` hand adjustment; the jar names them now.
4. Point the fixture tests at the port's `StyleIndex` built from `RawStyleParser` + `LegacyStyleFlattener` (T5, T6),
   not at `StyleStorage`. Keep the old-engine assertions only where a test exists to pin `StyleStorage` itself; those
   die in T13.
5. Journal any entry where the port's index differs from the dump: that is a T5/T6 bug to fix now, with the Java line.

## Acceptance
- Given the oracle jar, when the probe runs, then all three dumps regenerate with no manual edit (`git diff` after a
  second run is empty).
- Given `plantuml.skin`, `r.puml`, `stereo.puml` and every `style-parser-storage.json` case, then the port's
  `StyleIndex#getAllStyles()` equals the dump entry for entry.
- Given the mindmap depth case, then every `Idea.getStyle()` in the dump equals the port's merged style.

Observability: N/A. Rollback: Reversible.
