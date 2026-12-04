## Observation: the jar mutes empty PACKAGE groups before isHidden is read
- **Context**: cmc T8, routing class `hide @unlinked` through core `Entity#isHidden`.
- **Finding**: `GraphvizImageBuilder.printGroups:417-433` checks `isRemoved()`, then mutes an empty PACKAGE group to `LeafType.EMPTY_PACKAGE` (`:425-426`); `isHidden()` is read later, at draw. So `Entity#isAloneAndUnlinked` sees an empty package as a leaf. Asking core before the mute hid empty groups the jar draws (`xelere-85-zodo588`). `class-visibility.ts#exportVisibility` mutes first.
- **Impact**: any engine that reads core `isHidden` on groups must mute empty packages first, in the same order as the export.
- **Confidence**: High

## Observation: member portions are asked only of member-bodier leaves
- **Context**: cmc T8, reading `CucaDiagram#showPortion` for FIELD/METHOD on every classifier.
- **Finding**: core's empty-fields gender calls `getBodier().getFieldsToDisplay()`, which throws on a `BodierSimple` (association points, lollipops, map, json), as the Java does. Upstream never asks: only `EntityImageClass` (`:90-91`) and `EntityImageObject` (`:109`) ask FIELD/METHOD. `class-visibility.ts#asksPortion` gates on class-like or OBJECT leaves.
- **Impact**: asking showPortion for a member portion on any other leaf type is a port bug, not a core bug.
- **Confidence**: High

## Observation: SkinParam#strictUmlStyle was unported on ClassSkinParam
- **Context**: cmc T8, the class header asking core whether to draw the circle.
- **Finding**: `SkinParamFresh` throws for an unported method; `ClassSkinParam.strictUmlStyle` was missing (`SkinParam.java:1007-1009`) and is now added. Other engines' skin params may lack it too.
- **Impact**: a new core call through the skin param can throw at render time in an engine whose skin param lacks the method.
- **Confidence**: High

## Observation: an entity hide on an undeclared name errors in the jar
- **Context**: cmc T8, the unit tests that wrote `hide X members` before `class X`.
- **Finding**: `CommandHideShowByGender` returns an error ("No such element") when the named entity does not exist yet, and the jar shows an error page. A fixture that hides a portion before declaring its entity is jar-invalid input (oracles `/tmp/cmc-t8p/out/nope.svg`, `/tmp/cmc-t8p/si20/out`).
- **Impact**: write hide/show lines after the declarations in authored fixtures and tests.
- **Confidence**: High
