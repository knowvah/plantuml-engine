# T12: switch `parseState`, retire the old parser

**Context.** T11 showed the two parsers agree, but for the jar's own answers.

**Task.**
1. `parseState` becomes the factory path. Keep the export name and signature (`index.ts` and 30 tests import it).
2. Delete what only the old parser used: `state-commands.ts`, `state-commands-declarations.ts`, `state-commands-notes.ts`,
   `state-json-commands.ts`, `state-transitions.ts`, `state-notes.ts`, `state-note-multiline.ts`,
   `state-note-entities.ts`, `state-link-add.ts`, `state-node-style.ts`, `state-parse-helpers.ts`,
   `state-parse-resolve.ts`, `state-entity-attributes.ts`, `state-pseudokind.ts`. Grep each export first.
3. `state-parse-state.ts` is also read by layout (`state-composite-*.ts`, `state-svek-*.ts`,
   `state-ast-from-diagram.ts`). Keep those helpers (`makeState`, `scopeIdOf`, `ownerGroup`, `isConcurrentRegion`,
   `regionNumberOf`, `transitionsInScope`, `concurrentRegionScopeId`, `pseudoTickKey`) in a file named for what is left,
   `state-scopes.ts`, and delete `ParseState`. `state-directives.ts`, `state-url.ts` and `state-endpoint-ids.ts` serve
   layout and stay.
4. Rewrite each unit test that imports a deleted helper against the command or `parseState`, asserting the same values.
5. Move every finished row of T1's gate from `PENDING` to `ROWS`.
6. Compare with `/tmp/clst-ast-base`, and run the listing probe.

**Write-set:** the files above, `tests/unit/state/*`, `tests/unit/{annotations-parsers-a,sprite-parsers}.test.ts`,
`tests/unit/core/command/Command.test.ts`, `tests/unit/class/object-colour-refusal.test.ts` if they reach a deleted file.
**Read-set:** T11's journal rows; `grep -rl "diagrams/state/state-" tests scripts plans --include=*.ts --include=*.mts`.

**Decisions:** D4, D5, D7. If `src/core/command/Command.ts` (the pattern table) loses its last user, delete it too.

**Acceptance.**
- Given the gate, then `PENDING` is empty, or each row left names the issue that owns it.
- Given #291's repro, then the page is the jar's syntax error at line 4, with and without
  `skinparam stateDiagramEdgeLabelStyle node`.
- Given the snapshot compare, then it lists exactly the inputs T11 explained.
- Given `grep -rl "state-commands\|state-json-commands\|state-transitions" src tests`, then nothing imports them.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
