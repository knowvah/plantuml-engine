# Batch 3: links, entity attributes and bodies, notes

Run in order. T8 (batch 4) needs all three: core hide/remove reads links, note links, stereotypes and tags (D8).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-links.md) | Links as core `Link`s through `addLink`; `getDummy`; `makeDiagramReady`'s mute; uids from core | typescript-pro | `command-table-links.ts`, `link-grammar-endpoints.ts`, `ast-link.ts`, `parse-state.ts`, `renderer-uid.ts`, `description-ast-from-diagram.ts` | T4b | [x] |
| [T6](T6-attributes-bodies.md) | Stereotype, colours, tags, url on the entity; json, map, domain, archimate bodies | typescript-pro | `command-create-element-full.ts`, `command-json.ts`, `command-map.ts`, `command-domain.ts`, `command-archimate.ts`, `command-entity-image-block.ts`, `description-ast-from-diagram.ts` | T5 | [x] |
| [T7](T7-notes.md) | Notes as `NOTE` entities: floating, on entity, on link | typescript-pro | `parse-state-notes.ts`, `note-grammar.ts`, `note-dispatch.ts`, `link-note-block.ts`, `description-ast-from-diagram.ts` | T6 | [x] |

All paths are under `src/diagrams/description/` unless they say otherwise.

## Interface contracts

```ts
// ast-link.ts
interface DescriptiveLink { /* … */ link?: Link }     // bound at addLink; the snapshot drops it

// DescriptionDiagram.ts, transitional (D6): records the diagram's entities and links map to.
nodeOf(entity: Entity): DescriptiveNode | undefined;
linkRecordOf(link: Link): DescriptiveLink | undefined;
```

## Batch close

Task contract "Batch close", with the survey. Journal the AST snapshot total and the description fork count.
