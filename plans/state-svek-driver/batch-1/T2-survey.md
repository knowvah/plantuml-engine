# T2: method survey

**Writes:** `plans/state-svek-driver/survey.md` (≤500 lines; split into `survey-*.md` siblings if longer).

Read before writing: `dot/CucaDiagramSimplifierState.java` (whole), `svek/GroupMakerState.java` (whole),
`svek/InnerStateAutonom.java`, `svek/ConcurrentStates.java`, `svek/GraphvizImageBuilder.java:157-471`,
`svek/GeneralImageBuilder.java:104-245`, `svek/DotStringFactory.java:393-493`, `svek/ClusterDotStringKermor.java`,
`svek/SvekEdge.java:227-415`, `svek/SvekResult.java`, and `abel/Entity.java:139-151, 390-450, 690-715`.

## Sections

1. **Pipeline map.** For every exported function in state's layout files (`layout.ts`, `state-dot-graph.ts`,
   `state-leaf-node.ts`, `state-composite-*.ts`, `state-note-attach.ts`, `state-note-lines.ts`,
   `state-note-layout.ts`, `state-hidden.ts`, `state-link-note-merge.ts`, `state-svek-draw-order.ts`,
   `layout-ink-*.ts`, `state-transition-*.ts`), give one row: the function, the upstream method it copies (`file:line`),
   its core home today or "port in T<n>", and the task that retires it. A function with no upstream counterpart is
   named as port-only, with what replaces it.
2. **Leaf seam table (D2).** For each state leaf type (STATE normal/empty-description/sdlreceive/border-point,
   CIRCLE_START, CIRCLE_END, JUNCTION, PSEUDO_STATE, DEEP_HISTORY, STATE_CHOICE, STATE_FORK_JOIN, NOTE, JSON,
   STATE_TRANSITION_LABEL if reached), give:
   - the upstream image;
   - the state sizer;
   - whether the core image exists;
   - over every snapshot input of that type, whether the core image's `calculateDimension`/`getShapeType`/`getShield`
     equal the sizer's (a script under `plans/state-svek-driver/measurements/`, journaled);
   - the answer: `core` or `adapter`.
3. **Seam coverage.** Every `DotInputGraph` field and attribute state's graphs carry today (from the snapshot's DOT
   section): which one core `createDotString`/`SvekNode#appendShape`/`appendLine`/`printClusters` writes, and which
   it does not. Each gap gets the upstream line that writes it, ported in T3-T8, or is shown not to be written by
   upstream (a state bug, to fix toward the goldens).
4. **Skin param.** List the `SvekSkinParam` members the core driver reads that state's `ISkinParam`
   (`StateDiagram.ts:65`) lacks or answers differently. Each is ported from `SkinParam.java` in T3.
5. **Notes.** How each note kind reaches the driver. Note on a state is a `NOTE` leaf plus a link, and the opale fold
   applies (`GraphvizImageBuilder.java:132-147, 251-265`). Note on a link goes through the label merge (D6). A floating
   note is a leaf. The kermor note on a group (#329) is cluster notes. Name the state code that builds each today, and
   whether it is parse (stays) or layout (retires).
6. **Reach.** For each upstream method of the four new core classes (D5), say whether a state input reaches it, and
   which. An unreached branch is still ported, with a unit test that drives it directly.

## Acceptance
- Given the survey, then every function in section 1 has a retiring task or a stated reason to stay, and every leaf
  type in section 2 has a measured answer.
- Given any gap in section 3 or 4, then a batch 2 or 3 task names it in its steps (amend the task file).

Observability: N/A. Rollback: Reversible.
