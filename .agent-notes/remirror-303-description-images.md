# #303 step 2: description leaf images through core (2026-12-28)

## Observation: description's leaf record carries its display with the newline escapes already resolved
- **Context**: building an `Entity`'s `Display` for core's `EntityImagePort` / `EntityImageDescription`.
- **Finding**: `parse-helpers-strings.ts#resolveNewlineEscapes` rewrites `\n` (and `\l`, `\r`) to a real newline before the node record exists, so `Display.getWithNewlines(pragma, node.display)` (`CommandCreateElementFull.java:328, 331`) sees no escape and answers one element holding an embedded newline. A port label then drew as one `<text>` (2,211 diffs on `unknown/deroxu-29-gude369`). `parse-state-entities.ts#leafDisplayOf` splits on the newline instead.
- **Impact**: the record does not carry the alignment `\l` / `\r` give a display; no diff was observed for it (`display-decl-escapes` is 0 against the jar). A command that hands `createLeafEntity` its text as written must pass its own `Display` (`LeafOptions.leafDisplay`): the node-style link label did not, and `component-node-label`'s `ortho-per-link` and `usecase-multiline` went to 91 and 53 diffs until it did. Mirroring upstream fully means handing the written string to `Display.getWithNewlines` everywhere; that is its own change (no issue filed yet).
- **Confidence**: High

## Observation: the multi-line `json` command never reached the bodier
- **Context**: a description `json J { ... }` leaf drawn by core `EntityImageJson`.
- **Finding**: only the single-line form stored the value on `BodierJSon` (`CommandCreateJson.java:154`); the multi-line form stored it on the node record alone, which only the retired engine-local image read. `command-json.ts#setBodierJson` now runs for both.
- **Impact**: any image built off the entity needs the entity's own bodier filled; check the other engines' multi-line json/map commands when they move.
- **Confidence**: High

## Observation: a sprite's scale and colour come from the font where it stands in its line
- **Context**: #253 (`<size:N>` or `<color:X>` around `<$sprite>`).
- **Finding**: upstream reads `stripe.getActualFontConfiguration()` at the atom (`CommandCreoleSprite.java:79-81`, `StripeSimple.java:227-232`). Our atom image resolver was bound to the block font. `AtomImageResolver` now takes the atom's `ambientFont` as a third argument; every draw and measure site passes `atom.ambientFont`.
- **Impact**: a new resolver call site that omits the third argument silently measures at the block font. Description's note sizer (`leaf-sizing-text.ts`) still does (#304).
- **Confidence**: High

## Observation: Problem Frames text blocks need the skin param's guillemet
- **Context**: `skinparam guillemet false` with `domain` / `requirement` leaves (53 diffs before, 0 after).
- **Finding**: the stereotype label is cut with `getSkinParam().guillemet()` and its `Display#create` gets the same skin param (`EntityImageRequirement.java:86-90`, `EntityImageMachine.java:72-81`), so the creole leaves `<<FR>>` alone. Our blocks were built with no guillemet, so the creole re-managed the label with the default pair.
- **Impact**: any `buildTextBlock` call for text upstream creates with `getSkinParam()` must pass `skinParam.guillemet()`.
- **Confidence**: High

## Observation: the ELK maker's leaf images have no node polygon
- **Context**: a `hexagon` under `!pragma layout elk`.
- **Finding**: `EntityImageDescription#drawHexagon` draws `bibliotekon.getNode(entity).getPolygon()` only when non-null (`EntityImageDescription.java:360-370`); the ELK maker's nodes are never solved by svek (`CucaDiagramFileMakerElk.java:462-475`), so the jar draws no outline. We drew a derived one (5 diffs); `NO_POLYGONS` is what the ELK adapter passes now.
- **Impact**: none of `src/core/svek/hexagon-polygon.ts`'s derived vertices survive; the polygon is always graphviz's.
- **Confidence**: High

## Observation: a lone `actor` / `database` line is a sequence diagram
- **Context**: rewriting unit tests from hand-built geometry to source.
- **Finding**: `@startuml` + `database D` (or `actor A`) alone is claimed by the sequence factory, in the jar and here. A description probe needs one description-only element (`component C`, `usecase U`).
- **Impact**: check `data-diagram-type="DESCRIPTION"` on an oracle before trusting a 0-diff row; `renderer.test.ts#renderSource` throws when it is not.
- **Confidence**: High

## Observation: lizard mis-measures a function holding a `/#/g` regex literal
- **Context**: `renderer-color-override.ts#parseColorOverride` after a neighbouring function was removed.
- **Finding**: lizard read `#` as a preprocessor line and ran the function to the end of the file (34 NLOC, CCN 1), hiding a real CCN of 14. `replaceAll('#', '')` parses; the function is split.
- **Impact**: a `#` inside a regex literal can hide a complexity violation from the hook.
- **Confidence**: Medium (one file observed)

## Observation: class's port files are newly counted forks
- **Context**: regenerating `tests/architecture/cuca-fork-pin.json`.
- **Finding**: `class-geo-builders-port.ts`, `class-leaf-image.ts` and `renderer-entity-port.ts` cite `EntityImagePort`, which core now ports, so the pin gained three entries; `description-entity-image.ts`'s `GeneralImageBuilder` entry is gone. `description-entity-style.ts` now cites `EntityImageNote` (the one style it still reads).
- **Impact**: the three retire in #303 step 3 (class), the note entry in #304.
- **Confidence**: High
