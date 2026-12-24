# T2: `CucaSkinParam` becomes `SkinParam`

**Context.** D1. A pure rename, so the later diffs read as additions to one class.

**Writes:** `src/core/skin/CucaSkinParam.ts` → `src/core/skin/SkinParam.ts` (`git mv`; `SkinParam`, `SkinParamSource`).
Its importers: `src/diagrams/state/{StateDiagram,state-label-style}.ts`,
`src/diagrams/class/{class-skin-param,class-shape-leaf}.ts`, `src/diagrams/description/description-skin-param.ts`,
`tests/unit/state/state-skin-param-class.test.ts`, `tests/unit/description/kermor-note-stereotype-colours.test.ts`.

**Read:** [../members.md](../members.md) (the style half's name clash); `src/core/style/mindmap-style-builder.ts`.

**Interface out (T3 to T10):** `class SkinParam implements ISkinParamWithSimple`, `constructor(source: SkinParamSource)`,
`SkinParamSource { style, skinparam, sprites }` as today.

## Acceptance
- Given the tree, when it is searched for `CucaSkinParam`, then only plans and notes name it.
- Given the snapshot, then 0 diffs.

Observability: N/A. Rollback: Reversible.
