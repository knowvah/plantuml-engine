# class-scale-export: what the export tail does

## Observation: the string passes see a document's text
- **Context**: Class text started to go through `coord-shift.ts` and the scale pass (#344).
- **Finding**: A pass that matches `x="10"` anywhere also rewrites a member that reads `x="10"`. The jar writes quotes in text raw, so escaping is no way out. A tooltip that ends in `x=` broke even a pass limited to tags: `\bx="` matched across its
  closing quote. `serialized-markup.ts#editAttributes` hands over whole attributes, of tags only.
- **Impact**: A new pass over a finished body has to go through `editAttributes`.
- **Confidence**: High

## Observation: the diagram border is missing per producer, not per finalizer
- **Context**: Porting `TextBlockExporter#maybeDrawBorder` once for every engine.
- **Finding**: Class, state, sequence, description and activity draw it. The 14 types that end in `finalizeTitledDiagramFragment` do not (#409): without chrome they have already exported through klimt, so a fix in the finalizer alone covers only titled diagrams.
- **Impact**: #409 needs both arms: `drawDiagramBorder` in the klimt export, `diagramBorderRect` in the finalizer.
- **Confidence**: High

## Observation: `scale-snapshot.mts` draws first pages only
- **Context**: The `newpage` rewrite (T5) showed 0 changed in the snapshot.
- **Finding**: The snapshot and `describeAuthoredRows` render through the single-page entry. `describeAuthoredPages` in `tests/helpers/authored-rows.ts` compares every page.
- **Impact**: A change to later pages needs a pages row; the survey and the snapshot do not see it.
- **Confidence**: High
