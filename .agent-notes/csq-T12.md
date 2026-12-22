# csq T12: links, quantifiers, qualifiers

## Observation: a creole text line is never shorter than 10
- **Context**: a link label at `FontSize 9` moved every node below it by 1 px.
- **Finding**: `AtomText.java:179-181` floors a line's height at 10. Link labels, quantifiers and qualifier boxes used
  the bare font size; they now use `atomTextLineHeight` (core: `ATOM_TEXT_MIN_HEIGHT`).
- **Impact**: use it wherever a text height is `font.size`.
- **Confidence**: High

## Observation: a single-line link label wraps too
- **Context**: `arrow { MaximumWidth 60 }` and `skinparam wrapMessageWidth`.
- **Finding**: `create0` receives the wrap width for any label (`SvekEdge.java:289-300`); the class engine wrapped only a
  label with a `\n`. A label with a visibility icon or a magic arrow still keeps one line here (#336).
- **Impact**: once a width is set, words and spaces are separate `<text>` elements, even on a line that did not break.
- **Confidence**: High

## Observation: `automatic` and a transparent colour are not a missing colour
- **Context**: `stylePaint` answers `undefined` for `automatic`, `?light:dark` and some transparent values.
- **Finding**: `class-image-style.ts#paintOf` keeps the spelling, which `resolveDocumentColors` resolves later. A
  transparent line writes no path (`DriverDotPathSvg.java:46`), and a transparent head leaves an arrow's own line
  (`SvekEdge.java:1144-1150`).
- **Impact**: read a link paint through `paintOf`, never through `stylePaint` with a default.
- **Confidence**: High

## Observation: two bare nodes and an arrow are a sequence diagram
- **Context**: probes of the form `A --> B : x`.
- **Finding**: `CommandLinkClass` only wins when something else says class (a `class` line, a quoted quantifier).
- **Impact**: declare `class A` in a link probe.
- **Confidence**: High
