# T6: entity attributes and bodies

**Upstream:** `CommandCreateElementFull.java:328-356` (after `reallyCreateLeaf`: `setStereotype` `:334`, stereotags,
`addUrl` `:344`, `setColors` `:354`), `CommandCreateElementMultilines.java`,
`CommandCreateElementParenthesis.java`, `CommandArchimate*.java`, `CommandPackageWithUSymbol.java:204-216`,
`command/CommandCreateJson*.java` (`BodierJSon#setJson`), `CommandCreateMap.java` (`BodierMap`),
`CommandCreateDomain.java`, `command/CommandUrl.java`. Precedent: `src/diagrams/state/state-entity-attributes.ts`
(cms T7a/T7b, journal 16-18).

**Replaces:** attribute writes that live only on the `DescriptiveNode` record when an upstream entity setter exists.

## Steps

1. For each create command, call the entity setters in the Java's order (`setDisplay`, `setStereotype`, stereotags,
   `addUrl`, `setColors`). A colour that does not parse refuses with upstream's message and score (cms journal 16:
   "No such color", score 10); confirm with `scripts/oracle-render.sh` before relying on it.
2. Json / map / domain leaves: `reallyCreateLeaf` with their `LeafType` so core gives `BodierJSon`/`BodierMap`; the
   command fills the bodier as upstream does. Keep the parsed node on the record where the bodier has no getter
   (cms journal 18).
3. Projection reads `tags` (`Entity#stereotags`) and whatever else an entity getter now answers; every field still
   read from the record is documented transitional (D6).
4. Journal which record fields stay and why (cms journal 17 format).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `component A <<foo>> $t1`, then `A.entity.getStereotype()` lists `foo` and `stereotags()` lists `t1`: the two
  inputs `HideOrShow` reads (`.agent-notes/cms-T5.md`).
- Given `json J { "a": 1 }`, then J is a `JSON` leaf whose `BodierJSon` holds the value, and a second `json J` refuses as
  upstream does.
- Given `component A #notacolour`, then the jar's page (oracle) and ours agree.

Observability: N/A. Rollback: Reversible.
