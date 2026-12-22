# T4: graph and element fields

**Context.** The larger half of [field-map.md](../field-map.md): about 150 `colors.graph` fields, the activity and json groups,
and the `colors.elements` buckets.

**Task.** Two modules on T3's `FieldLine`:
- `theme-config-graph.ts`: `ThemeGraphColors`, its `activity` and `json` groups, and the `*ByStereo` and `*TagCascade` maps.
- `theme-config-elements.ts`: every `ElementColors` property for any bucket key, dotted and made-up keys included.

Split further when a file nears 500 lines. For a field whose writer an earlier mission deleted, find it with
`git log -S<field> -- src/core` and read that mission's Java quote.

**Read-set.** `theme-graph-colors*.ts`; `skinparam-key-handlers-table-b.ts`; `skinparam-stereo-keys.ts`;
`style-map-{element,tag-cascade,simple-fields,state-box}.ts`; `style-element-scope.ts:80-130`;
`style-caller-class-fields.ts`; `plantuml.skin:1-560`.

**Acceptance**
- Given every key of `ThemeGraphColors`, `ElementColors` and both groups, then the table has an entry, checked by the compiler.
- Given each mapped field with a sample value, then a document with its element draws the value, or `buildTheme` holds it.
- Given `elements.component.background`, then the component box is drawn in it (today it reaches nothing).
- Given a `*ByStereo` map with two names, then each reaches only its own stereotype.

Observability: N/A. Rollback: Reversible.
