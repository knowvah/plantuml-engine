# T2: the method survey

**Writes:** `plans/description-svek-driver/survey.md`. No code.

**Read:** [../gaps.md](../gaps.md); `src/diagrams/description/{layout,layout-classify,layout-dot-tree,layout-geo-post,
layout-cluster-boxes,layout-ink-shift,layout-helpers,layout-helpers-types,layout-helpers-shape-endpoint,
layout-leaf-type,frontier-cluster-bbox,link-edge-attrs,link-order,link-note-box,link-note-block}.ts`;
`plans/state-svek-driver/survey.md` for the shape.

## Sections to write

1. **Function table.** One row per exported function of the files above: upstream method (`file:line` at the pin), core
   home, the task that retires or keeps it, and every importer outside its own file (ELK and class included).
2. **Leaf table.** One row per leaf type description creates (DESCRIPTION, USECASE, USECASE_BUSINESS, CIRCLE, NOTE,
   PORTIN, PORTOUT, MAP, JSON, DOMAIN, REQUIREMENT, EMPTY_PACKAGE): which description sizer answers, the shape, the
   shield, the ports, and whether core `GeneralImageBuilder` has an image.
3. **Skin param table.** Each `SvekSkinParam` and `LeafImageSkinParam` member: today's `Theme` read, and the
   `StateSkinParam` member that already does it.
4. **Read-back table.** Each field of `DescriptionNodeGeo`, `DescriptionEdgeGeo` and `DescriptionGeometry`: its source
   after the move (`SvekNode`, `ClusterLayout`, `SvekEdgeLine`, the AST), or "unused, delete".
5. **Doc-comment goldens.** Every golden or corpus slug those files' comments name, as the probe list for T12 to T15.

## Acceptance
- Given the fifteen files, when the survey is read, then every exported function has a row with a Java line or
  "port-only", and a task.
- Given section 4, then no geometry field is without a source or a deletion.

Observability: N/A. Rollback: Reversible.
