# T7: documentation

Decisions: D2, D3, D4, D7. No behaviour changes.

## Task

1. `DIVERGENCES.md`:
   - "Includes resolve from a synchronous `IncludeStore`…" (`:590`): replace the "No relative-path resolution" bullet
     with D2's key rule. Rewrite "The converse limit" from "Rows that stay open". Remove the claim that a host can
     serve a stdlib file's relative target from its own key.
   - "`!includedef` reads the store; `!import` registers a lookup prefix" (`:750`): the two folders it resolves in, the
     archive key, and what stays different (a missing archive or a folder is no error).
2. `docs-site/guide/api.md`, "The include-resolver seam" (`:232`): the key rule as a table, an archive example, and a
   computed name with `includeStore`. `README.md`: only the sentences that state the old rule.
3. Source comments: the header of `include-resolver.ts`, and `IncludeStore.ts`, where the keys are said to be the target
   exactly as written.
4. Check that each documented example renders. `npm run catalog`, `npm run docs:build`.
5. Commit: `docs(include): document where a nested include is looked up`, footer `Refs: #237`.

## Read-set

The sections above, and `decisions.md`. `docs-site/divergences.md` is generated: do not edit it.

## Acceptance

- Given each store key in the docs, when the example runs through `renderSync`, then it draws.
- Given a grep for "exactly as written" and "verbatim" in those files, when read, then no hit states the old rule for a
  nested target.

Observability: N/A. Rollback: Reversible.
