# T1: every element reads the entity's own builder (D2)

**Read first:** `abel/Entity.java:155-170,755-773` (`currentStyleBuilder`, `getCurrentStyleBuilder`),
`descdiagram/command/CommandLinkElement.java` (the link's builder), `EntityImageNote.java:102,187-191`,
`EntityImageJson.java:138-151`, `EntityImageMap.java:137-149`; core `src/core/abel/Entity.ts:460-475`;
`src/diagrams/description/description-entity-style.ts`, `description-ast-from-diagram.ts`, `parser.ts:455-470`.

**Do:**
1. Write `measurements/builder-equivalence.mts` from `plans/state-style-queries/measurements/builder-equivalence.mts`:
   for every description input of D5 (cache dirs and routed fixtures), parse, then for every node with an `entity` and
   every link compare the old builder (`builderAt(styleGeneration)`) with the new one on the queries
   `descriptionEntityStyle`/`annotateLinkStyles` issue today, `Value#toString` for `LineColor`, `BackGroundColor`,
   `FontColor`, `FontSize`, `FontStyle`, `Shadowing`, `RoundCorner`, `LineThickness`. Also compare the stereotype
   (`entity.getStereotype()` vs `stereotypeOf(node)`) by its labels.
2. Red: a unit test with a source whose `<style>` block comes after an element, and one with a `skinparam` line
   (`isSkinParamUsed`), asserting the element's merged `BackGroundColor` per `Entity.java:766-772`.
3. Green: `annotateEntityStyles` reads `node.entity.getCurrentStyleBuilder()` and `entity.getStereotype()` when
   `node.entity` exists; the old builder path stays only for an entity-less node. Links read their own builder (the
   core link object if the projection carries one, else the positional builder as today; journal which). Keep notes,
   json, map and requirement on the diagram's last builder, as upstream.
4. Measure: 0 differences in the equivalence script, or each journaled with an upstream line (stop condition 4 else).

## Acceptance
- Given every description input, when the equivalence script runs, then it prints 0 differences (or each explained).
- Given a `<style>` after an element and no `skinparam`, then the element keeps the style current at its creation;
  given a `skinparam` anywhere, then it reads the last builder (`Entity.java:766-772`).
- Given the T1 tree, then `svg-snapshot.mts compare /tmp/dsq-svg-base` (T2's base capture) is 0 in all five modes.

Observability: N/A. Rollback: Reversible.
