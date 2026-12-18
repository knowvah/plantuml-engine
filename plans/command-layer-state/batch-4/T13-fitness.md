# T13: the fork detector covers the command layer

**Context.** `tests/helpers/cuca-forks.ts#CORE_CUCA_DIRS` lists svek, cucadiagram, abel, plasma and elk. The command
directories are not in it, so a new state copy of a command would not be seen.

**Task.**
1. Add `src/core/command`, `src/core/classdiagram`, `src/core/objectdiagram` and `src/core/statediagram` to
   `CORE_CUCA_DIRS`. Re-pin with `npx tsx scripts/update-cuca-fork-pin.ts`. The new entries are the class, description and
   other engines' existing copies, now visible. Journal the count per engine (planning: class 39, description 13).
2. Write `tests/architecture/command-layer-state.test.ts`, after `cuca-model-state.test.ts`: the pin holds no
   `src/diagrams/state` fork of a class of this layer, no state file exports a retired helper, and the detector fails on a
   re-added entry.
3. A state file that only cites a command class in a layout comment either imports it or drops the `@see` for a plain
   mention. Do not add an allowance.

**Write-set:** `tests/helpers/cuca-forks.ts`, `tests/architecture/{cuca-fork-pin.json,command-layer-state.test.ts}`, state
doc comments. **Read-set:** `tests/architecture/{cuca-model-state,cuca-forks}.test.ts`, `scripts/update-cuca-fork-pin.ts`.

**Decisions:** D1.

**Acceptance.**
- Given the pin, then it lists 0 state entries for this layer's classes.
- Given a fixture entry `src/diagrams/state/state-commands.ts CommandCreateState`, then the new test's check reports it.
- Given the pin diff, then it removes no entry that still exists and adds only classes of the new directories.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
