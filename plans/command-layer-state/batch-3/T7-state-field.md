# T7: `StateRecords`, `CommandCreateState`, `CommandAddField`

**Context.** `state-commands-declarations.ts` reads a leaf state with four regexes. They refuse unicode ids, reject forms
that mix url, colour and line style, and know nothing the Java regex does not.

**Task.**
1. Create `state-records.ts` and give `StateDiagram` its `records` (D4). `ParseState` keeps its three tables for now, but
   they are the same objects, so the old parser is unchanged.
2. Port `$J/statediagram/command/CommandCreateState.java` whole: the regex with its four `CODE`/`DISPLAY` arms, `TAGS1`,
   the stereogroup, `TAGS2`, url, colour, `LINECOLOR`, `ADDFIELD`; then `executeArg`, including
   `You cannot use this stereotype here` and the concurrent-state refusal.
3. Port `CommandAddField.java` whole.
4. `CommandCreateClassMultilines.addTags` goes to `src/core/classdiagram/command/CommandCreateClassMultilines.ts` as that
   class's static function only. The class itself belongs to the class step.
5. After the upstream body, write the record: raw display, colour, `##` spec, stereogroup, url, each `ADDFIELD` line.

**Write-set:** the files above and `tests/unit/state/command/{CommandCreateState,CommandAddField}.test.ts`.
**Read-set:** `src/diagrams/state/{state-commands-declarations,state-entity-attributes,state-parse-resolve,state-parse-state,state-pseudokind}.ts`,
`tests/unit/state/{state-entity-attributes,state-stereogroup,state-guards}.test.ts`.

**Decisions:** D3, D4. **Interface outputs:** the batch overview.

**Acceptance.**
- Given `state "a" as A <<b>> [[http://x.com{tip} l]] #red;line:blue ##[bold]green : body`, then A has display `a`,
  stereotype `b`, the url with its tooltip, the merged colours and one body line.
- Given `state été` then `été : texte`, then entity `été` has body line `texte`.
- Given `state A <<entryPoint>>` at root, then the error is `You cannot use this stereotype here`.
- Given a state declared in one concurrent region and again outside it, then the error is
  `The state C has been created in a concurrent state : it cannot be used here.`
- Given the records, then the projected `State` of each case equals what `parseState` gives today, where today accepts it.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
