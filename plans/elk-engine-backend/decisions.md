# Decisions — elk-engine-backend (eeb)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #265 at `feature/parity-queue` `71aac19f5`. The maintainer's ruling
(2026-11-24, in the issue body) settles the *what*: elk-engine replaces elkjs as the only ELK backend, elkjs leaves
`package.json` and the bundle, and `elkjs-backend.ts` goes with it. The measurement still runs, to record any ELK row
the switch changes under the re-pin rules. #282 (the licence page's ELK credit) follows this issue and is out of
scope here. Each decision below took the planner's recommendation; the rejected options and the evidence are
recorded so the maintainer can audit them.

| # | Decision | Taken |
|---|---|---|
| D1 | Backend shape | elk-engine's synchronous object model, proxies wrapping true objects |
| D2 | Proxy `EnumSet` values | the proven-equivalent real set, built from public API |
| D3 | Lazy load and import boundary | `load-elk.ts` dynamically imports the package; the backend has type-only imports |
| D4 | Dependency pin | exact `"1.2.3"`, resolved through the GitHub Packages mirror, like dot-engine |
| D5 | Measurement | an A/B render of all 93 ELK fixtures through both backends, then jar diff counts where they differ |
| D6 | What is deleted | `elkjs-backend.ts` and every module and test only it needs |
| D7 | Progress monitor | a port of ELK's `NullElkProgressMonitor`, as upstream passes |
| D8 | Registered algorithms | `LayeredMetaDataProvider` alone, as the jar's service file |
| D9 | Re-pin rule | a row's pin may fall; a row that rises halts |

### D1. The backend drives elk-engine's object model, not ELK JSON

**Question.** How does backend 2 hand the graph to elk-engine and read the layout back?

- **A (taken).** The proxy objects wrap elk-engine's own `ElkNode`/`ElkLabel`/`ElkEdge`/`ElkEdgeSection`/
  `ElkBendPoint`, created through `ElkGraphUtil.createGraph/createNode/createLabel/createSimpleEdge`, and `layout`
  calls `new RecursiveGraphLayoutEngine().layout(root, monitor)`. This is upstream's structure: every proxy holds
  the true object and forwards to it (`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/
  graph/ElkNode.java:8-12`, `ElkWithProperty.java:29-46`, `graph/util/ElkGraphUtil.java:8-32`,
  `core/RecursiveGraphLayoutEngine.java:7-13`). elk-engine exports all of these (`dist/index.d.ts`, the frozen 1.0
  surface), synchronously.
- **B (rejected).** Keep `elkjs-json.ts` and round-trip through `ElkGraphJson.forGraph(json).toElk()` /
  `forGraph(node).toJson()`. Smaller diff, but it keeps a serialisation seam upstream does not have. Only elkjs's
  JSON-only API forced that seam, and CLAUDE.md allows a divergence only where a library forces it.
- **C (rejected).** elk-engine's `layout()`. It returns a `Promise` (`dist/layout.d.ts`), but the `ElkBackend`
  contract is synchronous (`src/core/elk/elk-backend.ts:18-26`) and `renderSync` cannot await.

**Evidence.** `measurements/spike/spike.mjs` builds a cluster with padding and an `[OUTSIDE]` label, three nodes and
two edges (one edge label) through the object model. The output in `measurements/spike/spike-output.txt` is
bit-equal to elkjs 0.12.2 on every position, size, section and label, including the label at (0, 0) the contract
suite pins from the jar. The containing nodes come out as ELK's `updateContainment` sets them.

**Identity.** Upstream's `getParent()` builds a new wrapper and `equals` delegates to `obj` (`ElkWithProperty.java:
15-26`). Our proxies compare by identity (`src/core/elk/proxy/graph/ElkWithProperty.ts:10-14`), so the backend hands
out exactly one wrapper per true object (a `WeakMap` from the true object to its wrapper, or an equivalent).

### D2. A proxy `EnumSet` becomes the real set ELK already treats the same way

**Question.** Upstream passes ELK an `EnumSet` whose members are the *proxy* enums (`ElkWithProperty.java:30-39`).
elk-engine's `EnumSet` (`dist/java/util/EnumSet.d.ts`) is not exported. What does the backend set?

- **A (taken).** The equivalent real set, as the elkjs backend does today: `[OUTSIDE]` for
  `nodeLabels.placement`, built from public API (`NodeLabelPlacement.outsideTopLeft()`, then `clear()`, then
  `add(NodeLabelPlacement.OUTSIDE)`). Every other proxy set throws, as now. The equivalence argument moves with the
  table, verbatim (`src/core/elk/elkjs-options.ts:13-38`); its ELK citations point at
  `~/git/knowvah/elk/plugins/`.
- **B (rejected).** Reach the private class through `set.constructor.of(proxyMember)` with an `ordinal()`-bearing
  proxy class. It is literal, but it depends on non-public internals, the same kind of pin the elkjs dispatcher
  hack needed (`elkjs-backend.ts:6-10`).

**Evidence.** The contract suite pins the jar's (0, 0) for that label (`tests/unit/elk/elk-backend.contract.ts`);
the spike reproduces it with set A.

### D3. One dynamic import of `@knowvah/elk-engine`, in `load-elk.ts`

- **A (taken).** `loadElk()` runs `await import('@knowvah/elk-engine')` and passes the module namespace to
  `createElkEngineBackend(module)`. The backend files use `import type` only. This mirrors today's
  `createElkjsBackend(workerModule)`, keeps the 3.8 MB package out of the core chunk, and lets unit tests build a
  backend from a statically imported namespace. `vite.config.ts` externalises `@knowvah/elk-engine` beside
  `@knowvah/dot-engine` (ADR-002: imported, not contained). `elk-import-boundary.test.ts` is retargeted: exactly
  one value import of the package under `src/`, in `load-elk.ts`, and it is a dynamic `import()`. Type-only
  imports elsewhere are allowed.
- **B (rejected).** `load-elk.ts` dynamically imports the backend module, which statically imports the package.
  It works, but it makes two hops and needs a two-rule fitness test.

`renderSync` still needs `options.elk`, and `render()` still loads a backend only for a diagram that requires ELK
(`src/core/elk/layout-services.ts:80-103`): no caller changes. New: `loadElk()` no longer rejects in a Web Worker,
which elkjs's worker module did (`load-elk.ts:24-30`).

### D4. Pin `"@knowvah/elk-engine": "1.2.3"`, as dot-engine is pinned

- **A (taken).** An exact version. `package.json:87` pins dot-engine as `"2.13.5"`, and the lockfile resolves it
  from `npm.pkg.github.com` (`package-lock.json:1241-1244`). elk-engine 1.2.3 is on that mirror with the same
  integrity as npmjs (`sha512-hu6itrKr…xuUkQ==`, both registries queried 2026-12-15). 1.2.3 is npmjs `latest`.
- **B (rejected).** The npmjs tarball URL, as the issue text says. The issue says dot-engine is pinned that way; it
  is not (see Conflicts). A URL in the published manifest also ignores a consumer's registry configuration.

**Maintainer check (not a blocker for local gates).** Both packages are private on GitHub Packages, each linked to
its own repository (`gh api /orgs/knowvah/packages/npm/<name>`, 2026-12-15). CI installs the scope with the
repository `GITHUB_TOKEN` (`.github/workflows/ci.yml:60-68`). Nobody can tell from here whether
`knowvah/plantuml-engine` has Actions read access to `elk-engine` the way it does to `dot-engine`. If CI's `npm ci`
returns 403 on the PR, grant it under package settings → Manage Actions access.

### D5. Measure with an A/B render, then jar diff counts only where the two differ

- **A (taken).** `measurements/elk-ab.mts` (T2) renders every one of the 93 ELK `.puml` fixtures (16 goldens under
  `oracle/goldens/`, 77 authored under `tests/fixtures/`; enumeration command in T2) through `renderSync` with the
  harness options of `tests/oracle/svg-conformance/render-fixture.ts:50-73`, once with each backend, and compares the
  two SVG strings. A row with equal output cannot change any pin. A row that differs gets `compareSvg` diff counts
  against its jar SVG under both backends (the family's own harness). This decides "at least as well as elkjs".
- **B (rejected).** Survey verdicts only: they are too coarse to show a row getting worse inside "divergent".
- **C (rejected).** An env knob in the four harness `prepareElkOnce` functions: it adds a test-only switch with no
  other caller.

After the switch, the full `npm test` (every ratchet and fixture test) and the census of each type that has an ELK
row are the gate. The A/B report predicts their result.

### D6. Delete elkjs and everything only it used

`elkjs-backend.ts` goes by ruling. `elkjs-graph.ts`, `elkjs-json.ts`, `elkjs-options.ts`, `elkjs-worker.d.ts` and
their tests (`elkjs-backend.test.ts`, `elkjs-graph.test.ts`, `elkjs-json.test.ts`) have no importer outside that set
(`git grep` 2026-12-15). Remove them, porting into `elk-engine-backend.test.ts` any case that tests seam behaviour
rather than elkjs (`NOT_OURS`, `isHierarchical` throws, a null value removes a property, an unknown proxy set throws).
Keep the `elk-object.ts` types the new backend still uses. Retarget their elkjs-line citations to ELK Java sources.

### D7. The monitor is ELK's `NullElkProgressMonitor`

Upstream passes `new org.eclipse.elk.core.util.NullElkProgressMonitor()` (proxy `core/util/
NullElkProgressMonitor.java`). elk-engine exports the `IElkProgressMonitor` type and `BasicProgressMonitor`, not the
null one. Port `~/git/knowvah/elk/plugins/org.eclipse.elk.core/src/org/eclipse/elk/core/util/
NullElkProgressMonitor.java` 1:1 beside the backend, implementing elk-engine's `IElkProgressMonitor` (79-line d.ts).
Rejected: `BasicProgressMonitor`, which is what elkjs ran (`elkjs-backend.ts` comment), not what the jar runs.

### D8. Register `LayeredMetaDataProvider` alone

The jar's `META-INF/services/org.eclipse.elk.core.data.ILayoutMetaDataProvider` lists only
`org.eclipse.elk.alg.layered.options.LayeredMetaDataProvider` (read from `oracle/dist/plantuml-oracle.jar`
2026-12-15). Register it once per process on `LayoutMetaDataService.getInstance()`. Document the concurrency
contract: the service is a process singleton, and if another caller in the same process uses elk-engine's
`layout()`, it registers every provider. That leaves layered as ELK's default algorithm, and upstream never sets
`CoreOptions.ALGORITHM`. Rejected: registering every provider, which the jar does not.

### D9. Re-pin rule for the switch

A row whose output changes: if its jar diff count falls, re-pin it down and journal it. If it rises, or a
conformant row stops being conformant, that is stop 1, since raising a pin is maintainer-only
(`.claude/memory/repin-script-raises-preexisting-red-pin.md`; golden ratchet READMEs). Diff every baseline JSON after
any re-pin script and revert entries that rose.

## Conflicts between documentation and code (followed the code)

1. Issue #265 says dot-engine is pinned "as a pinned tarball URL"; `package.json:87` pins `"2.13.5"`, resolved from
   GitHub Packages (`package-lock.json:1243`). D4 follows the code.
2. The jar's ELK is called 0.12.0 in `src/core/elk/elkjs-backend.ts:2-3`, `elk-backend.ts:6`,
   `elk-backend.contract.ts` header, `DIVERGENCES.md:387` and `CLAUDE.md:98`. The pinned jar bundles **0.12.2**
   (`META-INF/maven/org.eclipse.elk/*/pom.properties`), and `package.json:89` installs elkjs 0.12.2. T5 corrects
   the wording that survives.
3. elk-engine ports ELK `8bca22f4` (2026-11-18, its `NOTICE.md`), an ancestor of the 0.12.2 release-notes merge
   `10a6ecc4`. Three layered/core commits between them are absent: `7f79cc49`/`3e5f6471` (inside self-loop port
   order, #1230) and `dd144ab9` (graph wrapping, #1245). PlantUML sets neither option, so no row is expected to move,
   but a moved row is attributed against this list first.
4. `@see ~/git/plantuml/...` in `src/core/elk/` names a path that does not exist on this machine; CLAUDE.md names
   `~/git/knowvah/plantuml`. Repo-wide convention, out of scope: new files cite `~/git/knowvah/plantuml`.
5. `docs/architecture/overview.md` (2026-10-29) is stale against `src/`; not regenerated here.
