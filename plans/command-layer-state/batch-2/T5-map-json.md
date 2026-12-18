# T5: `CommandCreateMap` and the json commands as classes

**Context.** State has no `map` command. Its json rules keep a pending machine in the loop, and an unparsable body draws an
empty leaf where the jar refuses the opener.

**Task.** Port into `src/core/objectdiagram/command/`:
- `$J/objectdiagram/command/CommandCreateMap.java` whole: `executeNow` (rows through `Bodier#addFieldOrMethod`, the
  linked rows' `Link` with `setPortMembers`), `executeArg0` (display, stereotype, colours, stroke).
- `CommandCreateJson.java` and `CommandCreateJsonSingleLine.java` whole, with `finalVerification` as the Java has it and the errors
  `JSON already exists: <code>` and `Bad data`,
  reusing `parseJsonNode`, `isJsonBodyComplete` and the regexes of `src/core/command/CommandCreateJson.ts` (D7). That
  module's exports keep their signatures: class and description call them.

**Write-set:** the three files and `tests/unit/core/objectdiagram/*.test.ts`.
**Read-set:** `src/diagrams/description/command-map.ts` (a faithful executor for a different host),
`src/core/cucadiagram/{BodierMap,BodierJSon}.ts`, `src/diagrams/state/state-json-commands.ts`,
`tests/unit/state/{state-json-commands,json-refusal-line,state-bodier-json}.test.ts`.

**Decisions:** D4, D7. **Interface outputs:** the batch overview.

**Acceptance.**
- Given `map M {`, `a => b`, `c *-> A`, `}` with A declared, then M is a `LeafType.MAP` with rows a and c, and one link
  M to A whose port member is `c`.
- Given an existing A, then `map A {…}` errors `Map already exists: A`; given a row `nothing`, then
  `Map definition should contains key => value`; given `a *-> Z`, then `No such entity Z`.
- Given `json J {`, `"a":`, `}`, then `isValid` never returns `OK`, so the factory refuses the opener as a syntax error.
- Given `json J {"a":1}` and `json K 12`, then both leaves hold the parsed value.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
