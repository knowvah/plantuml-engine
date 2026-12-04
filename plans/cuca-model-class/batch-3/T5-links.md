# T5: links as core `Link`s; lollipops, diamond and association classes; `layoutNewLine`

**Upstream:** `classdiagram/command/CommandLinkClass.java` (whole: `executeArg`, the association forms `executeArgSpecial1-3` at `:396-496`,
`getLinkType`, `LinkArg.build(...).withQuantifier(...).withDistanceAngle(...)`, `getInv()`, `insertBetween`),
`CommandLinkLollipop.java` (`getNbOfHozizontalLollipop`, the `LOLLIPOP_FULL`/`LOLLIPOP_HALF` leaf),
`CommandDiamondAssociation.java`, `CommandLayoutNewLine.java`, `objectdiagram/AbstractClassOrObjectDiagram.java`
(T1), `net/atmp/CucaDiagram.java` (`addLink` single dedup `:896-901`, `removeLink`, `getLinks`), `abel/Link.java`.

**Replaces:** the relationship records built in `class-command-relationships.ts`/`class-relationship-ast.ts` as the
model, `class-assoc-couple.ts`/`class-assoc-double-couple.ts`/`class-assoc-subsume.ts`/`class-assoc-circle-group.ts`
(the AST rewrites of `associationClass`/`insertPointBetween`), `class-lollipop.ts`'s entity half,
`class-namespace-resolve.ts#normalizeSameConnectionLengths` (now `ClassDiagram#checkFinalError`, which runs in T7;
until then call the same pass the old code ran, at the same point), the link-order emulation in
`class-link-order.ts#orderClassLinks` once `getLinks()` gives the order (keep its DOT-id helpers).

## Steps

1. Every link form builds a core `Link` in the Java's argument order (`LinkType` decors and style, `LinkArg` label,
   length, quantifiers in written order, distance/angle, `getInv()` for the left/up forms, stereotype, colours) and
   calls `diagram.addLink`. A kept link binds its `Relationship` record (D6); a dropped single duplicate burns its tick
   as upstream does (cmde journal 17).
2. `(A,B) .. C`, `C .. (A,B)` and `(A,B) .. (C,D)` call `associationClass` (T1); the diamond calls what
   `CommandDiamondAssociation` calls. The projection reads the resulting points and links; delete the AST rewrites.
3. Lollipops create their leaf and link as `CommandLinkLollipop` does. `layoutNewLine` calls the diagram's method.
4. Layout keeps reading the records' `from`/`to`/`length`/decors; anything the record no longer holds is projected
   from the `Link` (`isInverted`, `getLength`, the type's decors). Projection order = `getLinks()` order; compare it
   with `class-link-order.ts`'s order on the snapshot before deleting that emulation.
5. Snapshot, authored gates, DOT-parity gates (`npm test`), fork pin (expect `class-assoc-circle-group.ts`,
   `class-relationship-ast.ts`, `class-arrow-grammar.ts`, `class-arrow-decor-map.ts` Link to leave where their copy
   goes; a pure citation of a method now called moves into prose).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0 beyond the journaled moves.
- Given `(A,B) .. C` with an explicit `A "1" -- "*" B`, then the projection's links equal the T3 capture's
  (subsumed link gone, its multiplicities on the two point links, the point's tick and group as captured).
- Given `(A,B) .. (C,D)` and a second identical line, then the second refuses `Cannot link two associations points`
  if the old port refused it, else the jar's oracle decides and the journal records it.
- Given `A ()-- B` twice, then the lollipop leaves and links equal the T3 capture's.
- Given two identical links under the single strategy, then one link is kept and the next link's uid skips the
  dropped tick, as in the T3 capture.

Observability: N/A. Rollback: Reversible.
