# T6: entity attributes and bodies on the entity

**Upstream:** `CommandCreateClass.java:214-252` (stereotype `Stereotype.build`, generic, url `UrlBuilder`, colours
`color().getColor`, line colour/style, tags, `setVisibilityModifierPresent`), `CommandCreateClassMultilines.java`
(the body through `Bodier#addFieldOrMethod`, `muteToType` on redeclare), `CommandAddMethod.java` (`A : member`),
`CommandStereotype.java`, `CommandUrl.java`, `objectdiagram/command/CommandAddData.java`,
`CommandCreateEntityObject{,Multilines}.java`, `CommandCreateMap.java` (`BodierMap`), `CommandCreateJson{,SingleLine}
.java` (`BodierJSon#setJson`), `CommandPackageWithUSymbol.java` / `CommandPackage.java` (group stereotype, url, tags,
colours), `abel/Entity.java` setters, `cucadiagram/Bodier*.java`.

**Replaces:** attribute state kept only on records where core reads it: stereotype and stereotags (`HideOrShow`),
visibility modifier presence, display, url, colours, generic, the bodier `showPortion`'s empty-members test reads.

## Steps

1. Set each attribute on the entity where the Java sets it, quoting the line (D6). Build the stereotype from the
   written `<<...>>` text, not from parsed labels (cmde journal 27: inner spacing decides `hide <<x>>` matching).
2. Members: the entity gets upstream's bodier filled through `addFieldOrMethod` with the raw lines, in order; the
   record keeps its parsed `Member[]` for layout (D6). If core's bodier and the record disagree on a member count for
   any snapshot input, journal it before going on: T8's portion fold reads the bodier.
3. Object, map, json bodies: the record's map rows / json value are the entity's bodier data (one object, cmde journal
   19 precedent) where core holds them; the rest stays on the record.
4. An unknown colour refuses `No such color` with score 10 where the Java does (cmde journal 21); check
   `tests/unit/core/unknown-color-neutral.test.ts`'s class cases against the jar before changing them (ruling #143).
5. Snapshot (a bodier's `leaf` is nulled by the harness), authored gates, fork pin (expect `class-classifier-ast.ts`
   Entity to leave if its copy goes).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0 beyond the journaled moves.
- Given `class A <<  q  >>` and `hide << q >>`, then `Entity#getStereotype()` holds the written text and T8's hide
  matches as the jar does (pin it now with a core `HideOrShow` assertion).
- Given `class A { +x\n -m() }` and `A : +y`, then the entity's bodier holds three raw lines in order and the record's
  members equal the T3 capture's.
- Given `map M { k => v\n p *-> Q }`, then the entity's `BodierMap` holds both rows and the link to `Q` exists.

Observability: N/A. Rollback: Reversible.
