# T2: each element reads the builder upstream reads

**Read first:** `abel/Entity.java:155-170,755-775`; `skin/SkinParam.java:156-232`; `command/CommandSkinParam.java`;
`TitledDiagram.java:159-182`; `descdiagram/command/CommandNewpage.java:60-103`; then
`src/diagrams/description/{parse-style,parser}.ts`, `src/diagrams/class/{parser,class-page-finish,index}.ts`,
`src/core/elk/layout-services.ts`, `.agent-notes/dsq-T1.md`.

**Do:**
1. Move `parse-style.ts` to `src/core/style/`, typed on `{ setSkinParamUsed(used: boolean): void }`. Description imports
   it from there. This alone moves no output.
2. In the class parser, execute the declarations placed before each line, and the trailing ones at the end, as
   `description/parser.ts:444-462` does. A refused `<style>` or `skin` must refuse exactly as it does today.
   `mergeStandaloneBraces` reorders lines, so use its `positions`. One dispatch per page: a `newpage` page starts from a
   bare skin.
3. Scope the class theme to the first page at `src/index.ts:283`. Check the later pages the port renders beyond the jar
   (`class-layout-multipage.ts`): each reads its own page's declarations.
4. Write `measurements/builder-equivalence.mts` from `plans/description-style-queries/measurements/builder-equivalence.mts`,
   using `render-inputs.mts` for its inputs. For every classifier, namespace and link, compare today's builder with the new
   one on the queries the six annotators issue, by `Value#toString` per property.
5. Switch the annotators in `class/index.ts#layoutSync` to the builders in the decisions table. Annotate dark documents
   too (D4). A node without an entity keeps `services.styleBuilder`.

**Interface output** (T6 to T13 use it): one class module exporting
`entityBuilderOf(node)`, `diagramBuilderOf(node)` and `linkBuilderOf(rel)`, each `StyleBuilder | undefined`, where
`undefined` means a hand-built AST with no core object.

## Acceptance
- Given every class input, when the equivalence script runs, then each difference is an element before a `<style>` in a
  document without `skinparam`, or on a later page; anything else is stop condition 4.
- Given `p_style_after` and `p_newpage`, then both reach 0 diffs, or the journal names the later task whose reader still
  uses the flat theme.
- Given a class before a `<style>` and a `skinparam` anywhere, then the class reads the last builder
  (`Entity.java:766-767`).
- Given the snapshot, then every mode-1 difference is toward the jar, and description's 0-diff rows stay.

Observability: N/A. Rollback: Reversible (revert the commit).
