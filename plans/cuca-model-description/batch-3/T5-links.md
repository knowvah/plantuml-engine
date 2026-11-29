# T5: links through the core model

**Upstream:** `descdiagram/command/CommandLinkElement.java` (`:314-366` execute: `cleanId` both ends, group-to-group
via `isGroup`/`getGroup` `:334-336`, else `getDummy` `:338-339`; `Display.getWithNewlines` label; node-style label
`createLinkWithLabelNode` `:411-464` with `getUniqueSequence("edge_label_")` and a `STATE_TRANSITION_LABEL` leaf;
`LinkArg.build(...).withQuantifier(...).withDistanceAngle(getLabeldistance(), getLabelangle())` `:349-353`;
`getInv()` for LEFT/UP `:354-355`; `addLink` `:364`), `getDummy` (`:472-514`: `()` interface, `(x)`/`(x)/` usecase,
`:x:`/`:x:/` actor, `[x]` component, existing group, else `STILL_UNKNOWN`), `net/atmp/CucaDiagram.java:896-901`
(`addLink` single dedup), `abel/Link.java` (`getInv`, uid tick), `DescriptionDiagram.java:80-89`.

**Replaces:** `parse-state.ts#addLink`/`ensureEndpoint`/`endpointAlreadyKnown`/`resolveStillUnknown`, the
`linkDedup.ts` call for description (state already left it; class still uses it, keep the module), link
`creationIndex` ticks, `renderer-uid.ts`'s `Plasma` fallback where a parsed geometry now carries core uids.

## Steps

1. Each link line builds a core `Link` with the Java's arguments and calls `diagram.addLink`; bind the
   `DescriptiveLink` record (D6) and set `link`. `creationIndex` is the link uid's tick.
2. Endpoints: replace `ensureEndpoint` with a `getDummy` port in the Java's branch order; STILL_UNKNOWN leaves are muted
   by `DescriptionDiagram#makeDiagramReady` at page end, and `resolveStillUnknown` goes.
3. Node-style labels (`edge_label_` leaf, two links): mirror `createLinkWithLabelNode`; check the snapshot for the
   extra ticks.
4. Projection: links from `diagram.getLinks()` in order, endpoint ids as layout expects (read `layout-helpers-shape-
   endpoint.ts` and `resolveEndpointNamespace` for what layout keys on). Direction/inversion: layout reads today's
   `DescriptiveLink` fields; keep them, and record in a comment which ones `Link#isInverted` now answers (T10 switches
   readers).
5. `renderer-uid.ts`: parsed geometry already carries `creationIndex`; if the `Plasma` citation only covers the
   hand-built fallback, leave the fallback for T10 and journal it.
6. Regenerate the fork pin.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `A -> B` then `A -> B` (single-arrow dedup) then `[C]`, then the diagram holds one link and C's uid tick is
  where the T3 capture has it.
- Given `(Use) --> :Actor:` with neither declared, then the two entities are `USECASE`/`USymbols.USECASE` and
  `DESCRIPTION`/actor symbol, as `getDummy` creates them.
- Given `x --> y` with no usecase anywhere, then after `makeDiagramReady` both are `INTERFACE`; add `(u)` and both are
  the actor symbol.
- Given `package P {}` and `package Q {}` then `P --> Q`, then the link's ends are the two groups (`:334-336`).

Observability: N/A. Rollback: Reversible.
