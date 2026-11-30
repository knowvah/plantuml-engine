# T7b: body lines and json leaves through the bodier

**Upstream:** `statediagram/command/CommandAddField.java`, `CommandCreateState.java` (the inline `ADDFIELD` group),
`cucadiagram/Bodier.java#addFieldOrMethod`, `BodierSimple.java`, `objectdiagram/command/CommandCreateJson.java` and
`CommandCreateJsonSingleLine.java` (registered by `StateDiagramFactory.java:115-116`), `BodierJSon.java`.

**Replaces:** the `State` body-line array, `state-json-commands.ts`'s own `quarkInContextSafe` call and json payload
record.

## Steps

1. Each `CODE : text` line and inline `: text` calls `entity.getBodier().addFieldOrMethod(text)` as upstream does; the
   projection reads the lines back from the bodier in order.
2. `json Name { … }` and `json Name value` create a `LeafType.JSON` leaf through `quarkInContextSafe` +
   `reallyCreateLeaf` (core `createLeaf` gives it a `BodierJSon`, `CucaDiagram.ts:247-248`) and store the parsed
   value on that bodier. The projection reads `jsonValue` from it.
3. Regenerate the fork pin: `state-json-commands.ts` should leave it.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `state A : one` then `A : two`, then the bodier holds `one`, `two` in that order.
- Given `json J { "a": 1 }` inside `state C { }`, then J is a `JSON` leaf under C and its projected `jsonValue` equals the
  T2 capture.

Observability: N/A. Rollback: Reversible.
