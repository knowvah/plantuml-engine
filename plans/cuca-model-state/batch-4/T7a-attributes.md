# T7a: entity attributes on `Entity`

**Upstream:** `statediagram/command/CommandCreateState.java` and `CommandCreatePackageState.java` (what each
declaration sets: `setDisplay`, `setStereotype`, `addStereotag`, `setColors`/`Colors`, `addUrl`, the line colour),
`abel/Entity.java` / `EntityBase` (the setters and getters), `klimt/color/Colors.java`.

**Replaces:** the `State` payload fields set by the commands (`display`, `stereotype`, `tags`, `color`, `lineColor`,
`url`, `container`, …; read `ast.ts`'s `State` for the full list and each field's origin comment).

## Steps

1. For each field, find the Java line that sets it on the entity, set it the same way, and have the projection read it
   back. Keep the `State` field's current string form: where the old AST holds a raw string (`lineColor`, `url`,
   `color`) and the entity holds a parsed object, keep the raw token beside the entity in `StateDiagram`'s
   transitional record only if no getter can give it back, and journal each such field.
2. Fields with no entity counterpart upstream (a port-only layout hint) stay on a state-only record keyed by entity;
   list them in the journal with the reason.
3. Delete the `Map<Entity, State>` side record when nothing writes it.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `state A #pink;line:blue;line.dashed : text <<S>> [[http://x]]`, then the entity's display, stereotype,
  colours and url hold what `CommandCreateState.java` sets, and the projection gives the T2 capture's fields.
- Given `state A` declared twice with a different colour, then last-write-wins as the T2 capture recorded.

Observability: N/A. Rollback: Reversible.
