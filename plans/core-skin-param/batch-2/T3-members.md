# T3: `lazyAtomOps` and the members core lacks

**Context.** D1, D6. Core's private `lazyAtomOps` is the right one: it forwards `isDrawable`.

**Writes:** `src/core/klimt/creole/lazy-atom-ops.ts` (new, with `tests/unit/core/klimt/creole/lazy-atom-ops.test.ts`);
`src/core/skin/SkinParam.ts`; `tests/unit/core/skin/SkinParam.test.ts` (new).

**Read:** SkinParam.java:371-377, 877-884, 1216-1218, 1278-1290, 1333-1335; `src/core/klimt/creole/Sea.ts` (`AtomOps`),
`SheetBlock1.ts:52-59`; the `getlengthAdjust`, `svgDimensionStyle` and `swimlanes` bodies in
`src/diagrams/activity-legacy/activity-legacy-skin-param.ts`; `lengthAdjustOfName` (`src/core/skinparam-key-handlers-table-c.ts`).

**Interface out:** `lazyAtomOps(create: () => AtomOps): AtomOps`; `SkinParamSource.pragma?: Pragma` (absent: an empty one,
as today); `getlengthAdjust(): RootLengthAdjust | undefined`; `svgDimensionStyle(): boolean`; `swimlanes(): boolean`.

## Acceptance
- Given an `AtomOps` whose `isDrawable` answers false, when it is wrapped, then the wrapper answers false, and the
  factory runs once for any number of calls.
- Given a source with a pragma, then `getPragma()` is that object.
- Given `svgDimensionStyle` set to `FALSE`, then false; absent, then true. Given `swimlane true` or `swimlanes true`, then
  `swimlanes()` is true. Given each `lengthAdjust` name, then the value of SkinParam.java:1278-1290.
- Given the snapshot, then 0 diffs.

Observability: N/A. Rollback: Reversible.
