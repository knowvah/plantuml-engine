# Batch 3: core query sites, pseudostates (#238)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-core-query-sites.md) | Port the query parts of the state images into core; the D4 helper | typescript-pro | `src/core/svek/image/EntityImage{StateCommon,PseudoState,DeepHistory}.ts`, `src/core/svek/Cluster.ts`, D4 helper, tests | batch 2 | [x] |
| [T6](T6-pseudostates.md) | Pseudostates read their own merged style (#238) | typescript-pro | `renderer-pseudostate.ts`, `state-pseudokind.ts`, circle/choice/bar readers | T5 | [x] |

## Interface contracts (consumed by T6-T9)

```ts
// src/core/svek/image/EntityImageStateCommon.ts  (EntityImageStateCommon.java:63,91-108)
export const STYLE: StyleQuery;                                  // StyleQueries.STATEDIAG_STATE
export function getStyleStateName(stereotype: Stereotype | undefined, builder: StyleBuilder): Style;
export function getStyleStateDescription(stereotype: Stereotype | undefined, builder: StyleBuilder): Style;
export function getStyleState(stereotype: Stereotype | undefined, builder: StyleBuilder): Style;
export function getStyleStateBody(stereotype: Stereotype | undefined, builder: StyleBuilder): Style;
// src/core/svek/image/EntityImagePseudoState.ts  (EntityImagePseudoState.java:72-94); DeepHistory overrides
//   getImplicitStereotypes() (EntityImageDeepHistory.java:48)
// src/core/svek/Cluster.ts: static getDefaultStyleDefinition(diagramStyleName, symbol, groupType): StyleQuery
// D4 helper: given (value, untouched default value, caller-theme flag, theme value) -> the value to draw
```

Names follow upstream; the TS shapes (static vs exported function) follow how the core file already exports.
