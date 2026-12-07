# T2: method-by-method survey of the layer

**Writes:** `plans/svek-driver-core/survey.md` (one table per upstream class).

**Upstream:** `svek/{GraphvizImageBuilder,CucaDiagramFileMakerSvek,DotStringFactory,SvekNode,SvekEdge,SvekResult,
Bibliotekon,GroupMakerActivity,ClusterManager}.java`, `dot/{DotData,CucaDiagramSimplifierActivity}.java`.

## Steps

1. For every method and constructor (and every field a method reads), one row: upstream `file:line`; where it lives
   in the port today (core module and symbol, activity-legacy symbol, cheneer symbol, or "nowhere"); whether legacy
   activity or Chen EER reaches it on the goldens (grep the copy's call sites, or instrument once); and the task that
   ports it (T3-T8).
2. List each `ISkinParam`/`Pragma`/`CucaDiagram` member the layer reads and whether core has it (the engine skin
   params `activity-legacy-skin-param.ts`, `cheneer-skin-param.ts` implement `ISkinParamWithSimple`).
3. List every leaf type legacy activity and Chen EER hand to `printEntityInternal`, and confirm core
   `GeneralImageBuilder` builds each (D6). A type it does not build is a stop (decision D6 contradicted).
4. Confirm `GroupMakerActivity` and `CucaDiagramSimplifierActivity` read only core `CucaDiagram`/`Entity` members (D5).
5. Note which upstream branches no engine reaches (they are ported with direct unit tests, README not-a-stop list).

## Acceptance

- Given `survey.md`, then every public and private method of the listed classes has a row with an upstream line and
  a task, and no row says "unknown".
- Given D5 and D6, then the survey states for each "holds" with the evidence, or the mission has halted.

Observability: N/A. Rollback: Reversible (a plans/ file).
