# T18: the label as an entity (#236, model)

**Upstream (pin):** `descdiagram/command/CommandLinkElement.java:240-250, 341-470` (`isLabelDrawnAsNode`,
`shouldUseNodeStyle`, `createLinkWithLabelNode`, `createLabelNode`); `decoration/LinkType.java` (`withoutDecors1/2`);
`decoration/WithLinkType.java:155-161`; `abel/Link.java` (`setWeight`).

**Writes:** `src/diagrams/description/description-node-style.ts` (new), `link-entities.ts`, `link-grammar.ts`, and the AST
projection. Tests: `tests/unit/description/description-node-style.test.ts` (new).

**Read:** `src/diagrams/state/state-node-style.ts` (`filterNodeKeyword` and state's order, which differs);
`plans/state-node-label/decisions.md` if present.

**Interface output (consumed by T19):** a `LeafType.STATE_TRANSITION_LABEL` leaf named `edge_label_N` in the core
diagram, and the two links around it.

## Steps

1. `shouldUseNodeStyle`, in upstream's order: `hidden`, `nonode`, `node`, then
   `componentdiagramedgelabelstyle == node`.
2. The name comes from `getUniqueSequence("edge_label_")`, in a loop until the quark has no data.
3. Link 1 drops decor 1 and keeps the first quantifier. Link 2 drops decor 2 and keeps the second. Both get weight 10,
   and `LEFT`/`UP` inverts both.

## Acceptance
- Given `A -[node]-> B : go`, then the diagram has leaf `edge_label_N` with display `go` and two links of weight 10.
- Given `A -[node,hidden]-> B : go` or `A -[nonode]-> B : go` under the skinparam, then there is one plain link.
- Given `A "1" -[node]-> "2" B : go`, then link 1 has the quantifier `1` and link 2 has `2`.
- Given `A -[node]-> B` with no label, then there is one plain link.

Observability: N/A. Rollback: Reversible.
