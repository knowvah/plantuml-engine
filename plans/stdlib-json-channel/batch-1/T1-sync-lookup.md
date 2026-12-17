# T1 — the JSON lookup and the sync seam

## Context

`LoadJson.ts:68-73` already routes `<x>`/`>x>` to `env.getStdlibJsonResource(name)`; the preprocessor's env
(`preprocessor.ts:369-383`, `createDefaultTimEnvironment` `TimEnvironment.ts:145`) answers `undefined`, so the
default `{}` is taken. The include path already has the stdlib seam this task copies: `IncludeStore.getPumlResource?`
(`IncludeStore.ts:38-67`), built by `stdlibStore()`/`withStdlib` (`StdlibStore.ts:73-101`). Decisions: D1, D2, D3.

## Task (TDD: write `stdlib-json-lookup.test.ts` first, red, then implement)

1. `StdlibStore.ts`: add `BundleData.json?` (D1 JSDoc: lowercase bundle-relative key with `.json`, raw text, absent ⇔
   no JSON channel; cite `SpmBuilder.java:102-110`, `Stdlib.java:170`, `SolidFolderWriter.java:25-27`). Add
   `StdlibStore.getJsonResource?` and implement it in `stdlibStore()` as a pure function mirroring
   `Stdlib.getJsonResource` (`Stdlib.java:117-138`) per D2's table: split on the FIRST `/` (no `/` → `undefined`);
   the bundle segment must equal its own lowercase (jar folders are lowercase, `SpmBuilder.java:39`), else
   `undefined`; follow `aliasOf` with the existing `resolveBundle` (cycle guard kept); `json === undefined` →
   `undefined`; key (file part, **not** lowercased) missing → `throw new NullPointerException(...)`
   (`src/core/real/AbstractReal.ts:33-34`, message naming `Stdlib.java:131`); else the text. `withStdlib` forwards it.
   Do not touch `splitStdlibPath` (`stdlib-path.ts`): it lowercases and strips `.puml`, which is the PUML rule only.
2. `IncludeStore.ts`: declare `getJsonResource?(fullname: string): string | undefined` beside `getPumlResource?`,
   JSDoc `@see Stdlib.java#getJsonResource`. `MapIncludeStore` needs nothing.
3. `preprocessor.ts`: the env built in `filenameEnvironment` (or the call at `:403-404`) gets
   `getStdlibJsonResource: (name) => { const text = includeStore?.getJsonResource?.(name); return text === undefined
   ? undefined : JSON.parse(text) }`. The parse runs inside `LoadJson#executeReturnFunction`'s `try`, so a bad JSON
   text is still `JSON parse issue in source <path>` (`LoadJson.ts:57-65`). Keep the function under 30 NLOC/5 params.
4. JSDoc of `TimEnvironment#getStdlibJsonResource` and `LoadJson`: name the seam and that the port's default is
   still `undefined` when no include store is given.
5. `npm run catalog` if the catalog drifts.

## Write-set
`src/core/tim/StdlibStore.ts`, `src/core/tim/IncludeStore.ts`, `src/core/preprocessor.ts`,
`src/core/tim/builtin/TimEnvironment.ts`, `src/core/tim/builtin/LoadJson.ts`,
`tests/unit/core/tim/stdlib-json-lookup.test.ts` (create), `docs/catalog.md`.

## Read-set
`decisions.md` D1-D3 · `src/core/tim/StdlibStore.ts` · `src/core/tim/IncludeStore.ts:38-67` ·
`src/core/preprocessor.ts:360-410` · `src/core/tim/builtin/LoadJson.ts` · `src/core/real/AbstractReal.ts:30-40` ·
`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java:117-200` ·
`.../tim/builtin/LoadJson.java:120-175` · `measurements/edge-report.txt`.

## Interface contract (consumed by T2, T3, T4)

```ts
interface BundleData { readonly name: string; readonly aliasOf?: string | undefined;
  readonly files: Readonly<Record<string, string>>;
  readonly json?: Readonly<Record<string, string>> | undefined; }      // D1
interface StdlibStore { getPumlResource(fullname: string): string | undefined;
  getJsonResource?(fullname: string): string | undefined; }            // throws NullPointerException per D2
interface IncludeStore { /* ... */ getJsonResource?(fullname: string): string | undefined; }
```

## Acceptance

- Given `stdlibStore({ name: 'office', files: {}, json: { 'all.json': '{"a":1}' } })`, when
  `getJsonResource('office/all.json')`, then `'{"a":1}'`; and `'Office/all.json'`, `'nobundle/x.json'`, `'office'`
  each give `undefined`.
- Given the same store, when `getJsonResource('office/ALL.json')` or `'office/nope.json'` or `'office/all'`, then it
  throws `NullPointerException`; given `{ name: 'c4', files: {} }` (no `json`), `'c4/x.json'` gives `undefined`.
- Given an alias bundle `{ name: 'awslib', aliasOf: 'awslib14', files: {} }` and `awslib14` with `json`, when
  `'awslib/all.json'`, then `awslib14`'s text; `'awslib/ALL.json'` throws.
- Given `renderSync` with `includeStore: withStdlib(base, store)` and the source `!$j = %load_json('<office/all.json>')`
  + a line printing `%json_key_exists($j, "a") %size($j)`, then the drawn text is `1 1`; with `"<office/all.json>"`
  and `'>office/all.json>'` too; with `'<office/nope.json>'` an error page is drawn (`setErrorPageObserver` fires).
- Given no `includeStore`, when the same source renders, then `0 0` (default `{}`), as today.

Quality bar: 90/90/90 on the touched files; assertions on values, not truthiness. Observability: N/A — no new
observable operations. Rollback: Reversible (revert the commit; optional members only).
Commit: `feat(stdlib): load stdlib json through the include store` (or `fix(...)`), footer `Refs: #249`.
