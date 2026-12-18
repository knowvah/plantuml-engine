# T4: `CommandRemoveRestore`, `CommandHideShow2`, `CommandUrl`

**Context.** State has the first two as regex rules 3b and 3c, and lacks the third: `url for A is [[…]]` is a syntax
error here and a link in the jar.

**Task.** Port `$J/classdiagram/command/{CommandRemoveRestore,CommandHideShow2,CommandUrl}.java` whole, into
`src/core/classdiagram/command/`. They call `CucaDiagram#removeOrRestore`, `#hideOrShow2` and `Entity#addUrl`, which core
has. `CommandUrl` refuses a name that is no entity with upstream's text.

**Write-set:** the three files and `tests/unit/core/classdiagram/*.test.ts`.
**Read-set:** `src/diagrams/state/state-commands.ts` rules 3b and 3c, `src/core/command/CommandRankDir.ts`,
`src/core/cucadiagram/CucaDiagram.ts`, `src/core/url/UrlBuilder.ts`.

**Decisions:** D3, D4 (state reads the url of a `CommandUrl` from `Entity#getUrl99` or its record; T7 decides which).
**Interface outputs:** the batch overview.

**Acceptance.**
- Given `state A` on a `StateDiagram`, when `url for A is [[http://x.com]]` executes, then A's url is `http://x.com`.
- Given an unknown name `Z`, then the error is `Z does not exist` (`CommandUrl.java:99`).
- Given `hide $t1` and an entity tagged `$t1`, then `isHidden()` is true; given `remove *` then `restore A`, then only A
  remains.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
