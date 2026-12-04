# Batch 2: identity and hierarchy through the diagram (member #203)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T4a](T4a-leaves.md) | Leaves, names, `cleanId`, the counter, phantom groups, endpoint entities | typescript-pro or orchestrator | README file table, row T4a | T3 | [x] |
| [T4b](T4b-groups.md) | Groups, namespaces, containers, `}`, `together`, `set separator`, pragma, `newpage` | typescript-pro or orchestrator | README file table, row T4b | T4a | [x] |

Land T4a and T4b as **one commit** when T4a alone would keep `activeNamespace`/`namespaceStack` beside the diagram's
group stack only so leaves find their quark parent (cmde journal 9). Journal the choice either way.

## Interface contracts (consumed by batches 3-5)

```ts
// src/diagrams/class/class-parse-state.ts: ParseState gains
diagram: ClassDiagram;            // the current page's diagram (D7); never a module variable
// and loses classifierIndex, activeNamespace, namespaceStack, creationCounter, lastEntity, namespaceSeparator,
// intermediatePackages (T4a/T4b), togetherStack, togetherEvents (T4b). tipGroupsSeen leaves in T7.

// src/diagrams/class/ClassDiagram.ts (D6 side tables; transitional, removed with D4's projection)
classifierOf(entity: Entity): Classifier | undefined;   // the record bound to a leaf
namespaceOf(entity: Entity): Namespace | undefined;     // the record bound to a group
bindClassifier(entity: Entity, record: Classifier): void;
bindNamespace(entity: Entity, record: Namespace): void;

// src/diagrams/class/class-ast-from-diagram.ts
export function classAstFromDiagram(diagram: ClassDiagram, base: ClassDiagramAST): ClassDiagramAST;
// Classifier.entity / Namespace.entity set on every projected record.
```

Names are the shape; keep the precedent's names (`nodeOf`, `scopeOf`) if they read better and journal it.

## Batch close

Task contract "Batch close", with the survey. Also run the #203 rows
(`npx vitest run tests/oracle/svg-conformance/class-comment-bytes.authored.test.ts`): both must be in `ZERO` (D8),
or traced before batch 3 starts.
