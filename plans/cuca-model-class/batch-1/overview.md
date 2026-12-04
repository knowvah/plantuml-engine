# Batch 1: AbstractClassOrObjectDiagram, ClassDiagram, snapshot harness

Nothing in this batch is reachable from `parseClass`. Its close runs the gates only (task contract).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-abstract-class-or-object-diagram.md) | Port `AbstractClassOrObjectDiagram` into core | typescript-pro | `src/core/objectdiagram/AbstractClassOrObjectDiagram.ts` (+ split file if the cap needs it) + test | T0 | [x] |
| [T2](T2-class-diagram.md) | Port `ClassDiagram.java` and its factory; the class skin param | typescript-pro | `src/diagrams/class/ClassDiagram.ts`, `class-skin-param.ts`, `tests/unit/class/ClassDiagram.test.ts`, `layering.test.ts` | T1 | [x] |
| [T3](T3-ast-snapshot.md) | AST snapshot script with the derived visibility section; capture the base | orchestrator | `plans/cuca-model-class/measurements/ast-snapshot.mts` | T0 | [x] |

Run them one after the other (one writer at a time). T3 captures before batch 2 starts.

## Interface contracts (consumed by batch 2 onward)

```ts
// src/core/objectdiagram/AbstractClassOrObjectDiagram.ts
export abstract class AbstractClassOrObjectDiagram extends AbstractEntityDiagram {
  // constructor: super(...), then setNamespaceSeparator('.')                     :65
  insertBetween(location: LineLocation, entity1: Entity, entity2: Entity, node: Entity): boolean;   // :68-85
  getNbOfHozizontalLollipop(entity: Entity): number;                               // :98-110
  associationClass(location: LineLocation, entity1A: Entity, entity1B: Entity, entity2A: Entity, entity2B: Entity,
                   linkType: LinkType, label: Display): CommandExecutionResult;    // :114-141
  associationClass(location: LineLocation, mode: number, entity1: Entity, entity2: Entity, associed: Entity,
                   linkType: LinkType, label: Display): boolean;                    // :178-197
  override setLegend(legend: DisplayPositioned): void;                              // :352-363
}

// src/diagrams/class/ClassDiagram.ts
export class ClassDiagram extends AbstractClassOrObjectDiagram {
  setAllowMixing(allowMixing: boolean): void; isAllowMixing(): boolean;            // ClassDiagram.java:55-63
  layoutNewLine(): void;                                                           // :67-70
  override checkFinalError(): string | undefined;                                  // :74-89
  checkIfPackageHierarchyIsOk(entity: Entity): CommandExecutionResult;             // :91-99
}
export function createClassDiagram(source: UmlSource, preprocessing: PreprocessingArtifact,
                                   previous?: Previous, dispatch?: StyleDispatch): ClassDiagram;
```

TypeScript has no overloads by arity with different bodies: name the two `associationClass` bodies as the Java does
with one dispatching signature, or keep the Java name for the public overload set and private helpers named
`associationClass4`/`associationClass3` with a `@see` each. Journal the choice. Use the core types' real names and
import paths; the block above names the shape, not the file each type lives in.

## Batch close

Task contract "Batch close", without the survey. Journal the T3 capture's input counts per cache directory.
