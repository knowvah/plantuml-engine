# csq T10: description, port and state leaves in a class diagram

## Observation: a multi-line element never gave its entity its stereotype, url or colour
- **Context**: `node N #pink [ ... ]` and `rectangle P <<t>> [ ... ]` lost their paint once the leaf read its entity.
- **Finding**: `class-multiline-element.ts` set them on the class record only. `CommandCreateElementMultilines.java:213-235` sets all three on the entity, the colours even when none is written. A bad colour refuses on the block's last line.
- **Impact**: any reader moved from the record to the entity needs the command to fill the entity first; check each opener.
- **Confidence**: High

## Observation: `EntityImageState2` is not a `stateDiagram` image
- **Context**: `state R <<sdlreceive>>` under `allow_mixing`.
- **Finding**: its query is `STATE` + `getStyleName()` (`EntityImageState2.java:83-88`), so `classDiagram` in a class document (root's corner 5, not 25); `EntityImageState` hard-codes `stateDiagram`. It also draws no `ULine`, so its ink stops at `x + w - 1`.
- **Impact**: `state-box-style.ts#sdlReceiveStyle` serves both engines and must take the entity's diagram.
- **Confidence**: High

## Observation: `CODE as "display"` is refused in a class diagram
- **Context**: writing probes.
- **Finding**: `CommandCreateElementFull2.java:97-137` has no such branch; the port accepts it. Noted on #386.
- **Impact**: write `rectangle "text" as R` in class probes.
- **Confidence**: High
