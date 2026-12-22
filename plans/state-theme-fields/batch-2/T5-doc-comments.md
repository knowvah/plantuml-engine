# T5: correct the frozen doc comments

**Context.** #308 and #312 could not move the d.ts, so they left wrong doc comments in place with a plain
`// Code review: ... Revisit ... (#313)` beside each. The d.ts moves in T4, so correct them now (D5).

**Read:** `decisions.md#d5-the-dts-loses-19-members-and-its-frozen-comments-are-corrected`, then find them:

```sh
git grep -n "#313" -- src
```

At planning, those left after T4 are: `theme-graph-colors-a.ts` (`packageBackground`, `classBorderThicknessByStereo`,
`classCascadeQualified*`), `theme-graph-colors-b.ts` (`classTagCascadeGenerations`), `theme-graph-colors-c.ts`
(`genericCascadeBackground`), `render-options.ts` (`onWarning`), `dispatcher-types.ts` (`drawnMaxX`).

**Write:** those comments. For each: check the plain comment's claim against the code, put the truth in the doc comment, and
delete the plain comment. State which module reads the field today and who can set it. Do not touch a declaration.

## Acceptance
- Given `git grep "#313" -- src`, then it prints nothing that says "Revisit".
- Given the d.ts before and after this task with comments stripped, then the two are identical.
- Given each corrected comment, then every module and function it names exists (`git grep`).

Observability: N/A. Rollback: Reversible.
