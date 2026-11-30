# T4: transitions as core `Link`s

**Upstream:** `statediagram/command/CommandLinkStateCommon.java` (whole: `executeArg`, `getEntity`, the `getInv`
call at `:205-206`, the node-style branch `:323-386`), `abel/Link.java` (ctor tick `:135`, `getInv` `:145-147`,
`sameConnections`), `abel/LinkArg.java`, `net/atmp/CucaDiagram.java#addLink` (`:896-901`, the `single` dedup),
`StateDiagram.java:229-266` (`checkFinalError`).

**Replaces:** `state-link-add.ts`'s own tick and dedup (`emitTransition`, `addLink`, `transitionEndpointKey`), the
`Link#getInv` copy in `state-composite-pass-edges.ts`, `state-check-final.ts`.

## Steps

1. `emitTransition` builds a core `Link` with the endpoints' entities and a `LinkArg` from the parsed arrow, the way
   `CommandLinkStateCommon#executeArg` does, and calls `diagram.addLink`. `left`/`up` call `link.getInv()` as upstream
   does, so core burns the second tick; remove the manual `nextCreationIndex(ps)` at `state-link-add.ts:47`.
2. Core `addLink` does the `single` dedup. If `src/core/cucadiagram/linkDedup.ts` then has no state caller, check its
   other callers before you touch it; leave it if class or description still use it.
3. Record the link's scope (`getCurrentGroup()` at `addLink`) in `StateDiagram` (decisions.md D5). The projection
   builds each scope's `transitions` from `getLinks()` in order, filtered by recorded scope, and fills `link`.
4. Node-style transition labels (`state-node-style.ts`, snl #235): the two links and the label leaf in upstream's order
   (`:340-383`), through the diagram.
5. `parseState`'s `checkFinalError` refusal calls `diagram.checkFinalError()`; delete `state-check-final.ts` once the
   snapshot is clean.
6. `state-composite-pass-edges.ts` calls `Link#getInv` (and whatever other `Link` method it copies) through the
   `link` back-pointer. Regenerate the fork pin.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `susena-02-gusa448` (corpus), then its link uids are `lnk3, lnk5, lnk8, lnk11, lnk13`, as the old code's doc
  comment records (`state-link-add.ts:40-46`).
- Given `A -[single]-> B` twice, then the diagram holds one link and both ticks are burnt.
- Given a link from a state inside a concurrent region to a state outside it, then `parseState` refuses with
  `State within concurrent state cannot be linked out of this concurrent state (between A and B)` at the line the T2
  capture recorded.
- Given the fork pin after this task, then `state-composite-pass-edges.ts` no longer cites `Link`.

Observability: N/A. Rollback: Reversible.
