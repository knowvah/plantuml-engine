# T9: flat transitions drawn through core `SvekEdge`

**Upstream:** `SvekEdge.java:279-388` (texts), `:882-1073` (`drawU`), `SvekResult.java:96-100` (the line loop),
`klimt/creole/legacy/StripeSimple.java:245-266` (`addEmoji`), `emoji/Emoji.java:175-182`.

**Writes:**
- `src/diagrams/state/state-renderer-transitions.ts`: draw each solved line with core `drawEdges`/`edgeInputsOf`
  (`svek-result-edges.ts`) into state's per-link wrapper (`renderer-group.ts#linkWrap`).
- `src/diagrams/state/renderer.ts`: the draw order comes from `Bibliotekon#allCluster`/`allNodes`/`allLines`, which
  retires `state-svek-draw-order.ts`'s flat use.
- `src/diagrams/state/state-transition-label.ts`: the label measure and draw come from core `svek-edge-texts.ts`.
  Retire `state-link-note-merge.ts`.
- Move `state-edge-emoji` (`tests/oracle/svg-conformance/emoji-edge-artwork.authored.test.ts:58`) to `ZERO`.

## Steps

1. Read `src/diagrams/description/renderer-edge.ts`. Description already draws through core `SvekEdge`; reuse its
   pattern, never a copy of it.
2. Arrowheads, decorations and stroke come from the core drawing half (`svek-edge-extremity.ts`,
   `svek-edge-stroke.ts`). State's `renderer-arrowhead.ts` and `state-transition-decors.ts` retire where the core path
   covers them. Each one kept must say why, with the row that needs it.
3. The label is the `SIMPLE_LINE` block with `MaximumWidth` before `maxMessageSize` (`SvekEdge.java:286-300`), so
   emoji atoms size and draw (#201), and `** **` is not a bullet (#254, state half).
4. Measure the members: the `state-edge-emoji` probe reaches 0 diffs, and its `XX` control stays 0. Author a state
   probe with a `** a **` label and its oracle under `tests/fixtures/state/`, and pin it at 0.

## Acceptance
- Given `tests/fixtures/emoji-edge-artwork/state-edge-emoji.puml`, then 0 diffs against its oracle (the row moves to
  `ZERO`).
- Given a state link label `** a ** ** b **`, then it renders as one `SIMPLE_LINE` stripe and matches the jar
  (authored probe, 0 diffs).
- Given every flat state snapshot input, then `jar-ward.mts` exits 0, and no conformant row is lost.
- Given the retirements, then `STEP_COUNTS.state` loses `SvekEdge` 1 (`state-link-note-merge`).

Observability: N/A. Rollback: Reversible.
