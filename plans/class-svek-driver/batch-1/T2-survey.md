# T2: the method survey

**Writes:** `plans/class-svek-driver/survey.md` (split it at 500 lines). No code.

**Read:** [../gaps.md](../gaps.md); `plans/description-svek-driver/survey.md` for the shape; in `src/diagrams/class/`:
- layout: `layout`, `class-layout-multipage`, `class-dot-{graph,graph-assembly,edges,edge-order,clusters,together,width-floors}`,
  `class-{link-order,creation-order,leaf-order,node-map-order,magma,svek-pass0,shield-helpers,hidetext-shield,entity-port,hexagon-leaf,leaf-magnetic-border,role-margins}`,
  `class-geo-builders*`, `layout-ink-extent`, `class-ink-{dot-path,note,edge-label-margin}`;
- lines: `class-edge-*`, `class-kal*`, `class-magic-arrow`, `class-layout-edge-labels`, `class-note-link-box`,
  `class-geo-edge-*`, `class-scale-geo-edge`, `renderer-{edge,edge-extras,edge-label,arrowhead,arrowhead-ink,arrowhead-middle,arrowhead-move,arrowhead-contact,note-connector,note-link-box,assoc-lollipop}`;
- both: `renderer-{uid,group,note-dispatch}`, `note-{freestanding,hidden,opale}`, `class-{arrow-grammar,relationship-ast}`,
  `class-elk-{adapter,layout,text}`.

That is over 60 files: read them in three groups, and write each group's rows before you open the next.

## Sections to write

1. **Function table.** One row per exported function: upstream method (`file:line` at the pin), core home, the task that
   retires or keeps it, and every importer outside its own file. Mark what ELK reads (D6), and what the parser or the
   leaf images still need: `class-arrow-grammar.ts` and `class-relationship-ast.ts` hold living parser code beside their
   `SvekEdge` citations, and `renderer-group.ts` and `renderer-note-dispatch.ts` still draw clusters and notes.
2. **Leaf table.** One row per leaf type class creates: which class sizer answers, the shape, the shield, the ports, the
   magnetic border, the hidden state, and whether core `GeneralImageBuilder` has an image.
3. **Skin param table.** Each `SvekSkinParam` and `LeafImageSkinParam` member: today's read in class, and what
   `ClassSkinParam` and `CucaSkinParam` answer already.
4. **Read-back table.** Each field of `ClassifierGeo`, `NoteGeo`, `NamespaceGeo`, `EdgeGeo` and `ClassGeometry`: its
   source after the move, or "unused, delete". Include every reader of `EdgeGeo` outside the line renderer.
5. **Doc-comment goldens.** Every golden or corpus slug those files' comments name, as the probe list for T12 to T16.

## Acceptance
- Given the files above, when the survey is read, then every exported function has a row with a Java line or
  "port-only", and a task.
- Given section 4, then no geometry field is without a source or a deletion.
- Given the 21 pinned forks, then each has a row that names the task that ends it.

Observability: N/A. Rollback: Reversible.
