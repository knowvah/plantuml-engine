# T7: board, chart, packetdiag

**Context.** D1 to D3. Three near-identical copies that throw on the members their engine does not reach.

**Writes:** delete `src/diagrams/board/board-skin-param.ts`, `src/diagrams/chart/chart-skin-param.ts` and
`src/diagrams/packetdiag/packet-skin-param.ts`. Move the imports of `board/{Activity,BoardDiagram,BoardDiagramFactory,CardBox,PostIt}.ts`,
the 12 chart files, `packetdiag/{PacketBlock,PacketDiagram,PacketDiagramFactory,PacketIndicator}.ts`, and the tests
`board/{board-skin-param.test,CardBox.test,helpers/board-diagram}.ts`, `chart/{chart-skin-param.test,helpers/chart-diagram}.ts`,
`packetdiag/helpers/packet-diagram.ts`, `core/svg-dimension-style-skin-param.test.ts`.

**Read:** [../members.md](../members.md); the three files whole; `tests/unit/board/board-skin-param.test.ts:70-90` and `tests/unit/chart/chart-skin-param.test.ts:50-65`
(throws to rewrite).

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-chart`, `sprite-packetdiag`, `sprite-board-only`, and `guillemet-` for board, chart and packetdiag, then 0
  diffs, in `ZERO`.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
