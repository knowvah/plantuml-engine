# Batch 3: links and associations, entity attributes and bodies, notes and tips

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-links.md) | Links as core `Link`s; lollipops; association classes through `associationClass`; `layoutNewLine` | typescript-pro or orchestrator | README file table, row T5 | T4b | [x] |
| [T6](T6-attributes-bodies.md) | Stereotype, generic, colours, url, tags, visibility, members, object/map/json bodies on the entity | typescript-pro or orchestrator | README file table, row T6 | T5 | [x] |
| [T7](T7-notes-tips.md) | Notes as NOTE leaves, tips as TIPS leaves, notes on links, `constraint on links`; `checkFinalError` | typescript-pro or orchestrator | README file table, row T7 | T6 | [x] |

Serial: T5's links feed T7's note links and packing; T6's stereotypes feed T8's `HideOrShow`.

## Interface contracts (consumed by batches 4-5)

```ts
// src/diagrams/class/ClassDiagram.ts (D6, transitional)
relationshipOf(link: Link): Relationship | undefined;
bindRelationship(link: Link, record: Relationship): void;
noteOf(entity: Entity): ClassNote | undefined;         // NOTE and TIPS leaves
bindNote(entity: Entity, record: ClassNote): void;

// Projection (class-ast-from-diagram.ts): Relationship.link and ClassNote.entity set on every projected record;
// relationships in getLinks() order; ClassDiagram#checkFinalError has run before projection (T7).
```

## Batch close

Task contract "Batch close", with the survey. Journal the AST snapshot difference count and each difference's oracle.
