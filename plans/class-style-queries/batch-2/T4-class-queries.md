# T4: the class image's queries in core

**Read first:** `EntityImageClass.java` and `EntityImageClassHeader.java`, whole; `style/StyleQueries.java`;
`src/core/svek/image/EntityImageDescriptionStyle.ts` (the shape to copy).

**Do:** add `EntityImageClassStyle.ts` and `EntityImageClassHeaderStyle.ts` under `src/core/svek/image/`.

**Interface output** (T6 to T8 use it). Each takes the builder first, then `Stereotype | undefined` and, where the table
says so, the entity's stereostyles; each returns `Style | undefined`:
- `EntityImageClassStyle`: `getStyle`, `getStyleHeader`;
- `EntityImageClassHeaderStyle`: `getStyleHeader`, `getStyleStereotype`, `getStyleGeneric`, and `getStyleSpot(builder,
  leafType)`, whose switch covers every case of `spotStyleSignature` and throws on any other leaf type, as upstream does.

## Acceptance
- Given a `<style>` with a class, header, generic and stereotype rule, then each function answers the exact merged value.
- Given `<<A>><<B>>` with `skinparam ClassBackgroundColor<<A>> red` then `<<B>> blue`, then `getStyle` answers blue in
  both label orders (#220).
- Given each of the 13 leaf types, then `getStyleSpot` answers its own spot colours from `plantuml.skin`.
- Given the T4 tree, then the snapshot shows no new difference.

Observability: N/A. Rollback: Reversible (revert the commit).
