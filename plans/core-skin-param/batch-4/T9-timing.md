# T9: timing

**Context.** D1 to D3. The largest copy: it holds the font and hyperlink members that T4 moved to core.

**Writes:** delete `src/diagrams/timing/timing-skin-param.ts` and `src/diagrams/timing/timing-font-param.ts`. Move the imports of
`timing/{TimingDiagram,TimingChrome,TimingDiagramFactory,timing-diagram-layout,timing-klimt}.ts` and the tests
`timing/{TimingDiagram.test,helpers/timing,helpers/commands}.ts`, `core/svg-dimension-style-skin-param.test.ts`. The cases of
`timing/{timing-skin-param,timing-font-param}.test.ts` move to `tests/unit/core/skin/SkinParam.test.ts`, with no case lost.

**Read:** [../members.md](../members.md); both files whole; `src/diagrams/timing/timing-klimt.ts` (the `TimingSkinParam` interface stays, `HColor` with `withDark`);
Highlight.java:99-117 (`getCaption`, the one caller).

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-timing`, `guillemet-timing` and `hyperlink-timing-highlight`, then 0 diffs, in `ZERO`.
- Given the timing font cases, then the core test asserts the same values for `FontParam.TIMING`.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
