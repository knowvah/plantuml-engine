# Batch 2: the core class

The class serves only state, class and description until batch 3, so the snapshot shows 0 diffs after each task here.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T2](T2-rename.md) | Rename `CucaSkinParam` to core `SkinParam` | orchestrator | `src/core/skin/SkinParam.ts` and its importers | T1 | [x] |
| [T3](T3-members.md) | `lazyAtomOps` module; pragma, length adjust, svg dimension style, swimlanes | orchestrator | `src/core/klimt/creole/lazy-atom-ops.ts`, `src/core/skin/SkinParam.ts` | T2 | [x] |
| [T4](T4-fonts-hyperlink.md) | Font and hyperlink members, `UStroke \| null` | orchestrator | `src/core/skin/SkinParam.ts`, `SkinParamFont.ts`, `src/core/abel/ISkinParam.ts` | T3 | [x] |
