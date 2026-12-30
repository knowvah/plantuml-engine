# The warning banner and the colour mapper (#457)

## Observation: the banner has no mapper; the graphic maps it
- **Context**: Under `monochrome` the banner kept its colours in sequence, activity and description diagrams.
- **Finding**: Upstream's `WarningBannerBlock` draws plain colours, each with its dark partner
  (`DiagramChromeFactory.java:226-228`), inside the block that one graphic draws with the muted mapper
  (`TitledDiagram.java:478`, `UgDiagram.java:195`). Ours took a mapper. The three engines above passed the identity on a
  graphic without a mapper; the others passed the diagram's on a graphic that mapped again.
- **Impact**: Mapped twice looks right under `monochrome true` (a grey stays the same grey) and is wrong under `reverse`
  and `reverseColor`. Test a mapper with one of those. `WarningBannerBlock` and `addWarnings` take no mapper now.
- **Confidence**: High

## Observation: mindmap drew its nodes without the mapper
- **Context**: The banner of a mindmap went back to yellow when it lost its own mapper.
- **Finding**: `mindmap/index.ts` set no `colorMapper` on its `SvgOption`; only the page background was mapped.
- **Impact**: Node, link and text colours now follow `monochrome` and `reverseColor`, as the jar's.
- **Confidence**: High

## Observation: two colour defects left as they are
- **Context**: Whole pages compared with the jar while fixing the above.
- **Finding**: (1) Under `skinparam mode dark` the banner keeps its light colours in sequence, activity and description
  diagrams; the jar's is `#740`/`#A50`. A `Theme` has no dark flag: dark mode is folded into its default colours
  (`theme-dark.ts`). #463. The dark colours a mindmap and a WBS still miss are #403; the mindmap's mapper was half of it. (2) Under `monochrome` with a
  `backgroundColor`, a title gets a `<rect>` in the page's colour that the jar does not draw (seen in class, sequence,
  mindmap and WBS). #464.
- **Impact**: Both need a change outside the banner.
- **Confidence**: High
