# Decisions — stdlib-json-channel (sjc)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #249. Each decision took the planner's recommendation; the rejected
options and the evidence are recorded so the maintainer can audit them. None reserves a ruling: no new divergence is
introduced (the jar's crash is mirrored, D2), and every API change is an added optional member (D3).

### D1. The JSON channel is a separate optional map on `BundleData`

**Question.** Where does a bundle's JSON live in the port's data model?

- **A (taken).** `BundleData.json?: Readonly<Record<string, string>>`: raw UTF-8 text, keyed by the bundle-relative
  path **lowercased with `.json` kept**, present only when the bundle has at least one JSON file outside a skipped
  folder. Mirrors upstream exactly: the encoder writes the bundle-relative path with its extension
  (`plantuml-stdlib` `SpmBuilder.java:102-110`, `processSingleJsonFile`), skips `_x_` folders except `_examples_`
  (`SpmBuilder.java:81,91-100`, `isSkippedFolder`), writes `json.spm` only for bundles with JSON (`SolidFolderWriter.java:25-27`; oracle jar listing:
  `awslib14`, `awslib20`, `azure`, `ibm`, `material7.4.47`, `office` only); the jar lowercases keys on load
  (`Stdlib.java:170`, `initMapIfNeeded`).
- **B (rejected).** Merge JSON into `files` under its `.json` key. `files` is the PUML channel keyed with `.puml`
  stripped (`StdlibStore.ts:38-56`); a file `x.json.puml` would collide with `x.json`, and "bundle has no JSON
  channel" (→ `{}`) could no longer be told from "channel present, key missing" (→ crash, D2). Upstream keeps the
  channels apart (`SpmChannel.java:53-59`).
- **C (rejected).** Store parsed `JsonValue`s. The jar parses on every lookup (`Stdlib.java:132`, `Json.parse(new
  String(...))`), so each `%load_json` gets a fresh value; sharing one parsed object would alias it across calls.

**Consequences.** `undefined` `json` ⇔ the jar's missing `json.spm`. Third-party `BundleData` without `json` keeps
working and answers `{}` for its bundles, as the jar does for a bundle with no channel.

### D2. Lookup semantics are `Stdlib.getJsonResource`'s, crash included

**Question.** What does `<bundle/file>` answer in each case?

Measured against the oracle jar and the stock `1b659af4e` jar ([measurements/edge-report.txt](measurements/edge-report.txt)):

| Case | Jar | Upstream line |
|---|---|---|
| no `/` | default (`{}` or arg 2) | `Stdlib.java:118-120` |
| bundle segment not a jar folder, **case-sensitive** (`<Office/...>`, `<nobundle/...>`) | default | `retrieve` → `new Stdlib(name)` reads `stdlib/<name>/info.spm`, `FileNotFoundException` caught at `:134-137`; folders are lowercase (`SpmBuilder.java:39`) |
| bundle (after `link:` alias) has no JSON channel (`<c4/x.json>`, `<gcp2026/_scripts_/...>`) | default | `initMapIfNeeded` → missing `json.spm` → `IOException`, caught |
| channel present, key missing — incl. any uppercase in the file part, a missing `.json` | **crash**: uncaught `NullPointerException`, exit 1, no SVG | `Stdlib.java:131-132`: `json.get(file)` is not lowercased; `new String(null, UTF_8)` |
| hit (`<...>` or `>...>`, either quote) | the parsed JSON | `LoadJson.java:170-172`, `Stdlib.java:126-132` |

- **A (taken).** Mirror every row. The crash throws the port's `NullPointerException`
  (`src/core/real/AbstractReal.ts:33-34`), so `renderSync` draws its own error page — conformant by the 2026-10-10
  rule ("stock jar errors + we render our own"; `docs/svg-conformance.md` "Error pages"), with the stock jar
  verified to crash too.
- **B (rejected).** Answer `{}` on a missing key (what a reader might call "safer"). Draws where the jar draws
  nothing; CLAUDE.md: never improve on the jar.
- **C (rejected).** Lowercase the lookup like `getPumlResource` does (`Stdlib.java:100`). `getJsonResource` does not;
  `<office/ALL.json>` crashes in both jars.

**Consequences.** The cycle guard of `StdlibStore.ts#resolveBundle` (existing, documented divergence) also guards
JSON. The JSON parser stays native `JSON.parse`, as for `%load_json` on files today (`LoadJson.ts:78`); the
stdlib JSON is plain JSON, so parser fidelity is not exercised here.

### D3. The seam is an optional `getJsonResource?(fullname): string | undefined` beside `getPumlResource?`

**Question.** How does `LoadJson` reach the bundles?

- **A (taken).** `IncludeStore.getJsonResource?` and `StdlibStore.getJsonResource?` (raw text, `undefined` = default,
  throws per D2); `stdlibStore()` implements it, `withStdlib` and `BackedIncludeStore` forward it, and
  `preprocessor.ts:369-383` builds the env's `getStdlibJsonResource` from `options.includeStore` (parse there, inside
  `LoadJson`'s `try`, so a parse error is still `JSON parse issue in source ...`). This is the path
  `<bundle/thing>` includes already take (`IncludeStore.ts:38-67`, `IncludeExecutor`), so one host value supplies
  both channels.
- **B (rejected).** A new `RenderOptions` field for a `TimEnvironment`. A second channel for the same bundles; a
  host would have to wire every bundle twice.
- **C (rejected).** Return `JsonValue` from the store. Puts the interpreter's JSON type on the public `IncludeStore`
  surface; string keeps it parallel to `getPumlResource`.

**Consequences.** Optional members on exported interfaces: additive `d.ts`, no implementer breaks.

### D4. The async walk discovers `%load_json` bracket literals and carries the bundles it resolved

**Question.** `render()` with a `stdlibRegistry` interprets synchronously after prefetch; how do JSON bundles arrive?

- **A (taken).** The prefetch text scan (root source and every fetched text, stdlib files included) also collects
  `%load_json(` calls whose first argument is a quoted literal starting with `<` or `>`; for each, it walks the
  bundle's alias chain through the registry (`stdlib-content.ts` `bundlesFor`, exported) and hands the resolved
  `BundleData`s to the `BackedIncludeStore`. `BackedIncludeStore.getJsonResource` answers from `base` first, then a
  `stdlibStore(...)` over those bundles — the same channel order as includes ("host's own, then registry",
  `include-prefetch-walk.ts` `bundledContent`).
- **B (rejected).** Load the bundle whenever any `<bundle/...>` include is seen. Misses a diagram that calls
  `%load_json('<office/all.json>')` with no include, and the bundle alias of the JSON need not be the include's.
- **C (rejected).** An async interpreter. `renderSync` is public API (`include-resolver.ts:23-31`).

**Consequences.** A computed argument (`%load_json($file)`) is not discovered, the same limit `!include $path` has
(`include-resolver.ts:33-36`); document it in that divergence note. A bundle no source knows answers `{}`, as the
jar does for an unknown bundle; no `StdlibNotBundledError` is invented for JSON.

### D5. Published packages carry JSON inline, remote manifests included

**Question.** `awslib14` (the only packaged bundle with JSON, 630 bytes) ships only as a remote manifest
(`package-specs.ts:57-70`); how does its `all.json` reach a registry consumer?

- **A (taken).** The eager emitter (`emit-module.ts`) and the remote-manifest emitter (`emit-remote-manifest.ts`) both
  emit `json: { key: text }` inline when the bundle has JSON; `RemoteBundle.asBundleData()` returns it
  (`StdlibRemote.ts:251`). No fetch, so D4's walk reads it from `resolve()` uniformly.
- **B (rejected).** Fetch JSON per resource like PUML. Adds a fetch path and a copied asset for 630 bytes, and makes
  D4 branch on remote vs eager.

**Consequences.** Generated `.d.ts` stay typed against `BundleData` / `StdlibRemoteManifest`.

### D6. Out of scope, filed instead

- The PUML channel does not apply `isSkippedFolder` either (`read-bundle.ts`, `stdlib-assets-store.ts` walk every
  folder): `<material7.4.47/_tests_/relativeall>` resolves in the port, not in the jar (the jar answers exit 200).
  Same encoder function, separate behaviour change: file it.
- `%get_all_stdlib()` / `%get_stdlib()` read `listStdlibFolderNames`/`getStdlibMetadata`, also never wired
  (`TimEnvironment.ts:143-144`): file it unless an open issue covers `GetAllStdlib.java`.
- azure `*-azure-iot` 12 diffs: unrelated to JSON (unchanged by the prototype seam): file it.
