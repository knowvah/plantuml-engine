# T10: downstream helpers call core

**Upstream:** whatever each remaining fork cites. At planning: `ast-link.ts:135` (`CucaDiagram.java:880-893`),
`description-elk-adapter.ts:23` (`CucaDiagram`), `renderer-uid.ts:114` (`Plasma.java:57-67`), plus any
`CucaDiagram`/`Entity`/`Link` citation T4a-T9 left. Precedent: cms T9 (journal 25-26), `tests/helpers/state-model.ts`.

## Steps

1. List the description entries left in `cuca-fork-pin.json` for the seven classes. For each, read the cited Java and
   the helper: if it recomputes a core method, call the method through `node.entity`/`link.link`
   (`Entity#isAutarkic`, `getEntityPosition`, `Link#isInverted`, uid getters); if it only cites a core method it now
   calls, move the citation from `@see` into prose (cms journal 11: the pin flags any `@see` of a core class without an
   import).
2. A hand-built AST (unit tests) has no entity. Write `tests/helpers/description-model.ts#withDescriptionModel` that
   builds the core model for one, as `tests/helpers/state-model.ts` does, and wrap the tests that need it. Keep each
   test's expectations.
3. A residual that needs a core seam owned by another umbrella (#301, #302, #303): comment on that umbrella with the
   measurement (cms journal 26), and let T11's fitness test exempt exactly that entry with the issue number.
4. Regenerate the fork pin.

## Acceptance

- Given the fork pin after this task, then the description forks of this layer are 0, or each remaining one names its
  owning umbrella in a comment on that issue.
- Given every input of the AST snapshot, when `compare` runs, then it prints 0 (beyond T8's journaled #273 rows).

Observability: N/A. Rollback: Reversible.
