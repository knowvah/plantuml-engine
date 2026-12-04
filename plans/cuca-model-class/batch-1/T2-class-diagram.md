# T2: port `ClassDiagram.java`, its factory, and the class skin param

**Upstream:** `classdiagram/ClassDiagram.java` (101 lines), `classdiagram/ClassDiagramFactory.java`
(`createEmptyDiagram`, the command list `:101-171`), `skin/SkinParam.java:583-584` (`classAttributeIconSize`).
Precedents: `src/diagrams/description/DescriptionDiagram.ts` (`createDescriptionDiagram`),
`src/diagrams/description/description-skin-param.ts`, `src/diagrams/state/StateDiagram.ts` (`createStateDiagram`).

## Steps

1. **Step-1 check for class** (the umbrella's "port into core any class this layer lacks"): grep every `diagram.*`
   call in the factory's command list (`classdiagram/command/*.java`, `objectdiagram/command/*.java`,
   `command/note/*.java`, `command/CommandNamespace*.java`, `command/CommandPackage*.java`,
   `command/CommandEndPackage.java`, the `descdiagram/command/*` commands the factory registers, `CommonCommands`)
   and match each against core. Planning found only T1's methods and `ClassDiagram`'s own missing. Journal the verdict
   with the list.
2. Port `ClassDiagram` whole into `src/diagrams/class/ClassDiagram.ts`, `extends AbstractClassOrObjectDiagram`, every
   member with a `@see`. `checkFinalError` keeps the Java order: the same-connection length-1 pass over `getLinks()`
   (`:75-82`, `Link#sameConnections`, `setLength(1)`), `packSomePackage()` when `getPragma().isFalse(
   USE_INTERMEDIATE_PACKAGES)` (`:84-85`), `applySingleStrategy()` (`:87`), then `super.checkFinalError()`.
3. `class-skin-param.ts`: `ClassSkinParam extends DescriptionSkinParam` adding `classAttributeIconSize()` from the
   block's `skinparam classAttributeIconSize` through `applyNormalKey` (the theme's handler,
   `skinparam-key-handlers-table-a.ts:346-352`), default 10 (D3). Export `DescriptionSkinParam` if it is not, and add
   the `layering.test.ts` allow entry with its reason.
4. `createClassDiagram(source, preprocessing, previous?, dispatch?)` builds the diagram with that skin param, the way
   `createDescriptionDiagram` does. Nothing calls it yet outside tests.
5. Unit tests: `checkFinalError` length pass (two links between the same pair, one of length 1: both length 1 after),
   packing only under the pragma, `checkIfPackageHierarchyIsOk` refusing `Bad hierarchy for class a.B` when a leaf
   `a` sits on the quark path, `layoutNewLine` raising the raw layout count, `classAttributeIconSize()` default and
   override, and the symbol styles answered as description answers them.
6. `npm run catalog`.

## Acceptance

- Given links `A -> B` (length 2) and `A - B` (length 1), when `checkFinalError` runs, then both have length 1.
- Given `!pragma useIntermediatePackages false` and a package `a` holding only package `b`, when `checkFinalError`
  runs, then `a` is packed (`Entity#isPacked`), and without the pragma it is not.
- Given a leaf `a` and a class created under quark `a.B`, then `checkIfPackageHierarchyIsOk` returns the error with
  message `Bad hierarchy for class a.B`.
- Given `skinparam classAttributeIconSize 0`, then `classAttributeIconSize()` is 0; absent, 10.

Observability: N/A. Rollback: Reversible.
