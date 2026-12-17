# T1 — the elk-engine backend

## Context

The `ElkBackend` seam (`src/core/elk/elk-backend.ts:1-27`) is upstream's `elk/proxy/` layer: the ELK maker
(`CucaDiagramFileMakerElk.ts`) builds a graph through `ElkGraphUtil` factories and lays it out through
`RecursiveGraphLayoutEngine`, and the proxies forward to true ELK objects. Upstream does that by reflection
(`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkNode.java:8-51`,
`ElkEdge.java`, `ElkLabel.java`, `ElkEdgeSection.java`, `ElkBendPoint.java`, `ElkWithProperty.java:29-46`,
`graph/util/ElkGraphUtil.java:8-32`, `core/RecursiveGraphLayoutEngine.java:7-13`). elk-engine 1.2.3 exports the same
ELK classes under their Java names, synchronously (`node_modules/@knowvah/elk-engine/dist/index.d.ts`). Read
decisions.md D1, D2, D7 and D8 before writing code.

## Task

1. `npm install --save-exact @knowvah/elk-engine@1.2.3`. Check `package.json` reads `"@knowvah/elk-engine": "1.2.3"`
   (D4) and the lockfile entry's integrity is `sha512-hu6itrKrW49tv+Idu8BRG7jEGpytNAmlzhQN/E5+L5Nx5B0lUIHy5H6Kso/
   Wu7WgSkwcbu+tPuRkJIU+1xuUkQ==`. On a fetch or auth failure: stop 6.
2. Write the tests first (`tests/unit/elk/elk-engine-backend.test.ts`):
   - `runElkBackendContract('elk-engine 1.2.3', () => createElkEngineBackend(ElkEngine))`, with
     `import * as ElkEngine from '@knowvah/elk-engine'` (a static import is fine under `tests/`).
   - Seam cases ported from `elkjs-backend.test.ts` / `elkjs-graph.test.ts` that are not about elkjs: a node or
     edge from another backend throws `ElkBackendError` (`NOT_OURS`), `isHierarchical()` throws (upstream
     `ElkEdge.java:38-40`), `setProperty(p, null)` removes the property, a proxy set with no known equivalent throws,
     `getParent()` returns the same wrapper object each call, and `getLabels()` keeps creation order.
3. Implement `createElkEngineBackend(module: ElkEngineModule): ElkBackend`, where
   `type ElkEngineModule = typeof import('@knowvah/elk-engine')`. Use **type-only** imports of the package (D3); every
   value comes from `module`. Mirror upstream:
   - Wrappers hold the true object, one wrapper per true object (D1 Identity). Members are the proxy interfaces'
     (`src/core/elk/proxy/graph/*.ts`), each forwarding as the Java proxy does. `getLabels()`/`getSections()`/
     `getBendPoints()` copy into arrays, as the Java proxies build `ArrayList`s.
   - `setProperty(key, value)`: `trueValueOf(value)` (`proxy/graph/ElkWithProperty.ts`), then map to elk-engine.
     `IProperty.field` → `module.CoreOptions[field]`; `ElkEnumObject` → that enum class's `valueOf(name)`, the class
     picked by the simple name of `className`; `ElkPaddingObject` → `new module.ElkPadding(top, right, bottom,
     left)` (check the constructor's order in its d.ts against `ElkPadding.java:11-13`); a proxy enum set → D2's
     equivalent set; `null` → `setProperty(p, null)`. Unknown field or enum class: throw `ElkBackendError` naming it.
   - `layout(root)`: register `LayeredMetaDataProvider` once (D8), then
     `new module.RecursiveGraphLayoutEngine().layout(trueRoot, nullMonitor)` (D7). Wrap a thrown error in
     `ElkBackendError('elk-engine layout failed', { cause })`.
   - Every ported symbol carries `@see` to its Java origin (`~/git/knowvah/plantuml/...` for proxies,
     `~/git/knowvah/elk/plugins/...` for ELK). Move the `PROXY_ENUM_SET_EQUIVALENT` table and its argument from
     `elkjs-options.ts:13-38` (D2), retargeting its elkjs line citations to ELK Java files.
4. Keep `elkjs-*` untouched (T4 deletes them). `npm run catalog`, then the README gates.

## Write-set

`package.json`, `package-lock.json`, `src/core/elk/elk-engine-backend.ts` (and `elk-engine-graph.ts` /
`elk-engine-options.ts` if the 500-line or CCN hooks need the split), `tests/unit/elk/elk-engine-backend.test.ts`,
`docs/catalog.md`.

## Read-set

`src/core/elk/elk-backend.ts`, `elkjs-backend.ts:57-154`, `elkjs-graph.ts`, `elkjs-options.ts`, `elk-object.ts`,
`proxy/` (all, 374 lines); `tests/unit/elk/elk-backend.contract.ts`; `plans/elk-engine-backend/measurements/spike/
spike.mjs`; elk-engine d.ts: `index.d.ts`, `graph/util/ElkGraphUtil.d.ts`, `core/RecursiveGraphLayoutEngine.d.ts`,
`core/util/IElkProgressMonitor.d.ts`, `core/options/NodeLabelPlacement.d.ts`, `core/math/ElkPadding.d.ts`,
`graph/ElkNode.d.ts`, `graph/ElkEdge.d.ts`.

## Interface contract (consumed by T2, T3)

```ts
// src/core/elk/elk-engine-backend.ts
export type ElkEngineModule = typeof import('@knowvah/elk-engine');
export function createElkEngineBackend(module: ElkEngineModule): ElkBackend; // never null; builds nothing until used
```

## Acceptance

- Given `createElkEngineBackend(ElkEngine)`, when the contract suite runs, then every case passes with `toBe`, the
  pinned jar values unchanged.
- Given an `ElkNode` from `loadElk()` (elkjs), when passed to the elk-engine backend's `createNode`, then
  `ElkBackendError` is thrown.
- Given `node.setProperty(CoreOptions.NODE_LABELS_PLACEMENT, new Set([NodeLabelPlacement.OUTSIDE …]))`, when laid
  out, then the label sits at (0, 0), as the jar's.
- Given `src/`, when grepped for a value import of `@knowvah/elk-engine`, then there is none (T3 adds the only one).

## Quality bar

90/90/90 on the new files; the four gates; no `any`. Observability: N/A — no new observable operations.
Rollback: Reversible (revert the commit; `npm ci`).
