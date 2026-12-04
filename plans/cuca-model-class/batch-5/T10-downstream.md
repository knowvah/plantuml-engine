# T10: remaining class forks of the layer

**Input:** the class entries of the seven classes still in `tests/architecture/cuca-fork-pin.json` after T9. At
planning these were the likely survivors: `ast.ts` (CucaDiagram, Entity), `class-edge-geo.ts` CucaDiagram,
`class-edge-label-attach.ts` Link, `class-usymbol-title-style.ts` Entity, `class-classifier-ast.ts` (Entity, Link),
`renderer-note-connector.ts` Link, plus any T4-T9 left.

## Steps

For each entry, read the code and the Java it cites, then exactly one of:

1. **A copy of a core answer** (a recomputation of `Entity`/`Link` state the back-pointer now gives): call core
   through the back-pointer and delete the copy.
2. **A consumer citation** (the code calls or mirrors a core method that now runs, e.g. a doc citing `addLink` for the
   `single` field): rewrite the doc, move the citation into prose (cmde journal 32).
3. **A copy only the svek or entity-image umbrellas can retire** (it emulates `SvekEdge`, `Cluster`, `Bibliotekon`,
   phantom uids at render time): leave it, comment on the owner umbrella (#301 svek, #303 entity images, #305 ELK,
   others by `gh issue list --label umbrella`) with the evidence, and list it as an exemption in T11's fitness test
   with the issue number.

Then regenerate the pin and journal the count. `class-ensure-classifier.ts`-style helpers that now only call core
belong to T11's sweep, not here.

## Acceptance

- Given the pin after T10, then every remaining class entry of the seven classes names its owner umbrella in the
  journal and has a comment on that issue.
- Given every input of the AST snapshot, then `compare` shows no difference beyond the journaled ones.

Observability: N/A. Rollback: Reversible.
